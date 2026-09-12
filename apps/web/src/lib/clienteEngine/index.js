/**
 * clienteEngine/index.js
 * EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
 *
 * Engine PURO — zero IO, zero PocketBase, zero React. Mesmo contrato de
 * pureza de leadEngine/pricingEngine/competenciaEngine.
 *
 * Responsabilidade: validações estruturais de criação e atualização da
 * entidade Cliente. Não decide QUANDO criar o Cliente (isso é responsabilidade
 * do workflow CONVERSAO_PROPOSTA via clienteService) — apenas valida se os
 * dados estão corretos para a operação solicitada.
 *
 * Referência de domínio: docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Cliente"
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 */

import {
  CL_ERROR_CODES,
  CL_MESSAGES,
  STATUS_CLIENTE,
  resultadoSucesso,
  resultadoErro,
} from './errorCodes.js';

// ─── Helpers internos ─────────────────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validação básica de CPF (11 dígitos) ou CNPJ (14 dígitos).
 * Não valida dígitos verificadores — apenas formato mínimo.
 * Aceita com ou sem pontuação.
 */
function validarFormatoCpfCnpj(valor) {
  if (!valor) return true; // campo opcional — ausência não é erro de formato
  const soDigitos = valor.replace(/\D/g, '');
  return soDigitos.length === 11 || soDigitos.length === 14;
}

const STATUS_VALIDOS = Object.values(STATUS_CLIENTE);

// ─── Validações públicas ──────────────────────────────────────────────────────

/**
 * Valida os campos obrigatórios para criação de um Cliente.
 * Chamada pelo clienteService antes de persistir.
 *
 * @param {{ nome?: string, telefone?: string, whatsapp?: string, email?: string,
 *           cpf_cnpj?: string, lead_id?: string }} dados
 * @param {{ exigirLeadId?: boolean }} opcoes — exigirLeadId=true quando a criação
 *   é a partir de um Lead (rastreabilidade obrigatória); false quando Cliente
 *   existente abre novo EC diretamente.
 */
export function validarCriacaoCliente(dados = {}, opcoes = {}) {
  const { nome, telefone, whatsapp, email, cpf_cnpj, lead_id } = dados;
  const { exigirLeadId = false } = opcoes;

  // CL001 — nome obrigatório
  if (!nome || !String(nome).trim()) {
    return resultadoErro(CL_ERROR_CODES.CL001);
  }

  // CL002 — ao menos um canal de contato
  const temTelefone = telefone && String(telefone).trim();
  const temWhatsapp = whatsapp && String(whatsapp).trim();
  const temEmail = email && String(email).trim();
  if (!temTelefone && !temWhatsapp && !temEmail) {
    return resultadoErro(CL_ERROR_CODES.CL002);
  }

  // CL003 — email válido (se informado)
  if (temEmail && !EMAIL_REGEX.test(email.trim())) {
    return resultadoErro(CL_ERROR_CODES.CL003);
  }

  // CL004 — CPF/CNPJ válido (se informado)
  if (cpf_cnpj && !validarFormatoCpfCnpj(cpf_cnpj)) {
    return resultadoErro(CL_ERROR_CODES.CL004);
  }

  // CL007 — lead_id obrigatório quando criação é a partir de Lead
  if (exigirLeadId && !lead_id) {
    return resultadoErro(CL_ERROR_CODES.CL007);
  }

  return resultadoSucesso(true);
}

/**
 * Valida campos para atualização de um Cliente existente.
 * Não permite alteração de Cliente inativo sem reativação explícita.
 *
 * @param {{ status?: string }} clienteAtual — registro atual do banco
 * @param {{ nome?: string, email?: string, cpf_cnpj?: string, status?: string }} patch
 */
export function validarAtualizacaoCliente(clienteAtual = {}, patch = {}) {
  // CL006 — não pode alterar cliente inativo (exceto se o próprio patch estiver reativando)
  if (clienteAtual.status === STATUS_CLIENTE.INATIVO && patch.status !== STATUS_CLIENTE.ATIVO) {
    return resultadoErro(CL_ERROR_CODES.CL006);
  }

  // CL001 — se nome estiver no patch, não pode ser vazio
  if ('nome' in patch && (!patch.nome || !String(patch.nome).trim())) {
    return resultadoErro(CL_ERROR_CODES.CL001);
  }

  // CL003 — email válido (se informado no patch)
  if (patch.email && !EMAIL_REGEX.test(String(patch.email).trim())) {
    return resultadoErro(CL_ERROR_CODES.CL003);
  }

  // CL004 — CPF/CNPJ válido (se informado no patch)
  if (patch.cpf_cnpj && !validarFormatoCpfCnpj(patch.cpf_cnpj)) {
    return resultadoErro(CL_ERROR_CODES.CL004);
  }

  // CL005 — status válido (se informado no patch)
  if (patch.status && !STATUS_VALIDOS.includes(patch.status)) {
    return resultadoErro(CL_ERROR_CODES.CL005);
  }

  return resultadoSucesso(true);
}

/**
 * Valida se um status informado é válido para a entidade Cliente.
 *
 * @param {string} status
 */
export function validarStatusCliente(status) {
  if (!status || !STATUS_VALIDOS.includes(status)) {
    return resultadoErro(CL_ERROR_CODES.CL005);
  }
  return resultadoSucesso(true);
}

/**
 * Monta o payload de criação do Cliente a partir dos dados de um Lead.
 * Tradução pura de formato — zero lógica de negócio, zero IO.
 * Usado pelo workflow CONVERSAO_PROPOSTA no momento do aceite.
 *
 * @param {{ nome, telefone, whatsapp, email, cidade, estado, bairro }} lead
 * @param {string} operadorId — quem criou
 * @returns {object} payload pronto para persistência (sem id)
 */
export function montarClienteDeLeadData(lead = {}, operadorId) {
  return {
    nome: lead.nome || '',
    telefone: lead.telefone || '',
    whatsapp: lead.whatsapp || '',
    email: lead.email || '',
    cidade: lead.cidade || '',
    estado: lead.estado || '',
    bairro: lead.bairro || '',
    lead_id: lead.id || '',
    status: STATUS_CLIENTE.ATIVO,
    criado_por: operadorId || '',
    // Campos opcionais que serão preenchidos posteriormente pelo usuário:
    // cpf_cnpj, parentesco_paciente, endereco, cep, complemento,
    // melhor_horario_contato, responsavel_financeiro, observacoes
  };
}

// ─── Exports nomeados (para consumo externo via index.js público) ────────────

export { CL_ERROR_CODES, CL_MESSAGES, STATUS_CLIENTE, resultadoSucesso, resultadoErro };
