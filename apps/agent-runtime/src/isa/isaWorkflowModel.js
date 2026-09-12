// isaWorkflowModel.js — Missao 021 (Multi-Agent Workflow Foundation).
//
// Modelo de dado genérico do workflow (enunciado seção 2) — SEM nenhuma
// lógica de execução (isso é `isaWorkflowEngine.js`) e SEM nenhum
// conhecimento de grafo/dependência (isso é `isaWorkflowGraph.js`). Este
// módulo só define: os estados possíveis (compartilhados por workflow e
// por step — o mesmo enum, "WAITING" só é usado por steps), a forma
// congelada de um registro de workflow/step, e o erro típico de definição
// malformada (fail-closed, mesmo padrão de `agentRegistry.js`/
// `toolRegistry.js`: um erro de PROGRAMAÇÃO — definição errada — lança;
// uma falha de NEGÓCIO/execução nunca lança, vira um `ESTADOS` explícito).
//
// Reuso deliberado, zero reimplementação (enunciado seção 18 — "workflow
// coordena, agent decide, tool executa, service/engine contém a regra"):
// este módulo não sabe o que é um agente, uma tool, ou Policy Layer — ele
// só formaliza a FORMA dos dados que `isaWorkflowEngine.js` produz e
// consome.

export const ESTADOS = Object.freeze({
  PENDING: 'PENDING',
  RUNNING: 'RUNNING',
  WAITING: 'WAITING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  PARTIAL: 'PARTIAL',
  CANCELLED: 'CANCELLED',
});

// Estados terminais — uma vez atingidos, nunca mais mudam (usado por
// `isaWorkflowEngine.js` para decidir se uma dependência já está
// "resolvida" o suficiente para os dependentes avaliarem input).
export const ESTADOS_TERMINAIS_STEP = Object.freeze([
  ESTADOS.COMPLETED, ESTADOS.FAILED, ESTADOS.CANCELLED,
]);

/**
 * Erro de definição de workflow malformada (dependência para stepId
 * inexistente, stepId duplicado, ciclo, etc.) — sempre um erro de
 * PROGRAMAÇÃO/configuração, nunca um estado de execução. Lançado por
 * `isaWorkflowGraph.js::planejarExecucao` e por
 * `isaWorkflowRegistry.js::registrarWorkflow`.
 */
export class WorkflowDefinitionError extends Error {
  constructor(motivo, detalhe = {}) {
    super(motivo);
    this.name = 'WorkflowDefinitionError';
    this.detalhe = detalhe;
  }
}

/**
 * Erro de dado propagado invalido entre steps (enunciado secao 4: "nao
 * confiar cegamente em resultados") — usado como `erro.nome` de um step
 * FAILED cujo `buildInput`/`montarArgsItem` recusou o dado recebido de uma
 * dependencia. Nunca e retryado (`isaWorkflowEngine.js` trata como
 * permanente, mesma familia de `PolicyDenyError`/`PermissaoNegadaError` —
 * o problema esta no DADO, tentar de novo com o mesmo dado invalido nunca
 * resolve).
 */
export class EntradaInvalidaError extends Error {
  constructor(motivo, detalhe = {}) {
    super(motivo);
    this.name = 'EntradaInvalidaError';
    this.detalhe = detalhe;
  }
}

/**
 * Cria o registro CONGELADO de um step, no estado inicial (PENDING, sem
 * resultado). `isaWorkflowEngine.js` produz um novo objeto (nunca muta um
 * já congelado) a cada transição de estado.
 */
export function criarStep(definicaoStep) {
  const { stepId, agentId, tool, dependencies = [] } = definicaoStep;
  if (!stepId || typeof stepId !== 'string') {
    throw new WorkflowDefinitionError('step sem stepId valido (string nao vazia)', { definicaoStep });
  }
  if (!agentId || typeof agentId !== 'string') {
    throw new WorkflowDefinitionError(`step '${stepId}': agentId obrigatorio`, { stepId });
  }
  if (!tool || typeof tool !== 'string') {
    throw new WorkflowDefinitionError(`step '${stepId}': tool obrigatoria`, { stepId });
  }
  return Object.freeze({
    stepId,
    agentId,
    tool,
    dependencies: Object.freeze([...dependencies]),
    status: ESTADOS.PENDING,
    result: null,
    error: null,
    retry: Object.freeze({ maxTentativas: definicaoStep.retry?.maxTentativas ?? 1, retryDelayMs: definicaoStep.retry?.retryDelayMs ?? 200, tentativas: Object.freeze([]) }),
    timeout: definicaoStep.timeout ?? null,
    startedAt: null,
    finishedAt: null,
  });
}

/**
 * Cria o registro CONGELADO de um workflow (instância de execução), no
 * estado inicial (`PENDING`, todos os steps `PENDING`).
 */
export function criarWorkflow({ workflowId, missionId, correlationId, steps }) {
  if (!workflowId || typeof workflowId !== 'string') {
    throw new WorkflowDefinitionError('workflow sem workflowId valido');
  }
  if (!missionId || typeof missionId !== 'string') {
    throw new WorkflowDefinitionError('workflow sem missionId valido — qual definicao/catalogo esta sendo executado?');
  }
  return Object.freeze({
    workflowId,
    missionId,
    correlationId,
    status: ESTADOS.PENDING,
    steps: Object.freeze(steps.map((s) => criarStep(s))),
    dependencies: Object.freeze(Object.fromEntries(steps.map((s) => [s.stepId, Object.freeze([...(s.dependencies || [])])]))),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    result: null,
    error: null,
    audit: Object.freeze([]),
  });
}
