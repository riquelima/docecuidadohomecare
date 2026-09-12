/**
 * auditService.js
 *
 * Registro imutável de alterações de configurações do sistema.
 * Coleção: settings_audit (migration 063 + campos adicionados em 065)
 *
 * Campos adicionados na migration 065:
 *   device, browser, app_version, session_id, ip_hash
 *
 * REGRA: logAudit é fire-and-forget — nunca bloqueia a operação principal.
 * Captura automática de device/browser/session — o caller não precisa passar.
 */

import pb from '@/lib/pocketbaseClient';

// ─── Captura de contexto do cliente ───────────────────────────────────────────
// Capturadas uma vez por sessão de browser e cacheadas em memória.

let _sessionId = null;

function _getSessionId() {
  if (!_sessionId) {
    _sessionId = Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
  return _sessionId;
}

function _getBrowserInfo() {
  try {
    const ua     = navigator.userAgent ?? '';
    const mobile = /Mobi|Android/i.test(ua);
    const device = mobile ? 'mobile' : 'desktop';

    // Parser simplificado — sem dependências externas
    let browser = 'unknown';
    if (/Edg\//i.test(ua))    browser = 'Edge';
    else if (/Chrome/i.test(ua))  browser = 'Chrome';
    else if (/Firefox/i.test(ua)) browser = 'Firefox';
    else if (/Safari/i.test(ua))  browser = 'Safari';

    return { device, browser: `${browser} — ${ua.slice(0, 120)}` };
  } catch {
    return { device: 'unknown', browser: 'unknown' };
  }
}

// Versão do app lida de variável de ambiente Vite (definida no build)
const APP_VERSION = typeof import.meta !== 'undefined'
  ? (import.meta.env?.VITE_APP_VERSION ?? 'dev')
  : 'unknown';

// ─── logAudit ─────────────────────────────────────────────────────────────────

/**
 * Registra uma alteração de configuração.
 * Fire-and-forget — erros são apenas logados no console.
 *
 * @param {object} entry
 *   userId        string — ID do usuário que realizou a ação
 *   userName      string — nome legível (preservado mesmo se usuário for excluído)
 *   origin        'sistema'|'perfil'|'usuario'|'reset'|'importacao'
 *   settingKey    string — chave alterada (ex.: 'company', 'admin.defaultPage')
 *   roleTarget    string|undefined — role afetado (origin='perfil')
 *   valorAnterior any    — valor antes da alteração
 *   valorNovo     any    — valor depois da alteração
 *
 * Os campos device, browser, app_version, session_id são capturados
 * automaticamente — não precisam ser passados pelo caller.
 */
export async function logAudit({
  userId,
  userName,
  origin,
  settingKey,
  roleTarget,
  valorAnterior,
  valorNovo,
}) {
  try {
    const { device, browser } = _getBrowserInfo();

    await pb.collection('settings_audit').create({
      user_id:        userId        ?? '',
      user_name:      userName      ?? '',
      origin:         origin        ?? 'usuario',
      setting_key:    settingKey    ?? '',
      role_target:    roleTarget    ?? '',
      valor_anterior: valorAnterior ?? null,
      valor_novo:     valorNovo     ?? null,
      // Campos adicionados na migration 065
      device,
      browser,
      app_version:    APP_VERSION,
      session_id:     _getSessionId(),
    }, { $autoCancel: false });
  } catch (err) {
    console.warn('[auditService] logAudit falhou (não crítico):', err?.message ?? err);
  }
}

// ─── getAuditLog ──────────────────────────────────────────────────────────────

/**
 * Busca registros de auditoria com paginação e filtros.
 * Apenas admins têm acesso (enforçado pelas API rules da migration 063).
 *
 * @param {object} options
 *   page       number — página (default: 1)
 *   perPage    number — registros por página (default: 25)
 *   origin     string — filtrar por tipo ('' = todos)
 *   userId     string — filtrar por usuário específico ('' = todos)
 *   settingKey string — filtrar por chave ('' = todas)
 * @returns {{ items, totalItems, totalPages, page, perPage }}
 */
export async function getAuditLog({
  page      = 1,
  perPage   = 25,
  origin    = '',
  userId    = '',
  settingKey = '',
} = {}) {
  try {
    const filters = [];
    if (origin)     filters.push(`origin="${origin}"`);
    if (userId)     filters.push(`user_id="${userId}"`);
    if (settingKey) filters.push(`setting_key="${settingKey}"`);

    return await pb.collection('settings_audit').getList(page, perPage, {
      sort:        '-created',
      filter:      filters.join(' && ') || '',
      $autoCancel: false,
    });
  } catch (err) {
    console.warn('[auditService] getAuditLog falhou:', err?.message ?? err);
    return { items: [], totalItems: 0, totalPages: 0, page: 1, perPage };
  }
}
