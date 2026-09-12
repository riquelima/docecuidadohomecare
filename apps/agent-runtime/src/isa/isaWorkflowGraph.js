// isaWorkflowGraph.js — Missao 021 (Multi-Agent Workflow Foundation),
// enunciado seção 3 (DEPENDENCY GRAPH) e seção 11 (ISA gera um "plano de
// execução estruturado, determinístico e auditável — nunca
// probabilístico").
//
// Módulo PURO: recebe uma lista de definições de step (dado — `stepId`,
// `dependencies`) e devolve um PLANO — a mesma lista de steps particionada
// em "ondas" (batches) de execução, cada onda contendo os stepIds que
// podem rodar em PARALELO porque todas as suas dependências já estarão
// resolvidas pela onda anterior (Kahn's algorithm / ordenação
// topológica). Nunca executa nada, nunca conhece agente/tool/Policy —
// zero acoplamento com o resto da fundação ISA. Determinístico: a mesma
// lista de steps sempre produz o mesmo plano (ordem estável dentro de
// cada onda, pela ordem de declaração).
import { WorkflowDefinitionError } from './isaWorkflowModel.js';

/**
 * Valida a forma do grafo (enunciado seção 3: "A → B" e "A + B → C") e
 * devolve o plano de execução — um array de "ondas", cada uma um array
 * de `stepId`. Lança `WorkflowDefinitionError` (erro de PROGRAMAÇÃO/
 * configuração, nunca um estado de execução) para: `stepId` duplicado,
 * dependência para `stepId` inexistente, auto-dependência, ou ciclo.
 *
 * @param {Array<{stepId:string, dependencies?:string[]}>} steps
 * @returns {{ ordemExecucao: string[][] }}
 */
export function planejarExecucao(steps) {
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new WorkflowDefinitionError('workflow sem nenhum step — nada para planejar');
  }

  const idsVistos = new Set();
  for (const step of steps) {
    if (!step.stepId) throw new WorkflowDefinitionError('step sem stepId');
    if (idsVistos.has(step.stepId)) {
      throw new WorkflowDefinitionError(`stepId duplicado: '${step.stepId}'`, { stepId: step.stepId });
    }
    idsVistos.add(step.stepId);
  }

  for (const step of steps) {
    for (const dep of step.dependencies || []) {
      if (dep === step.stepId) {
        throw new WorkflowDefinitionError(`step '${step.stepId}' depende de si mesmo`, { stepId: step.stepId });
      }
      if (!idsVistos.has(dep)) {
        throw new WorkflowDefinitionError(`step '${step.stepId}' depende de '${dep}', que nao existe nesta definicao`, { stepId: step.stepId, dependencia: dep });
      }
    }
  }

  // Kahn's algorithm — determinístico: dentro de cada onda, preserva a
  // ordem de declaração original dos steps (nunca a ordem de um Set/Map
  // não determinístico).
  const restantes = new Map(steps.map((s) => [s.stepId, new Set(s.dependencies || [])]));
  const resolvidos = new Set();
  const ordemExecucao = [];

  while (restantes.size > 0) {
    const ondaAtual = steps
      .map((s) => s.stepId)
      .filter((id) => restantes.has(id) && [...restantes.get(id)].every((dep) => resolvidos.has(dep)));

    if (ondaAtual.length === 0) {
      // Nenhum step restante tem todas as dependências resolvidas —
      // ciclo (enunciado modo de atuação: "nao inventar" — nunca executar
      // parcialmente um grafo com ciclo, falha explícita antes de
      // qualquer chamada de agente).
      throw new WorkflowDefinitionError('ciclo de dependencia detectado — workflow nao pode ser planejado', {
        stepsRestantes: [...restantes.keys()],
      });
    }

    ordemExecucao.push(Object.freeze(ondaAtual));
    for (const id of ondaAtual) {
      restantes.delete(id);
      resolvidos.add(id);
    }
  }

  return Object.freeze({ ordemExecucao: Object.freeze(ordemExecucao) });
}
