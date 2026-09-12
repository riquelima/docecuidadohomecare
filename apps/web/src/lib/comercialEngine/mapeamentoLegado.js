/**
 * comercialEngine/mapeamentoLegado.js
 *
 * Único ponto (fora de migrations já aplicadas) que traduz o campo legado
 * `pacientes.tipo_cobranca` para o formato de `config_faturamento`
 * (base_calculo/ciclo) — mapeamento oficial aprovado em DEC-007/DOC-005, o mesmo
 * usado pela migration 026 (backfill Fase 1, TASK-101).
 *
 * Usado apenas por quem ainda coleta dados comerciais no formato antigo
 * (PacienteFormModal.jsx). ConfigFinanceiraPage.jsx e PropostaConverterModal.jsx já
 * coletam base_calculo/ciclo diretamente do usuário e não precisam desta tradução —
 * chamam comercialEngine diretamente com o formato nativo.
 *
 * A migration 026 mantém sua PRÓPRIA cópia desta tabela, de propósito: migrations
 * já aplicadas são scripts históricos imutáveis e não devem importar código vivo da
 * aplicação.
 */

// Só estes 4 tipos têm tradução sem perda de dado (TD-006). por_hora, por_plantao,
// pacote e personalizada ficam fora da automação — exigem configuração manual.
export const TIPO_COBRANCA_PARA_FATURAMENTO = {
  mensal:    { ciclo: 'mensal',    base_calculo: 'valor_fixo', campoValor: 'valor_contrato_mensal' },
  quinzenal: { ciclo: 'quinzenal', base_calculo: 'valor_fixo', campoValor: 'valor_quinzenal' },
  semanal:   { ciclo: 'semanal',   base_calculo: 'valor_fixo', campoValor: 'valor_semanal' },
  diario:    { ciclo: 'mensal',    base_calculo: 'por_diaria', campoValor: 'valor_diario' },
};

/**
 * Converte os campos legados de `pacientes` (o `fd` do PacienteFormModal) para o
 * shape de `config` aceito por `comercialEngine.criarContratoCompleto()` /
 * `atualizarContratoCompleto()` / `sincronizarContrato()`.
 *
 * @returns {object|null} objeto `config` pronto para o engine, ou `null` se o tipo
 *   de cobrança não for elegível para automação, ou se não houver valor preenchido.
 */
export function mapearTipoCobrancaLegado(fd) {
  const regra = TIPO_COBRANCA_PARA_FATURAMENTO[fd.tipo_cobranca];
  if (!regra) return null;

  const valor = parseFloat(String(fd[regra.campoValor] ?? '0').replace(',', '.')) || 0;
  if (valor <= 0) return null;

  return {
    base_calculo: regra.base_calculo,
    ciclo: regra.ciclo,
    gatilho_data: 'dia_do_mes',
    dia_vencimento: fd.dia_vencimento ? parseInt(fd.dia_vencimento, 10) : null,
    valor_fixo: regra.base_calculo === 'valor_fixo' ? valor : null,
    regime: 'vencido',
    competencia_vencimento: 'mesmo_ciclo',
  };
}
