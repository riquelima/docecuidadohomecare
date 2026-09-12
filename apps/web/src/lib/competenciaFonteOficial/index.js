/**
 * competenciaFonteOficial/index.js
 * CORREÇÃO 03 (BUG-E2E-021) — módulo puro (zero IO) que decide se a
 * projeção operacional exibida na aba "Financeiro" do paciente (baseada em
 * `atendimentos.faturamento`, calculada ao vivo — ver `FinanceiroTab.jsx`)
 * diverge do resultado OFICIAL já apurado pelo pipeline real de Competência
 * (Apuração → Snapshot → Fechamento → Geração de Recebimentos, TASK-FIN-02x).
 *
 * Contexto do achado original (E2E Cliente 20, junto com BUG-E2E-007): após
 * o fechamento formal de uma Competência ter gerado ZERO recebimentos (por
 * causa do BUG-E2E-007), a aba "Financeiro" do paciente continuou exibindo
 * os mesmos números de antes, sem qualquer indicação de que o financeiro
 * OFICIAL daquele período era zero. Isso violava a "Regra de Fonte de
 * Verdade": a interface nunca deve apresentar uma segunda verdade sem
 * indicação explícita de divergência (missão CORREÇÃO 03, §27/§36).
 *
 * Este módulo NÃO substitui a projeção operacional (ela continua sendo um
 * indicador legítimo e útil de atendimentos realizados/a realizar — não é
 * o bug). Ele apenas decide, a partir de dois números já resolvidos em
 * outro lugar (nunca recalculados aqui), se um aviso de divergência deve
 * ser mostrado. Zero cálculo financeiro, zero PocketBase, zero import de
 * `competenciaResolver`/`competenciaApuracaoService`/`financeiroAdapter`.
 */

/**
 * @param {{
 *   competenciaOficial: {id:string, status:string} | null,
 *   totalOficial: number,
 *   quantidadeAtendimentosProjecao: number,
 *   valorProjecao: number,
 * }} entrada
 * @returns {{
 *   existeCompetenciaOficial: boolean,
 *   statusCompetencia: string|null,
 *   totalOficial: number,
 *   divergente: boolean,
 *   motivo: string|null,
 * }}
 */
export function resolverDivergenciaFonteOficial({
  competenciaOficial = null,
  totalOficial = 0,
  quantidadeAtendimentosProjecao = 0,
  valorProjecao = 0,
} = {}) {
  if (!competenciaOficial) {
    // Nenhuma Competência oficial existe ainda para este contrato/período —
    // a projeção operacional é, por enquanto, a única informação disponível.
    // Não é divergência: é ausência de fonte oficial (comportamento normal
    // antes do primeiro fechamento).
    return {
      existeCompetenciaOficial: false,
      statusCompetencia: null,
      totalOficial: 0,
      divergente: false,
      motivo: null,
    };
  }

  const oficial = Number(totalOficial) || 0;
  const fechada = competenciaOficial.status === 'fechada';

  // Divergência relevante: a Competência já foi FECHADA (fonte oficial
  // existe e é definitiva) mas o valor oficial gerado é zero (ou nulo)
  // enquanto a projeção operacional aponta atendimentos/valor reais — o
  // exato sintoma do BUG-E2E-007 (fechamento sem recebimentos/pagamentos
  // reais), mas também qualquer outra causa futura do mesmo tipo de
  // inconsistência (nunca assumida como "resolvida" apenas porque
  // BUG-E2E-007 foi corrigido — o aviso é estrutural, não específico a um
  // bug).
  const divergente = fechada
    && quantidadeAtendimentosProjecao > 0
    && oficial === 0
    && Number(valorProjecao) > 0;

  return {
    existeCompetenciaOficial: true,
    statusCompetencia: competenciaOficial.status,
    totalOficial: oficial,
    divergente,
    motivo: divergente
      ? 'Competência fechada sem recebimentos oficiais gerados, apesar de haver atendimentos/projeção de receita no período.'
      : null,
  };
}
