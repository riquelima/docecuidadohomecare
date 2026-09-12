// isaConversationalApi.js — Missao 025 (ISA Conversational Runtime +
// Session Real), enunciado secao 10 (API).
//
// "Usar o adapter API da Missao 012" (enunciado): este modulo REUSA as
// mesmas pecas de `apiChannelAdapter.js`/`channelContract.js`/
// `channelResponse.js`/`channelAudit.js` (rate limiter, contrato de
// entrada/saida de canal, auditoria de canal) — nunca reimplementa
// autenticacao/rate-limit/idempotencia do zero. O que este modulo
// ADICIONA, que a Missao 012 nao tinha, e a camada SESSION (secao 1) e
// CONTEXT RETRIEVAL (secao 2/3) ENTRE a validacao de entrada e a chamada
// a `isaCore.processarSolicitacao` — e a atualizacao de sessao DEPOIS da
// resposta, exatamente na ordem do enunciado:
//   MESSAGE -> CHANNEL -> SESSION -> NLU -> STRUCTURED REQUEST ->
//   VALIDATOR -> ISA -> DECISION ENGINE -> TOOL/WORKFLOW -> RESULT ->
//   RESPONSE -> SESSION UPDATE -> AUDIT.
//
// Por que um arquivo NOVO em vez de alterar `apiChannelAdapter.js`: essa
// funcao (`criarAdapterApi`/`iniciarServidorApi`) esta em producao real
// (testada, referenciada) desde a Missao 012 e permanece o adaptador
// SINCRONO simples usado por quem nao precisa de sessao (compatibilidade
// total, enunciado geral do projeto: "nao quebrar funcionalidades
// existentes"). Um segundo pequeno helper de autenticacao
// (`autenticarComTokens`, ~10 linhas) e deliberadamente DUPLICADO aqui em
// vez de extraido de dentro de `criarAdapterApi` — extrair exigiria tocar
// uma funcao congelada e testada ha 5 missoes por um ganho puramente
// cosmetico; documentado aqui como decisao explicita (docs/ai/DECISIONS.md
// Missao 025), nao um descuido.
//
// ISA-CORE.JS PERMANECE BYTE-A-BYTE INALTERADO NESTA MISSAO (verificado —
// nenhuma linha tocada): toda a logica de SESSION/CONTEXT desta missao
// vive FORA do pipeline ja congelado, usando apenas capacidades que
// `processarSolicitacao` ja expunha desde a Missao 020/022
// (`opts.argsPorAgente`/`opts.entradaWorkflow`) — o pre-preenchimento de
// contexto so DECIDE valores para essas mesmas opcoes, nunca abre um
// caminho de codigo novo dentro da ISA.
import { timingSafeEqual, randomUUID } from 'node:crypto';
import http from 'node:http';
import { criarAdapter } from './channelAdapter.js';
import { normalizarEntradaCanal, paraIsaIngress, verificarDuplicata, ChannelValidationError, CANAIS_SUPORTADOS } from './channelContract.js';
import { criarRateLimiter } from './apiChannelAdapter.js';
import { consolidarRespostaCanal, respostaRecusadaNoCanal, STATUS_SAIDA } from './channelResponse.js';
import { registrarAuditoriaCanal, EVENTOS_AUDITORIA_CANAL } from './channelAudit.js';
import { processarSolicitacao } from '../isaCore.js';
import { normalizarIngress } from '../isaIngress.js';
import { resolverIdentidade } from '../isaIdentity.js';
import { classificarEntidades } from '../isaEntity.js';
import { rotear } from '../isaRouting.js';
import { resolverSessao, registrarTurno, encerrarSessao, resetarSessao, obterSessaoDoDono, ESTADOS_SESSAO, TTL_PADRAO_MS } from '../isaSession.js';
import {
  extrairReferencias, mesclarReferencias, resolverArgsComContexto,
  // Missao 053-F (Integracao Controlada da Resolucao Contextual) — as
  // MESMAS funcoes puras da Missao 053-D, reusadas aqui para fechar o
  // ciclo que a Missao 053-D.1 deixou pronto mas nunca conectado a
  // nenhum canal real: transformar o resultado desta solicitacao num
  // registro de turno e mescla-lo a memoria ja carregada.
  criarRegistroTurno, registrarTurnoNaMemoria,
} from '../isaConversationContext.js';
import { resolverDataStrDaMensagem } from '../isaRelativeDateResolver.js';
// Missao 053-F — MESMO Store da Missao 053-D.1 (fail-safe na leitura,
// fail-closed na escrita); `isaCore.js` nunca importa este modulo
// diretamente (ver cabecalho de `isaCore.js`, secao 053-F) — SOMENTE
// este canal, que ja e o unico lugar desta base que fala com `pb` para
// sessao, o faz.
import { carregarMemoriaConversacionalDaSessao, persistirMemoriaConversacionalNaSessao } from '../isaConversationMemoryStore.js';

const CANAL = 'api';

function autenticarComTokens(tokensValidos) {
  return function autenticar(contextoRequisicao = {}) {
    const header = contextoRequisicao.authorization || '';
    const [esquema, token] = header.split(' ');
    if (esquema !== 'Bearer' || !tokenValido(token, tokensValidos)) {
      return { autenticado: false, motivo: 'token ausente ou invalido' };
    }
    return { autenticado: true, tokenUsado: token };
  };
}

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

function respostaSessaoSomente({ tipoAcao, sessao, correlationId, auditId }) {
  return {
    messageId: `msg:${randomUUID()}`,
    sessionId: sessao.sessionId,
    correlationId,
    response: { mensagem: tipoAcao === 'reset' ? 'sessao reiniciada — contexto anterior descartado' : 'sessao encerrada' },
    status: tipoAcao === 'reset' ? 'sessao_reiniciada' : 'sessao_encerrada',
    auditRef: { auditId, correlationId },
  };
}

/**
 * Cria o adaptador conversacional. `config`:
 *   tokensValidos              — obrigatorio (mesmo contrato de
 *                                `apiChannelAdapter.criarAdapterApi`).
 *   pb                         — obrigatorio. Cliente PocketBase JA
 *                                autenticado como a conta tecnica
 *                                `agente:isa` (ver `isaSessionBootstrap.js`)
 *                                — usado EXCLUSIVAMENTE para
 *                                `agent_isa_sessoes` (nunca para
 *                                collection de dominio).
 *   limiteRequisicoesPorJanela / janelaMs — rate limit (default 60/60000).
 *   ttlSessaoMs                — inatividade maxima antes de expirar
 *                                (default `TTL_PADRAO_MS`, 30min).
 *   isaOpts                    — repassado a `processarSolicitacao`.
 *                                Default `{ usarDecisionEngine: true,
 *                                usarNlu: true }` (a conversa REAL usa o
 *                                pipeline completo das Missoes 022-024) —
 *                                sobrescritivel pelo chamador.
 */
export function criarAdapterConversacional(config = {}) {
  const tokensValidos = Array.isArray(config.tokensValidos) && config.tokensValidos.length > 0
    ? config.tokensValidos
    : (() => { throw new Error('isaConversationalApi.criarAdapterConversacional: config.tokensValidos e obrigatorio e nao pode ser vazio'); })();
  if (!config.pb) {
    throw new Error('isaConversationalApi.criarAdapterConversacional: config.pb (cliente autenticado como agente:isa) e obrigatorio');
  }
  const pb = config.pb;
  const ttlSessaoMs = config.ttlSessaoMs || TTL_PADRAO_MS;
  // Missao 030 — mesma injecao opcional de `apiChannelAdapter.js`.
  const rateLimiter = config.rateLimiter || criarRateLimiter({
    limite: config.limiteRequisicoesPorJanela || 60,
    janelaMs: config.janelaMs || 60_000,
  });
  const isaOpts = { usarDecisionEngine: true, usarNlu: true, ...(config.isaOpts || {}) };
  // Missao 053-F — opt-in EXPLICITO, default `false` (comportamento
  // anterior a esta missao preservado byte-a-byte quando ausente):
  // liga, de uma vez, a carga/persistencia de memoria conversacional
  // (053-D.1) E as duas novas sub-etapas de `isaCore.js` (Context
  // Builder 053-C / Anaphora Resolution 053-E) que dependem dela — um
  // UNICO interruptor, para que a integracao seja tao reversivel
  // quanto ativavel (enunciado 053-F, principio de integracao
  // controlada/aditiva).
  const usarResolucaoContextual = config.usarResolucaoContextual === true;
  const autenticar = autenticarComTokens(tokensValidos);

  function traduzirEntrada(corpoBruto) {
    const bruto = corpoBruto && typeof corpoBruto === 'object' ? corpoBruto : {};
    return { ...bruto, channel: bruto.channel || CANAL };
  }

  function formatarSaida(corpo) {
    return JSON.parse(JSON.stringify(corpo));
  }

  async function processarAcaoDeSessao(corpoBruto, contextoRequisicao, acao) {
    const correlationIdPreliminar = `isa:channel:${randomUUID()}`;
    const identidade = resolverIdentidade({ identity: corpoBruto.identity ?? null, sender: corpoBruto.sender ?? null });
    const sessionId = corpoBruto.sessionId;
    if (!sessionId) {
      return { httpStatus: 400, corpo: respostaRecusadaNoCanal({ status: STATUS_SAIDA.ENTRADA_INVALIDA, correlationId: correlationIdPreliminar, motivo: 'sessionId obrigatorio para esta acao' }) };
    }
    // Ownership (secao 8 — session hijacking/identity mismatch/cross-user):
    // NUNCA revela se um sessionId de OUTRO dono existe — resposta
    // identica (generica) para "nao encontrada" e "pertence a outro dono".
    const sessao = await obterSessaoDoDono({ pb, sessionId, channel: CANAL, actorId: identidade.status === 'CONFIRMADO' ? identidade.id : null });
    if (!sessao || sessao.status !== ESTADOS_SESSAO.ATIVA) {
      const auditoria = registrarAuditoriaCanal({ channel: CANAL, correlationId: correlationIdPreliminar, evento: EVENTOS_AUDITORIA_CANAL.ENTRADA_INVALIDA, resultado: { motivo: 'sessao nao encontrada ou nao pertence ao chamador' } });
      return { httpStatus: 404, corpo: respostaRecusadaNoCanal({ status: STATUS_SAIDA.ENTRADA_INVALIDA, correlationId: correlationIdPreliminar, motivo: 'sessao nao encontrada', auditRefCanal: auditoria.auditId }) };
    }

    const sessaoFinal = acao === 'reset'
      ? await resetarSessao({ pb, sessao, motivo: 'reset solicitado pelo usuario (API)' })
      : await encerrarSessao({ pb, sessao, motivo: 'encerramento solicitado pelo usuario (API)' });

    const auditoria = registrarAuditoriaCanal({
      channel: CANAL, correlationId: correlationIdPreliminar,
      evento: acao === 'reset' ? EVENTOS_AUDITORIA_CANAL.SESSAO_RESETADA : EVENTOS_AUDITORIA_CANAL.SESSAO_ENCERRADA,
      sessionId: sessao.sessionId, resultado: { novoSessionId: acao === 'reset' ? sessaoFinal.sessionId : null },
    });
    return { httpStatus: 200, corpo: formatarSaida(respostaSessaoSomente({ tipoAcao: acao, sessao: sessaoFinal, correlationId: correlationIdPreliminar, auditId: auditoria.auditId })) };
  }

  /**
   * Ponto de entrada principal. Nunca lanca por falha de negocio/canal —
   * mesma disciplina de `apiChannelAdapter.js::processarRequisicao`.
   */
  async function processarMensagem(corpoBruto = {}, contextoRequisicao = {}) {
    const correlationIdPreliminar = (corpoBruto && corpoBruto.correlationId) || `isa:channel:${randomUUID()}`;

    // 1) AUTENTICACAO.
    const auth = autenticar(contextoRequisicao);
    if (!auth.autenticado) {
      const auditoria = registrarAuditoriaCanal({ channel: CANAL, correlationId: correlationIdPreliminar, evento: EVENTOS_AUDITORIA_CANAL.AUTENTICACAO_NEGADA, resultado: null, erro: { motivo: auth.motivo } });
      return { httpStatus: 401, corpo: respostaRecusadaNoCanal({ status: STATUS_SAIDA.NAO_AUTENTICADO, correlationId: correlationIdPreliminar, motivo: 'requisicao nao autenticada', auditRefCanal: auditoria.auditId }) };
    }

    // 2) RATE LIMIT.
    if (!(await rateLimiter.permitir(auth.tokenUsado))) {
      const auditoria = registrarAuditoriaCanal({ channel: CANAL, correlationId: correlationIdPreliminar, evento: EVENTOS_AUDITORIA_CANAL.LIMITE_EXCEDIDO, resultado: null });
      return { httpStatus: 429, corpo: respostaRecusadaNoCanal({ status: STATUS_SAIDA.LIMITE_EXCEDIDO, correlationId: correlationIdPreliminar, motivo: 'limite de requisicoes excedido', auditRefCanal: auditoria.auditId }) };
    }

    // 2.5) ACAO DE SESSAO (reset/end) — enunciado secao 7. Nao exige
    // `message` (nem passa pelo contrato de canal, que exige message OU
    // attachments).
    if (corpoBruto.action === 'reset' || corpoBruto.action === 'end') {
      return processarAcaoDeSessao(corpoBruto, contextoRequisicao, corpoBruto.action);
    }

    // 3) NORMALIZACAO/VALIDACAO (channelContract.js).
    let envelopeCanal;
    try {
      envelopeCanal = normalizarEntradaCanal(traduzirEntrada(corpoBruto));
    } catch (erro) {
      if (erro instanceof ChannelValidationError) {
        const auditoria = registrarAuditoriaCanal({ channel: CANAL, correlationId: correlationIdPreliminar, evento: EVENTOS_AUDITORIA_CANAL.ENTRADA_INVALIDA, resultado: null, erro: { nome: erro.name, mensagem: erro.message, camposFaltando: erro.camposFaltando } });
        return { httpStatus: 400, corpo: respostaRecusadaNoCanal({ status: STATUS_SAIDA.ENTRADA_INVALIDA, correlationId: correlationIdPreliminar, motivo: erro.message, auditRefCanal: auditoria.auditId }) };
      }
      throw erro;
    }

    // 4) IDEMPOTENCIA/REPLAY.
    const duplicata = verificarDuplicata(CANAL, envelopeCanal.channelMessageId);
    if (duplicata && duplicata.messageId !== envelopeCanal.messageId) {
      const auditoria = registrarAuditoriaCanal({ channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, messageId: envelopeCanal.messageId, correlationId: duplicata.correlationId, evento: EVENTOS_AUDITORIA_CANAL.DUPLICATA, resultado: null });
      return { httpStatus: 409, corpo: respostaRecusadaNoCanal({ status: STATUS_SAIDA.DUPLICADO, messageId: envelopeCanal.messageId, correlationId: duplicata.correlationId, motivo: 'channelMessageId ja processado anteriormente (replay detectado)', auditRefCanal: auditoria.auditId }) };
    }

    registrarAuditoriaCanal({
      channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, messageId: envelopeCanal.messageId,
      correlationId: envelopeCanal.correlationId, evento: EVENTOS_AUDITORIA_CANAL.RECEBIDO,
      identidadeStatus: envelopeCanal.identity ? 'informada' : 'ausente',
      mensagemMetadata: { tamanho: envelopeCanal.message.length, temAnexos: envelopeCanal.attachments.length > 0 },
    });

    // 5) SESSION (enunciado secao 1/2) — identidade resolvida a partir do
    // MESMO envelope que a ISA vai usar (nunca da alegacao do corpo bruto).
    const identidade = resolverIdentidade(envelopeCanal);
    const { sessao, novaSessao, motivoNovaSessao } = await resolverSessao({
      pb,
      sessionIdSolicitado: corpoBruto.sessionId || null,
      channel: CANAL,
      externalConversationId: corpoBruto.externalConversationId || null,
      actorId: identidade.status === 'CONFIRMADO' ? identidade.id : null,
      actorTipo: identidade.status === 'CONFIRMADO' ? identidade.tipo : null,
      actorStatus: identidade.status,
      ttlMs: ttlSessaoMs,
    });

    // 5.5) MEMORIA CONVERSACIONAL (Missao 053-F, opt-in via
    // `config.usarResolucaoContextual`) — carrega a memoria JA
    // PERSISTIDA (Missao 053-D.1, `isaConversationMemoryStore.js`) desta
    // MESMA sessao, nunca uma memoria paralela. Fail-safe por desenho
    // daquele Store: uma falha/corrupcao na leitura nunca impede a
    // solicitacao de prosseguir — `memoriaCarregada.memoria` cai para
    // memoria vazia (ver `isaConversationMemoryStore.js`), exatamente
    // como se a sessao nunca tivesse memoria alguma.
    let memoriaConversacionalCarregada = null;
    if (usarResolucaoContextual) {
      const memoriaCarregada = await carregarMemoriaConversacionalDaSessao(pb, sessao.sessionId);
      memoriaConversacionalCarregada = memoriaCarregada.memoria;
    }

    // 6) CONTEXT RETRIEVAL (secao 2/3) — pre-preenchimento de
    // argsPorAgente/entradaWorkflow a partir do contexto de sessao. Usa os
    // MESMOS classificadores lexicos puros que `isaCore.js` usaria como
    // valor SEGURO/PADRAO (`classificarEntidades`/`rotear`) — chamados
    // aqui SOMENTE para decidir o pre-preenchimento, nunca para substituir
    // o que `isaCore.js` computa de novo, de forma independente, por
    // conta propria (isaCore.js permanece a UNICA fonte de verdade do
    // roteamento real desta solicitacao).
    const envelopeIsaNormalizado = normalizarIngress(paraIsaIngress(envelopeCanal));
    const entidadesDetectadas = classificarEntidades(envelopeIsaNormalizado);
    const destinosAgentIds = rotear(envelopeIsaNormalizado).destinos.map((d) => d.agentId);
    // Missao 053-G.1 (Correcao da Precedencia e Contexto Unificado) —
    // `argsPorAgenteExplicito` passado aqui e SOMENTE o que o CHAMADOR
    // desta API forneceu de verdade no corpo da requisicao
    // (`corpoBruto.argsPorAgente`) — nunca contem nada derivado de
    // `sessao.context`. `resolverArgsComContexto` continua identico
    // (Mecanismo 1 NAO foi removido nem desativado, Secao 6 do
    // enunciado); o que muda e que o resultado e agora SEPARADO em dois
    // objetos abaixo, em vez de devolvido ja fundido a
    // `isaCore.js`.
    const argsPorAgenteExplicitoDoCorpo = corpoBruto.argsPorAgente || {};
    // Missao 053-G.3 (Correcao da Precedencia no WORKFLOW) — MESMO
    // principio ja aplicado acima para `argsPorAgente`/
    // `argsPorAgenteHistorico` (Missao 053-G.1): `entradaWorkflowExplicita`
    // passada aqui para `resolverArgsComContexto` e SOMENTE o que o
    // CHAMADOR desta API forneceu de verdade no corpo da requisicao
    // (`corpoBruto.entradaWorkflow`) — nunca contem nada derivado de
    // `sessao.context`. Ate esta subetapa, este era o risco residual
    // registrado no relatorio 053-G.1 ("o caminho WORKFLOW nao foi
    // corrigido nesta rodada") e confirmado como bug real pela auditoria
    // 053-G.2 (`docs/ai/MISSAO-053-G2-AUDITORIA-WORKFLOW.md`).
    const entradaWorkflowExplicitaDoCorpo = corpoBruto.entradaWorkflow || {};
    const {
      argsPorAgente: argsPorAgenteComHistorico,
      entradaWorkflow: entradaWorkflowComHistorico,
      referenciasUsadas,
    } = resolverArgsComContexto({
      destinosAgentIds,
      entidadesDetectadas,
      referencias: sessao.context,
      argsPorAgenteExplicito: argsPorAgenteExplicitoDoCorpo,
      entradaWorkflowExplicita: entradaWorkflowExplicitaDoCorpo,
    });
    // Missao 053-G.1 — separa o que `resolverArgsComContexto` preencheu a
    // PARTIR de `sessao.context` (nunca presente em
    // `argsPorAgenteExplicitoDoCorpo`) do que ja era explicito. So essa
    // parte historica segue para `opts.argsPorAgenteHistorico`
    // (Mecanismo 1, ultima prioridade em `isaEntityResolution.js`); o
    // resto de `argsPorAgente` que chega a `isaCore.js` (variavel
    // `argsPorAgente`, abaixo) volta a ser EXATAMENTE
    // `argsPorAgenteExplicitoDoCorpo` (contrato original da Missao 034,
    // nunca sobrescrito por nada). ATUALIZACAO (Missao 053-G.3): o
    // caminho WORKFLOW (`entradaWorkflow`, acima), que a Missao 053-G.1
    // deixara fundido de proposito (risco residual registrado naquele
    // relatorio, confirmado como bug real pela auditoria 053-G.2),
    // recebe agora a MESMA separacao — ver `entradaWorkflow`/
    // `entradaWorkflowHistorico` logo abaixo.
    const argsPorAgente = argsPorAgenteExplicitoDoCorpo;
    const argsPorAgenteHistorico = {};
    for (const agentId of Object.keys(argsPorAgenteComHistorico)) {
      if (!(agentId in argsPorAgenteExplicitoDoCorpo)) {
        argsPorAgenteHistorico[agentId] = argsPorAgenteComHistorico[agentId];
      }
    }
    // Missao 053-G.3 — MESMA separacao, agora tambem para
    // `entradaWorkflow` (unico ponto do enunciado 053-G.1 registrado como
    // risco residual e nao corrigido naquela subetapa). `entradaWorkflow`
    // que segue para `isaCore.js` volta a ser EXATAMENTE uma copia rasa
    // de `entradaWorkflowExplicitaDoCorpo` — nunca sobrescrita por nada
    // vindo de `sessao.context`; a parte preenchida a partir do historico
    // (nunca presente em `entradaWorkflowExplicitaDoCorpo`) segue
    // separada em `entradaWorkflowHistorico`, MESMO formato/MESMA
    // convencao de `argsPorAgenteHistorico` acima.
    const entradaWorkflow = { ...entradaWorkflowExplicitaDoCorpo };
    const entradaWorkflowHistorico = {};
    for (const nomeArg of Object.keys(entradaWorkflowComHistorico)) {
      if (!(nomeArg in entradaWorkflowExplicitaDoCorpo)) {
        entradaWorkflowHistorico[nomeArg] = entradaWorkflowComHistorico[nomeArg];
      }
    }
    // dataStr nunca e inferido de nenhuma referencia de SESSAO (nao e uma
    // entidade de negocio persistida entre turnos) — apenas para o caminho
    // WORKFLOW (secao 12, Cenario B). Ate a Missao 052-G, quando ausente,
    // este ponto colocava incondicionalmente "hoje" (em UTC "acidental",
    // via `new Date().toISOString()`), IGNORANDO por completo o texto da
    // mensagem — "amanha"/"ontem" nunca eram lidos aqui (ver relatorio
    // 052-F, secao 6, para o diagnostico original deste comportamento).
    //
    // Missao 052-G: substituído por uma resolucao DETERMINISTICA (sem
    // LLM/NLU) do texto CRU da mensagem (`envelopeCanal.message`) —
    // reconhece data absoluta (DD/MM/AAAA, AAAA-MM-DD) e as expressoes
    // "hoje"/"amanha"/"ontem"; quando nenhuma das duas e encontrada,
    // mantem o MESMO fallback explicito para "hoje" que ja existia (agora
    // calculado no timezone operacional correto — America/Sao_Paulo — e
    // nao mais em UTC acidental; ver isaRelativeDateResolver.js para a
    // decisao de timezone documentada). Isto so roda quando `dataStr` nao
    // foi fornecido explicitamente (Caso A do enunciado 052-G continua
    // preservado: valor ja fornecido nunca e substituido).
    if (entradaWorkflow.dataStr === undefined) {
      entradaWorkflow.dataStr = resolverDataStrDaMensagem(envelopeCanal.message).dataStr;
    }

    // 7) ISA (NLU -> STRUCTURED REQUEST -> VALIDATOR -> ISA -> DECISION
    // ENGINE -> TOOL/WORKFLOW), pipeline INALTERADO desde a Missao 011.
    const resultadoIsa = await processarSolicitacao(paraIsaIngress(envelopeCanal), {
      ...isaOpts,
      argsPorAgente,
      // Missao 053-G.1 — NOVO campo, sempre passado (independe de
      // `usarResolucaoContextual`): o Mecanismo 1 continua funcionando
      // para TODO trafego, com ou sem a governanca de contexto 053-D/E/
      // F/G ligada; ausente/`{}` (nenhuma referencia em `sessao.context`
      // aplicavel a esta mensagem) preserva o comportamento anterior a
      // esta subetapa byte-a-byte.
      argsPorAgenteHistorico,
      entradaWorkflow,
      // Missao 053-G.3 — NOVO campo, mesmo principio de
      // `argsPorAgenteHistorico`, acima: sempre passado, ausente/`{}`
      // (nenhuma referencia em `sessao.context` aplicavel a esta
      // mensagem) preserva o comportamento anterior a esta subetapa
      // byte-a-byte.
      entradaWorkflowHistorico,
      // Missao 053-F — SOMENTE quando o interruptor esta ligado (ver
      // acima); ausentes, `isaCore.js` se comporta exatamente como antes
      // desta missao (ETAPAS 5.4b/5.4c nunca rodam, ver seu cabecalho).
      ...(usarResolucaoContextual ? { sessao, memoriaConversacional: memoriaConversacionalCarregada } : {}),
    });

    // 8) SESSION UPDATE (secao "arquitetura") — extrai SOMENTE referencias
    // opacas ja autorizadas (`isaConversationContext.js`), nunca conteudo.
    const novasReferencias = extrairReferencias(resultadoIsa.resultadosInvocacao || [], sessao.turnCount + 1);
    const novoContexto = mesclarReferencias(sessao.context, novasReferencias);
    const sessaoAtualizada = await registrarTurno({ pb, sessao, novoContexto });

    // 8.5) MEMORIA CONVERSACIONAL — PERSISTENCIA (Missao 053-F, mesmo
    // interruptor do passo 5.5 acima). Fecha o ciclo que a Missao
    // 053-D.1 deixou pronto: registra o resultado REAL desta solicitacao
    // (`resultadoIsa.structuredUnderstanding`, ja calculado pela ISA —
    // nunca reinterpretado aqui) como um novo turno de
    // `isaConversationContext.js` (Missao 053-D), usando a MESMA lista de
    // referencias opacas ja extraida no passo 8 acima (`novasReferencias`
    // — nenhuma segunda extracao). Memoria registra FATOS produzidos pelo
    // pipeline desta solicitacao, nunca hipoteses nao confirmadas —
    // `criarRegistroTurno` so promove `resolvedId` quando o proprio
    // Structured Understanding ja o carrega (nunca o caso hoje, ver
    // cabecalho de `isaCore.js`, secao 053-F — nenhum novo comportamento
    // de persistencia alem do que ja existia). Falha de persistencia
    // (fail-closed por desenho de `isaConversationMemoryStore.js` — erro
    // de PROGRAMADOR, nunca de dado do usuario) nunca deve impedir a
    // resposta desta solicitacao de chegar ao canal — por isso um
    // `try/catch` aqui, nunca dentro do Store (que so protege contra
    // limites violados por um chamador que deveria ja ter truncado via
    // `registrarTurnoNaMemoria`).
    if (usarResolucaoContextual) {
      try {
        const novoRegistroTurno = criarRegistroTurno({
          turn: sessaoAtualizada.turnCount,
          structuredUnderstanding: resultadoIsa.structuredUnderstanding,
          references: novasReferencias,
        });
        const { turns, memoryTruncated, sizeBytes } = registrarTurnoNaMemoria(memoriaConversacionalCarregada, novoRegistroTurno);
        await persistirMemoriaConversacionalNaSessao(pb, sessaoAtualizada.sessionId, { turns, memoryTruncated, sizeBytes });
      } catch (erroMemoria) {
        registrarAuditoriaCanal({
          channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, messageId: envelopeCanal.messageId,
          correlationId: resultadoIsa.correlationId, evento: EVENTOS_AUDITORIA_CANAL.PROCESSADO_ISA,
          resultado: { estado: 'MEMORIA_CONVERSACIONAL_NAO_PERSISTIDA' },
          erro: { nome: erroMemoria.name, mensagem: erroMemoria.message },
        });
      }
    }

    // 9) AUDIT (canal + ISA, ja feita dentro de processarSolicitacao).
    registrarAuditoriaCanal({
      channel: CANAL, channelMessageId: envelopeCanal.channelMessageId, messageId: envelopeCanal.messageId,
      correlationId: resultadoIsa.correlationId, evento: EVENTOS_AUDITORIA_CANAL.PROCESSADO_ISA,
      resultado: { estado: resultadoIsa.estado }, auditRefIsa: resultadoIsa.auditId,
      sessionId: sessaoAtualizada.sessionId, turn: sessaoAtualizada.turnCount, referenciasContextoUsadas: referenciasUsadas.length,
    });

    // 10) RESPONSE (secao 6/10) — reusa `consolidarRespostaCanal`
    // (Missao 012, nunca reimplementado) e acrescenta sessionId/turn.
    const respostaCanal = consolidarRespostaCanal({ envelopeCanal, resultadoIsa });
    // Missao 036 (Response Delivery Integrity): ate esta missao, so
    // `response` (aninhado) chegava ao corpo HTTP final — os baldes de
    // NIVEL SUPERIOR que `consolidarRespostaCanal` ja calculava
    // (`naoEncontrados`/`negados`/`errors`/`ambiguidades`, todos JA
    // seguros — nunca `dados` bruto, ver `channelResponse.js`) eram
    // descartados aqui, nunca chegando ao consumidor real do canal. Esta
    // e a segunda metade do mesmo gap diagnosticado no piloto real: a
    // frase de negocio (`mensagemNegocio`) so alcancava o usuario se
    // estivesse tanto preservada pelo canal QUANTO encaminhada por este
    // corpo. `actions`/`approvals` (que carregam `dados` por desenho,
    // Missao 026) permanecem FORA do escopo desta correcao — expor
    // resultado de sucesso e uma decisao separada, nao pedida aqui.
    const corpoFinal = {
      messageId: respostaCanal.messageId,
      sessionId: sessaoAtualizada.sessionId,
      correlationId: respostaCanal.correlationId,
      response: respostaCanal.response,
      status: respostaCanal.status,
      auditRef: respostaCanal.auditRef,
      turn: sessaoAtualizada.turnCount,
      novaSessao,
      motivoNovaSessao,
      naoEncontrados: respostaCanal.naoEncontrados,
      negados: respostaCanal.negados,
      errors: respostaCanal.errors,
      ambiguidades: respostaCanal.ambiguidades,
    };
    return { httpStatus: 200, corpo: formatarSaida(corpoFinal) };
  }

  const adapter = criarAdapter(
    { canal: CANAL, autenticar, traduzirEntrada, formatarSaida, processarRequisicao: processarMensagem },
    { canaisSuportados: CANAIS_SUPORTADOS }
  );

  return Object.freeze({ ...adapter, processarMensagem, _rateLimiterReset: rateLimiter._reset });
}

/**
 * Servidor HTTP fino — mesmo padrao de `apiChannelAdapter.js::iniciarServidorApi`,
 * rota `/api/isa/message` (enunciado secao 10). Nao iniciado
 * automaticamente por nenhum bootstrap de producao (mesma decisao da
 * Missao 012) — quem inicia e sempre um composition root explicito
 * (`pilotBootstrap.mjs`/Missao 032; `isaRealApiBootstrap.mjs`/Missao 033).
 *
 * Missao 033 (ISA Real Pilot / API Bootstrap), aditivo e retrocompativel:
 *   - `host` (novo, opcional, default `'127.0.0.1'`) — ANTES desta missao
 *     `server.listen(port, cb)` sem `host` explicito escuta em TODAS as
 *     interfaces (0.0.0.0), o que violaria a regra "nao abrir acesso
 *     publico" de qualquer piloto real. Nenhum teste/chamador existente
 *     passava `host` (grep confirmado, nenhum teste exercita esta funcao
 *     diretamente) — o novo default so pode RESTRINGIR exposicao de rede
 *     em relacao ao comportamento anterior, nunca abrir mais.
 *   - `healthCheck` (novo, opcional, `async () => objeto`) — se fornecido,
 *     `GET /health` chama essa funcao e devolve o resultado (200) ou 503
 *     se ela lancar. Sem `healthCheck`, `GET /health` responde
 *     `{status:'ok'}` fixo (200) — nunca dado de negocio, nunca secret,
 *     por construcao (o bootstrap decide o conteudo, nunca este arquivo).
 *     Rota nova, apenas GET — a rota POST /api/isa/message e seu
 *     comportamento continuam byte-a-byte inalterados.
 *
 * ISA-055, Frente T (Canal HTTP) — ACHADO REAL: `req.on('data', chunk =>
 * corpoBruto += chunk)` acumulava o corpo da requisicao em memoria SEM
 * NENHUM limite de tamanho, e SEM NENHUM timeout de requisicao — ANTES de
 * qualquer autenticacao/rate-limit (que so rodam depois do corpo inteiro
 * ja lido e parseado). Um unico cliente (autenticado ou nao — a
 * autenticacao roda DEPOIS) podia enviar um corpo arbitrariamente grande
 * (ou nunca terminar de envia-lo, "slowloris") e esgotar memoria/conexoes
 * do processo com uma UNICA requisicao — o mesmo gap existia, duplicado,
 * em `apiChannelAdapter.js::iniciarServidorApi` (Missao 012), tambem
 * corrigido nesta frente. Corrigido de forma aditiva/opcional:
 *   - `maxBodyBytes` (novo, opcional, default 262144 = 256 KiB —
 *     generoso para uma mensagem conversacional + argsPorAgente/context,
 *     que sao sempre texto/JSON pequeno, nunca binario) — um
 *     `Content-Length` declarado acima do limite e rejeitado (413) SEM
 *     ler nenhum byte do corpo; excedido durante o streaming (chunked, ou
 *     um `Content-Length` mentiroso), a conexao e destruida e a
 *     requisicao respondida 413 imediatamente, nunca processada.
 *   - `requestTimeoutMs` (novo, opcional, default 15000) — protege contra
 *     um cliente que nunca termina de enviar o corpo (slowloris real);
 *     ao expirar, a requisicao e destruida e respondida 408 (se a
 *     resposta ainda nao foi enviada).
 * Nenhum chamador existente passava esses parametros (grep confirmado) —
 * o novo default so pode RESTRINGIR exposicao/uso de recursos em relacao
 * ao comportamento anterior (sem limite nenhum), nunca abrir mais, mesma
 * disciplina de `host`/`healthCheck` acima.
 */
export function iniciarServidorApiConversacional(adapter, {
  port, host = '127.0.0.1', healthCheck, maxBodyBytes = 262144, requestTimeoutMs = 15000,
} = {}) {
  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      (healthCheck ? Promise.resolve().then(healthCheck) : Promise.resolve({ status: 'ok' }))
        .then((corpo) => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(corpo));
        })
        .catch((erro) => {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: 'indisponivel', motivo: erro.message }));
        });
      return;
    }
    if (req.method !== 'POST' || req.url !== '/api/isa/message') {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ erro: 'rota nao encontrada' }));
      return;
    }

    // ISA-055, Frente T — rejeita cedo (antes de ler qualquer byte) um
    // Content-Length declarado acima do limite. Um Content-Length ausente
    // ou mentiroso (menor que o corpo real) ainda cai na checagem
    // incremental abaixo, que e a defesa real.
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
      if (respondido) return; // ja abortado (limite/timeout) — ignora chunks residuais.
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
      if (respondido) return; // ja tratado (413/408) por um handler acima.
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
        const { httpStatus, corpo } = await adapter.processarMensagem(payload, { authorization: req.headers['authorization'] });
        res.writeHead(httpStatus, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(corpo));
      } catch (erro) {
        // Missao ISA-054 (Frente J — Error Handling). ACHADO REAL (leitura
        // de codigo): antes desta correcao, uma excecao GENUINAMENTE
        // inesperada (bug interno, nunca um fail-closed de negocio -- esses
        // sempre retornam um envelope `{httpStatus, corpo}` normal, nunca
        // lancam ate aqui) resultava neste catch devolvendo so
        // `{erro:'erro interno'}`, sem `correlationId` nenhum -- mesmo
        // quando o CHAMADOR ja tinha enviado um `correlationId` explicito
        // no payload (como todo canal real/piloto real faz). Isso tornava
        // impossivel correlacionar esse erro com qualquer trace/auditoria
        // depois. Correcao MINIMA e ADITIVA, sem alterar nenhum
        // comportamento de sucesso/fail-closed existente (nenhum teste
        // hoje exercita este catch -- e o unico caminho tocado): melhor
        // esforco para nunca perder um correlationId que o proprio
        // chamador ja forneceu, e nomear a falha de forma estruturada
        // (`failureCode`/`failureReason`/`stage`), vocabulario pedido pela
        // Frente J. NAO tenta unificar isso com o vocabulario de erro de
        // transporte/dominio (`erro.nome`/`dados.motivo`) usado alhures no
        // pipeline -- isso exigiria reconciliar dois formatos hoje
        // incompativeis, uma decisao arquitetural fora do escopo desta
        // correcao pontual (documentado no relatorio final da ISA-054).
        const correlationIdFallback = (payload && typeof payload === 'object' && payload.correlationId) || null;
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          erro: 'erro interno',
          correlationId: correlationIdFallback,
          failureCode: erro && erro.name ? erro.name : 'ERRO_INTERNO_NAO_TRATADO',
          failureReason: erro && erro.message ? erro.message : 'excecao sem mensagem',
          stage: 'HTTP_HANDLER_UNCAUGHT',
        }));
      }
    });
  });
  server.listen(port, host, () => console.log(`[isa-api-conversacional] POST http://${host}:${port}/api/isa/message`));
  return server;
}
