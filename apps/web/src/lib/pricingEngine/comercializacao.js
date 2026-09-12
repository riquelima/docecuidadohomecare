/**
 * pricingEngine/comercializacao.js
 * CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17).
 *
 * Composição comercial de um Cenário/Proposta na Negociação:
 *   subtotal → desconto → subtotal líquido → base tributável → impostos → total
 *
 * Módulo PURO — zero IO, zero PocketBase, zero relógio (mesmo contrato de
 * pureza de `pricingEngine/calculator.js`). Percentuais entram por
 * parâmetro; quem resolve a alíquota configurável (`config_faturamento.
 * aliquota_imposto`, via `financialEngine.resolverAliquotaImposto`) é a
 * camada de SERVICE/UI — este módulo nunca lê configuração.
 *
 * DELIBERADAMENTE SEPARADO do `valorMensal`/`aplicarAjustesComerciais` do
 * `pricingEngine/calculator.js`: aquele ponto de extensão permanece
 * RESERVADO e não-implementado por instrução explícita da EPIC-COM-002 (ver
 * calculator.js) — não é reaproveitado aqui. Este módulo NUNCA realimenta o
 * `resultado_pricing` do Cenário; é uma camada de composição comercial
 * adicional, para exibição no modal de Negociação e na Proposta. Contrato,
 * Financeiro e o valor mensal "oficial" do cenário continuam lendo
 * `resultado_pricing.valorMensal` exatamente como hoje — alterar isso seria
 * uma mudança estrutural fora do escopo desta correção (ver relatório final,
 * seção Riscos).
 */

/** Arredonda para centavos (2 casas) — evita drift de ponto flutuante
 *  acumulado entre os estágios do cálculo (missão §24). */
function arredondar(valor) {
  return Math.round((Number(valor) || 0) * 100) / 100;
}

/**
 * @param {{ subtotal?: number, descontoPercentual?: number, impostoPercentual?: number }} entrada
 * @returns {{
 *   subtotal: number, descontoPercentual: number, valorDesconto: number,
 *   subtotalLiquido: number, impostoPercentual: number, valorImposto: number,
 *   total: number,
 * }}
 */
export function calcularComposicaoComercial({
  subtotal = 0,
  descontoPercentual = 0,
  impostoPercentual = 0,
} = {}) {
  const sub = arredondar(subtotal);
  // Desconto/imposto nunca negativos; desconto nunca > 100% (missão §24).
  const descPct = Math.min(100, Math.max(0, Number(descontoPercentual) || 0));
  const impPct = Math.max(0, Number(impostoPercentual) || 0);

  const valorDesconto = arredondar(sub * (descPct / 100));
  const subtotalLiquido = arredondar(sub - valorDesconto);
  // Base tributável = subtotal líquido (após desconto) — ordem explícita
  // (missão §21/§23), documentada aqui por não haver regra anterior no
  // sistema que determinasse a ordem para este contexto.
  const valorImposto = arredondar(subtotalLiquido * (impPct / 100));
  const total = arredondar(subtotalLiquido + valorImposto);

  return {
    subtotal: sub,
    descontoPercentual: descPct,
    valorDesconto,
    subtotalLiquido,
    impostoPercentual: impPct,
    valorImposto,
    total,
  };
}
