/**
 * leadEngine/errorCodes.js
 * LEAF NODE — zero imports de outros módulos (mesmo padrão de
 * estudoComercialEngine/errorCodes.js, pricingEngine/errorCodes.js).
 *
 * Códigos de erro do CRM de Leads (EPIC-CRM-001). Namespace próprio
 * (LD = Lead), sem colisão com EC (estudoComercialEngine), PE (pricingEngine),
 * CE (comercialEngine).
 */

export const LD_ERROR_CODES = Object.freeze({
  LD001: 'LD001', // nome ausente
  LD002: 'LD002', // status novo igual ao atual (transição inexistente)
  LD003: 'LD003', // status ausente/vazio
  LD004: 'LD004', // Lead já convertido (possui estudo_comercial_id) — não pode converter de novo
  LD005: 'LD005', // Lead não encontrado
  LD006: 'LD006', // Lead congelado — não aceita transições (status ganho ou cancelado)
  LD007: 'LD007', // Transição de status não permitida pela máquina de estados
  LD008: 'LD008', // Lead congelado — não aceita novas atividades/estudos
});

export const LD_MESSAGES = Object.freeze({
  [LD_ERROR_CODES.LD001]: 'Nome do Lead é obrigatório.',
  [LD_ERROR_CODES.LD002]: 'O novo status deve ser diferente do status atual.',
  [LD_ERROR_CODES.LD003]: 'Status é obrigatório.',
  [LD_ERROR_CODES.LD004]: 'Este Lead já foi convertido em Estudo Comercial — não é possível converter novamente.',
  [LD_ERROR_CODES.LD005]: 'Lead não encontrado.',
  [LD_ERROR_CODES.LD006]: 'Lead congelado — não aceita mais transições de status.',
  [LD_ERROR_CODES.LD007]: 'Transição de status não permitida no Pipeline Comercial.',
  [LD_ERROR_CODES.LD008]: 'Lead congelado — não aceita novas atividades nem Estudos Comerciais.',
});

/** Resultado de sucesso — mesmo padrão { ok:true, dados } usado em todo o projeto. */
export const resultadoSucesso = (dados) => ({ ok: true, dados });

/** Resultado de erro — mesmo padrão { ok:false, erro:{codigo,mensagem} }. */
export const resultadoErro = (codigo, mensagemExtra, detalhes = {}) => ({
  ok: false,
  erro: { codigo, mensagem: mensagemExtra || LD_MESSAGES[codigo] || 'Erro no Lead.', ...detalhes },
});
