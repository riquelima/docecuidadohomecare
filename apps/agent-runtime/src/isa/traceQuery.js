// traceQuery.js — Missao 031 (Observability + Distributed Trace Foundation,
// RT-003: "Observabilidade fragmentada, sem API de consulta agregada").
//
// PRINCIPIO (enunciado, cabecalho da missao): "Observabilidade nao executa
// negocio. Observabilidade observa." Este modulo e 100% LEITURA — nunca
// escreve em nenhuma collection, nunca autoriza, nunca altera workflow,
// nunca altera autonomia. So compoe, em memoria, o que os sinks das
// Missoes 011/021/030 ja escreveram em `agent_audit`/`workflow_steps`/
// `workflow_execution` — ZERO collection nova, ZERO evento duplicado
// (enunciado secao 4: "nao criar banco paralelo").
//
// SEGURANCA/PERMISSOES (enunciado secao 10): as tres collections que este
// modulo le tem `listRule`/`viewRule` IDENTICOS — `@request.auth.is_agente_isa
// = true` (migrations 234/235/236) — ja aplicados pelo PROPRIO PocketBase.
// Este modulo nunca aceita um `actorId`/token para "decidir" autorizacao
// por conta propria (isso duplicaria — e poderia divergir de — a regra ja
// aplicada no servidor); ele so aceita um `pb` ja autenticado, reusando a
// MESMA conta tecnica `agente:isa` de least-privilege que todo o resto da
// fundacao ja usa (nenhuma conta nova criada por esta missao). Quem chama
// este modulo com um `pb` autenticado como qualquer outra coisa recebe
// exatamente os erros de permissao que o PocketBase ja devolveria hoje —
// nenhum bypass e possivel aqui.
//
// MULTI-NIVEL DE correlationId (achado da fase DISCOVER desta missao,
// CONFIRMADO por leitura direta de `isaCore.js`/`channel/apiChannelAdapter.js`/
// `policyLayer.js`/`isaWorkflowAudit.js`):
//   - CHANNEL e ISA compartilham o MESMO correlationId (gerado uma vez em
//     `apiChannelAdapter.js`/`isaIngress.js` e propagado sem substituicao).
//   - Missao 031 corrigiu `isaCore.js` para propagar esse MESMO
//     correlationId tambem para o Workflow Engine (`isaCore.js`, ver
//     comentario "RT-003, secao 3" no call site de `executarWorkflow`) —
//     logo a linha `agent_audit` de RESUMO do workflow (`source:
//     'WORKFLOW_SUMMARY'`) TAMBEM compartilha esse correlationId.
//   - Cada STEP de workflow, e cada sub-invocacao de agente de dominio via
//     `policyLayer.js::autorizarExecucaoAutomatica`, gera o SEU PROPRIO
//     correlationId (`corr:workflow:...`/`corr:<agentId>:...`) — design
//     DELIBERADO desde as Missoes 011/020/021 (nao um bug: um workflow tem
//     N steps, cada um e uma chamada de autorizacao independente). Por
//     isso a reconstrucao de STEPS nunca usa `correlation_id` como chave —
//     usa `workflow_id` (extraido do proprio resumo ISA/workflow), que e
//     compartilhado por TODOS os steps de uma mesma execucao.
//
// ORDERING (enunciado secao 6): a ordem correta de reconstrucao NUNCA e
// "ordenar todas as linhas por `occurred_at`" — a linha de resumo ISA
// (`source: 'ISA'`) e sempre escrita DEPOIS de todo o processamento
// (NLU + decisao + workflow), entao seu `occurred_at` e sempre o MAIOR de
// toda a solicitacao, mesmo carregando campos (`nluEstado`, `decisao`,
// `resultado`) que logicamente aconteceram ANTES do workflow. Este modulo
// ordena por um `STAGE_ORDER` FIXO, baseado na ORDEM DE CODIGO CONFIRMADA
// de `isaCore.js` (NLU -> decisao -> execucao -> auditoria), nunca so por
// timestamp — exatamente o que o enunciado pede. As subfases
// NLU/DECISION/RESULT dentro da MESMA linha ISA sao expostas separadamente
// em `fasesLogicas`, mas rotuladas como ORDEM INFERIDA (do codigo), nunca
// CONFIRMADA por timestamps individuais — nenhum campo de timestamp
// separado existe hoje para elas (PD-55, docs/ai/CONVERSATIONAL-OBSERVABILITY.md).
import { COLLECTION_AGENT_AUDIT } from './agentAuditStore.js';
import { COLLECTION_WORKFLOW_STEPS } from './workflowStepsStore.js';
import { COLLECTION_WORKFLOW_EXECUTION } from './workflowExecutionStore.js';

// Eventos de canal que terminam a solicitacao ANTES de qualquer
// processamento ISA (enunciado secao 9 do Mission 012/enunciado secao 9
// desta missao — "policy deny"/"permission deny"/erro de transporte no
// proprio canal). Mesma lista de `channelAudit.js::EVENTOS_AUDITORIA_CANAL`
// (nao importada por nome para nao acoplar este modulo LEITURA a um
// modulo de ESCRITA — a lista e replicada aqui como STRINGS, o mesmo
// padrao ja usado por `isaResultModel.js` para as constantes de
// `isaOrchestration.js`).
const EVENTOS_CANAL_NEGACAO = Object.freeze([
  'ENTRADA_INVALIDA', 'AUTENTICACAO_NEGADA', 'LIMITE_EXCEDIDO', 'DUPLICATA', 'AUTORIZACAO_NEGADA',
]);
const EVENTOS_CANAL_REQUEST = Object.freeze(['RECEBIDO', 'STATUS_RECEBIDO']);
const EVENTOS_CANAL_RESPONSE = Object.freeze(['PROCESSADO_ISA', 'OUTBOUND_ENVIADO', 'OUTBOUND_FALHA']);
const EVENTOS_CANAL_HANDOFF = Object.freeze(['ESCALONAMENTO_HUMANO']);

// STAGE_ORDER — ver cabecalho ("ORDERING"). Rank MENOR executa/ocorre
// PRIMEIRO na jornada SESSION -> REQUEST -> ISA -> NLU -> ROUTING ->
// DECISION -> WORKFLOW -> STEP -> AGENT -> TOOL -> RESULT ->
// BUSINESS_OUTCOME -> RESPONSE -> HANDOFF/ERROR (enunciado, OBJETIVO
// OPERACIONAL).
const STAGE_RANK = Object.freeze({
  REQUEST: 0,
  REQUEST_NEGADO: 1,
  ISA: 2, // engloba NLU/ROUTING/DECISION/RESULT (mesma linha, ver `fasesLogicas`)
  WORKFLOW: 3,
  STEP: 4,
  RESPONSE: 5,
  HANDOFF: 6,
  SESSAO: 7,
});

function escaparAspas(valor) {
  return String(valor).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

async function listarComFiltro(pb, colecao, filtro, { sort } = {}) {
  try {
    return await pb.collection(colecao).getFullList({ filter: filtro, sort: sort || 'occurred_at' });
  } catch (erro) {
    // Fail-closed na LEITURA e diferente de fail-closed na ESCRITA: aqui
    // preferimos um trace PARCIAL (com a pendencia explicita) a lancar e
    // impedir a investigacao de incidente inteira por causa de UMA
    // collection indisponivel (enunciado secao 11 — "sem precisar abrir
    // manualmente dezenas de logs desconectados" so funciona se uma falha
    // parcial nao derrubar a consulta inteira).
    return { _erro: erro?.message || 'falha desconhecida na consulta', _colecao: colecao };
  }
}

function ehListaValida(resultado) {
  return Array.isArray(resultado);
}

// Lista de nomes de campo NUNCA permitidos na saida deste modulo, mesmo
// que apareçam (por engano, no futuro) dentro de `metadata`/
// `result_metadata` — defesa em profundidade (enunciado secao 10). O
// controle PRINCIPAL continua sendo a disciplina de escrita ja aplicada
// em `isaAudit.js`/`channelAudit.js`/`isaWorkflowAudit.js` (nunca gravam
// texto bruto/secrets ali) — isto e so uma rede de seguranca adicional na
// fronteira de LEITURA.
const CAMPOS_NUNCA_EXPOSTOS = Object.freeze([
  'mensagem', 'message', 'texto', 'text', 'token', 'senha', 'password', 'apikey', 'api_key', 'secret', 'credential', 'credencial',
]);

function minimizar(valor) {
  if (Array.isArray(valor)) return valor.map(minimizar);
  if (valor && typeof valor === 'object') {
    const saida = {};
    for (const [chave, v] of Object.entries(valor)) {
      if (CAMPOS_NUNCA_EXPOSTOS.includes(chave.toLowerCase())) continue;
      saida[chave] = minimizar(v);
    }
    return saida;
  }
  return valor;
}

function projetarLinhaAgentAudit(linha) {
  return Object.freeze({
    auditId: linha.id,
    source: linha.source,
    agentId: linha.agent_id ?? null,
    actorId: linha.actor_id ?? null,
    correlationId: linha.correlation_id,
    workflowId: linha.workflow_id ?? null,
    stepId: linha.step_id ?? null,
    tool: linha.tool ?? null,
    channel: linha.channel ?? null,
    evento: linha.evento ?? null,
    status: linha.status ?? null,
    businessOutcome: linha.business_outcome ?? null,
    metadata: Object.freeze(minimizar(linha.metadata || {})),
    occurredAt: linha.occurred_at,
  });
}

/**
 * Deriva as fases logicas (NLU/ROUTING+DECISION/RESULT) de UMA linha
 * `agent_audit` de `source: 'ISA'`. Nunca inventa timestamp separado —
 * todas compartilham `occurredAt` da linha; a ORDEM entre elas e INFERIDA
 * da ordem de codigo conhecida de `isaCore.js` (NLU antes de decisao antes
 * de execucao antes de auditoria), nunca medida.
 */
function fasesLogicasDaLinhaIsa(linhaProjetada) {
  const m = linhaProjetada.metadata || {};
  return Object.freeze({
    nlu: Object.freeze({
      ordemInferida: true,
      estado: m.nluEstado ?? null,
      motivo: m.nluMotivo ?? null,
      provider: m.nluProvider ?? null,
      modelo: m.nluModelo ?? null,
      latenciaMs: m.nluLatenciaMs ?? null,
      tokensEntrada: m.nluTokensEntrada ?? null,
      tokensSaida: m.nluTokensSaida ?? null,
    }),
    roteamentoDecisao: Object.freeze({
      ordemInferida: true,
      route: m.route ?? null,
      decisao: m.decisao ?? null,
      toolSelecionada: m.toolSelecionada ?? null,
      workflowSelecionado: m.workflowSelecionado ?? null,
      candidatasAmbiguasCount: m.candidatasAmbiguasCount ?? null,
      entidadesDetectadasCount: m.entidadesDetectadasCount ?? null,
      operacoesDetectadasCount: m.operacoesDetectadasCount ?? null,
    }),
    resultado: Object.freeze({
      ordemInferida: true,
      transportStatus: m.transportStatus ?? null,
      executionStatus: m.executionStatus ?? null,
      domainStatus: m.domainStatus ?? null,
      businessOutcome: linhaProjetada.businessOutcome,
      agentsEnvolvidos: m.agentsEnvolvidos ?? null,
      toolsUsadas: m.toolsUsadas ?? null,
      // Missao ISA-055 (Frente N — Observabilidade) — `failureCode`/
      // `operation`/`motivo` por item de erros/pendencias/negados/
      // ambiguidades/naoEncontrados (isaAudit.js, campo aditivo
      // `falhasDetalhe`), agora consultavel aqui pela primeira vez.
      // `minimizar` (aplicado em `projetarLinhaAgentAudit` antes deste
      // ponto) ja removeu qualquer campo da denylist. `null` (nunca `[]`
      // inventado) quando a linha antecede esta frente.
      falhasDetalhe: m.falhasDetalhe ?? null,
    }),
    // Missao ISA-054 (Frente I) -- `resolucoesEntidade`/`semanticHypothesis`/
    // `hipoteseContextual` agora chegam ate `metadata` (isaAudit.js,
    // aditivo), entao esta fase deixa de ser sempre ausente. `minimizar`
    // (aplicado em `projetarLinhaAgentAudit` antes deste ponto) ja
    // removeu qualquer campo da denylist -- nenhum dado novo sanitizado
    // aqui, so projecao. Sempre `null` quando ausente, nunca inventado.
    resolucao: Object.freeze({
      ordemInferida: true,
      resolucoesEntidade: m.resolucoesEntidade ?? null,
      semanticHypothesis: m.semanticHypothesis ?? null,
      hipoteseContextual: m.hipoteseContextual ?? null,
    }),
  });
}

function projetarStep(linha) {
  const startedAtMs = linha.started_at ? new Date(linha.started_at).getTime() : null;
  const finishedAtMs = linha.finished_at ? new Date(linha.finished_at).getTime() : null;
  return Object.freeze({
    stepId: linha.step_id,
    agentId: linha.agent_id,
    tool: linha.tool ?? null,
    status: linha.status,
    businessOutcome: linha.business_outcome ?? null,
    correlationId: linha.correlation_id ?? null,
    resultMetadata: Object.freeze(minimizar(linha.result_metadata || null) || null),
    error: Object.freeze(minimizar(linha.error || null) || null),
    attemptCount: linha.attempt_count ?? null,
    // `startedAt` e INFERIDO (`finishedAt - duracaoMs`, ver
    // `workflowAuditPersistenceSink.js`, Missao 031) quando presente —
    // nunca medido diretamente. `null` quando a duracao nao era conhecida.
    startedAt: linha.started_at ?? null,
    startedAtInferido: linha.started_at != null,
    finishedAt: linha.finished_at ?? null,
    duracaoMs: startedAtMs != null && finishedAtMs != null ? finishedAtMs - startedAtMs : (linha.result_metadata?.duracaoMs ?? null),
  });
}

/**
 * Marca, para cada par de steps, se as janelas [startedAt, finishedAt]
 * se sobrepoem — unico sinal disponivel hoje para "possivelmente
 * paralelo" (enunciado secao 6/14), ja que `isaWorkflowEngine.js` nao
 * persiste a estrutura de "ondas" (Kahn's algorithm) do planejamento de
 * execucao. SEMPRE `false` para um step sem `startedAt` inferido — nunca
 * um palpite sem base.
 */
function marcarPossivelParalelismo(steps) {
  return steps.map((step, indice) => {
    if (!step.startedAt || !step.finishedAt) return { ...step, possivelmenteParaleloCom: Object.freeze([]) };
    const inicio = new Date(step.startedAt).getTime();
    const fim = new Date(step.finishedAt).getTime();
    const sobrepoe = [];
    steps.forEach((outro, outroIndice) => {
      if (outroIndice === indice || !outro.startedAt || !outro.finishedAt) return;
      const outroInicio = new Date(outro.startedAt).getTime();
      const outroFim = new Date(outro.finishedAt).getTime();
      if (inicio < outroFim && outroInicio < fim) sobrepoe.push(outro.stepId);
    });
    return { ...step, possivelmenteParaleloCom: Object.freeze(sobrepoe) };
  });
}

/**
 * `obterTraceCompleto` — requisito PRINCIPAL da missao (enunciado secao
 * 5/20): dado um correlationId, reconstroi a jornada completa quando
 * houver dados disponiveis. Nunca lanca por dado ausente — retorna
 * `estado: 'NAO_ENCONTRADO'` quando nao ha NENHUMA linha para o
 * correlationId informado, `'PARCIAL'` quando algo foi encontrado mas uma
 * sub-consulta falhou ou uma fase esperada nao apareceu, `'COMPLETO'`
 * quando request+ISA+response (e workflow/steps, quando aplicavel) foram
 * todos encontrados.
 *
 * @param {object} pb - cliente PocketBase JA AUTENTICADO como `agente:isa`
 *   (ou equivalente autorizado pelas `listRule`/`viewRule` das collections
 *   `agent_audit`/`workflow_steps`/`workflow_execution`). Nunca aceita
 *   credencial nem bypass de autorizacao — ver cabecalho (SEGURANCA).
 * @param {string} correlationId
 */
export async function obterTraceCompleto(pb, correlationId) {
  if (!pb || typeof pb.collection !== 'function') {
    throw new Error('traceQuery.obterTraceCompleto: pb invalido (esperado cliente PocketBase autenticado)');
  }
  if (!correlationId) {
    throw new Error('traceQuery.obterTraceCompleto: correlationId obrigatorio');
  }

  const pendencias = [];
  const linhasBrutas = await listarComFiltro(pb, COLLECTION_AGENT_AUDIT, `correlation_id = "${escaparAspas(correlationId)}"`);
  if (!ehListaValida(linhasBrutas)) {
    return Object.freeze({
      correlationId, estado: 'PARCIAL', pendencias: Object.freeze([`falha ao consultar ${COLLECTION_AGENT_AUDIT}: ${linhasBrutas._erro}`]),
      timeline: Object.freeze([]), request: null, isa: null, workflow: null, response: null, handoff: null, erros: Object.freeze([]), latencia: null,
    });
  }
  if (linhasBrutas.length === 0) {
    return Object.freeze({
      correlationId, estado: 'NAO_ENCONTRADO', pendencias: Object.freeze([]),
      timeline: Object.freeze([]), request: null, isa: null, workflow: null, response: null, handoff: null, erros: Object.freeze([]), latencia: null,
    });
  }

  const linhas = linhasBrutas.map(projetarLinhaAgentAudit);
  const linhasChannel = linhas.filter((l) => l.source === 'CHANNEL');
  const linhasIsa = linhas.filter((l) => l.source === 'ISA');
  const linhasWorkflowSummary = linhas.filter((l) => l.source === 'WORKFLOW_SUMMARY');

  const request = linhasChannel.find((l) => EVENTOS_CANAL_REQUEST.includes(l.evento)) || null;
  const requestNegado = linhasChannel.filter((l) => EVENTOS_CANAL_NEGACAO.includes(l.evento));
  const response = linhasChannel.filter((l) => EVENTOS_CANAL_RESPONSE.includes(l.evento));
  const handoff = linhasChannel.filter((l) => EVENTOS_CANAL_HANDOFF.includes(l.evento));

  // A linha ISA de resumo (quando existe) OU a linha WORKFLOW_SUMMARY
  // (apos a correcao de propagacao da Missao 031, ambas compartilham o
  // mesmo correlationId — mas so a ISA carrega `workflowId` no campo
  // dedicado quando o caminho foi DIRECT_TOOL vs WORKFLOW).
  const isaResumo = linhasIsa[linhasIsa.length - 1] || null;
  const workflowId = isaResumo?.workflowId || linhasWorkflowSummary[0]?.workflowId || null;

  let workflow = null;
  let steps = Object.freeze([]);
  if (workflowId) {
    const [execucaoBruta, stepsBrutos] = await Promise.all([
      listarComFiltro(pb, COLLECTION_WORKFLOW_EXECUTION, `workflow_id = "${escaparAspas(workflowId)}"`),
      listarComFiltro(pb, COLLECTION_WORKFLOW_STEPS, `workflow_id = "${escaparAspas(workflowId)}"`),
    ]);
    if (!ehListaValida(execucaoBruta)) pendencias.push(`falha ao consultar ${COLLECTION_WORKFLOW_EXECUTION}: ${execucaoBruta._erro}`);
    if (!ehListaValida(stepsBrutos)) pendencias.push(`falha ao consultar ${COLLECTION_WORKFLOW_STEPS}: ${stepsBrutos._erro}`);

    const execucao = ehListaValida(execucaoBruta) && execucaoBruta.length > 0 ? execucaoBruta[0] : null;
    steps = ehListaValida(stepsBrutos) ? Object.freeze(marcarPossivelParalelismo(stepsBrutos.map(projetarStep))) : Object.freeze([]);

    workflow = Object.freeze({
      workflowId,
      missionId: execucao?.mission_id ?? null,
      status: execucao?.status ?? linhasWorkflowSummary[0]?.status ?? null,
      businessOutcome: execucao?.business_outcome ?? linhasWorkflowSummary[0]?.businessOutcome ?? null,
      error: Object.freeze(minimizar(execucao?.error || null) || null),
      startedAt: execucao?.started_at ?? null,
      finishedAt: execucao?.finished_at ?? null,
      latenciaTotalMs: execucao?.started_at && execucao?.finished_at
        ? new Date(execucao.finished_at).getTime() - new Date(execucao.started_at).getTime()
        : null,
      steps,
    });
    if (!execucao) pendencias.push(`workflow_execution ausente para workflow_id='${workflowId}' (execucao pode ter ocorrido antes da Missao 030, ou store persistente nao configurado)`);
  }

  const isa = isaResumo ? Object.freeze({ ...isaResumo, fasesLogicas: fasesLogicasDaLinhaIsa(isaResumo) }) : null;
  if (!isaResumo) pendencias.push('nenhuma linha ISA (source=ISA) encontrada para este correlationId — trace limitado ao nivel de canal');

  // Timeline unificada — ordenada por STAGE_RANK (ver cabecalho), nunca
  // so por `occurredAt` (enunciado secao 6).
  const timeline = [];
  if (request) timeline.push({ estagio: 'REQUEST', rank: STAGE_RANK.REQUEST, occurredAt: request.occurredAt, dados: request });
  for (const l of requestNegado) timeline.push({ estagio: 'REQUEST_NEGADO', rank: STAGE_RANK.REQUEST_NEGADO, occurredAt: l.occurredAt, dados: l });
  if (isa) timeline.push({ estagio: 'ISA', rank: STAGE_RANK.ISA, occurredAt: isa.occurredAt, dados: isa });
  if (workflow) timeline.push({ estagio: 'WORKFLOW', rank: STAGE_RANK.WORKFLOW, occurredAt: workflow.startedAt || workflow.finishedAt, dados: workflow });
  for (const s of steps) timeline.push({ estagio: 'STEP', rank: STAGE_RANK.STEP, occurredAt: s.startedAt || s.finishedAt, dados: s });
  for (const l of response) timeline.push({ estagio: 'RESPONSE', rank: STAGE_RANK.RESPONSE, occurredAt: l.occurredAt, dados: l });
  for (const l of handoff) timeline.push({ estagio: 'HANDOFF', rank: STAGE_RANK.HANDOFF, occurredAt: l.occurredAt, dados: l });
  timeline.sort((a, b) => (a.rank - b.rank) || (new Date(a.occurredAt || 0).getTime() - new Date(b.occurredAt || 0).getTime()));

  // ERROR MODEL (enunciado secao 9) — correlaciona TODO erro encontrado em
  // qualquer estagio, com o estagio de origem explicito (§11, incident
  // investigation).
  const erros = [];
  for (const l of requestNegado) erros.push({ estagio: 'REQUEST_NEGADO', evento: l.evento, erro: l.metadata?.erro ?? null, occurredAt: l.occurredAt });
  if (isa && isa.erro) erros.push({ estagio: 'ISA', erro: isa.erro, transportStatus: isa.fasesLogicas.resultado.transportStatus, executionStatus: isa.fasesLogicas.resultado.executionStatus, domainStatus: isa.fasesLogicas.resultado.domainStatus, occurredAt: isa.occurredAt });
  if (workflow?.error) erros.push({ estagio: 'WORKFLOW', erro: workflow.error, occurredAt: workflow.finishedAt });
  for (const s of steps) if (s.error) erros.push({ estagio: 'STEP', stepId: s.stepId, agentId: s.agentId, tool: s.tool, erro: s.error, occurredAt: s.finishedAt });

  // LATENCY (enunciado secao 7) — "nao assumir precisao superior a
  // fornecida pelo runtime": cada numero abaixo vem de uma subtracao de
  // dois timestamps ja persistidos (ou de `duracaoMs` ja medido pelo
  // proprio agente), nunca de uma estimativa inventada aqui.
  const totalMs = request && response.length > 0
    ? new Date(response[response.length - 1].occurredAt).getTime() - new Date(request.occurredAt).getTime()
    : null;
  const latencia = Object.freeze({
    totalMs,
    nluMs: isa?.fasesLogicas?.nlu?.latenciaMs ?? null,
    workflowMs: workflow?.latenciaTotalMs ?? null,
    porStep: Object.freeze(steps.map((s) => ({ stepId: s.stepId, duracaoMs: s.duracaoMs }))),
  });

  let estado = 'PARCIAL';
  if (request && isa && (response.length > 0 || handoff.length > 0) && pendencias.length === 0) estado = 'COMPLETO';
  if (requestNegado.length > 0 && !isa) estado = 'COMPLETO'; // negado no proprio canal, ISA nunca foi alcancada — trace completo do que HOUVE.

  return Object.freeze({
    correlationId,
    estado,
    pendencias: Object.freeze(pendencias),
    request,
    isa,
    workflow,
    response: Object.freeze(response),
    handoff: Object.freeze(handoff),
    erros: Object.freeze(erros),
    latencia,
    timeline: Object.freeze(timeline),
  });
}

/** Consulta por workflowId — util quando o chamador ja conhece o workflow (ex.: recovery/dashboard futuro) sem passar pelo correlationId da ISA. */
export async function obterTraceDeWorkflow(pb, workflowId) {
  if (!workflowId) throw new Error('traceQuery.obterTraceDeWorkflow: workflowId obrigatorio');
  const execucaoBruta = await listarComFiltro(pb, COLLECTION_WORKFLOW_EXECUTION, `workflow_id = "${escaparAspas(workflowId)}"`);
  const execucao = ehListaValida(execucaoBruta) && execucaoBruta.length > 0 ? execucaoBruta[0] : null;
  if (!execucao) return null;
  return obterTraceCompleto(pb, execucao.correlation_id);
}

/**
 * Consulta por sessionId (enunciado secao 5). Uma sessao abrange MULTIPLOS
 * correlationId (um por turno, `channelAudit.js`/Missao 025) — este metodo
 * primeiro localiza todos os eventos de CANAL daquela sessao (filtro
 * server-side so por `source`/periodo, ja que `sessionId` vive dentro do
 * JSON `metadata` — nao ha coluna dedicada hoje, ver PENDENCIA no
 * cabecalho de `docs/ai/TRACE-QUERY.md`), extrai os correlationId
 * distintos na ordem do `turn` persistido, e reconstroi cada um via
 * `obterTraceCompleto`.
 */
export async function listarTracesPorSessionId(pb, sessionId, { desde, ate } = {}) {
  if (!sessionId) throw new Error('traceQuery.listarTracesPorSessionId: sessionId obrigatorio');
  let filtro = `source = "CHANNEL"`;
  if (desde) filtro += ` && occurred_at >= "${escaparAspas(desde)}"`;
  if (ate) filtro += ` && occurred_at <= "${escaparAspas(ate)}"`;
  const linhasBrutas = await listarComFiltro(pb, COLLECTION_AGENT_AUDIT, filtro);
  if (!ehListaValida(linhasBrutas)) return { estado: 'PARCIAL', pendencias: [`falha ao consultar ${COLLECTION_AGENT_AUDIT}: ${linhasBrutas._erro}`], traces: [] };

  const linhasDaSessao = linhasBrutas
    .map(projetarLinhaAgentAudit)
    .filter((l) => l.metadata?.sessionId === sessionId);

  const porCorrelationId = new Map(); // correlationId -> menor turn visto
  for (const l of linhasDaSessao) {
    const turnAtual = porCorrelationId.get(l.correlationId);
    const turnNovo = l.metadata?.turn ?? null;
    if (turnAtual === undefined || (turnNovo !== null && (turnAtual === null || turnNovo < turnAtual))) {
      porCorrelationId.set(l.correlationId, turnNovo);
    }
  }
  const correlationIdsOrdenados = Array.from(porCorrelationId.entries())
    .sort((a, b) => (a[1] ?? 0) - (b[1] ?? 0))
    .map(([correlationId]) => correlationId);

  const traces = await Promise.all(correlationIdsOrdenados.map((id) => obterTraceCompleto(pb, id)));
  return Object.freeze({ estado: 'OK', sessionId, traces: Object.freeze(traces) });
}

/** Consulta por agentId — cobre agentes de dominio em steps de workflow (agent_id em workflow_steps/agent_audit) e a propria ISA. */
export async function listarTracesPorAgentId(pb, agentId, { desde, ate } = {}) {
  if (!agentId) throw new Error('traceQuery.listarTracesPorAgentId: agentId obrigatorio');
  let filtro = `agent_id = "${escaparAspas(agentId)}"`;
  if (desde) filtro += ` && occurred_at >= "${escaparAspas(desde)}"`;
  if (ate) filtro += ` && occurred_at <= "${escaparAspas(ate)}"`;
  const linhasBrutas = await listarComFiltro(pb, COLLECTION_AGENT_AUDIT, filtro);
  if (!ehListaValida(linhasBrutas)) return { estado: 'PARCIAL', pendencias: [`falha ao consultar ${COLLECTION_AGENT_AUDIT}: ${linhasBrutas._erro}`], correlationIds: [] };
  const correlationIds = Array.from(new Set(linhasBrutas.map((l) => l.correlation_id)));
  return Object.freeze({ estado: 'OK', agentId, correlationIds: Object.freeze(correlationIds) });
}

/** Consulta por periodo (enunciado secao 5) — retorna os correlationId distintos observados na janela, nao os traces completos (o CHAMADOR decide quais expandir via `obterTraceCompleto`, evitando N reconstrucoes completas quando so um resumo/contagem e necessario). */
export async function listarCorrelationIdsPorPeriodo(pb, { desde, ate }) {
  if (!desde || !ate) throw new Error('traceQuery.listarCorrelationIdsPorPeriodo: desde/ate obrigatorios');
  const filtro = `occurred_at >= "${escaparAspas(desde)}" && occurred_at <= "${escaparAspas(ate)}"`;
  const linhasBrutas = await listarComFiltro(pb, COLLECTION_AGENT_AUDIT, filtro);
  if (!ehListaValida(linhasBrutas)) return { estado: 'PARCIAL', pendencias: [`falha ao consultar ${COLLECTION_AGENT_AUDIT}: ${linhasBrutas._erro}`], correlationIds: [] };
  return Object.freeze({ estado: 'OK', correlationIds: Object.freeze(Array.from(new Set(linhasBrutas.map((l) => l.correlation_id)))) });
}

/** Consulta por status (enunciado secao 5) — status de EXECUCAO (`status`) ou de NEGOCIO (`business_outcome`), nunca conflados (mesma separacao de `isaResultModel.js`, Missao 026). */
export async function listarCorrelationIdsPorStatus(pb, { status, businessOutcome, desde, ate } = {}) {
  if (!status && !businessOutcome) throw new Error('traceQuery.listarCorrelationIdsPorStatus: status ou businessOutcome obrigatorio');
  const partes = [];
  if (status) partes.push(`status = "${escaparAspas(status)}"`);
  if (businessOutcome) partes.push(`business_outcome = "${escaparAspas(businessOutcome)}"`);
  if (desde) partes.push(`occurred_at >= "${escaparAspas(desde)}"`);
  if (ate) partes.push(`occurred_at <= "${escaparAspas(ate)}"`);
  const filtro = partes.join(' && ');
  const linhasBrutas = await listarComFiltro(pb, COLLECTION_AGENT_AUDIT, filtro);
  if (!ehListaValida(linhasBrutas)) return { estado: 'PARCIAL', pendencias: [`falha ao consultar ${COLLECTION_AGENT_AUDIT}: ${linhasBrutas._erro}`], correlationIds: [] };
  return Object.freeze({ estado: 'OK', correlationIds: Object.freeze(Array.from(new Set(linhasBrutas.map((l) => l.correlation_id)))) });
}
