/**
 * widgets/APagarWidget.js — Prioridade 3 (Indicadores financeiros).
 *
 * SMART HEADER — CORREÇÃO DE ATUALIZAÇÃO FINANCEIRA (2026-08-29). Widget
 * NOVO desta missão. Módulo PURO — mesmo contrato de `PagamentosHojeWidget.js`
 * (RB-005: 0 é conteúdo válido, só undefined/null suprime), mas semântica
 * DIFERENTE por design: "A Pagar" é PENDENTE (saldo ainda não pago às
 * cuidadoras/profissionais, sem recorte de data), enquanto "Pago hoje" é
 * REALIZADO (o que já saiu do caixa hoje). Nunca confundir os dois — ver
 * distinção explícita nos rótulos e no `tone`/`defaultSemanticColor` do
 * WidgetRegistry.
 *
 * Fonte do valor: `FinanceiroProvider.buscarFinanceiroHoje().aPagar`, que
 * reaproveita `indicadoresPagamento(...).valorPendente` (fórmula oficial já
 * usada no Dashboard Executivo) — nunca recalculado aqui.
 *
 * @param {number|null|undefined} valorPendente
 * @returns {{priorityGroup:3, texto:string, valor:number} | null}
 */
import { formatCurrency } from '@/lib/formatters';

export function resolverAPagarWidget(valorPendente) {
  if (valorPendente === null || valorPendente === undefined) return null;
  const valor = Number(valorPendente) || 0;
  return {
    priorityGroup: 3,
    texto: `A pagar: ${formatCurrency(valor)}`,
    valor,
  };
}
