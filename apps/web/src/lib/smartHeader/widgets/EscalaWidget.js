/**
 * widgets/EscalaWidget.js — Prioridade 2 (Pendências operacionais).
 *
 * Módulo PURO. Fonte de dados (Decisão Arquitetural Smart Header Fase 2,
 * confirmada): `coverageEngine` — nunca `escalaEngine` (que permanece
 * exclusivo para GERAÇÃO de grade: gerarGradeSemanal, simulações,
 * distribuição de plantões — não calcula indicadores operacionais
 * derivados de cobertura) e nunca `pendencias_operacionais`.
 *
 * Definição adotada (decisão do usuário): "Escala incompleta" NÃO é um
 * conceito independente — é uma visão diferente do mesmo resultado que
 * `coverageEngine.calcularMetricas()` já produz para o CoberturaWidget.
 * "Existe pelo menos um plantão da escala sem cobertura suficiente" =
 * paciente com status "parcial" (algum turno coberto, algum não) OU
 * "sem_cobertura" (nenhum turno coberto) em `calcularCobertura()`.
 *
 * Recebe o MESMO objeto `coverageMetrics` que CoberturaWidget.js — nunca
 * uma segunda chamada/cálculo — garantindo que os dois widgets fiquem
 * sempre consistentes entre si (mesma leitura de coverageEngine).
 *
 * IMPORTANTE (regra de negócio global do projeto): a unidade de contagem é
 * "escala do paciente com pelo menos um turno descoberto no período" — não
 * é contagem de registros de pacientes vinculados a um mesmo plantão de
 * cuidadora, esse conceito segue proibido pelas regras de plantão
 * (Cuidadora + Data + Turno = 1 plantão) descritas na spec original.
 *
 * @param {{pacientesParcial:number, pacientesSemCobertura:number}|null|undefined} coverageMetrics
 *        — saída de coverageEngine.calcularMetricas(), Fase 2 (smartHeaderService)
 * @returns {{priorityGroup:2, texto:string, quantidade:number} | null}
 */
export function resolverEscalaWidget(coverageMetrics) {
  if (!coverageMetrics || typeof coverageMetrics !== 'object') return null;
  const n = (Number(coverageMetrics.pacientesParcial) || 0)
          + (Number(coverageMetrics.pacientesSemCobertura) || 0);
  if (n <= 0) return null; // RB-005

  const texto = n === 1
    ? 'Existe 1 escala incompleta.'
    : `Existem ${n} escalas incompletas.`;

  return { priorityGroup: 2, texto, quantidade: n };
}
