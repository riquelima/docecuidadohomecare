/**
 * dashboardEngine/errorCodes.js
 * LEAF NODE — zero imports de outros módulos (mesmo padrão de
 * pricingEngine/errorCodes.js, comercialEngine/errorCodes.js).
 *
 * Códigos de erro do Dashboard Executivo (EPIC-DASH-001). Namespace próprio
 * (DE = Dashboard Engine), sem colisão com PE (pricingEngine), CE
 * (comercialEngine), CS/CG/CF (Competência) ou FE/WFE (financialEngine/workflowEngine).
 */

export const DE_ERROR_CODES = Object.freeze({
  DE001: 'DE001', // período inválido (dataFim anterior a dataInicio)
  DE002: 'DE002', // valor de filtro desconhecido/fora do vocabulário aceito
  DE003: 'DE003', // dados brutos ausentes/malformados para agregação
});

export const DE_MESSAGES = Object.freeze({
  [DE_ERROR_CODES.DE001]: 'Período inválido: data final não pode ser anterior à data inicial.',
  [DE_ERROR_CODES.DE002]: 'Valor de filtro desconhecido.',
  [DE_ERROR_CODES.DE003]: 'Dados insuficientes para gerar o dashboard.',
});

/** Converte para número seguro — nunca NaN, nunca lança. */
export const toNum = (v) => {
  const n = Number(v);
  return isNaN(n) ? 0 : n;
};

/** Resultado de sucesso — mesmo padrão { ok:true, dados } usado em todo o projeto. */
export const resultadoSucesso = (dados) => ({ ok: true, dados });

/** Resultado de erro — mesmo padrão { ok:false, erro:{codigo,mensagem} }. */
export const resultadoErro = (codigo, mensagemExtra, detalhes = {}) => ({
  ok: false,
  erro: { codigo, mensagem: mensagemExtra || DE_MESSAGES[codigo] || 'Erro no Dashboard Executivo.', ...detalhes },
});
