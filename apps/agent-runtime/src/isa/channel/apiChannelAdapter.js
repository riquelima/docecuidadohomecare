// apiChannelAdapter.js — Missao 012 (Omnichannel Foundation), secao 3:
// PRIMEIRO ADAPTER REAL.
//
// Escolha de canal (DISCOVER desta missao, CONFIRMADO por leitura do
// repositorio real, nao inferido): o projeto NAO tem nenhum servidor
// HTTP/Express dentro do monorepo alem do `http.createServer` nativo ja
// usado por `agent-runtime/src/index.js` (endpoints `/health`/`/metrics`
// do IOPS) — e os unicos `routerAdd` (rotas custom) existentes vivem em
// `apps/pocketbase/pb_hooks/*.pb.js`, que rodam no runtime Goja do
// PocketBase (sem Node/npm, sem acesso a `agent-os-core`/`isa/*`). Logo, o
// adaptador de "baixo risco" verdadeiramente alinhado a arquitetura real
// e um canal **API/HTTP dentro do proprio processo agent-runtime**
// (mesmo padrao ja em producao — `node:http` puro, sem framework novo),
// nunca um hook de PocketBase (que nao alcancaria a ISA) nem WhatsApp
// (explicitamente proibido nesta missao). Isto preenche a linha "API" de
// `docs/ai/OMNICHANNEL-ARCHITECTURE.md` §2.1 (antes "NAO ESPECIFICADO").
//
// Fluxo: HTTP POST -> autenticar (Bearer token) -> rate limit -> ChannelAdapter
// (Normalizer = channelContract.js) -> isaCore.processarSolicitacao (Missao
// 011, INALTERADA) -> channelResponse -> JSON de volta ao chamador.
//
// Seguranca (enunciado secao 8): autenticacao (Bearer token estatico via
// env, comparacao em tempo constante), rate limiting (janela fixa em
// memoria por token), validacao (channelContract, fail-closed),
// idempotencia/replay (dedup por channelMessageId), least privilege (este
// adaptador NUNCA importa `agent-os-core`/Tool Registry diretamente — so
// fala com `isaCore.processarSolicitacao`, que ja e o unico ponto
// governado de entrada), auditoria (channelAudit.js, todo desfecho).
import { timingSafeEqual, randomUUID } from 'node:crypto';
import http from 'node:http';
import { criarAdapter } from './channelAdapter.js';
import { normalizarEntradaCanal, paraIsaIngress, verificarDuplicata, ChannelValidationError, CANAIS_SUPORTADOS } from './channelContract.js';
import { montarChaveSessao, atualizarSessao } from './channelSession.js';
import { consolidarRespostaCanal, respostaRecusadaNoCanal, STATUS_SAIDA } from './channelResponse.js';
import { registrarAuditoriaCanal, EVENTOS_AUDITORIA_CANAL } from './channelAudit.js';
import { processarSolicitacao } from '../isaCore.js';

const CANAL = 'api';

function tokenValido(tokenRecebido, tokensValidos) {
  if (!tokenRecebido || typeof tokenRecebido !== 'string') return false;
  const bufRecebido = Buffer.from(tokenRecebido);
  for (const candidato of tokensValidos) {
    const bufCandidato = Buffer.from(candidato);
    if (bufRecebido.length === bufCandidato.length && timingSafeEqual(bufRecebido, bufCandidato)) {
      return true;
    }
  }
  return false;
}

/**
 * Rate limiter de janela fixa, em memoria de processo (mesmo racional de
 * "comecar simples" ja aplicado em `isaAudit.js`). Chave = identificador
 * do chamador (token ou IP); janela e limite configuraveis para permitir
 * testes deterministicos com limites baixos.
 */
// Exportado a partir da Missao 013 (aditivo — assinatura/comportamento
// inalterados) para reuso por outros adaptadores de canal (ex.:
// `whatsappChannelAdapter.js`) sem duplicar a logica de janela fixa.
export function criarRateLimiter({ limite, janelaMs }) {
  const contadores = new Map(); // chave -> { contagem, inicioJanela }
  return {
    permitir(chave) {
      const agora = Date.now();
      const atual = contadores.get(chave);
      if (!atual || agora - atual.inicioJanela >= janelaMs) {
        contadores.set(chave, { contagem: 1, inicioJanela: agora });
        return true;
      }
      if (atual.contagem >= limite) return false;
      atual.contagem += 1;
      return true;
    },
    _reset() { contadores.clear(); },
  };
}

/**
 * Cria o adaptador de canal API/HTTP. `config`:
 *   tokensValidos  — array de strings aceitas no header `Authorization:
 *                    Bearer <token>` (obrigatorio, nunca um default).
 *   limiteRequisicoesPorJanela / janelaMs — rate limit (default 60/60000).
 *   isaOpts        — opcional, repassado a `processarSolicitacao` (ex.:
 *                    `timeoutMs` para testes).
 */
export function criarAdapterApi(config = {}) {
  const tokensValidos = Array.isArray(config.tokensValidos) && config.tokensValidos.length > 0
    ? config.tokensValidos
    : (() => { throw new Error('apiChannelAdapter.criarAdapterApi: config.tokensValidos e obrigatorio e nao pode ser vazio'); })();
  // Missao 030 (Operational State Foundation, enunciado secao 6) —
  // `config.rateLimiter` permite injetar um limitador PERSISTENTE
  // (`rateLimitStore.js::criarRateLimiterPersistente`) compartilhavel entre
  // instancias. DEFAULT inalterado: limitador em memoria de processo
  // (Missao 012), unico comportamento ate hoje.
  const rateLimiter = config.rateLimiter || criarRateLimiter({
    limite: config.limiteRequisicoesPorJanela || 60,
    janelaMs: config.janelaMs || 60_000,
  });
  const isaOpts = config.isaOpts || {};

  function autenticar(contextoRequisicao = {}) {
    const header = contextoRequisicao.authorization || '';
    const [esquema, token] = header.split(' ');
    if (esquema !== 'Bearer' || !tokenValido(token, tokensValidos)) {
      return { autenticado: false, motivo: 'token ausente ou invalido' };
    }
    return { autenticado: true, tokenUsado: token };
  }

  function traduzirEntrada(corpoBruto) {
    const bruto = corpoBruto && typeof corpoBruto === 'object' ? corpoBruto : {};
    return { ...bruto, channel: bruto.channel || CANAL };
  }

  function formatarSaida(respostaCanalConsolidada) {
    return JSON.parse(JSON.stringify(respostaCanalConsolidada));
  }

  /**
   * Ponto de entrada principal do adaptador — processa UMA requisicao,
   * do payload bruto ate a resposta de canal consolidada. Nunca lanca:
   * toda falha (auth, rate limit, validacao, duplicata) vira uma resposta
   * estruturada com `status` apropriado (secao 8: "nao expor informacao
   * alem da autorizada" — mensagens de erro nunca vazam detalhe interno
   * de outro chamador/tenant).
   *
   * @returns {{ httpStatus: number, corpo: object }}
   */
  async function processarRequisicao(corpoBruto, contextoRequisicao = {}) {
    const correlationIdPreliminar = (corpoBruto && corpoBruto.correlationId) || `isa:channel:${randomUUID()}`;

    // 1) AUTENTICACAO — nunca toca no conteudo da mensagem antes disto
    // (mesmo principio de "zero bypass" de isaCore.js, aplicado um nivel
    // acima, no proprio canal).
    const auth = autenticar(contextoRequisicao);
    if (!auth.autenticado) {
      const auditoria = registrarAuditoriaCanal({
        channel: CANAL, correlationId: correlationIdPreliminar,
        evento: EVENTOS_AUDITORIA_CANAL.AUTENTICACAO_NEGADA, resultado: null,
        erro: { motivo: auth.motivo },
      });
      return {
        httpStatus: 401,
        corpo: respostaRecusadaNoCanal({
          status: STATUS_SAIDA.NAO_AUTENTICADO, correlationId: correlationIdPreliminar,
          motivo: 'requisicao nao autenticada', auditRefCanal: auditoria.auditId,
        }),
      };
    }

    // 2) RATE LIMIT — por token (nunca por conteudo da mensagem).
    if (!(await rateLimiter.permitir(auth.tokenUsado))) {
      const auditoria = registrarAuditoriaCanal({
        channel: CANAL, correlationId: correlationIdPreliminar,
        evento: EVENTOS_AUDITORIA_CANAL.LIMITE_EXCEDIDO, resultado: null,
      });
      return {
        httpStatus: 429,
        corpo: respostaRecusadaNoCanal({
          status: STATUS_SAIDA.LIMITE_EXCEDIDO, correlationId: correlationIdPreliminar,
          motivo: 'limite de requisicoes excedido', auditRefCanal: auditoria.auditId,
        }),
      };
    }

    // 3) NORMALIZACAO/VALIDACAO (channelContract.js — enunciado secao 1).
    let envelopeCanal;
    try {
      envelopeCanal = normalizarEntradaCanal(traduzirEntrada(corpoBruto));
    } catch (erro) {
      if (erro instanceof ChannelValidationError) {
        const auditoria = registrarAuditoriaCanal({
          channel: CANAL, correlationId: correlationIdPreliminar,
          evento: EVENTOS_AUDITORIA_CANAL.ENTRADA_INVALIDA,
          resultado: null, erro: { nome: erro.name, mensagem: erro.message, camposFaltando: erro.camposFaltando },
        });
        return {
          httpStatus: 400,
          corpo: respostaRecusadaNoCanal({
            status: STATUS_SAIDA.ENTRADA_INVALIDA, correlationId: correlationIdPreliminar,
            motivo: erro.message, auditRefCanal: auditoria.auditId,
          }),
        };
      }
      throw erro; // erro de programacao — nunca mascarado.
    }

    // 4) IDEMPOTENCIA/REPLAY (secao 8) — repeticao do mesmo channelMessageId
    // NUNCA reprocessa via ISA; devolve o mesmo correlationId da primeira
    // vez, sem nova invocacao de agente.
    const duplicata = verificarDuplicata(CANAL, envelopeCanal.channelMessageId);
    if (duplicata && duplicata.messageId !== envelopeCanal.messageId) {
      const auditoria = registrarAuditoriaCanal({
        channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, messageId: envelopeCanal.messageId,
        correlationId: duplicata.correlationId, evento: EVENTOS_AUDITORIA_CANAL.DUPLICATA, resultado: null,
      });
      return {
        httpStatus: 409,
        corpo: respostaRecusadaNoCanal({
          status: STATUS_SAIDA.DUPLICADO, messageId: envelopeCanal.messageId, correlationId: duplicata.correlationId,
          motivo: 'channelMessageId ja processado anteriormente (replay detectado)', auditRefCanal: auditoria.auditId,
        }),
      };
    }

    registrarAuditoriaCanal({
      channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, messageId: envelopeCanal.messageId,
      correlationId: envelopeCanal.correlationId, evento: EVENTOS_AUDITORIA_CANAL.RECEBIDO,
      identidadeStatus: envelopeCanal.identity ? 'informada' : 'ausente',
      mensagemMetadata: { tamanho: envelopeCanal.message.length, temAnexos: envelopeCanal.attachments.length > 0 },
    });

    // 5) ISA — pipeline completo da Missao 011, sem nenhuma alteracao.
    const resultadoIsa = await processarSolicitacao(paraIsaIngress(envelopeCanal), isaOpts);

    // 6) SESSION/CONTEXT (secao 5, channelSession.js) — chave montada com a
    // identidade JA RESOLVIDA pela ISA (`resultadoIsa.identidade`, Missao
    // 011), nunca inferida aqui de novo. Ponteiro minimo, nunca decide
    // nada nesta missao, apenas observabilidade/continuidade futura.
    const chaveSessao = montarChaveSessao({ channel: CANAL, identidade: resultadoIsa.identidade, sender: envelopeCanal.sender });
    atualizarSessao(chaveSessao, {
      // correlationId de CANAL (nao o interno da ISA) — ver
      // channelResponse.js: e o mesmo valor devolvido em `corpo.correlationId`.
      ultimoCorrelationId: envelopeCanal.correlationId,
      ultimoDominio: resultadoIsa.roteamento ? resultadoIsa.roteamento.destinos.map((d) => d.dominio) : [],
    });

    registrarAuditoriaCanal({
      channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, messageId: envelopeCanal.messageId,
      correlationId: resultadoIsa.correlationId, evento: EVENTOS_AUDITORIA_CANAL.PROCESSADO_ISA,
      resultado: { estado: resultadoIsa.estado }, auditRefIsa: resultadoIsa.auditId,
    });

    // Erro de NEGOCIO/policy (status 'erro'/'negado' no corpo) nao e erro
    // de TRANSPORTE — a chamada HTTP em si foi bem sucedida, o resultado e
    // que carrega o desfecho (mesmo principio de isaCore.js: "nunca lanca
    // por falha de negocio/policy, sempre retorna envelope estruturado").
    const respostaCanal = consolidarRespostaCanal({ envelopeCanal, resultadoIsa });
    return { httpStatus: 200, corpo: formatarSaida(respostaCanal) };
  }

  const adapter = criarAdapter(
    { canal: CANAL, autenticar, traduzirEntrada, formatarSaida, processarRequisicao },
    { canaisSuportados: CANAIS_SUPORTADOS }
  );

  return Object.freeze({ ...adapter, _rateLimiterReset: rateLimiter._reset });
}

/**
 * Servidor HTTP fino sobre o adaptador — mesmo padrao de
 * `index.js::iniciarServidorMetricas` (Missao 004/005): `node:http` puro,
 * sem framework novo. Nao e iniciado automaticamente por nenhum outro
 * modulo — quem decide subir este processo/porta e o bootstrap real
 * (fora do escopo desta missao: nenhum processo novo e colocado em
 * producao aqui, apenas o codigo/testes da capacidade).
 *
 * ISA-055, Frente T (Canal HTTP) — mesmo achado/correcao de
 * `isaConversationalApi.js::iniciarServidorApiConversacional` (ver
 * comentario la para o racional completo): o corpo da requisicao era
 * acumulado em memoria sem limite de tamanho nem timeout, ANTES de
 * qualquer autenticacao/rate-limit. `maxBodyBytes` (default 262144) e
 * `requestTimeoutMs` (default 15000), ambos opcionais e aditivos —
 * nenhum chamador existente os passava, o novo default so RESTRINGE
 * exposicao/uso de recursos, nunca abre mais.
 */
export function iniciarServidorApi(adapter, { port, maxBodyBytes = 262144, requestTimeoutMs = 15000 } = {}) {
  const server = http.createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/isa/mensagens') {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ erro: 'rota nao encontrada' }));
      return;
    }

    const declaredLength = Number(req.headers['content-length']);
    if (Number.isFinite(declaredLength) && declaredLength > maxBodyBytes) {
      res.writeHead(413, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ erro: 'corpo da requisicao excede o limite permitido' }));
      req.destroy();
      return;
    }

    let respondido = false;
    const timeoutHandle = setTimeout(() => {
      if (respondido) return;
      respondido = true;
      res.writeHead(408, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ erro: 'tempo limite da requisicao excedido' }));
      req.destroy();
    }, requestTimeoutMs);

    let corpoBruto = '';
    let bytesRecebidos = 0;
    req.on('data', (chunk) => {
      if (respondido) return;
      bytesRecebidos += chunk.length;
      if (bytesRecebidos > maxBodyBytes) {
        respondido = true;
        clearTimeout(timeoutHandle);
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ erro: 'corpo da requisicao excede o limite permitido' }));
        req.destroy();
        return;
      }
      corpoBruto += chunk;
    });
    req.on('end', async () => {
      if (respondido) return;
      clearTimeout(timeoutHandle);
      let payload;
      try {
        payload = corpoBruto ? JSON.parse(corpoBruto) : {};
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ erro: 'JSON invalido' }));
        return;
      }
      try {
        const { httpStatus, corpo } = await adapter.processarRequisicao(payload, {
          authorization: req.headers['authorization'],
        });
        res.writeHead(httpStatus, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(corpo));
      } catch (erro) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ erro: 'erro interno' }));
      }
    });
  });
  server.listen(port, () => console.log(`[isa-api] canal API em http://127.0.0.1:${port}/isa/mensagens`));
  return server;
}
