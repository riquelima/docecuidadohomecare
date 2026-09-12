/**
 * searchFavorites.js — Busca Global (Ctrl+K), Fase 1.1 ("Favoritos").
 *
 * Requisito: permitir fixar páginas/comandos/registros como favoritos,
 * exibidos ao abrir Ctrl+K sem pesquisa.
 *
 * Decisão de escopo (Fase 1.1, mesma justificativa de `searchHistory.js`):
 * persistido em `localStorage` (por navegador/dispositivo), não nas
 * preferências sincronizadas do usuário — sincronizar entre dispositivos via
 * `PreferencesContext` exigiria estender `PREFERENCE_DEFAULTS` em
 * `configurationEngine.js`, que está na lista explícita de módulos que esta
 * especificação pede para NÃO alterar. Recomendação de Fase 2: se/quando o
 * Config Engine for evoluído propositalmente para isso, migrar o storage
 * daqui para lá é uma troca de 2 funções (`getFavorites`/`toggleFavorite`),
 * sem tocar em nenhum outro arquivo da Busca Global.
 *
 * Módulo puro/sem React — mesmo padrão de "leaf node" de
 * `normalizeSearchText.js`/`searchHistory.js`, testável isoladamente.
 */

const STORAGE_KEY = 'dc_global_search_favorites_v1';

function safeParse(json) {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function hasLocalStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function entryKey(entry) {
  return `${entry?.type ?? ''}::${entry?.id ?? ''}`;
}

/** @returns {Array<object>} favoritos, ordem de fixação (mais antigo primeiro). */
export function getFavorites() {
  if (!hasLocalStorage()) return [];
  return safeParse(window.localStorage.getItem(STORAGE_KEY));
}

/**
 * @param {{ id: string, type: string }} entry
 * @returns {boolean}
 */
export function isFavorite(entry) {
  if (!entry?.id) return false;
  const key = entryKey(entry);
  return getFavorites().some((item) => entryKey(item) === key);
}

function persist(list) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // localStorage indisponível/cheio — favoritos é conveniência, não crítico; ignora silenciosamente.
  }
}

/**
 * Alterna o estado de favorito de um item (páginas/comandos/registros —
 * qualquer resultado de qualquer Provider serve, o contrato é o mesmo shape
 * de resultado do `GlobalSearchEngine`).
 *
 * @param {{ id: string, type: string, title: string, subtitle?: string, route: string, icon?: string }} entry
 * @returns {Array<object>} lista atualizada de favoritos
 */
export function toggleFavorite(entry) {
  if (!hasLocalStorage() || !entry?.id || !entry?.route) return getFavorites();
  const key = entryKey(entry);
  const current = getFavorites();
  const exists = current.some((item) => entryKey(item) === key);
  const next = exists
    ? current.filter((item) => entryKey(item) !== key)
    : [...current, { id: entry.id, type: entry.type, title: entry.title, subtitle: entry.subtitle, route: entry.route, icon: entry.icon }];
  persist(next);
  return next;
}

/** Remove todos os favoritos (uso: testes/reset). */
export function clearFavorites() {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ver toggleFavorite — mesmo tratamento silencioso.
  }
}

export default getFavorites;
