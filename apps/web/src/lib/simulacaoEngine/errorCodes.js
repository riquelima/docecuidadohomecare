/**
 * simulacaoEngine/errorCodes.js
 * EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
 *
 * LEAF NODE — zero imports de outros módulos.
 *
 * Códigos de erro do domínio Simulação Comercial. Namespace SM (Simulação),
 * sem colisão com CL (Cliente), LD (Lead), EC (Estudo Comercial),
 * PE (Pricing), CE (Comercial), FE (Financial).
 */

export const SM_ERROR_CODES = Object.freeze({
  SM001: 'SM001', // estudo_comercial_id ausente
  SM002: 'SM002', // titulo ausente ou vazio
  SM003: 'SM003', // tipo_atendimento ausente
  SM004: 'SM004', // valor_plantao ausente ou <= 0
  SM005: 'SM005', // transição de status inválida
  SM006: 'SM006', // tentativa de aprovar cenário sem resultado_pricing
  SM007: 'SM007', // tentativa de alterar cenário já aprovado
  SM008: 'SM008', // tentativa de alterar cenário já descartado
  // Bloco A — Entidade Cenário (mig 106, R2.1/R2.2)
  SM009: 'SM009', // tentativa de alterar cenário imutável (enviado/selecionado)
  SM010: 'SM010', // nova versão exige motivo_versao
  // Bloco C — exclusão definitiva (regras de DOMÍNIO, nunca só de UI)
  SM011: 'SM011', // status não permite exclusão definitiva (só rascunho/calculado)
  SM012: 'SM012', // Cenário Base nunca pode ser excluído
  // MISSÃO — ESTABILIZAÇÃO DEFINITIVA DO EDITOR DE CENÁRIOS COMERCIAIS
  // (2026-08-20) — Problema 4/5: um cenário arquivado é terminal por
  // desenho (TRANSICOES_VALIDAS[arquivado] = []) e não pode voltar a
  // participar SILENCIOSAMENTE de uma operação comercial ativa.
  SM013: 'SM013', // tentativa de marcar escolhido_pelo_cliente num cenário terminal (arquivado/descartado)
});

export const SM_MESSAGES = Object.freeze({
  [SM_ERROR_CODES.SM001]: 'Estudo Comercial é obrigatório para criar uma simulação.',
  [SM_ERROR_CODES.SM002]: 'Título do cenário é obrigatório.',
  [SM_ERROR_CODES.SM003]: 'Tipo de atendimento é obrigatório.',
  [SM_ERROR_CODES.SM004]: 'Valor do plantão deve ser maior que zero.',
  [SM_ERROR_CODES.SM005]: 'Transição de status não permitida.',
  [SM_ERROR_CODES.SM006]: 'Não é possível aprovar um cenário sem precificação calculada.',
  [SM_ERROR_CODES.SM007]: 'Não é possível alterar um cenário já aprovado. Crie um novo cenário.',
  [SM_ERROR_CODES.SM008]: 'Não é possível alterar um cenário descartado.',
  [SM_ERROR_CODES.SM009]: 'Este cenário já foi comunicado ao cliente e é imutável — duplique-o ou crie uma nova versão para alterá-lo.',
  [SM_ERROR_CODES.SM010]: 'Informe o motivo da nova versão do cenário (obrigatório para auditoria).',
  [SM_ERROR_CODES.SM011]: 'Somente cenários em rascunho ou calculados podem ser excluídos definitivamente — arquive os demais (nada é perdido).',
  [SM_ERROR_CODES.SM012]: 'O Cenário Base é a origem da negociação e nunca pode ser excluído — arquive-o se necessário.',
  [SM_ERROR_CODES.SM013]: 'Um cenário arquivado não pode ser marcado como escolhido pelo cliente — desarquive-o (crie um novo a partir dele) antes de escolher.',
});

/**
 * Status válidos de um Cenário Comercial (mig 041 + mig 106).
 * Máquina de estados oficial (R2.1, DECISOES_ARQUITETURAIS_CENARIOS.md):
 *   rascunho → calculado → em_negociacao → enviado → selecionado → aprovado
 *                                                                ↘ arquivado
 * ⚠️ DESCARTADO é LEGACY (mig 041) — NÃO utilizar em código novo; o terminal
 * oficial é ARQUIVADO. `normalizarStatusCenario()` (index.js) trata os dois
 * como sinônimos na leitura; dados existentes permanecem válidos.
 */
export const STATUS_SIMULACAO = Object.freeze({
  RASCUNHO: 'rascunho',
  CALCULADO: 'calculado',
  EM_NEGOCIACAO: 'em_negociacao',
  ENVIADO: 'enviado',
  SELECIONADO: 'selecionado',
  APROVADO: 'aprovado',
  ARQUIVADO: 'arquivado',
  DESCARTADO: 'descartado', // LEGACY — ver nota acima
});

/** Alias de domínio (Decisão 1: "Simulação" é a implementação física; o
 *  conceito de negócio é "Cenário Comercial"). Código novo deve importar
 *  STATUS_CENARIO; STATUS_SIMULACAO permanece para os consumidores atuais. */
export const STATUS_CENARIO = STATUS_SIMULACAO;

/** Origens válidas de um cenário (mig 106, campo tipo_origem). */
export const TIPOS_ORIGEM_CENARIO = Object.freeze({
  MANUAL: 'manual',
  DUPLICACAO: 'duplicacao',
  WORKFLOW: 'workflow',
  ISA: 'isa',
  IMPORTACAO: 'importacao',
});

/** Resultado de sucesso — mesmo padrão { ok:true, dados }. */
export const resultadoSucesso = (dados) => ({ ok: true, dados });

/** Resultado de erro — mesmo padrão { ok:false, erro:{codigo,mensagem} }. */
export const resultadoErro = (codigo, mensagemExtra, detalhes = {}) => ({
  ok: false,
  erro: {
    codigo,
    mensagem: mensagemExtra || SM_MESSAGES[codigo] || 'Erro no domínio Simulação.',
    ...detalhes,
  },
});
