/**
 * estudoComercialEngine/errorCodes.js
 * LEAF NODE — zero imports de outros módulos (mesmo padrão de
 * pricingEngine/errorCodes.js, comercialEngine/errorCodes.js, competenciaEngine).
 *
 * Códigos de erro do núcleo comercial único "Estudo Comercial" (EPIC-CORE-001).
 * Namespace próprio (EC = Estudo Comercial), sem colisão com PE (pricingEngine),
 * CE (comercialEngine), CS/CG/CF (Competência) ou FE/WFE (financialEngine/workflowEngine).
 */

export const EC_ERROR_CODES = Object.freeze({
  EC001: 'EC001', // numero_estudo ausente
  EC002: 'EC002', // versão inválida (menor que 1 ou não numérica)
  EC003: 'EC003', // já existe uma versão vigente para este numero_estudo (violação de invariante)
  EC004: 'EC004', // entrada de precificação ausente/insuficiente (repassada ao pricingEngine)
  EC005: 'EC005', // tentativa de publicar Proposta a partir de Estudo sem pricing_atual calculado
  EC006: 'EC006', // estudo não encontrado
  EC007: 'EC007', // paciente_nome ausente no EC (obrigatório para avançar)
  EC008: 'EC008', // lead_id ausente na criação a partir de Lead (rastreabilidade)
  EC009: 'EC009', // cenário de simulação não encontrado no EC
  EC010: 'EC010', // nenhum cenário aprovado — não pode gerar Proposta
});

export const EC_MESSAGES = Object.freeze({
  [EC_ERROR_CODES.EC001]: 'Número do Estudo Comercial é obrigatório.',
  [EC_ERROR_CODES.EC002]: 'Versão do Estudo Comercial deve ser um número inteiro ≥ 1.',
  [EC_ERROR_CODES.EC003]: 'Já existe uma versão vigente para este Estudo Comercial — encerre-a antes de ativar outra.',
  [EC_ERROR_CODES.EC004]: 'Dados insuficientes para calcular a precificação do Estudo Comercial.',
  [EC_ERROR_CODES.EC005]: 'O Estudo Comercial precisa de uma precificação calculada antes de ser publicado como Proposta.',
  [EC_ERROR_CODES.EC006]: 'Estudo Comercial não encontrado.',
  [EC_ERROR_CODES.EC007]: 'Nome do paciente é obrigatório no Estudo Comercial.',
  [EC_ERROR_CODES.EC008]: 'lead_id é obrigatório ao criar Estudo Comercial a partir de um Lead.',
  [EC_ERROR_CODES.EC009]: 'Cenário de simulação não encontrado.',
  [EC_ERROR_CODES.EC010]: 'Nenhum cenário aprovado — não é possível gerar Proposta.',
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
  erro: { codigo, mensagem: mensagemExtra || EC_MESSAGES[codigo] || 'Erro no Estudo Comercial.', ...detalhes },
});
