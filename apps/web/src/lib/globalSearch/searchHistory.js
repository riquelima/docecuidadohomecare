/**
 * searchHistory.js — Busca Global (Ctrl+K), Fase 1.1 ("Histórico").
 *
 * Requisito: ao abrir Ctrl+K sem pesquisa, mostrar "Recentes" — os últimos
 * itens que o usuário efetivamente ABRIU pela busca (não os termos digitados
 * — é o padrão já familiar de paletas de comando: mostrar pra onde você foi,
 * não o que você escreveu). Persistência: `localStorage`, máximo 20
 * registros, sem duplicados (reabrir o mesmo item só move ele pro topo).
 *
 * Decisão de escopo (Fase 1.1, documentada): o histórico fica em
 * `localStorage` (por navegador/dispositivo), não nas preferências
 * sincronizadas do usuário (`PreferencesContext`/`configurationEngine.js`).
 * Sincronizar entre dispositivos exigiria estender `PREFERENCE_DEFAULTS` —
 * e "Config Engine" está explicitamente na lista de módulos que esta
 * especificação pede para NÃO alterar. Ver mesma decisão em
 * `searchFavorites.js`, com a mesma justificativa.
 *
 * Módulo puro/sem React — mesmo padrão de "leaf node" de
 * `normalizeSearchText.js`, testável isoladamente.
 */

const STORAGE_KEY = 'dc_global_search_recent_v1';
const MAX_ENTRIES = 20;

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

/** Chave de deduplicação de um item de resultado (categoria + id). */
function entryKey(entry) {
  return `${entry?.type ?? ''}::${entry?.id ?? ''}`;
}

/**
 * @returns {Array<object>} itens recentes, mais recente primeiro (cópia —
 * seguro mutar o retorno sem afetar o storage).
 */
export function getRecentSearches() {
  if (!hasLocalStorage()) return [];
  return safeParse(window.localStorage.getItem(STORAGE_KEY));
}

/**
 * Registra um item aberto pela busca. Sem duplicados (mesma categoria+id
 * some da posição antiga e volta pro topo); teto de 20 (o mais antigo cai
 * fora quando o teto é ultrapassado).
 *
 * @param {{ id: string, type: string, title: string, subtitle?: string, route: string, icon?: string }} entry
 */
export function addRecentSearch(entry) {
  if (!hasLocalStorage() || !entry?.id || !entry?.route) return;
  const key = entryKey(entry);
  const current = getRecentSearches().filter((item) => entryKey(item) !== key);
  const next = [
    { id: entry.id, type: entry.type, title: entry.title, subtitle: entry.subtitle, route: entry.route, icon: entry.icon },
    ...current,
  ].slice(0, MAX_ENTRIES);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // localStorage indisponível/cheio — histórico é conveniência, não crítico; ignora silenciosamente.
  }
}

/** Limpa todo o histórico (uso: botão "Limpar recentes", testes). */
export function clearRecentSearches() {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ver addRecentSearch — mesmo tratamento silencioso.
  }
}

export default getRecentSearches;
