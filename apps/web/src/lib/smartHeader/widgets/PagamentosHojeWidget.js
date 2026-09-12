/**
 * widgets/PagamentosHojeWidget.js — Prioridade 3 (Indicadores financeiros).
 *
 * Módulo PURO. Reaproveita `formatCurrency` de lib/formatters.js. Fonte de
 * dados prevista para a Fase 2: soma de `total_pago`/`saldo_pagar` de
 * `pagamentos_cuidadoras` do dia corrente (mesmo campo já usado por
 * dashboardEngine.indicadoresPagamento, recorte por dia em vez de por mês).
 *
 * GL-002-R1 (GL002-SH-001, §22): o FinanceiroProvider computa o REALIZADO
 * do dia (`pagamentos_cuidadoras` por `data_criacao=hoje`, somando `total_pago`)
 * — "o que já SAIU do caixa hoje", NÃO um previsto. Rótulo corrigido de
 * "Pagamentos previstos" para "Pago hoje". Mesma RB-005: 0 é válido; só
 * undefined/null suprime.
 *
 * @param {number|null|undefined} valorHoje
 * @returns {{priorityGroup:3, texto:string, valor:number} | null}
 */
import { formatCurrency } from '@/lib/formatters';

export function resolverPagamentosHojeWidget(valorHoje) {
  if (valorHoje === null || valorHoje === undefined) return null;
  const valor = Number(valorHoje) || 0;
  return {
    priorityGroup: 3,
    texto: `Pago hoje: ${formatCurrency(valor)}`,
    valor,
  };
}
