/**
 * widgets/CoberturaWidget.js — Prioridade 2 (Pendências operacionais).
 *
 * Módulo PURO. Fonte de dados (Decisão Arquitetural Smart Header Fase 2,
 * confirmada): `coverageEngine` é a ÚNICA fonte de verdade para estado de
 * cobertura — NUNCA `pendencias_operacionais`, nunca um segundo cálculo.
 *
 * Recebe diretamente o objeto retornado por `coverageEngine.
 * calcularMetricas(coberturas)` (COV-009) — o MESMO objeto consumido por
 * EscalaWidget.js. As duas leituras (Coberturas Pendentes / Escalas
 * Incompletas) são duas projeções do mesmo `coverageMetrics`, nunca duas
 * buscas independentes — é isso que garante a atualização simultânea
 * exigida no critério de aceitação "Cobertura atualizada".
 *
 * @param {{pacientesSemCobertura:number}|null|undefined} coverageMetrics
 *        — saída de coverageEngine.calcularMetricas(), Fase 2 (smartHeaderService)
 * @returns {{priorityGroup:2, texto:string, quantidade:number} | null}
 */
export function resolverCoberturaWidget(coverageMetrics) {
  if (!coverageMetrics || typeof coverageMetrics !== 'object') return null;
  const n = Number(coverageMetrics.pacientesSemCobertura) || 0;
  if (n <= 0) return null; // RB-005

  const texto = n === 1
    ? 'Existe 1 paciente sem cobertura.'
    : `Existem ${n} pacientes sem cobertura.`;

  return { priorityGroup: 2, texto, quantidade: n };
}
