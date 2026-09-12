/**
 * permissionsService.js
 *
 * Camada de serviço para autorização baseada em roles (RBAC).
 *
 * Wraps o módulo permissions.js (lib/permissions.js) expondo uma interface:
 *   • Consistente com o padrão dos outros services
 *   • Async-ready (preparado para migrar para PocketBase no futuro)
 *   • Testável unitariamente sem dependência de PocketBase
 *
 * SEPARAÇÃO DE RESPONSABILIDADES:
 *   Visibilidade de módulo por perfil ("este módulo aparece no menu para
 *   este perfil?") é decidida em lib/menuConfig.js/roles.js (RBAC estático),
 *   NÃO por uma preferência da Configuration Engine. O serviço
 *   featureFlagsService.js que existia para isso foi removido na Fase 1.6
 *   (Platform Consolidation) por não ter nenhum consumidor em produção —
 *   ver CONFIGURATION_ENGINE_AUDIT_2026-07-19.md. O campo
 *   profile_preferences.feature_flags (migration 065) permanece na coleção
 *   mas não é mais lido nem gravado por nenhum código do frontend.
 *
 *   Permissions (este arquivo):
 *     "O usuário pode executar esta ação neste módulo?"
 *     Hardcoded na matriz PERMISSIONS. Derivado do role do usuário.
 *     Ex.: coordenacao pode criar escala? ler financeiro? deletar cuidadora?
 *
 * REGRA: não importa PocketBase diretamente — toda a lógica está em permissions.js.
 * A interface async permite futura migração para permissions dinâmicas sem alterar
 * nenhum consumer.
 */

import {
  MODULES,
  ACTIONS,
  PERMISSIONS,
  canDo,
  canReadModule,
  ROLE_DESCRIPTIONS,
  ROLE_COLORS,
  ROLE_COLOR_DEFAULT,
} from '@/lib/permissions.js';

// Re-exports para consumers que precisam apenas das constantes sem o service
export { MODULES, ACTIONS, PERMISSIONS, ROLE_DESCRIPTIONS, ROLE_COLORS, ROLE_COLOR_DEFAULT };

// ─── API síncrona (implementação atual) ──────────────────────────────────────

/**
 * Verifica se um role pode executar uma ação em um módulo.
 * Async por interface — implementação atual é síncrona (matriz hardcoded).
 *
 * @param {string} role    — ex.: 'coordenacao', 'admin', 'financeiro'
 * @param {string} module  — usar MODULES.* (ex.: MODULES.FINANCEIRO)
 * @param {string} action  — usar ACTIONS.* (ex.: ACTIONS.CREATE)
 * @returns {Promise<boolean>}
 *
 * @example
 *   const ok = await can('coordenacao', MODULES.ESCALA, ACTIONS.CREATE);
 */
export async function can(role, module, action) {
  return canDo(role, module, action);
}

/**
 * Versão síncrona de can() para uso em guards e helpers de render.
 * Use can() (async) em hooks e effects; canSync() em funções de render.
 *
 * @param {string} role
 * @param {string} module
 * @param {string} action
 * @returns {boolean}
 */
export function canSync(role, module, action) {
  return canDo(role, module, action);
}

/**
 * Retorna as permissões completas de um role: { module: ['read','create',...] }.
 * Útil para auditoria, debug e configurações.
 *
 * @param {string} role
 * @returns {Promise<object>} — PERMISSIONS[role] ou {} se role desconhecido
 */
export async function getPermissions(role) {
  return PERMISSIONS[role] ?? {};
}

/**
 * Retorna os módulos que o role pode ler (pelo menos READ).
 *
 * @param {string} role
 * @returns {Promise<string[]>} — lista de nomes de módulo (valores de MODULES)
 */
export async function getModulesForRole(role) {
  return Object.values(MODULES).filter(mod => canReadModule(role, mod));
}

/**
 * Verifica se o role tem pelo menos permissão de leitura em um módulo.
 *
 * @param {string} role
 * @param {string} module
 * @returns {Promise<boolean>}
 */
export async function canRead(role, module) {
  return canReadModule(role, module);
}

/**
 * Retorna true se o role tem acesso de escrita (create ou update) em um módulo.
 *
 * @param {string} role
 * @param {string} module
 * @returns {Promise<boolean>}
 */
export async function canWrite(role, module) {
  return canDo(role, module, ACTIONS.CREATE) || canDo(role, module, ACTIONS.UPDATE);
}

/**
 * Retorna true se o role pode excluir registros em um módulo.
 *
 * @param {string} role
 * @param {string} module
 * @returns {Promise<boolean>}
 */
export async function canDelete(role, module) {
  return canDo(role, module, ACTIONS.DELETE);
}

/**
 * Diagnóstico: retorna a matriz completa de um role em formato legível.
 * Uso exclusivo em debug e páginas de administração.
 *
 * @param {string} role
 * @returns {Promise<Array<{ module, actions }>>}
 */
export async function getPermissionMatrix(role) {
  const perms = PERMISSIONS[role] ?? {};
  return Object.entries(perms).map(([module, actions]) => ({
    module,
    actions: [...actions],
    canRead:   actions.includes(ACTIONS.READ),
    canCreate: actions.includes(ACTIONS.CREATE),
    canUpdate: actions.includes(ACTIONS.UPDATE),
    canDelete: actions.includes(ACTIONS.DELETE),
  }));
}
