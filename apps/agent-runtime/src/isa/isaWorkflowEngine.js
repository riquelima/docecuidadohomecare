// isaWorkflowEngine.js — Missao 021 (Multi-Agent Workflow Foundation).
//
// O ÚNICO módulo desta fundação que efetivamente EXECUTA um workflow.
// Genérico por desenho (enunciado seção 18: "não copiar regras de
// negócio para a camada de workflow; workflow coordena, agent decide,
// tool executa, service/engine contém a regra") — este arquivo NUNCA
// menciona ICRM/ICON/IPAD/IESC/IOPS; toda combinação de agentes é DADO
// vindo de `isaWorkflowRegistry.js` (`ISA-WORKFLOW-ORCHESTRATION.md`,
// `WORKFLOW-ENGINEERING.md`).
//
// Cada step continua passando pela cadeia OBRIGATÓRIA e já existente
// (enunciado seção 5): AGENT -> IDENTITY -> NETWORK IDENTITY -> POLICY ->
// PERMISSION -> TOOL -> SERVICE/ENGINE -> AUDIT — via
// `agent-os-core::executarAcaoDeAgente`, a MESMA função que
// `isaOrchestration.js` já usa. Nenhum caminho de código aqui chama uma
// tool ou um Service diretamente; nenhum bypass é possível (mesma
// garantia arquitetural de `isaOrchestration.js`: a seleção/execução de
// step é sempre um passo ANTES da Policy Layer, nunca um substituto dela).
//
// REUSO DELIBERADO (enunciado seção 7/18: "avaliar o WorkflowEngine
// existente antes de criar mecanismo paralelo"):
//   - Idempotência: a chave `${workflowId}::${stepId}::${correlationId}`
//     (enunciado seção 7) é repassada como `idempotencyKey` para
//     `executarAcaoDeAgente`, que JÁ tem seu próprio cache de
//     idempotência (`salutisAgentAdapter.js`, Missão 006) — nenhum cache
//     paralelo é criado aqui.
//   - Classificação de erro permanente vs. transiente: usa o MESMO
//     critério já em produção no adapter (`PolicyDenyError`/
//     `PermissaoNegadaError` nunca são retryados) — nunca reimplementado,
//     só verificado pelo `erro.nome` que o adapter já devolve.
//   - Timeout: repassado por step (`opts.timeoutMs` de
//     `executarAcaoDeAgente`, já existente desde a Missão 006).
//   - Identidade: `isaOrchestration.js::construirArgsComIdentidade`
//     (exportada nesta missão) é REUTILIZADA, não duplicada.
// O que é genuinamente NOVO aqui é a orquestração MULTI-STEP em si — o
// grafo de dependência (`isaWorkflowGraph.js`), o log de tentativas POR
// STEP (o adapter só devolve a contagem final, não um log por tentativa —
// necessário para a auditoria da seção 8/10), e a propagação/validação de
// resultado entre steps (seção 4).
//
// Missao 026 (Response Integrity + Business Outcome Semantics, PD-57):
// `status` (COMPLETED/FAILED/PARTIAL/CANCELLED) permanece um conceito
// PURAMENTE DE EXECUCAO — "o step rodou ate o fim (ou foi bloqueado antes
// de rodar)?" — nunca alterado nesta missao (isso ja e testado e
// documentado explicitamente como INTENCIONAL em
// `isaWorkflowExamples.e2e.test.js`: "propostaStep.status === COMPLETED
// // sucesso de TRANSPORTE" mesmo quando `propostaStep.result.dados.ok`
// e `false`). O que faltava era um campo SEPARADO para o resultado de
// NEGOCIO — adicionado aqui como `businessOutcome` em CADA registro de
// step (folha, fan-out pai e cada filho) e no envelope do workflow como
// um todo, via `isaResultModel.js` (nenhuma logica de classificacao
// duplicada — a MESMA usada por `isaResponse.js` para o caminho
// DIRECT_TOOL). Campo PURAMENTE ADITIVO — nenhum campo existente muda de
// nome, tipo ou valor.
import { randomUUID } from 'node:crypto';
import { executarAcaoDeAgente, obterTool } from 'agent-os-core';
import { ESTADOS, WorkflowDefinitionError } from './isaWorkflowModel.js';
import { planejarExecucao } from './isaWorkflowGraph.js';
import { obterDefinicaoWorkflow } from './isaWorkflowRegistry.js';
import { registrarAuditoriaStep } from './isaWorkflowAudit.js';
import { construirArgsComIdentidade } from './isaOrchestration.js';
import { classificarNegocio, agregarBusinessOutcome, BUSINESS_OUTCOME } from './isaResultModel.js';

// Nomes de erro NUNCA retryados (enunciado seção 6: "negação de
// autorização não deve ser retryada"). Mesma lista de
// `salutisAgentAdapter.js::ehErroPermanente` (PolicyDenyError/
// PermissaoNegadaError), acrescida dos dois erros próprios desta camada
// de workflow (dado inválido propagado / dependência que falhou — tentar
// de novo com o MESMO dado inválido ou a MESMA dependência já falhada
// nunca muda o resultado).
const ERROS_PERMANENTES = Object.freeze(['PolicyDenyError', 'PermissaoNegadaError', 'EntradaInvalidaError', 'DependenciaFalhou', 'WorkflowNaoEncontrado']);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function agoraISO() {
  return new Date().toISOString();
}

// Missao ISA-055, Frente O (Auditoria — round-trip execucao->memoria->
// sink->trace). ACHADO REAL: quando um step de workflow tem TRANSPORTE
// OK (`resultado.ok === true`, `status` gravado como COMPLETED) mas o
// resultado de DOMINIO da propria tool falha (`resultado.dados.ok ===
// false`, ex.: ICON `CRITERIO_AUSENTE` — "contratoId obrigatorio"), o
// `businessOutcome` do step ja classifica isso corretamente como FAILED/
// DENIED/etc (`classificarNegocio`, `isaResultModel.js`) — mas o MOTIVO
// TEXTUAL daquela falha (`resultado.dados.motivo`) nunca era capturado
// em lugar algum do registro de auditoria: `error` (abaixo, em
// `executarInstanciaStep`) fica `null` porque a chamada nao lancou nem
// devolveu `erro` tecnico, e este objeto (`resultadoMetadataDe`) so
// registrava contadores (`ok`/`temDados`/`tentativas`/`duracaoMs`),
// nunca o texto em si. Resultado: `workflow_steps`/`agent_audit`
// (`source: WORKFLOW_STEP`) e `traceQuery.js::projetarStep.resultMetadata`
// perdiam a causa raiz de QUALQUER falha de dominio dentro de um
// workflow — reconstruir "por que este step de workflow falhou" a
// partir do trace persistido era impossivel para esse caso especifico
// (identico em espirito ao gap ja corrigido para o caminho DIRECT_TOOL
// nas Frentes M/N desta mesma missao). Campo NOVO, OPCIONAL/ADITIVO
// (default `null`): nunca expoe `dados` bruto, so a MESMA string de
// motivo ja tratada como segura em toda a fundacao (mesma convencao de
// `isaResultModel.js::extrairCamposSeguros`, que tambem cai para
// `dados.motivo` quando o nivel raiz nao tem nada). `resultMetadata`
// (workflow_steps.result_metadata) ja e uma coluna JSON de passagem —
// nenhuma mudanca de schema/store necessaria, o valor flui automaticamente
// ate `traceQuery.js` assim que aparece aqui.
function resultadoMetadataDe(resultado) {
  if (!resultado) return null;
  const motivoDominio = (resultado.dados && resultado.dados.ok === false && resultado.dados.motivo !== undefined && resultado.dados.motivo !== null)
    ? resultado.dados.motivo
    : null;
  return Object.freeze({
    ok: Boolean(resultado.ok),
    temDados: resultado.dados !== undefined && resultado.dados !== null,
    tentativas: resultado.tentativas ?? null,
    duracaoMs: resultado.duracaoMs ?? null,
    motivo: motivoDominio,
  });
}

/**
 * Classifica o desfecho de NEGOCIO (Missao 026) de um registro de step
 * "folha" ja construido (`{status, result, error}`) — nunca chamado para
 * um step de fan-out PAI (esse usa `agregarBusinessOutcome` sobre os
 * `businessOutcome` dos filhos, ja que o `result` sintetico do pai
 * `{ok, filhos}` nao carrega `dados` de dominio nenhum).
 */
function businessOutcomeDeFolha(registro) {
  if (registro.status === ESTADOS.CANCELLED) return BUSINESS_OUTCOME.PENDING;
  if (!registro.result) return BUSINESS_OUTCOME.FAILED; // nunca chegou a rodar, ou falhou no transporte/execucao
  return classificarNegocio(registro.result);
}

// --- Cancelamento cooperativo (enunciado seção 9) -------------------------
// Nunca aborta uma chamada em andamento (uma tool já iniciada sempre
// termina) — só impede que NOVAS ondas comecem depois de um pedido de
// cancelamento. Estado em memória, mesmo padrão de `agentRegistry.js`
// (kill switch) — `_resetParaTeste()` limpa.
const cancelamentos = new Set(); // workflowId -> pedido de cancelamento

export function cancelarWorkflow(workflowId) {
  cancelamentos.add(workflowId);
}

// Missao 030 (Operational State Foundation, RT-001/enunciado secao 7/8).
// Store OPT-IN e INJETAVEL para o ciclo de vida da execucao (nao dos
// steps individuais - isso continua sendo `isaWorkflowAudit.js`,
// inalterado). Default `null` preserva 100% do comportamento anterior
// (nenhum caminho novo executado quando nao configurado) - "nao alterar
// WorkflowEngine alem do necessario" (enunciado secao 19): as UNICAS 2
// insercoes no loop principal sao os hooks de inicio/fim abaixo, nunca
// uma mudanca na logica de execucao/dependencia/retry ja existente. Ver
// docs/ai/WORKFLOW-PERSISTENCE.md e docs/ai/RUNTIME-RECOVERY.md.
let storeExecucaoPersistente = null;

/** Injeta (ou remove, passando null) um store de ciclo-de-vida persistente. */
export function definirStoreExecucaoPersistente(store) {
  storeExecucaoPersistente = store;
}

function foiCancelado(workflowId) {
  return cancelamentos.has(workflowId);
}

/**
 * Gera o PLANO de execução (enunciado seção 11) sem executar nada — puro,
 * determinístico, auditável antes mesmo de qualquer chamada de agente.
 * Lança `WorkflowDefinitionError` se `missionId` não existir no catálogo
 * ou se a definição tiver um grafo inválido (embora `registrarWorkflow`
 * já valide isso no registro — revalidado aqui por segurança, é barato).
 */
export function planejarWorkflow(missionId) {
  const definicao = obterDefinicaoWorkflow(missionId);
  if (!definicao) {
    throw new WorkflowDefinitionError(`missionId '${missionId}' nao registrado em isaWorkflowRegistry`);
  }
  const { ordemExecucao } = planejarExecucao(definicao.steps);
  return Object.freeze({
    missionId,
    steps: Object.freeze(definicao.steps.map((s) => Object.freeze({ stepId: s.stepId, agentId: s.agentId, tool: s.tool, dependencies: Object.freeze([...(s.dependencies || [])]) }))),
    ordemExecucao,
  });
}

/**
 * Executa UM step "folha" (sem fan-out) contra `executarAcaoDeAgente`,
 * com retry visível (log de tentativas, enunciado seção 8) e a
 * classificação de erro permanente/transiente já descrita no cabeçalho.
 * Nunca lança — todo desfecho é um envelope `{status, result, error}`.
 */
async function executarChamadaComRetry({ agentId, tool, stepId, workflowId, correlationIdWorkflow, args, timeout, retryConfig, acaoBase, nivelAcao = 'LOW' }) {
  const maxTentativas = Math.max(1, retryConfig?.maxTentativas ?? 1);
  const retryDelayMs = retryConfig?.retryDelayMs ?? 200;
  const tentativasLog = [];
  let ultimoResultado = null;

  for (let attempt = 1; attempt <= maxTentativas; attempt++) {
    const execOpts = {
      agentId, tool, acao: acaoBase, nivelAcao, args,
      idempotencyKey: `${workflowId}::${stepId}::${correlationIdWorkflow}`,
      maxTentativas: 1, // o loop de retry e desta camada (log por tentativa) — adapter nunca re-tenta por baixo
    };
    if (timeout) execOpts.timeoutMs = timeout;

    // Missao ISA-055, Frente Q (Agent resilience — falhas parciais
    // controladas). Mesmo achado/racional de `isaOrchestration.js::
    // invocarAgentes` (ver comentario la): `executarAcaoDeAgente` pode
    // lançar (nao apenas retornar `{ok:false}`) se algo falhar ANTES do
    // seu try/catch interno (ex.: leitura do cache de idempotencia
    // PocketBase-backed indisponivel no instante exato desta tentativa).
    // Sem este try/catch, esse erro escaparia de
    // `executarChamadaComRetry` — e, quando esta chamada e um FILHO de
    // fan-out (`executarStepFanOut`, `Promise.all`), derrubaria TODOS os
    // demais filhos do mesmo fan-out (`Promise.all` rejeita inteiro no
    // primeiro erro nao capturado), perdendo resultados ja obtidos com
    // sucesso — exatamente o tipo de "falha parcial NAO controlada" que
    // esta frente existe para fechar. Convertido para o MESMO formato
    // `{ok:false, erro:{nome, mensagem}}` que o resto desta funcao ja
    // trata (permite inclusive retry, quando o erro nao for permanente).
    let resultado;
    try {
      resultado = await executarAcaoDeAgente(execOpts);
    } catch (erroInesperado) {
      resultado = { ok: false, dados: null, erro: { nome: erroInesperado?.name || 'Error', mensagem: erroInesperado?.message || String(erroInesperado) } };
    }
    ultimoResultado = resultado;
    tentativasLog.push(Object.freeze({
      attempt, status: resultado.ok ? 'OK' : 'ERRO', erro: resultado.erro || null, timestamp: agoraISO(),
    }));

    if (resultado.ok) break;
    const nomeErro = resultado.erro?.nome;
    if (ERROS_PERMANENTES.includes(nomeErro)) break; // enunciado secao 6 — nunca retry
    if (attempt < maxTentativas) await sleep(retryDelayMs * attempt);
  }

  return { resultado: ultimoResultado, tentativasLog: Object.freeze(tentativasLog) };
}

/**
 * Executa UMA instância de step (folha, incluindo cada filho de um
 * fan-out) — resolve identidade, chama `executarChamadaComRetry`, produz
 * o registro final (`status`, `result`, `error`, `businessOutcome`) +
 * escreve a auditoria. `args` já deve ter sido validado pelo chamador
 * (`buildInput`/`montarArgsItem`) — esta função nunca decide validade de
 * dado, só executa.
 */
async function executarInstanciaStep({ stepId, agentId, tool, args, timeout, retryConfig, identidade, workflowId, correlationIdWorkflow, actorId }) {
  const toolRegistrada = obterTool(agentId, tool);
  const argsFinais = construirArgsComIdentidade(toolRegistrada, args, identidade);

  // ISA-055, Frente S (Write Governance) — ACHADO REAL: esta funcao
  // hardcodava `nivelAcao:'LOW'` para TODO step de workflow, ignorando o
  // `nivelAcao` que a propria tool pode declarar via Tool Capability Model
  // (`toolRegistry.js`, Missao 045 Frente E — ex.: `icrmTools.js::
  // atualizarObservacoesLead` declara `nivelAcao:'LOW'` EXPLICITAMENTE,
  // apos um teste objetivo de risco documentado em ISA-RISK-MODEL.md).
  // `isaOrchestration.js::invocarAgentes` (caminho DIRECT_TOOL) ja respeita
  // esse metadado ("o valor declarado pela tool SEMPRE vence sobre o
  // literal do chamador") — este era o UNICO ponto de invocacao de tool que
  // ainda nao respeitava, deixando uma escrita futura invocada via WORKFLOW
  // (nenhuma hoje — todos os 3 workflows registrados so leem, confirmado
  // por leitura de `isaWorkflowExamples.js`) potencialmente rodar sempre
  // como LOW, mesmo que declarada HIGH/CRITICAL — bypassando por completo o
  // Policy/Approval Layer para esse caso. Mesma logica exata de
  // `isaOrchestration.js` (`nivelAcaoEfetivo`), aplicada aqui.
  const nivelAcaoEfetivo = toolRegistrada && toolRegistrada.nivelAcao ? toolRegistrada.nivelAcao : 'LOW';

  const { resultado, tentativasLog } = await executarChamadaComRetry({
    agentId, tool, stepId, workflowId, correlationIdWorkflow, args: argsFinais, timeout, retryConfig,
    acaoBase: `workflow_step_${stepId}`.toLowerCase(), nivelAcao: nivelAcaoEfetivo,
  });

  const status = resultado?.ok ? ESTADOS.COMPLETED : ESTADOS.FAILED;
  const registroBase = {
    stepId, agentId, tool, status,
    result: resultado?.ok ? resultado : null,
    error: resultado?.ok ? null : (resultado?.erro || { nome: 'Error', mensagem: 'falha desconhecida' }),
    tentativas: tentativasLog,
  };
  const registroFinal = Object.freeze({ ...registroBase, businessOutcome: businessOutcomeDeFolha(registroBase) });

  registrarAuditoriaStep({
    workflowId, stepId, agentId, tool,
    actorId: resultado?.actorId || actorId || null,
    correlationId: resultado?.correlationId || null,
    status,
    resultadoMetadata: resultadoMetadataDe(resultado),
    erro: registroFinal.error,
  });

  return registroFinal;
}

/**
 * Executa um step de FAN-OUT (enunciado seção 3/6 — "etapas independentes
 * podem executar em paralelo quando seguro"): a partir do resultado de
 * `fanOut.origem` (já uma dependência deste step), `selecionarItens`
 * decide QUANTOS filhos existem (dado real, nunca um número fixo
 * hardcoded) e `montarArgsItem` valida/monta o input de CADA filho
 * independentemente — a falha de um filho nunca interrompe os demais
 * (mesmo princípio de `isaOrchestration.js::invocarAgentes` para destinos
 * independentes, aqui aplicado a filhos de um mesmo step dinâmico).
 */
async function executarStepFanOut(stepDef, ctx) {
  const { stepId, agentId, tool, fanOut, timeout, retry } = stepDef;
  const resultadoOrigem = ctx.resultados[fanOut.origem];

  let itens;
  try {
    itens = fanOut.selecionarItens(resultadoOrigem, ctx) || [];
  } catch (erro) {
    return { stepId, status: ESTADOS.FAILED, result: null, error: { nome: 'EntradaInvalidaError', mensagem: erro.message }, filhos: Object.freeze([]), businessOutcome: BUSINESS_OUTCOME.FAILED };
  }

  if (itens.length === 0) {
    return { stepId, status: ESTADOS.COMPLETED, result: Object.freeze({ ok: true, filhos: [] }), error: null, filhos: Object.freeze([]), businessOutcome: BUSINESS_OUTCOME.SUCCESS };
  }

  const filhos = await Promise.all(itens.map(async (item, indice) => {
    const childStepId = `${stepId}#${indice}`;
    let montado;
    try {
      montado = fanOut.montarArgsItem(item, ctx);
    } catch (erro) {
      montado = { valido: false, motivo: erro.message };
    }
    if (!montado || montado.valido !== true) {
      const registroInvalidoBase = {
        stepId: childStepId, agentId, tool, status: ESTADOS.FAILED, result: null,
        error: { nome: 'EntradaInvalidaError', mensagem: montado?.motivo || 'input invalido para item de fan-out' },
        tentativas: Object.freeze([]),
      };
      const registroInvalido = Object.freeze({ ...registroInvalidoBase, businessOutcome: businessOutcomeDeFolha(registroInvalidoBase) });
      registrarAuditoriaStep({
        workflowId: ctx.workflowId, stepId: childStepId, agentId, tool, status: ESTADOS.FAILED,
        erro: registroInvalido.error, resultadoMetadata: null,
      });
      return registroInvalido;
    }
    return executarInstanciaStep({
      stepId: childStepId, agentId, tool, args: montado.args, timeout, retryConfig: retry,
      identidade: ctx.identidade, workflowId: ctx.workflowId, correlationIdWorkflow: ctx.correlationId, actorId: ctx.actorId,
    });
  }));

  const algumCompleto = filhos.some((f) => f.status === ESTADOS.COMPLETED);
  const algumFalhou = filhos.some((f) => f.status === ESTADOS.FAILED);
  const status = !algumFalhou ? ESTADOS.COMPLETED : (algumCompleto ? ESTADOS.PARTIAL : ESTADOS.FAILED);

  return {
    stepId, status,
    result: Object.freeze({ ok: status !== ESTADOS.FAILED, filhos: filhos.map((f) => f.result) }),
    error: status === ESTADOS.FAILED ? { nome: 'FanOutFalhouTotalmente', mensagem: 'nenhum item do fan-out foi concluido com sucesso' } : null,
    filhos: Object.freeze(filhos),
    // Missao 026 — o resultado sintetico `{ok, filhos}` acima NAO carrega
    // `dados` de dominio (nao ha o que `classificarNegocio` classificar
    // nele); o desfecho de negocio do PAI e a AGREGACAO do desfecho de
    // cada filho (enunciado secao 4 — "falha parcial" preservada).
    businessOutcome: agregarBusinessOutcome(filhos.map((f) => f.businessOutcome)),
  };
}

function calcularStatusWorkflow(steps) {
  const statuses = steps.map((s) => s.status);
  if (statuses.every((s) => s === ESTADOS.COMPLETED)) return ESTADOS.COMPLETED;
  if (statuses.every((s) => s === ESTADOS.CANCELLED)) return ESTADOS.CANCELLED;
  const algumaCoisaBoa = statuses.some((s) => s === ESTADOS.COMPLETED || s === ESTADOS.PARTIAL);
  return algumaCoisaBoa ? ESTADOS.PARTIAL : ESTADOS.FAILED;
}

/**
 * Agrega o desfecho de NEGOCIO (Missao 026) de todos os steps de TOPO de
 * um workflow — para um step de fan-out, `s.businessOutcome` JA e a
 * agregacao de seus filhos (ver `executarStepFanOut`), entao esta funcao
 * nunca precisa descer aos filhos de novo.
 */
function calcularBusinessOutcomeWorkflow(steps) {
  return agregarBusinessOutcome(steps.map((s) => s.businessOutcome));
}

/**
 * Executa um workflow do início ao fim. Nunca lança por falha de
 * negócio/execução/autorização — sempre devolve um envelope estruturado
 * (mesma filosofia de `isaCore.js::processarSolicitacao`). Só lança
 * `WorkflowDefinitionError` para um `missionId` cuja DEFINIÇÃO já era
 * inválida no registro (erro de configuração, nunca de execução — mas
 * isso já é bloqueado em `registrarWorkflow`, então na prática só ocorre
 * aqui se o catálogo for adulterado entre registro e execução).
 *
 * @param {string} missionId - definição registrada em `isaWorkflowRegistry`.
 * @param {object} [inputInicial] - dado inicial (ex.: `{propostaId}`),
 *   disponível a TODO step via `ctx.inputInicial`.
 * @param {object} [opts]
 * @param {object} [opts.identidade] - propagada automaticamente para
 *   tools com `recebeIdentidade:true` (mesma mecânica de `isaOrchestration.js`).
 * @param {string} [opts.workflowId] - por padrão gerado (`wf:<uuid>`);
 *   passar o MESMO id em duas chamadas é o cenário de teste de duplicidade
 *   (enunciado seção 7/15).
 * @param {string} [opts.correlationId] - por padrão gerado
 *   (`corr:workflow:<uuid>`) — usado na chave de idempotência de TODOS os
 *   steps desta execução.
 * @param {string} [opts.actorId]
 */
export async function executarWorkflow(missionId, inputInicial = {}, opts = {}) {
  const definicao = obterDefinicaoWorkflow(missionId);
  const workflowId = opts.workflowId || `wf:${randomUUID()}`;
  const correlationId = opts.correlationId || `corr:workflow:${randomUUID()}`;

  if (!definicao) {
    const erro = { nome: 'WorkflowNaoEncontrado', mensagem: `missionId '${missionId}' nao registrado` };
    registrarAuditoriaStep({ tipo: 'WORKFLOW', workflowId, agentId: 'ISA', correlationId, status: ESTADOS.FAILED, erro });
    return Object.freeze({
      workflowId, missionId, correlationId, status: ESTADOS.FAILED, businessOutcome: BUSINESS_OUTCOME.FAILED, steps: Object.freeze([]),
      dependencies: Object.freeze({}), createdAt: agoraISO(), updatedAt: agoraISO(), result: null, error: erro,
      audit: Object.freeze([]),
    });
  }

  if (storeExecucaoPersistente) {
    try {
      await storeExecucaoPersistente.iniciar({
        workflowId, missionId, correlationId, inputInicial, actorId: opts.actorId,
      });
    } catch (_erro) {
      // Best-effort - persistencia de ciclo de vida nunca pode impedir a
      // execucao real do workflow (mesma disciplina do sink de auditoria).
    }
  }

  const { ordemExecucao } = planejarExecucao(definicao.steps);
  const stepsPorId = new Map(definicao.steps.map((s) => [s.stepId, s]));
  const registrosFinais = new Map(); // stepId -> registro final (status/result/error/businessOutcome)
  const ctx = { workflowId, correlationId, inputInicial, identidade: opts.identidade, actorId: opts.actorId, resultados: {} };

  for (const onda of ordemExecucao) {
    if (foiCancelado(workflowId)) {
      for (const stepId of onda) {
        const registro = Object.freeze({ stepId, agentId: stepsPorId.get(stepId).agentId, tool: stepsPorId.get(stepId).tool, status: ESTADOS.CANCELLED, result: null, error: null, tentativas: Object.freeze([]), businessOutcome: BUSINESS_OUTCOME.PENDING });
        registrosFinais.set(stepId, registro);
        registrarAuditoriaStep({ workflowId, stepId, agentId: registro.agentId, tool: registro.tool, status: ESTADOS.CANCELLED });
      }
      continue;
    }

    // Todos os steps desta onda sao mutuamente independentes por
    // construcao (Kahn's algorithm) — leitura pura, seguro rodar em
    // paralelo (enunciado secao 3/14: fundacao inteira e read-only).
    const resultadosOnda = await Promise.all(onda.map(async (stepId) => {
      const stepDef = stepsPorId.get(stepId);

      const dependenciasFalharam = (stepDef.dependencies || []).filter((dep) => {
        const r = registrosFinais.get(dep);
        return r && (r.status === ESTADOS.FAILED || r.status === ESTADOS.CANCELLED);
      });
      if (dependenciasFalharam.length > 0) {
        const registro = Object.freeze({
          stepId, agentId: stepDef.agentId, tool: stepDef.tool, status: ESTADOS.FAILED, result: null,
          error: { nome: 'DependenciaFalhou', mensagem: `dependencia(s) nao concluida(s): ${dependenciasFalharam.join(', ')}` },
          tentativas: Object.freeze([]), businessOutcome: BUSINESS_OUTCOME.FAILED,
        });
        registrarAuditoriaStep({ workflowId, stepId, agentId: stepDef.agentId, tool: stepDef.tool, status: ESTADOS.FAILED, erro: registro.error });
        return registro;
      }

      if (stepDef.fanOut) {
        return executarStepFanOut(stepDef, ctx);
      }

      let montado;
      try {
        montado = stepDef.buildInput ? stepDef.buildInput(ctx) : { valido: true, args: [] };
      } catch (erro) {
        montado = { valido: false, motivo: erro.message };
      }
      if (!montado || montado.valido !== true) {
        const registro = Object.freeze({
          stepId, agentId: stepDef.agentId, tool: stepDef.tool, status: ESTADOS.FAILED, result: null,
          error: { nome: 'EntradaInvalidaError', mensagem: montado?.motivo || 'input invalido' },
          tentativas: Object.freeze([]), businessOutcome: BUSINESS_OUTCOME.FAILED,
        });
        registrarAuditoriaStep({ workflowId, stepId, agentId: stepDef.agentId, tool: stepDef.tool, status: ESTADOS.FAILED, erro: registro.error });
        return registro;
      }

      return executarInstanciaStep({
        stepId, agentId: stepDef.agentId, tool: stepDef.tool, args: montado.args, timeout: stepDef.timeout, retryConfig: stepDef.retry,
        identidade: ctx.identidade, workflowId, correlationIdWorkflow: correlationId, actorId: ctx.actorId,
      });
    }));

    for (const registro of resultadosOnda) {
      registrosFinais.set(registro.stepId, registro);
      ctx.resultados[registro.stepId] = registro.result;
    }
  }

  const stepsFinais = definicao.steps.map((s) => registrosFinais.get(s.stepId));
  const statusWorkflow = calcularStatusWorkflow(stepsFinais);
  const businessOutcomeWorkflow = calcularBusinessOutcomeWorkflow(stepsFinais);

  registrarAuditoriaStep({
    tipo: 'WORKFLOW', workflowId, agentId: 'ISA', correlationId, status: statusWorkflow,
    resultadoMetadata: Object.freeze({ totalSteps: stepsFinais.length, completos: stepsFinais.filter((s) => s.status === ESTADOS.COMPLETED).length, falhos: stepsFinais.filter((s) => s.status === ESTADOS.FAILED).length, businessOutcome: businessOutcomeWorkflow }),
  });

  if (storeExecucaoPersistente) {
    try {
      await storeExecucaoPersistente.finalizar(workflowId, { status: statusWorkflow, businessOutcome: businessOutcomeWorkflow });
    } catch (_erro) {
      // Best-effort - ver comentario no inicio da execucao, acima.
    }
  }

  return Object.freeze({
    workflowId, missionId, correlationId, status: statusWorkflow,
    // Missao 026 (PD-57) — desfecho de NEGOCIO agregado, separado do
    // `status` de EXECUCAO acima (enunciado: "a resposta nao deve
    // considerar apenas transport ok").
    businessOutcome: businessOutcomeWorkflow,
    steps: Object.freeze(stepsFinais),
    dependencies: Object.freeze(Object.fromEntries(definicao.steps.map((s) => [s.stepId, Object.freeze([...(s.dependencies || [])])]))),
    createdAt: ctx.createdAt || agoraISO(),
    updatedAt: agoraISO(),
    result: Object.freeze({ resultados: ctx.resultados }),
    error: statusWorkflow === ESTADOS.FAILED ? { nome: 'WorkflowFalhou', mensagem: 'nenhum step foi concluido com sucesso' } : null,
    audit: Object.freeze([]),
  });
}

/** Uso exclusivo de teste — limpa o estado de cancelamento em memoria. */
export function _resetParaTeste() {
  cancelamentos.clear();
  storeExecucaoPersistente = null;
}
