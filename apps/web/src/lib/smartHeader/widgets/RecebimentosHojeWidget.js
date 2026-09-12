/**
 * widgets/RecebimentosHojeWidget.js — Prioridade 3 (Indicadores financeiros).
 *
 * Módulo PURO. Reaproveita `formatCurrency` de lib/formatters.js — nunca
 * reimplementa formatação monetária. Fonte de dados prevista para a Fase 2:
 * soma de `valor_receber`/`total_recebido` de `recebimentos_clientes` do
 * dia corrente (mesmo campo já usado por dashboardEngine.indicadoresReceita,
 * recorte por dia em vez de por mês).
 *
 * GL-002-R1 (GL002-SH-001, §22): o FinanceiroProvider computa o REALIZADO
 * do dia (`recebimentos_clientes` filtrados por `data_criacao=hoje`, somando
 * `total_recebido`) — "o que já ENTROU em caixa hoje", NÃO um previsto. O
 * rótulo foi corrigido de "Recebimentos previstos" para "Recebido hoje" para
 * casar com o que de fato é calculado (§22: não usar 'hoje' como 'previsto').
 *
 * RB-005: valor 0 é conteúdo válido (nada recebido hoje); só undefined/null suprime.
 *
 * @param {number|null|undefined} valorHoje
 * @returns {{priorityGroup:3, texto:string, valor:number} | null}
 */
import { formatCurrency } from '@/lib/formatters';

export function resolverRecebimentosHojeWidget(valorHoje) {
  if (valorHoje === null || valorHoje === undefined) return null;
  const valor = Number(valorHoje) || 0;
  return {
    priorityGroup: 3,
    texto: `Recebido hoje: ${formatCurrency(valor)}`,
    valor,
  };
}
