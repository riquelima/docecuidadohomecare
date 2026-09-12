// isaWorkflowRegistry.js — Missao 021 (Multi-Agent Workflow Foundation),
// atualizado na Missao 022 (Workflow Decision Engine, PD-50) para aceitar
// um metadado OPCIONAL de `capability` (enunciado secao 3).
//
// Catálogo em memória de DEFINIÇÕES de workflow (dado — array de steps),
// indexado por `missionId`. Mesmo racional de `toolRegistry.js`/
// `agentRegistry.js` (Missões 005/007/009): "nenhuma combinação de
// agentes pode ser hardcoded dentro do motor" (enunciado seção 18) — a
// combinação "ICRM → ICON" ou "IPAD → IESC → IOPS" é DADO registrado
// aqui, nunca um `if (missionId === 'X')` dentro de
// `isaWorkflowEngine.js`. O motor só sabe executar "uma definição de
// steps com dependências"; ele nunca sabe o nome de nenhum agente
// específico.
//
// Precedente de nomenclatura: `apps/web/src/lib/workflowEngine/
// workflowRegistry.js` já usa exatamente este padrão ("nenhum workflow
// pode ser hardcoded — toda orquestração começa aqui") para workflows de
// NEGÓCIO no frontend — este módulo aplica o MESMO princípio de design
// para workflows de AGENTE no backend (`agent-runtime`), sem nenhum
// acoplamento de código entre os dois (runtimes/execuções completamente
// diferentes — ver `WORKFLOW-ENGINEERING.md` §2 para o discovery
// completo de por que o motor do `apps/web` não pôde ser generalizado
// para este caso de uso).
//
// Missao 022 (PD-50): `capability` é OPCIONAL — ver
// `isaWorkflowCapability.js` para o racional completo de por que não foi
// tornado obrigatório (não quebrar fixtures de teste da Missão 021 que
// registram workflows sem nenhum metadado). Quando omitido, o default é
// um capability INERTE (`status: SPECIFICATION`) — invisível para
// `isaWorkflowSelection.js` (que só considera `status: IMPLEMENTED`).
import { WorkflowDefinitionError } from './isaWorkflowModel.js';
import { planejarExecucao } from './isaWorkflowGraph.js';
import { validarCapability } from './isaWorkflowCapability.js';

const definicoes = new Map(); // missionId -> { missionId, descricao, steps, capability }

/**
 * Registra uma definição de workflow. Valida o grafo IMEDIATAMENTE
 * (`planejarExecucao`) — uma definição com ciclo/dependência inexistente
 * nunca chega a ser registrada (fail-closed, mesmo instante do erro de
 * configuração, nunca só na hora de executar). Valida também o
 * `capability` OPCIONAL (Missão 022) pelo mesmo racional fail-closed.
 *
 * @param {string} missionId - identificador ESTÁVEL da definição (ex.:
 *   `'ICRM_CONTRATO_VIA_PROPOSTA'`) — distinto de `workflowId`, que é
 *   gerado a cada EXECUÇÃO (instância) desta definição.
 * @param {{descricao?: string, steps: Array, capability?: object}} definicao
 */
export function registrarWorkflow(missionId, definicao) {
  if (!missionId || typeof missionId !== 'string') {
    throw new WorkflowDefinitionError('registrarWorkflow: missionId obrigatorio (string nao vazia)');
  }
  if (definicoes.has(missionId)) {
    throw new WorkflowDefinitionError(`registrarWorkflow: missionId '${missionId}' ja registrado`);
  }
  if (!definicao || !Array.isArray(definicao.steps)) {
    throw new WorkflowDefinitionError(`registrarWorkflow: definicao de '${missionId}' sem 'steps' (array)`);
  }
  // Valida o grafo agora — nunca adia a descoberta de um ciclo/referencia
  // invalida para o momento da execucao real.
  planejarExecucao(definicao.steps);

  // Missao 022 (PD-50) — capability opcional, default inerte quando
  // ausente (ver isaWorkflowCapability.js).
  const capability = validarCapability(missionId, definicao.capability);

  definicoes.set(missionId, Object.freeze({ missionId, descricao: definicao.descricao || '', steps: definicao.steps, capability }));
}

/** Retorna a definição registrada, ou `null` (nunca lança) se ausente. */
export function obterDefinicaoWorkflow(missionId) {
  return definicoes.get(missionId) || null;
}

export function listarMissionIds() {
  return Object.freeze([...definicoes.keys()]);
}

/**
 * Retorna o capability (sempre presente, com defaults quando o registro
 * não declarou um explícito) de um missionId, ou `null` se o missionId
 * não estiver registrado (Missão 022, PD-50 — usado por
 * `isaWorkflowSelection.js`).
 */
export function obterCapacidade(missionId) {
  const definicao = definicoes.get(missionId);
  return definicao ? definicao.capability : null;
}

/**
 * Lista `{missionId, capability}` de TODOS os workflows registrados —
 * usado por `isaWorkflowSelection.js` para gerar candidatos e por
 * documentação/discovery (Missão 022, PD-50).
 */
export function listarCapacidades() {
  return Object.freeze([...definicoes.values()].map((d) => Object.freeze({ missionId: d.missionId, capability: d.capability })));
}

/** Uso exclusivo de teste — limpa todo o catalogo. */
export function _resetParaTeste() {
  definicoes.clear();
}
