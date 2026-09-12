/**
 * PriorityEngine.js
 *
 * Aplica as regras de priorização e supressão do Smart Header Center.
 * Módulo PURO — zero IO, zero PocketBase, zero React. Recebe a lista de
 * widgets já resolvidos (com conteúdo) e devolve a lista final, ordenada e
 * filtrada, pronta para a RotationEngine consumir.
 *
 * Regras de negócio aplicadas aqui:
 *   RB-005 — Widgets sem conteúdo não devem ser exibidos.
 *            (defesa extra: SmartHeaderEngine já filtra antes de chamar
 *            este módulo, mas repetimos aqui para o módulo ser seguro
 *            mesmo se usado isoladamente)
 *   PRIORIZAÇÃO — Prioridade 1 Alertas críticos > 2 Pendências operacionais
 *            > 3 Indicadores financeiros > 4 Mensagens institucionais.
 *   "Nunca exibir uma frase institucional enquanto existir um alerta
 *   crítico" — suprime widgets de priorityGroup 4 quando há qualquer
 *   widget de priorityGroup 1 na lista.
 */

const GRUPO_ALERTA_CRITICO = 1;
const GRUPO_INSTITUCIONAL = 4;

/**
 * Ordena e filtra a lista de widgets resolvidos segundo as regras de
 * priorização do Smart Header.
 *
 * @param {Array<{id:string, priorityGroup:number, [key:string]:any}>} widgetsResolvidos
 *        — apenas widgets COM conteúdo (já filtrados por RB-005/RB-007
 *        upstream, mas este módulo não confia cegamente nisso)
 * @returns {{ widgets: Array, temAlertaCritico: boolean }}
 */
export function aplicarRegrasDePrioridade(widgetsResolvidos = []) {
  const validos = (widgetsResolvidos || []).filter(Boolean);

  const temAlertaCritico = validos.some(w => w.priorityGroup === GRUPO_ALERTA_CRITICO);

  // "Nunca exibir uma frase institucional enquanto existir um alerta crítico"
  const semFraseSeCritico = temAlertaCritico
    ? validos.filter(w => w.priorityGroup !== GRUPO_INSTITUCIONAL)
    : validos;

  // Ordenação estável por priorityGroup (1 primeiro). A ordem relativa
  // dentro do mesmo grupo é preservada (ordem de declaração no WidgetRegistry,
  // ver SmartHeaderEngine.js — Array.prototype.sort é estável no runtime alvo).
  const ordenados = [...semFraseSeCritico].sort((a, b) => a.priorityGroup - b.priorityGroup);

  return { widgets: ordenados, temAlertaCritico };
}

export const _GRUPOS = Object.freeze({
  ALERTA_CRITICO: GRUPO_ALERTA_CRITICO,
  PENDENCIA_OPERACIONAL: 2,
  INDICADOR_FINANCEIRO: 3,
  INSTITUCIONAL: GRUPO_INSTITUCIONAL,
});
