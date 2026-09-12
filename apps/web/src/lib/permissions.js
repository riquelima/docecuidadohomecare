
// ─── permissions.js — Fonte única de verdade para autorização ─────────────────
//
// Sprint 4 — Consolidação do RBAC
//
// Este arquivo é a FONTE ÚNICA DE VERDADE para todas as decisões de permissão
// do SalutisCareOS. Toda lógica de autorização deve ser derivada daqui.
//
// Arquitetura em duas camadas:
//   1. PERMISSIONS (este arquivo) — permissões por módulo funcional (UI)
//   2. ROUTE_ROLES (roles.js)     — controle de acesso por rota (guards)
//      → roles.js deriva seus helpers a partir deste arquivo
//
// Para alterar qualquer permissão no sistema, modifique apenas este arquivo.
// As permissões na camada de API (PocketBase) são definidas na migration 019
// e devem refletir a mesma matriz aqui definida.
//

// ─── Módulos funcionais ───────────────────────────────────────────────────────
// Cada módulo agrupa um conjunto de funcionalidades relacionadas.
export const MODULES = Object.freeze({
  CONFIGURACOES: 'configuracoes', // usuários, backup, configurações do sistema
  FINANCEIRO:    'financeiro',    // pagamentos, recebimentos, despesas, adiantamentos
  OPERACIONAL:   'operacional',   // escalas, atendimentos, alertas, pendências
  PACIENTES:     'pacientes',     // cadastro e gestão de pacientes
  CUIDADORAS:    'cuidadoras',    // cadastro e gestão de profissionais
  COMERCIAL:     'comercial',     // propostas e conversão em contratos
  ASSISTENCIAL:  'assistencial',  // planos assistenciais, eventos, agenda clínica
  RH:            'rh',            // documentos de cuidadoras, gestão de RH
  RELATORIOS:    'relatorios',    // relatórios, histórico e análises
  DASHBOARD:     'dashboard',     // visão geral (acessível a maioria dos perfis)
  CRM:           'crm',           // EPIC-CRM-001 — Leads e Pipeline Comercial (porta de entrada da Jornada)
});

// ─── Ações disponíveis ────────────────────────────────────────────────────────
export const ACTIONS = Object.freeze({
  READ:   'read',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
});

// Conjuntos de ações pré-definidos (usados internamente na matriz)
const FULL  = Object.freeze(['read', 'create', 'update', 'delete']);
const READ  = Object.freeze(['read']);
const WRITE = Object.freeze(['read', 'create', 'update']);  // sem delete
const NONE  = Object.freeze([]);

// ─── Matriz de permissões ─────────────────────────────────────────────────────
// PERMISSIONS[role][module] → array de ACTIONS permitidas
//
// Alinhado com as API rules definidas na migration 019 (Sprint 3).
// Alterações aqui devem ser refletidas também na migration do PocketBase.
//
//  FULL  = ['read','create','update','delete']
//  WRITE = ['read','create','update']  (sem delete — para módulos com restrição extra)
//  READ  = ['read']
//  NONE  = []
//
export const PERMISSIONS = Object.freeze({

  admin: {
    // Admin tem acesso irrestrito a tudo
    [MODULES.CONFIGURACOES]: FULL,
    [MODULES.FINANCEIRO]:    FULL,
    [MODULES.OPERACIONAL]:   FULL,
    [MODULES.PACIENTES]:     FULL,
    [MODULES.CUIDADORAS]:    FULL,
    [MODULES.COMERCIAL]:     FULL,
    [MODULES.ASSISTENCIAL]:  FULL,
    [MODULES.RH]:            FULL,
    [MODULES.RELATORIOS]:    FULL,
    [MODULES.DASHBOARD]:     FULL,
    [MODULES.CRM]:           FULL,
  },

  financeiro: {
    // Financeiro: módulo financeiro completo + leitura operacional/assistencial
    [MODULES.CONFIGURACOES]: NONE,
    [MODULES.FINANCEIRO]:    FULL,
    [MODULES.OPERACIONAL]:   READ,
    [MODULES.PACIENTES]:     READ,
    [MODULES.CUIDADORAS]:    READ,
    [MODULES.COMERCIAL]:     READ,
    [MODULES.ASSISTENCIAL]:  READ,
    [MODULES.RH]:            READ,
    [MODULES.RELATORIOS]:    FULL,
    [MODULES.DASHBOARD]:     READ,
    [MODULES.CRM]:           READ,
  },

  coordenacao: {
    // Coordenação: gestão operacional completa + leitura financeira.
    // EPIC-CRM-001: também assume o papel de supervisão do Pipeline
    // Comercial ("Supervisor" citado na EPIC não é um perfil real do
    // sistema — mapeado para 'coordenacao', decisão confirmada pelo usuário).
    [MODULES.CONFIGURACOES]: NONE,
    [MODULES.FINANCEIRO]:    READ,
    [MODULES.OPERACIONAL]:   FULL,
    [MODULES.PACIENTES]:     FULL,
    [MODULES.CUIDADORAS]:    FULL,
    [MODULES.COMERCIAL]:     READ,
    [MODULES.ASSISTENCIAL]:  READ,
    [MODULES.RH]:            READ,
    [MODULES.RELATORIOS]:    READ,
    [MODULES.DASHBOARD]:     READ,
    [MODULES.CRM]:           FULL,
  },

  enfermagem: {
    // Enfermagem: gestão assistencial completa + leitura operacional/pacientes
    [MODULES.CONFIGURACOES]: NONE,
    [MODULES.FINANCEIRO]:    NONE,
    [MODULES.OPERACIONAL]:   READ,
    [MODULES.PACIENTES]:     READ,
    [MODULES.CUIDADORAS]:    READ,
    [MODULES.COMERCIAL]:     READ,
    [MODULES.ASSISTENCIAL]:  FULL,
    [MODULES.RH]:            READ,
    [MODULES.RELATORIOS]:    READ,
    [MODULES.DASHBOARD]:     READ,
    [MODULES.CRM]:           NONE,
  },

  comercial: {
    // Comercial: gestão de propostas + criação de pacientes (conversão de proposta)
    // + gestão completa do CRM de Leads (EPIC-CRM-001 — porta de entrada da Jornada).
    [MODULES.CONFIGURACOES]: NONE,
    [MODULES.FINANCEIRO]:    NONE,
    [MODULES.OPERACIONAL]:   NONE,
    [MODULES.PACIENTES]:     WRITE, // pode criar, não excluir
    [MODULES.CUIDADORAS]:    NONE,
    [MODULES.COMERCIAL]:     FULL,
    [MODULES.ASSISTENCIAL]:  READ,
    [MODULES.RH]:            NONE,
    [MODULES.RELATORIOS]:    NONE,
    [MODULES.DASHBOARD]:     READ,
    [MODULES.CRM]:           FULL,
  },

  rh: {
    // RH: gestão de cuidadoras, documentos e profissionais
    [MODULES.CONFIGURACOES]: NONE,
    [MODULES.FINANCEIRO]:    NONE,
    [MODULES.OPERACIONAL]:   NONE,
    [MODULES.PACIENTES]:     READ,
    [MODULES.CUIDADORAS]:    FULL,
    [MODULES.COMERCIAL]:     NONE,
    [MODULES.ASSISTENCIAL]:  NONE,
    [MODULES.RH]:            FULL,
    [MODULES.RELATORIOS]:    NONE,
    [MODULES.DASHBOARD]:     READ,
    [MODULES.CRM]:           NONE,
  },

  cuidador: {
    // Cuidador: apenas dashboard — módulo específico planejado para Sprint futura
    [MODULES.CONFIGURACOES]: NONE,
    [MODULES.FINANCEIRO]:    NONE,
    [MODULES.OPERACIONAL]:   NONE,
    [MODULES.PACIENTES]:     NONE,
    [MODULES.CUIDADORAS]:    NONE,
    [MODULES.COMERCIAL]:     NONE,
    [MODULES.ASSISTENCIAL]:  NONE,
    [MODULES.RH]:            NONE,
    [MODULES.RELATORIOS]:    NONE,
    [MODULES.DASHBOARD]:     READ,
    [MODULES.CRM]:           NONE,
  },

  visualizacao: {
    // Visualização: somente leitura — pacientes, dashboard e CRM
    [MODULES.CONFIGURACOES]: NONE,
    [MODULES.FINANCEIRO]:    NONE,
    [MODULES.OPERACIONAL]:   NONE,
    [MODULES.PACIENTES]:     READ,
    [MODULES.CUIDADORAS]:    NONE,
    [MODULES.COMERCIAL]:     NONE,
    [MODULES.ASSISTENCIAL]:  NONE,
    [MODULES.RH]:            NONE,
    [MODULES.RELATORIOS]:    NONE,
    [MODULES.DASHBOARD]:     READ,
    [MODULES.CRM]:           READ,
  },

});

// ─── Funções de verificação ───────────────────────────────────────────────────

/**
 * Verifica se um perfil pode executar uma ação em um módulo.
 *
 * @param {string} role    - Role do usuário (ex: 'coordenacao')
 * @param {string} module  - Módulo alvo (use MODULES.*)
 * @param {string} action  - Ação (use ACTIONS.*)
 * @returns {boolean}
 */
export const canDo = (role, module, action) => {
  if (role === 'admin') return true;
  if (!role) return false;
  const modulePerms = PERMISSIONS[role]?.[module];
  if (!modulePerms) return false;
  return modulePerms.includes(action);
};

/**
 * Verifica se o perfil pode ler qualquer coisa do módulo.
 *
 * @param {string} role
 * @param {string} module
 * @returns {boolean}
 */
export const canReadModule = (role, module) =>
  canDo(role, module, ACTIONS.READ);

// ─── Dados de apresentação ────────────────────────────────────────────────────
// Centralizados aqui para eliminar duplicação entre UsuariosPage e ConfiguracoesPage.

/**
 * Descrições textuais de cada perfil.
 * Usadas nos formulários de criação/edição de usuários.
 */
export const ROLE_DESCRIPTIONS = Object.freeze({
  admin:        'Acesso total ao sistema, incluindo usuários, configurações, backup e todas as operações.',
  financeiro:   'Acessa pagamentos, adiantamentos, despesas, recebimentos, fluxo de caixa e relatórios. Sem acesso a escalas ou configurações.',
  coordenacao:  'Gestão operacional completa: escalas, pacientes, alertas, pendências e profissionais. Leitura financeira sem escrita.',
  enfermagem:   'Gestão de planos assistenciais, eventos e agenda clínica. Leitura de pacientes e profissionais.',
  comercial:    'Gestão de propostas comerciais e criação de novos pacientes a partir de conversão de proposta.',
  rh:           'Gestão de profissionais, documentos e módulo de RH. Sem acesso financeiro.',
  cuidador:     'Acesso ao dashboard. Módulo específico de profissional em desenvolvimento para versão futura.',
  visualizacao: 'Somente leitura — visualiza pacientes e dashboard. Sem acesso a dados financeiros, escalas ou configurações.',
});

/**
 * Classes CSS Tailwind para badges de perfil.
 * Fonte única — importar em vez de redefinir em cada componente.
 */
export const ROLE_COLORS = Object.freeze({
  admin:        'bg-primary/10 text-primary border-primary/20',
  financeiro:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  coordenacao:  'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  enfermagem:   'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
  comercial:    'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  rh:           'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  cuidador:     'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  visualizacao: 'bg-gray-100 text-gray-600 dark:bg-gray-800/50 dark:text-gray-400',
});

// Cor padrão para roles desconhecidos ou sem valor
export const ROLE_COLOR_DEFAULT = 'bg-muted text-muted-foreground';
