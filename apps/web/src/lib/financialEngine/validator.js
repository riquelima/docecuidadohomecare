/**
 * financialEngine/validator.js
 * Validações de entrada para operações financeiras.
 * Imports: errorCodes (leaf node), logger (leaf node).
 */

import { CODIGOS_FE, criarObservacao } from './errorCodes.js';

// ─── Helpers privados ─────────────────────────────────────────────────────────

const isNum  = (v) => v != null && isFinite(parseFloat(v));
const isPos  = (v) => isNum(v) && parseFloat(v) >= 0;
const isDef  = (v) => v != null && v !== '';

// ─── Tipos de cobrança válidos ────────────────────────────────────────────────

export const TIPOS_COBRANCA_VALIDOS = Object.freeze([
  'por_plantao', 'mensal', 'quinzenal', 'semanal', 'diario', 'por_hora',
]);

// ─── Validadores ─────────────────────────────────────────────────────────────

/**
 * Valida que atendimentos é um array válido para cálculo.
 * @returns {{ valido: boolean, erros: string[] }}
 */
export const validarAtendimentos = (atendimentos) => {
  const erros = [];
  if (!Array.isArray(atendimentos)) erros.push('atendimentos deve ser um array');
  return { valido: erros.length === 0, erros };
};

/**
 * Valida paciente para cálculo de recebimento.
 * @returns {{ valido: boolean, erros: string[], observacoes: FinancialObservacao[] }}
 */
export const validarPacienteCobranca = (paciente) => {
  const erros = [];
  const observacoes = [];

  if (!isDef(paciente?.id)) erros.push('paciente.id é obrigatório');

  const tc = paciente?.tipo_cobranca || paciente?.forma_cobranca;
  if (!tc) {
    observacoes.push(criarObservacao(CODIGOS_FE.FE005, 'Paciente sem tipo_cobranca — usará fallback'));
  } else if (!TIPOS_COBRANCA_VALIDOS.includes(tc)) {
    erros.push(`tipo_cobranca "${tc}" não é suportado`);
  }

  return { valido: erros.length === 0, erros, observacoes };
};

/**
 * Valida cuidadora para cálculo de custo.
 * @returns {{ valido: boolean, erros: string[], observacoes: FinancialObservacao[] }}
 */
export const validarCuidadoraCusto = (cuidadora) => {
  const erros = [];
  const observacoes = [];

  if (!isDef(cuidadora?.id)) erros.push('cuidadora.id é obrigatório');

  const base = cuidadora?.valor_plantao ?? cuidadora?.valor_diario;
  if (!isPos(base)) {
    observacoes.push(criarObservacao(CODIGOS_FE.FE006, 'Cuidadora sem valor_plantao/valor_diario configurado'));
  }

  return { valido: erros.length === 0, erros, observacoes };
};

/**
 * Valida entradas para cálculo de saldo de pagamento.
 */
export const validarEntradaSaldo = (totalAtendimentos, totalAdiantado = 0, totalPago = 0) => {
  const erros = [];
  if (!isPos(totalAtendimentos)) erros.push('totalAtendimentos deve ser número >= 0');
  if (!isPos(totalAdiantado))    erros.push('totalAdiantado deve ser número >= 0');
  if (!isPos(totalPago))         erros.push('totalPago deve ser número >= 0');
  return { valido: erros.length === 0, erros };
};

/**
 * Valida competência no formato 'MM/YYYY'.
 */
export const validarCompetencia = (mes) => {
  if (!mes) return { valido: false, erros: ['competência é obrigatória'] };
  const match = /^(\d{2})\/(\d{4})$/.test(mes);
  if (!match) return { valido: false, erros: [`formato de competência inválido: "${mes}" (esperado MM/YYYY)`] };
  const [, mm, yyyy] = mes.match(/^(\d{2})\/(\d{4})$/);
  const monthN = parseInt(mm, 10);
  if (monthN < 1 || monthN > 12) return { valido: false, erros: [`mês "${mm}" inválido`] };
  return { valido: true, erros: [] };
};

/**
 * Valida competência no formato 'yyyy-MM' (usado em mesProp).
 */
export const validarCompetenciaISO = (mes) => {
  if (!mes) return { valido: false, erros: ['competência é obrigatória'] };
  const match = /^(\d{4})-(\d{2})$/.test(mes);
  if (!match) return { valido: false, erros: [`formato de competência inválido: "${mes}" (esperado yyyy-MM)`] };
  return { valido: true, erros: [] };
};

/**
 * Valida parâmetros de simulação.
 */
export const validarParamsSimulacao = (cenario, params = {}) => {
  const erros = [];
  if (!isDef(cenario)) erros.push('cenario é obrigatório');

  const cenariosValidos = ['reajuste', 'novo_paciente', 'encerramento', 'alteracao_escala', 'alteracao_custo'];
  if (cenario && !cenariosValidos.includes(cenario)) {
    erros.push(`cenario "${cenario}" inválido — use: ${cenariosValidos.join(', ')}`);
  }

  if (cenario === 'reajuste') {
    if (!isDef(params.percentual) || !isNum(params.percentual)) {
      erros.push('params.percentual obrigatório para simulação de reajuste');
    }
  }

  return { valido: erros.length === 0, erros };
};

/**
 * Valida alíquota de imposto.
 */
export const validarAliquota = (aliquota) => {
  if (aliquota == null) return { valido: true, erros: [], aviso: 'alíquota não informada — usará fallback 15%' };
  if (!isNum(aliquota) || parseFloat(aliquota) < 0 || parseFloat(aliquota) > 100) {
    return { valido: false, erros: ['alíquota deve ser um número entre 0 e 100'] };
  }
  return { valido: true, erros: [] };
};
