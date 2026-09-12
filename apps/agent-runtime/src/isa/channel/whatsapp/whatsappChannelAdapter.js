// whatsappChannelAdapter.js — Missao 013 (IWA + WhatsApp), secoes 3-7:
// CHANNEL ADAPTER real, INBOUND, OUTBOUND, IDENTITY, ISA INTEGRATION.
//
// Fluxo completo do enunciado:
//   WHATSAPP -> IWA -> OMNICHANNEL CONTRACT -> ISA -> ROUTING -> AGENT(S)
//   -> RESULT -> ISA -> IWA -> WHATSAPP
//
// Diferenca arquitetural DELIBERADA em relacao a `apiChannelAdapter.js`
// (Missao 012): aquele canal e SINCRONO (a resposta da ISA volta no MESMO
// corpo HTTP da requisicao). Um webhook do WhatsApp NAO funciona assim —
// a Meta so espera um ACK rapido (2xx) para o POST do webhook; a resposta
// para o USUARIO viaja por uma chamada SEPARADA (`whatsappProvider.
// enviarMensagem`), de volta ao provider. Por isso este adaptador expoe
// DOIS caminhos de saida distintos: o HTTP de volta para a Meta (so ACK) e
// o envio de mensagem de volta para o WhatsApp (resposta real ao
// usuario) — nunca confundidos.
//
// ZERO DUPLICACAO (enunciado, secao 3): este modulo NUNCA reimplementa
// `channelContract`/identity/intent/context/routing/audit — chama
// exatamente os mesmos modulos que `apiChannelAdapter.js` ja usa (Missao
// 012) e que `isaCore.js` ja usa (Missao 011), sem nenhuma alteracao
// nesses arquivos alem da extensao ADITIVA de `EVENTOS_AUDITORIA_CANAL`
// (novos valores de enum para cobrir status/outbound/escalonamento, que
// o canal API/HTTP sincrono da Missao 012 nunca precisou).
import { randomUUID } from 'node:crypto';
import { criarAdapter } from '../channelAdapter.js';
import {
  normalizarEntradaCanal, paraIsaIngress, verificarDuplicata, ChannelValidationError, CANAIS_SUPORTADOS,
} from '../channelContract.js';
import { montarChaveSessao, atualizarSessao } from '../channelSession.js';
import { consolidarRespostaCanal, respostaRecusadaNoCanal, STATUS_SAIDA } from '../channelResponse.js';
import { registrarAuditoriaCanal, EVENTOS_AUDITORIA_CANAL } from '../channelAudit.js';
import { criarRateLimiter } from '../apiChannelAdapter.js';
import { processarSolicitacao } from '../../isaCore.js';
import { autorizarExecucaoIwa } from './iwaFoundation.js';
import { resolverIdentidadeWhatsapp, STATUS_IDENTIDADE_IWA } from './iwaIdentity.js';
import { autorizarAcessoIwa, mensagemDeNegacaoIwa } from './iwaAuthorization.js';
import { solicitarHandoff, derivarPrioridade, registrarResultadoAlerta } from './iwaHandoff.js';
import { criarDispatcherAlertaHandoff } from './iwaHandoffAlert.js';
import { registrarTurno } from './iwaSession.js';
import {
  verificarDesafioWebhook, verificarAssinaturaWebhook, interpretarPayloadWebhook,
  extrairConteudoMensagem, enviarMensagem, classificarErroEnvio,
  TIPOS_PAYLOAD_WEBHOOK, CLASSIFICACAO_ERRO_ENVIO, WhatsAppPayloadError,
} from './whatsappProvider.js';

const CANAL = 'whatsapp';

/**
 * Converte o timestamp UNIX (segundos, string) do WhatsApp para ISO —
 * CONFIRMADO: a Meta envia `timestamp` como string de epoch em segundos,
 * nao milissegundos.
 */
function timestampWhatsAppParaIso(timestampBruto) {
  const segundos = Number(timestampBruto);
  if (!Number.isFinite(segundos)) return new Date().toISOString();
  return new Date(segundos * 1000).toISOString();
}

/**
 * Traduz UMA mensagem WhatsApp ja identificada por
 * `whatsappProvider.interpretarPayloadWebhook` para o formato aceito por
 * `channelContract.normalizarEntradaCanal`. `sender` e SEMPRE o `wa_id`
 * bruto (numero de telefone).
 *
 * `identityResolvida` (Missao 014) — SOMENTE quando `iwaIdentity.
 * resolverIdentidadeWhatsapp` classificou o remetente como CONHECIDO
 * (`{tipo, id, organizacaoId}`), passada explicitamente pelo chamador
 * (`processarUmaMensagem`) — este modulo NUNCA resolve identidade sozinho
 * a partir do conteudo da mensagem (enunciado, secao 6/1: "Não inferir
 * identidade" / "NUNCA inferir identidade apenas por conteúdo da
 * mensagem"). Ausente (`null`, default) para DESCONHECIDO/AMBIGUO/
 * DESABILITADO/NAO_AUTORIZADO — nestes casos o numero reconhecido NUNCA,
 * por si so, concede acesso a dado privado (enunciado secao 6 desta
 * missao e da Missao 013).
 */
export function traduzirMensagemWhatsapp(mensagem, metadata, contato, identityResolvida = null) {
  const { texto, anexos } = extrairConteudoMensagem(mensagem);
  return {
    channel: CANAL,
    channelMessageId: mensagem.id, // wamid — chave de idempotencia/replay (channelContract.js, reusado sem alteracao)
    sender: mensagem.from,
    identity: identityResolvida,
    message: texto,
    attachments: anexos,
    timestamp: timestampWhatsAppParaIso(mensagem.timestamp),
    metadata: {
      phoneNumberId: metadata && metadata.phone_number_id,
      displayPhoneNumber: metadata && metadata.display_phone_number,
      contactName: contato && contato.profile && contato.profile.name,
      whatsappMessageType: mensagem.type,
    },
  };
}

/**
 * Cria o adaptador de canal WhatsApp. `config`:
 *   verifyToken     — obrigatorio, usado no handshake GET.
 *   appSecret       — obrigatorio, usado na verificacao de assinatura X-Hub-Signature-256.
 *   accessToken/phoneNumberId/apiVersion — repassados a `whatsappProvider.enviarMensagem`.
 *   fetchImpl       — injetavel (default `globalThis.fetch`) — nunca chamado em teste.
 *   limiteRequisicoesPorJanela/janelaMs — rate limit de INBOUND por remetente (mesmo mecanismo de `apiChannelAdapter.js`).
 *   isaOpts         — repassado a `isaCore.processarSolicitacao` (ex.: `timeoutMs` para testes).
 *   maxTentativasEnvio/retryDelayMs — retry classificado do OUTBOUND (secao 5).
 *   identity        — (Missao 014) repassado a `iwaIdentity.resolverIdentidadeWhatsapp`
 *                      ({buscarPorTelefone, listaBloqueada}) — opcional; sem ele, toda
 *                      identidade resolve DESCONHECIDO (nunca inventada).
 *   handoffAlertWebhookUrl — (Missao 029, RT-002) URL HTTP para onde um
 *                      alerta real de handoff pendente e enviado (POST
 *                      JSON). Opcional — sem ela, o comportamento e
 *                      IDENTICO ao anterior a Missao 029 (handoff aberto,
 *                      nenhuma notificacao). Ver `iwaHandoffAlert.js`.
 *   handoffAlertFetchImpl — injetavel, default `globalThis.fetch` — fetch
 *                      SEPARADO do usado para enviar mensagem ao usuario,
 *                      nunca compartilha contador/mocks entre os dois.
 */
export function criarAdapterWhatsapp(config = {}) {
  const { verifyToken, appSecret } = config;
  if (!verifyToken || !appSecret) {
    throw new Error('whatsappChannelAdapter.criarAdapterWhatsapp: config.verifyToken e config.appSecret sao obrigatorios (nunca um default)');
  }
  const isaOpts = config.isaOpts || {};
  const maxTentativasEnvio = config.maxTentativasEnvio ?? 2;
  const retryDelayMs = config.retryDelayMs ?? 200;
  // Missao 030 — mesma injecao opcional de `apiChannelAdapter.js`.
  const rateLimiter = config.rateLimiter || criarRateLimiter({
    limite: config.limiteRequisicoesPorJanela || 60,
    janelaMs: config.janelaMs || 60_000,
  });

  // Missao 029 (P0 Hardening, RT-002) — dispatcher de ALERTA real de
  // handoff, isolado do fetchImpl principal (usado para ENVIAR MENSAGEM
  // ao usuario via WhatsApp) por um `fetchImpl` proprio e opcional
  // (`config.handoffAlertFetchImpl`) — nunca reusa por acidente o mesmo
  // fetch/contador de chamadas do envio de mensagem. Sem
  // `config.handoffAlertWebhookUrl`, o dispatcher sempre retorna
  // NAO_CONFIGURADO sem nenhuma tentativa de rede (comportamento
  // IDENTICO ao anterior a esta missao para quem nao configurar nada).
  const dispatcherAlertaHandoff = criarDispatcherAlertaHandoff({
    webhookUrl: config.handoffAlertWebhookUrl || null,
    fetchImpl: config.handoffAlertFetchImpl,
  });

  function autenticar(contextoRequisicao = {}) {
    const valido = verificarAssinaturaWebhook(contextoRequisicao.rawBody, contextoRequisicao.signature, appSecret);
    return valido ? { autenticado: true } : { autenticado: false, motivo: 'assinatura X-Hub-Signature-256 ausente ou invalida' };
  }

  function traduzirEntrada(corpoBruto) {
    return corpoBruto; // o parsing real acontece em interpretarPayloadWebhook — ver processarWebhookEntrada.
  }

  function formatarSaida(respostaCanal) {
    // Traduz o contrato de saida COMUM (Missao 012) para o corpo de envio
    // do provider (enunciado secao 3: "o adaptador do canal converte a
    // resposta para seu formato"). Mensagem de texto livre SEMPRE — envio
    // de TEMPLATE (fora da janela de 24h) fica PENDENTE (nenhum catalogo
    // de templates homologados existe neste ambiente — ver
    // `WHATSAPP-OUTBOUND.md`, "nao inventar capacidades do provider").
    return { type: 'text', text: { preview_url: false, body: respostaCanal.response.mensagem } };
  }

  /**
   * Handshake GET de verificacao do webhook (enunciado secao 4). Chamado
   * pelo endpoint HTTP real (fora do escopo desta funcao) com a query
   * string ja parseada.
   */
  function processarWebhookVerificacao(query) {
    const resultado = verificarDesafioWebhook(query, verifyToken);
    if (!resultado.valido) {
      return { httpStatus: 403, corpo: { erro: 'verificacao de webhook falhou' } };
    }
    return { httpStatus: 200, corpo: resultado.challenge, isTextoBruto: true };
  }

  /**
   * Envia a resposta consolidada de volta ao WhatsApp (OUTBOUND, secao 5:
   * ISA -> IWA -> provider). Retry CLASSIFICADO: TRANSITORIO tenta de novo
   * (ate `maxTentativasEnvio`, backoff linear); PERMANENTE nunca tenta de
   * novo. Nunca envia sem que a autorizacao de policy do IWA (zero bypass)
   * ja tenha passado — esta funcao so e chamada de dentro de
   * `processarWebhookEntrada`, nunca exposta como ponto de entrada solto.
   */
  async function enviarRespostaSaida(destinatarioWaId, respostaCanal, correlationId) {
    const corpoMensagem = { to: destinatarioWaId, ...formatarSaida(respostaCanal) };
    let ultimoResultado;
    for (let tentativa = 1; tentativa <= maxTentativasEnvio; tentativa++) {
      ultimoResultado = await enviarMensagem(corpoMensagem, config);
      if (ultimoResultado.ok) {
        registrarAuditoriaCanal({
          channel: CANAL, correlationId, evento: EVENTOS_AUDITORIA_CANAL.OUTBOUND_ENVIADO,
          resultado: { messageId: ultimoResultado.dados?.messages?.[0]?.id ?? null, tentativas: tentativa },
        });
        return ultimoResultado;
      }
      if (ultimoResultado.classificacao === CLASSIFICACAO_ERRO_ENVIO.PERMANENTE || tentativa >= maxTentativasEnvio) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs * tentativa));
    }
    registrarAuditoriaCanal({
      channel: CANAL, correlationId, evento: EVENTOS_AUDITORIA_CANAL.OUTBOUND_FALHA,
      erro: ultimoResultado.erro, resultado: { classificacao: ultimoResultado.classificacao },
    });
    return ultimoResultado;
  }

  /**
   * Ponto de entrada principal — processa UM POST de webhook (que pode
   * trazer mais de uma mensagem, defensivamente). Nunca lanca: toda falha
   * vira uma resposta HTTP estruturada para a Meta (sempre 2xx quando a
   * assinatura e valida — mesmo que o processamento interno tenha
   * encontrado um erro de negocio — para nunca provocar reenvio
   * desnecessario do provider; ver `WHATSAPP-INBOUND.md` §2 sobre a
   * distincao 401 vs 200).
   */
  async function processarWebhookEntrada(corpoBruto, contextoRequisicao = {}) {
    // 1) AUTENTICACAO DO WEBHOOK (assinatura) — nunca processa payload
    // sem isso, mesmo que o JSON pareca valido (protecao contra
    // falsificacao, enunciado secao 8).
    const auth = autenticar(contextoRequisicao);
    if (!auth.autenticado) {
      const correlationIdFallback = `isa:channel:${randomUUID()}`;
      registrarAuditoriaCanal({
        channel: CANAL, correlationId: correlationIdFallback,
        evento: EVENTOS_AUDITORIA_CANAL.AUTENTICACAO_NEGADA, erro: { motivo: auth.motivo },
      });
      return { httpStatus: 401, corpo: { erro: 'assinatura invalida' } };
    }

    // 2) ZERO BYPASS — autoriza o PROPRIO IWA (Policy Layer) antes de
    // interpretar qualquer conteudo. Kill switch (`definirAtivo('IWA',
    // false)`) barra tudo a partir daqui, sem tocar em nenhuma mensagem.
    // Resposta 200 (nao 401): a requisicao E legitima (assinatura valida)
    // — so o AGENTE esta desligado; devolver 200 evita que a Meta entre
    // num loop de reenvio por uma condicao que so um humano resolve
    // (reativar o agente), nunca por erro transitorio de rede.
    let autorizacaoIwa;
    try {
      autorizacaoIwa = autorizarExecucaoIwa();
    } catch (erro) {
      const correlationIdFallback = `isa:channel:${randomUUID()}`;
      registrarAuditoriaCanal({
        channel: CANAL, correlationId: correlationIdFallback,
        evento: EVENTOS_AUDITORIA_CANAL.AUTENTICACAO_NEGADA, erro: { nome: erro.name, mensagem: erro.message },
      });
      return { httpStatus: 200, corpo: { recebido: true, processado: false, motivo: 'IWA inativo' } };
    }

    // 3) PARSING (whatsappProvider.js — unica fronteira com o formato do provider).
    let payloadInterpretado;
    try {
      const corpoJson = typeof corpoBruto === 'string' ? JSON.parse(corpoBruto) : corpoBruto;
      payloadInterpretado = interpretarPayloadWebhook(corpoJson);
    } catch (erro) {
      const motivo = erro instanceof WhatsAppPayloadError ? erro.message : 'JSON invalido';
      registrarAuditoriaCanal({
        channel: CANAL, correlationId: autorizacaoIwa.correlationId,
        evento: EVENTOS_AUDITORIA_CANAL.ENTRADA_INVALIDA, erro: { motivo },
      });
      return { httpStatus: 400, corpo: { erro: motivo } };
    }

    // 4) CALLBACKS DE STATUS DE ENTREGA — nunca sao roteados para a ISA
    // (nao sao mensagens de usuario). Apenas auditados.
    if (payloadInterpretado.tipo === TIPOS_PAYLOAD_WEBHOOK.STATUS) {
      for (const status of payloadInterpretado.statuses) {
        registrarAuditoriaCanal({
          channel: CANAL, correlationId: autorizacaoIwa.correlationId, messageId: status.id,
          evento: EVENTOS_AUDITORIA_CANAL.STATUS_RECEBIDO, resultado: { status: status.status },
          erro: status.errors ? status.errors[0] : null,
        });
      }
      return { httpStatus: 200, corpo: { recebido: true, tipo: 'status' } };
    }

    // 5) PAYLOAD VAZIO (nenhuma mensagem/status reconhecivel) — ACK,
    // nada a processar. Nunca tratado como erro (webhooks de teste da
    // Meta enviam payloads vazios de verificacao periodicamente).
    if (payloadInterpretado.tipo === TIPOS_PAYLOAD_WEBHOOK.VAZIO) {
      return { httpStatus: 200, corpo: { recebido: true, tipo: 'vazio' } };
    }

    // 6) MENSAGENS DE USUARIO — processa cada uma independentemente
    // (falha de uma nunca interrompe as demais, mesmo racional de
    // `isaOrchestration.invocarAgentes`, Missao 011).
    const resultados = [];
    for (const mensagem of payloadInterpretado.mensagens) {
      resultados.push(await processarUmaMensagem(mensagem, payloadInterpretado.metadata, payloadInterpretado.contatos));
    }
    return { httpStatus: 200, corpo: { recebido: true, processadas: resultados.length } };
  }

  async function processarUmaMensagem(mensagem, metadata, contatos) {
    const contato = (contatos || []).find((c) => c.wa_id === mensagem.from);

    // RATE LIMIT de inbound, por remetente (protecao contra abuso/flood,
    // enunciado secao 8 — "quando aplicavel").
    if (!(await rateLimiter.permitir(mensagem.from))) {
      registrarAuditoriaCanal({
        channel: CANAL, channelMessageId: mensagem.id, correlationId: `isa:channel:${randomUUID()}`,
        evento: EVENTOS_AUDITORIA_CANAL.LIMITE_EXCEDIDO,
      });
      return { ignorada: true, motivo: 'limite_excedido' };
    }

    // IDENTITY (Missao 014, secao 1) — resolve o wa_id ANTES de normalizar,
    // para que uma identidade CONHECIDA ja entre no envelope do contrato
    // exatamente na forma que `isaIdentity.js` (Missao 011) ja esperava
    // (`{tipo, id, organizacaoId}` -> status CONFIRMADO). NUNCA infere a
    // partir do conteudo da mensagem — so do `wa_id` (config.identity e
    // opcional; sem ela, toda resolucao e DESCONHECIDO, nunca inventada).
    const identidadeIwa = await resolverIdentidadeWhatsapp(mensagem.from, config.identity || {});
    const identityParaEnvelope = identidadeIwa.status === STATUS_IDENTIDADE_IWA.CONHECIDO
      ? { tipo: identidadeIwa.tipo, id: identidadeIwa.id, organizacaoId: identidadeIwa.organizacaoId }
      : null;

    // NORMALIZACAO (channelContract.js, Missao 012 — reusado sem alteracao).
    let envelopeCanal;
    try {
      envelopeCanal = normalizarEntradaCanal(traduzirMensagemWhatsapp(mensagem, metadata, contato, identityParaEnvelope));
    } catch (erro) {
      registrarAuditoriaCanal({
        channel: CANAL, channelMessageId: mensagem.id, correlationId: `isa:channel:${randomUUID()}`,
        evento: EVENTOS_AUDITORIA_CANAL.ENTRADA_INVALIDA,
        erro: erro instanceof ChannelValidationError ? { nome: erro.name, mensagem: erro.message } : { mensagem: String(erro) },
      });
      return { ignorada: true, motivo: 'entrada_invalida' };
    }

    // IDEMPOTENCIA/REPLAY — wamid como channelMessageId, MESMO mecanismo
    // de `channelContract.js` (Missao 012), nenhuma logica nova.
    const duplicata = verificarDuplicata(CANAL, envelopeCanal.channelMessageId);
    if (duplicata && duplicata.messageId !== envelopeCanal.messageId) {
      registrarAuditoriaCanal({
        channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, correlationId: duplicata.correlationId,
        evento: EVENTOS_AUDITORIA_CANAL.DUPLICATA,
      });
      return { ignorada: true, motivo: 'duplicata' };
    }

    registrarAuditoriaCanal({
      channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, messageId: envelopeCanal.messageId,
      correlationId: envelopeCanal.correlationId, evento: EVENTOS_AUDITORIA_CANAL.RECEBIDO,
      identidadeStatus: identidadeIwa.status,
      mensagemMetadata: { tamanho: envelopeCanal.message.length, temAnexos: envelopeCanal.attachments.length > 0 },
    });

    // SESSION (Missao 014, secao 5) — janela curta de CONTEXTO DE
    // CONVERSA (metadados de roteamento, nunca conteudo/estado
    // transacional — ver iwaSession.js). Mesma chave de sessao de
    // `channelSession.js` (Missao 012, reusado sem alteracao).
    const identidadeParaSessao = identityParaEnvelope
      ? { status: 'CONFIRMADO', tipo: identityParaEnvelope.tipo, id: identityParaEnvelope.id }
      : null;
    const chaveSessao = montarChaveSessao({ channel: CANAL, identidade: identidadeParaSessao, sender: envelopeCanal.sender });
    registrarTurno(chaveSessao, { direcao: 'entrada' });

    // AUTHORIZATION (Missao 014, secao 2) — IDENTITY -> AUTHORIZATION ->
    // ISA. Gate de canal, SEPARADO do Policy Layer/Permission Model que
    // continua rodando, inalterado, dentro de `isaCore.processarSolicitacao`
    // (ver iwaAuthorization.js). "Negar por default": qualquer status
    // alem de CONHECIDO/DESCONHECIDO nunca alcanca a ISA.
    const autorizacao = autorizarAcessoIwa(identidadeIwa);
    if (!autorizacao.permitido) {
      registrarAuditoriaCanal({
        channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, messageId: envelopeCanal.messageId,
        correlationId: envelopeCanal.correlationId, evento: EVENTOS_AUDITORIA_CANAL.AUTORIZACAO_NEGADA,
        identidadeStatus: identidadeIwa.status, erro: { motivo: autorizacao.motivo },
      });
      const respostaNegada = respostaRecusadaNoCanal({
        status: STATUS_SAIDA.NAO_AUTORIZADO, messageId: envelopeCanal.messageId, correlationId: envelopeCanal.correlationId,
        motivo: mensagemDeNegacaoIwa(),
      });
      const envioResultado = await enviarRespostaSaida(envelopeCanal.sender, respostaNegada, envelopeCanal.correlationId);
      registrarTurno(chaveSessao, { direcao: 'saida', resultadoTipo: 'NAO_AUTORIZADO' });
      return { ignorada: false, respostaCanal: respostaNegada, escalonamento: null, envioResultado, correlationId: envelopeCanal.correlationId, autorizado: false };
    }

    // ISA — pipeline completo da Missao 011, sem NENHUMA alteracao.
    const resultadoIsa = await processarSolicitacao(paraIsaIngress(envelopeCanal), isaOpts);

    const dominiosRoteados = resultadoIsa.roteamento ? resultadoIsa.roteamento.destinos.map((d) => d.dominio) : [];
    atualizarSessao(chaveSessao, {
      ultimoCorrelationId: envelopeCanal.correlationId,
      ultimoDominio: dominiosRoteados,
    });
    registrarTurno(chaveSessao, {
      direcao: 'saida', dominio: dominiosRoteados,
      resultadoTipo: resultadoIsa.resposta ? resultadoIsa.resposta.tipo : resultadoIsa.estado,
    });

    registrarAuditoriaCanal({
      channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, messageId: envelopeCanal.messageId,
      correlationId: resultadoIsa.correlationId, evento: EVENTOS_AUDITORIA_CANAL.PROCESSADO_ISA,
      resultado: { estado: resultadoIsa.estado }, auditRefIsa: resultadoIsa.auditId,
    });

    const respostaCanal = consolidarRespostaCanal({ envelopeCanal, resultadoIsa });

    // HUMAN HANDOFF (Missao 014, secao 4) — contrato completo
    // (`iwaHandoff.js`): motivo, prioridade, contexto transferido, agente
    // responsavel (preenchido soh na atribuicao humana), estado da
    // conversa, retorno ao agente, auditoria — substitui o sinalizador
    // plano da Missao 013 (mesmo evento `ESCALONAMENTO_HUMANO`, payload
    // enriquecido). Nenhuma infraestrutura de atendimento humano real e
    // criada (enunciado: "nao implementar atendimento humano completo se
    // nao existir infraestrutura").
    let escalonamento = null;
    if (respostaCanal.status === STATUS_SAIDA.APROVACAO_NECESSARIA) {
      const agentIdOrigem = (resultadoIsa.roteamento && resultadoIsa.roteamento.destinos[0]
        && resultadoIsa.roteamento.destinos[0].agentId) || 'ISA';
      const handoff = solicitarHandoff({
        correlationId: envelopeCanal.correlationId,
        motivo: 'aprovacao humana pendente (HITL, agent-os-core)',
        prioridade: derivarPrioridade(dominiosRoteados),
        contextoTransferido: { dominios: dominiosRoteados, identidadeStatus: identidadeIwa.status },
        canal: CANAL,
        waId: envelopeCanal.sender,
        agentId: agentIdOrigem,
      });
      // Missao 029 (P0 Hardening, RT-002) — dispara o alerta real e
      // grava o resultado no proprio registro do handoff. Falha de
      // alerta NUNCA impede a resposta ao usuario (ver `enviarRespostaSaida`
      // logo abaixo, sempre executado independentemente do resultado aqui).
      const resultadoAlerta = await dispatcherAlertaHandoff.enviar(handoff);
      const handoffAtualizado = registrarResultadoAlerta(handoff.handoffId, resultadoAlerta);
      escalonamento = {
        necessario: true, handoffId: handoff.handoffId, motivo: handoff.motivo,
        prioridade: handoff.prioridade, estadoConversa: handoff.estadoConversa, canal: CANAL,
        agentId: agentIdOrigem, alertaStatus: handoffAtualizado.alertaStatus,
      };
      registrarAuditoriaCanal({
        channel: CANAL, correlationId: envelopeCanal.correlationId,
        evento: EVENTOS_AUDITORIA_CANAL.ESCALONAMENTO_HUMANO, resultado: escalonamento,
      });
    }

    // OUTBOUND (secao 5) — ISA -> IWA -> provider. Sempre tenta responder
    // (mesmo um PENDENCIA/INFORMACAO_FALTANTE gera uma mensagem de volta
    // ao usuario, nunca silencio).
    const envioResultado = await enviarRespostaSaida(envelopeCanal.sender, respostaCanal, envelopeCanal.correlationId);

    return { ignorada: false, respostaCanal, escalonamento, envioResultado, correlationId: envelopeCanal.correlationId, autorizado: true };
  }

  const adapter = criarAdapter(
    { canal: CANAL, autenticar, traduzirEntrada, formatarSaida, processarWebhookVerificacao, processarWebhookEntrada },
    { canaisSuportados: CANAIS_SUPORTADOS }
  );

  return Object.freeze({ ...adapter, _rateLimiterReset: rateLimiter._reset });
}
