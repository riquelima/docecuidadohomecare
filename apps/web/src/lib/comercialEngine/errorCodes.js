/**
 * comercialEngine/errorCodes.js
 * LEAF NODE — zero imports de outros módulos.
 *
 * Códigos de erro do comercialEngine (TASK-COMERCIAL-002).
 * Padrão: COM001-COM099, mesma convenção de errorCodes.js dos demais motores
 * (workflowEngine/errorCodes.js, escalaEngine, etc.) — namespace próprio, sem
 * colisão de significado com WFE/WFW (WorkflowEngine) ou outros motores.
 */

export const CE_ERROR_CODES = Object.freeze({
  COM001: 'COM001', // Tipo de cobrança/config sem mapeamento automático (não elegível)
  COM002: 'COM002', // Valor comercial ausente ou zero
  COM003: 'COM003', // Mais de um contrato ativo encontrado — inconsistência, não corrigida automaticamente
  COM004: 'COM004', // atualizarContratoCompleto chamado sem contrato ativo existente
  COM005: 'COM005', // criarContratoCompleto chamado com contrato ativo já existente
  COM006: 'COM006', // Falha inesperada de leitura/escrita no PocketBase
  COM007: 'COM007', // Parâmetro obrigatório ausente (pacienteId/contratoId)
  COM008: 'COM008', // TASK-FIN-001: Mais de uma config_faturamento ativa para o mesmo contrato — inconsistência, não corrigida automaticamente
});

export const CE_MESSAGES = Object.freeze({
  [CE_ERROR_CODES.COM001]: 'Forma de cobrança não é migrada automaticamente — configure manualmente em Configuração Financeira.',
  [CE_ERROR_CODES.COM002]: 'Valor comercial ausente ou zero — nada a sincronizar ainda.',
  [CE_ERROR_CODES.COM003]: 'Paciente tem mais de um contrato ativo simultâneo — inconsistência não corrigida automaticamente.',
  [CE_ERROR_CODES.COM004]: 'Nenhum contrato ativo encontrado para atualizar.',
  [CE_ERROR_CODES.COM005]: 'Já existe contrato ativo para este paciente.',
  [CE_ERROR_CODES.COM006]: 'Falha inesperada ao gravar Contrato/Configuração de Faturamento.',
  [CE_ERROR_CODES.COM007]: 'pacienteId/contratoId é obrigatório.',
  [CE_ERROR_CODES.COM008]: 'Contrato tem mais de uma configuração de faturamento ativa simultânea — inconsistência não corrigida automaticamente.',
});

/**
 * TASK-FIN-001 — estados possíveis de `validarConfiguracaoComercial()`. Só `OK`
 * significa "pronto para uso por um motor de cálculo" (`utilizavel: true`); os
 * demais são estados legítimos (não são erro) que o chamador deve tratar sem
 * assumir que existe configuração pronta.
 */
export const STATUS_CONFIG_COMERCIAL = Object.freeze({
  SEM_CONTRATO: 'sem_contrato',               // paciente sem contrato ativo (pré-cadastro/avaliação — estado legítimo)
  CONTRATO_SEM_CONFIG: 'contrato_sem_config', // contrato ativo, mas nenhuma config_faturamento ativa vinculada
  CONFIG_VENCIDA: 'config_vencida',           // config ativa, mas vigencia_fim já passou
  OK: 'ok',                                   // exatamente 1 contrato ativo + 1 config ativa + não vencida
});
