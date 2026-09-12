/**
 * pricingEngine/errorCodes.js
 * LEAF NODE — zero imports de outros módulos (mesmo padrão de
 * comercialEngine/errorCodes.js, competenciaEngine, financialEngine/errorCodes.js).
 *
 * Códigos de erro do Motor Oficial de Precificação Comercial (EPIC-COM-002).
 * Namespace próprio (PE = Pricing Engine), sem colisão com CE (comercialEngine),
 * CS/CG/CF (Competência) ou FE/WFE (financialEngine/workflowEngine).
 */

export const PE_ERROR_CODES = Object.freeze({
  PE001: 'PE001', // valorPlantao ausente, zero ou negativo
  PE002: 'PE002', // quantidade (personalizada ou calculada) menor ou igual a zero / negativa
  PE003: 'PE003', // tipoAtendimento desconhecido
  PE004: 'PE004', // periodicidade ou ciclo desconhecidos
  PE005: 'PE005', // escala/período incoerente (ex.: dataFim antes de dataInicio)
  PE006: 'PE006', // diasSelecionados ausente/vazio/inválido (dias personalizados)
  PE007: 'PE007', // quantidadePersonalizada ausente (quantidade personalizada)
  PE008: 'PE008', // período (dataInicio/dataFim) obrigatório e ausente
});

export const PE_MESSAGES = Object.freeze({
  [PE_ERROR_CODES.PE001]: 'Valor do plantão é obrigatório e deve ser maior que zero.',
  [PE_ERROR_CODES.PE002]: 'Quantidade deve ser maior que zero — nunca negativa.',
  [PE_ERROR_CODES.PE003]: 'Tipo de atendimento desconhecido.',
  [PE_ERROR_CODES.PE004]: 'Periodicidade ou ciclo desconhecidos.',
  [PE_ERROR_CODES.PE005]: 'Escala/período incoerente.',
  [PE_ERROR_CODES.PE006]: 'Selecione ao menos um dia da semana válido (0-6) para "dias personalizados".',
  [PE_ERROR_CODES.PE007]: 'Quantidade personalizada é obrigatória para este tipo de atendimento.',
  [PE_ERROR_CODES.PE008]: 'Período (dataInicio/dataFim) é obrigatório para este tipo de atendimento.',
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
  erro: { codigo, mensagem: mensagemExtra || PE_MESSAGES[codigo] || 'Erro de precificação.', ...detalhes },
});
