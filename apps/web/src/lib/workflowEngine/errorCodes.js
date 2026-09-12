/**
 * workflowEngine/errorCodes.js
 * LEAF NODE — zero imports de outros módulos do workflowEngine
 *
 * Códigos de erro e resultado estruturado do WorkflowEngine.
 * Padrão: WFE001-WFE099 (erros), WFW001-WFW006 (avisos).
 */

// ─── Códigos de erro ────────────────────────────────────────────────────────

export const WF_ERROR_CODES = Object.freeze({
  // Erros de configuração (WFE001-WFE009)
  WFE001: 'WFE001', // Workflow não encontrado no registry
  WFE002: 'WFE002', // Definição de workflow sem etapas
  WFE003: 'WFE003', // Etapa sem handler definido
  WFE004: 'WFE004', // Contexto inválido ou incompleto

  // Erros de execução (WFE010-WFE029)
  WFE010: 'WFE010', // Workflow já em execução (duplicate run)
  WFE011: 'WFE011', // Pré-condição não satisfeita
  WFE012: 'WFE012', // Etapa falhou e não é recuperável
  WFE013: 'WFE013', // Rollback falhou
  WFE014: 'WFE014', // Timeout de execução
  WFE015: 'WFE015', // Workflow cancelado externamente
  WFE016: 'WFE016', // Motor externo retornou erro
  WFE017: 'WFE017', // Dependência circular entre etapas

  // Erros de workflow específicos (WFE030-WFE059)
  WFE030: 'WFE030', // WF-001: Paciente inválido para implantação
  WFE031: 'WFE031', // WF-001: Escala padrão inválida
  WFE032: 'WFE032', // WF-001: Geração de escala falhou
  WFE033: 'WFE033', // WF-002: Proposta inválida para conversão
  WFE034: 'WFE034', // WF-002: Paciente já existe para esta proposta
  WFE035: 'WFE035', // WF-003: Período já gerado
  WFE036: 'WFE036', // WF-003: Sem cuidadoras disponíveis
  WFE037: 'WFE037', // WF-004: Nenhuma cobertura encontrada
  WFE038: 'WFE038', // WF-005: Pagamento duplicado
  WFE039: 'WFE039', // WF-006: Paciente sem tipo de cobrança
  WFE040: 'WFE040', // WF-007: Template não encontrado
  WFE041: 'WFE041', // WF-007: Placeholder não resolvido
  WFE042: 'WFE042', // WF-008: Sem plano vigente para duplicar
  WFE043: 'WFE043', // WF-009: Reajuste retroativo inválido
  WFE044: 'WFE044', // WF-010/011/012/013: Transição de estado inválida
  WFE045: 'WFE045', // WF-014: Cancelamento sem acertos financeiros
  WFE046: 'WFE046', // Funil progressivo — Gate 1 (Lead→Proposta): sem canal de contato
  WFE047: 'WFE047', // Funil progressivo — Gate 2 (Proposta→Contrato): dados contratuais incompletos
  WFE048: 'WFE048', // BUGFIX-003: WF-006 Substituição — candidata inválida/ausente para persistir
  WFE049: 'WFE049', // CONCURRENCY-HARDENING-IMPLEMENTATION-001: WF-009 Reajuste — conflito de concorrência (lost update evitado)
  WFE050: 'WFE050', // GO-LIVE-BLOCKER-CRM-001 (CRM-001/G13): WF-014 Nova Versão de Plano — falha ao criar Aditivo automático de mudança de escopo
  WFE051: 'WFE051', // GO-LIVE-BLOCKER-CRM-001 (CRM-001/G13): WF-014 — conflito de concorrência ao criar nova versão vigente do Plano (índice único)
  WFE052: 'WFE052', // GO-LIVE-BLOCKER-FIN-001 (BUG-012): WF-021 Ativação — falha ao criar Config de Faturamento (etapa passou a ser obrigatória; antes era engolida como aviso)
  WFE053: 'WFE053', // GO-LIVE-BLOCKER-FIN-001 (BUG-012): WF-021 Ativação — falha ao criar Competência Inicial, inclui conflito de concorrência (índice único)
  WFE054: 'WFE054', // GO-LIVE-BLOCKER-OPS-002 (BUG-008): WF-007/WF-008 Alta/Óbito — falha ao cancelar atendimentos futuros do paciente (antes engolida como aviso — dashboard/cobertura continuava contando atendimento "fantasma")

  // Erros de histórico/simulação (WFE060-WFE079)
  WFE060: 'WFE060', // Histórico não encontrado
  WFE061: 'WFE061', // Simulação com dados insuficientes
});

// ─── Códigos de aviso ────────────────────────────────────────────────────────

export const WF_WARNING_CODES = Object.freeze({
  WFW001: 'WFW001', // Etapa ignorada (condição opcional não atendida)
  WFW002: 'WFW002', // Motor retornou aviso (resultado parcial)
  WFW003: 'WFW003', // Rollback não necessário (etapa não executada)
  WFW004: 'WFW004', // Domain Event não publicado (bus indisponível)
  WFW005: 'WFW005', // Histórico não gravado (modo simulação)
  WFW006: 'WFW006', // Retentativa automática realizada
});

// ─── Mensagens descritivas ────────────────────────────────────────────────────

export const WF_MESSAGES = Object.freeze({
  [WF_ERROR_CODES.WFE001]: 'Workflow não encontrado no registry',
  [WF_ERROR_CODES.WFE002]: 'Workflow sem etapas definidas',
  [WF_ERROR_CODES.WFE003]: 'Etapa sem handler definido',
  [WF_ERROR_CODES.WFE004]: 'Contexto inválido ou incompleto',
  [WF_ERROR_CODES.WFE010]: 'Workflow já está em execução',
  [WF_ERROR_CODES.WFE011]: 'Pré-condição não satisfeita',
  [WF_ERROR_CODES.WFE012]: 'Etapa falhou e não pode ser recuperada',
  [WF_ERROR_CODES.WFE013]: 'Rollback falhou — estado pode estar inconsistente',
  [WF_ERROR_CODES.WFE014]: 'Timeout de execução excedido',
  [WF_ERROR_CODES.WFE015]: 'Workflow cancelado',
  [WF_ERROR_CODES.WFE016]: 'Motor externo retornou erro',
  [WF_ERROR_CODES.WFE030]: 'Dados de paciente inválidos para implantação',
  [WF_ERROR_CODES.WFE031]: 'Escala padrão inválida ou incompleta',
  [WF_ERROR_CODES.WFE032]: 'Falha na geração de escala',
  [WF_ERROR_CODES.WFE033]: 'Proposta inválida para conversão',
  [WF_ERROR_CODES.WFE034]: 'Paciente já existe para esta proposta',
  [WF_ERROR_CODES.WFE035]: 'Período já gerado — atendimentos existentes',
  [WF_ERROR_CODES.WFE036]: 'Sem cuidadoras disponíveis para o período',
  [WF_ERROR_CODES.WFE037]: 'Nenhuma cobertura encontrada para o slot',
  [WF_ERROR_CODES.WFE038]: 'Pagamento duplicado no mesmo período',
  [WF_ERROR_CODES.WFE039]: 'Paciente sem tipo de cobrança definido',
  [WF_ERROR_CODES.WFE040]: 'Template de documento não encontrado',
  [WF_ERROR_CODES.WFE041]: 'Placeholder do template não resolvido',
  [WF_ERROR_CODES.WFE042]: 'Sem plano assistencial vigente para duplicar',
  [WF_ERROR_CODES.WFE043]: 'Reajuste com data retroativa inválida',
  [WF_ERROR_CODES.WFE044]: 'Transição de estado operacional inválida',
  [WF_ERROR_CODES.WFE045]: 'Cancelamento requer acertos financeiros pendentes',
  [WF_ERROR_CODES.WFE046]: 'Lead sem canal de contato (telefone, WhatsApp ou e-mail)',
  [WF_ERROR_CODES.WFE047]: 'Proposta com dados contratuais obrigatórios incompletos',
  [WF_ERROR_CODES.WFE048]: 'Substituição sem candidata válida para persistir',
  [WF_ERROR_CODES.WFE049]: 'Reajuste concorrente detectado — outro reajuste já foi aplicado a partir do mesmo valor base. Releia o valor atual do paciente e tente novamente.',
  [WF_ERROR_CODES.WFE050]: 'Falha ao gerar o Aditivo automático de mudança de escopo — a nova versão do Plano Assistencial foi revertida. Tente novamente.',
  [WF_ERROR_CODES.WFE051]: 'Conflito de concorrência detectado: outra alteração já criou uma nova versão vigente para este contrato. Releia o plano atual e tente novamente.',
  [WF_ERROR_CODES.WFE052]: 'Não foi possível criar a Configuração de Faturamento do contrato — a ativação foi revertida. Corrija o problema e tente novamente; nenhum Cliente/Paciente ficou órfão.',
  [WF_ERROR_CODES.WFE053]: 'Não foi possível criar a Competência inicial do contrato — a ativação foi revertida. Corrija o problema e tente novamente; nenhum Cliente/Paciente ficou órfão.',
  [WF_ERROR_CODES.WFE054]: 'Não foi possível cancelar os atendimentos futuros do paciente — a Alta/Óbito foi revertida. Corrija o problema e tente novamente; nenhum atendimento futuro ficou "fantasma".',
  [WF_WARNING_CODES.WFW001]: 'Etapa ignorada (condição opcional não atendida)',
  [WF_WARNING_CODES.WFW002]: 'Motor retornou resultado parcial',
  [WF_WARNING_CODES.WFW003]: 'Rollback não necessário',
  [WF_WARNING_CODES.WFW004]: 'Domain Event não publicado (bus indisponível)',
  [WF_WARNING_CODES.WFW005]: 'Histórico não gravado (modo simulação)',
  [WF_WARNING_CODES.WFW006]: 'Retentativa automática realizada',
});

// ─── Status de execução ───────────────────────────────────────────────────────

export const WF_STATUS = Object.freeze({
  PENDENTE:    'pendente',
  EM_EXECUCAO: 'em_execucao',
  CONCLUIDO:   'concluido',
  CANCELADO:   'cancelado',
  ERRO:        'erro',
  SIMULADO:    'simulado',
});

// ─── Resultados estruturados ──────────────────────────────────────────────────

/**
 * Resultado de sucesso de uma operação do WorkflowEngine.
 * @param {*} dados - Dados retornados pela operação
 * @param {object} [meta] - Metadados opcionais (tempo, etapa, etc)
 */
export function resultadoSucesso(dados, meta = {}) {
  return { ok: true, dados, erro: null, codigo: null, meta };
}

/**
 * Resultado de erro de uma operação do WorkflowEngine.
 * @param {string} codigo - Código WFE/WFW
 * @param {string} mensagem - Mensagem descritiva
 * @param {object} [contexto] - Dados adicionais para diagnóstico
 */
export function resultadoErro(codigo, mensagem, contexto = {}) {
  return {
    ok: false,
    dados: null,
    erro: mensagem || WF_MESSAGES[codigo] || 'Erro desconhecido',
    codigo,
    contexto,
  };
}

/**
 * Resultado de aviso — operação parcialmente bem-sucedida.
 */
export function resultadoAviso(dados, codigoAviso, mensagem, contexto = {}) {
  return {
    ok: true,
    dados,
    erro: null,
    aviso: mensagem || WF_MESSAGES[codigoAviso],
    codigoAviso,
    contexto,
  };
}
