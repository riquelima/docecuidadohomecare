/**
 * clienteEngine/errorCodes.js
 * EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
 *
 * LEAF NODE — zero imports de outros módulos (mesmo padrão de
 * leadEngine/errorCodes.js, estudoComercialEngine/errorCodes.js).
 *
 * Códigos de erro do domínio Cliente. Namespace CL (Cliente),
 * sem colisão com LD (Lead), EC (Estudo Comercial), PE (Pricing),
 * CE (Comercial), FE (Financial).
 */

export const CL_ERROR_CODES = Object.freeze({
  CL001: 'CL001', // nome ausente ou vazio
  CL002: 'CL002', // telefone E email ambos ausentes (ao menos um é obrigatório)
  CL003: 'CL003', // email inválido (formato)
  CL004: 'CL004', // CPF/CNPJ inválido (formato básico)
  CL005: 'CL005', // status inválido (não pertence ao enum permitido)
  CL006: 'CL006', // tentativa de alterar Cliente com status 'inativo' sem reativação explícita
  CL007: 'CL007', // lead_id ausente na criação a partir de Lead (rastreabilidade obrigatória)
});

export const CL_MESSAGES = Object.freeze({
  [CL_ERROR_CODES.CL001]: 'Nome do cliente é obrigatório.',
  [CL_ERROR_CODES.CL002]: 'Ao menos um canal de contato (telefone ou e-mail) é obrigatório.',
  [CL_ERROR_CODES.CL003]: 'E-mail informado possui formato inválido.',
  [CL_ERROR_CODES.CL004]: 'CPF ou CNPJ informado possui formato inválido.',
  [CL_ERROR_CODES.CL005]: 'Status informado não é válido. Valores aceitos: ativo, inativo, prospecto.',
  [CL_ERROR_CODES.CL006]: 'Não é possível alterar um cliente inativo. Reative-o primeiro.',
  [CL_ERROR_CODES.CL007]: 'lead_id é obrigatório ao criar Cliente a partir de um Lead.',
});

/** Status válidos da entidade Cliente. */
export const STATUS_CLIENTE = Object.freeze({
  ATIVO: 'ativo',
  INATIVO: 'inativo',
  PROSPECTO: 'prospecto',
});

/** Resultado de sucesso — mesmo padrão { ok:true, dados } usado em todo o projeto. */
export const resultadoSucesso = (dados) => ({ ok: true, dados });

/** Resultado de erro — mesmo padrão { ok:false, erro:{codigo,mensagem,detalhes?} }. */
export const resultadoErro = (codigo, mensagemExtra, detalhes = {}) => ({
  ok: false,
  erro: {
    codigo,
    mensagem: mensagemExtra || CL_MESSAGES[codigo] || 'Erro desconhecido no domínio Cliente.',
    ...detalhes,
  },
});
