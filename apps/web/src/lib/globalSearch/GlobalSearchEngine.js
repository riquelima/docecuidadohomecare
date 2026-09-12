/**
 * GlobalSearchEngine.js — Busca Global (Ctrl+K), Fase 1 → HOTFIX de
 * relevância ("BUSCA GLOBAL — HOTFIX DE RELEVÂNCIA").
 *
 * Orquestra a busca: normaliza o termo, pergunta ao `SearchProviderRegistry`
 * quais Providers o role atual pode ver (RBAC — requisito "obrigatório: todo
 * resultado deve passar pelo RBAC"), roda todos em paralelo, e devolve os
 * resultados já RANQUEADOS GLOBALMENTE (não mais agrupados por categoria —
 * ver seção "HOTFIX — ranking global" abaixo).
 *
 * O Engine NUNCA importa um Service ou toca uma collection do PocketBase
 * diretamente — toda leitura de dado passa por um Provider, obtido só
 * através do Registry (arquitetura desacoplada pedida na especificação).
 *
 * Cache local de pesquisas recentes (requisito de performance): um cache em
 * memória, por (role + termo normalizado), com TTL curto — cobre o caso comum
 * de reabrir a busca e repetir/ajustar o mesmo termo sem esperar de novo os
 * Providers. Cancelamento de requisições desatualizadas (o usuário digitou de
 * novo antes da resposta anterior voltar) é responsabilidade de quem chama o
 * Engine (`hooks/useGlobalSearch.js`, via token de requisição) — o Engine em
 * si é stateless por chamada, o que o torna testável sem mocks de timer/rede.
 *
 * HOTFIX — ranking global (motivo): a homologação da Fase 2 relatou que
 * buscar "Sistema" não trazia esse resultado como o primeiro/mais óbvio —
 * porque cada categoria (Provider) era um grupo visual SEPARADO, ordenado só
 * internamente, sem nenhuma disputa de posição ENTRE categorias. Um item
 * fracamente relevante da categoria "Páginas" podia aparecer visualmente
 * acima de um item fortemente relevante da categoria "Configurações", só
 * porque "Páginas" é registrado antes em `providers/index.js`. Agora:
 *
 *   1. Cada Provider continua pontuando seus próprios itens (agora via
 *      `rankMatch.js` — hierarquia estrita título-exato > título-início >
 *      alias > breadcrumb > keyword, ver esse arquivo).
 *   2. O Engine RECEBE os itens já pontuados de TODOS os Providers e monta
 *      UMA lista única, ordenada só por `score` (`Array.sort` é estável —
 *      ECMA-262 desde ES2019 — então itens empatados mantêm a ordem de
 *      registro dos Providers como desempate determinístico).
 *   3. Cada item ganha um `categoryTag` (rótulo curto da categoria, ex.:
 *      "Página", "Configuração") para a UI continuar comunicando de onde
 *      veio o resultado — sem reintroduzir agrupamento/separação na
 *      ORDENAÇÃO em si (requisito explícito: "eliminar a separação por
 *      categoria durante a ordenação").
 *   4. O formato de retorno (`{ query, groups }`) foi mantido por
 *      compatibilidade com `hooks/useGlobalSearch.js` (que só faz
 *      `setGroups(result.groups)` e usa `groups` para navegação por
 *      teclado) — `groups` agora tem NO MÁXIMO 1 entrada (`unified: true`),
 *      nunca mais uma por categoria. `GlobalSearchResultsPanel.jsx` detecta
 *      `unified` e renderiza como lista única ordenada (com a etiqueta de
 *      categoria por item), não mais em colunas por grupo.
 */

import { normalizeSearchText } from './normalizeSearchText';
import { getAllowedSearchProviders } from './SearchProviderRegistry';

const DEFAULT_LIMIT_PER_CATEGORY = 10;
const RECENT_CACHE_TTL_MS = 30_000;
const RECENT_CACHE_MAX_ENTRIES = 30;

// HOTFIX — teto de resultados do ranking GLOBAL (distinto do teto por
// categoria acima) — evita um painel com dezenas de itens de baixa
// relevância quando muitas categorias têm 1-2 matches fracos cada. Não
// pedido explicitamente na especificação, mas necessário para a UX fazer
// sentido sem a separação visual por categoria; documentado aqui e no
// relatório da sprint (HOTFIX_RANKING_RELATORIO.md) — nada é descartado
// silenciosamente, o teto é este valor único e nomeado.
const GLOBAL_RESULT_LIMIT = 20;

/** Rótulo curto (singular) exibido como etiqueta de categoria por item — ver `GlobalSearchResultsPanel.jsx`. Cobre os 6 nomes citados na especificação da sprint + os 3 Providers restantes (Escalas/Financeiro/Contratos), para nenhum item ficar sem etiqueta. */
const CATEGORY_TAG_BY_PROVIDER_ID = {
  paginas: 'Página',
  configuracoes: 'Configuração',
  comandos: 'Comando',
  documentos: 'Documento',
  pacientes: 'Paciente',
  profissionais: 'Profissional',
  escalas: 'Escala',
  financeiro: 'Financeiro',
  contratos: 'Contrato',
};

/** @type {Map<string, { result: object, ts: number }>} */
const recentCache = new Map();

function cacheKey(role, normalizedQuery) {
  return `${role || ''}::${normalizedQuery}`;
}

function readCache(role, normalizedQuery) {
  const key = cacheKey(role, normalizedQuery);
  const entry = recentCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > RECENT_CACHE_TTL_MS) {
    recentCache.delete(key);
    return null;
  }
  return entry.result;
}

function writeCache(role, normalizedQuery, result) {
  const key = cacheKey(role, normalizedQuery);
  // LRU simples por ordem de inserção do Map — remove a entrada mais antiga
  // quando o teto é atingido, evita crescimento sem limite numa sessão longa.
  if (recentCache.size >= RECENT_CACHE_MAX_ENTRIES && !recentCache.has(key)) {
    const oldestKey = recentCache.keys().next().value;
    recentCache.delete(oldestKey);
  }
  recentCache.set(key, { result, ts: Date.now() });
}

/** Limpa o cache de pesquisas recentes (uso: logout/troca de usuário, testes). */
export function clearGlobalSearchCache() {
  recentCache.clear();
}

/**
 * Executa a Busca Global.
 *
 * @param {string} rawQuery — termo digitado pelo usuário, sem normalização
 * @param {object} [options]
 * @param {string} [options.role] — role do usuário autenticado (RBAC)
 * @param {number} [options.limitPerCategory] — teto por Provider ANTES do ranking global (default 10)
 * @param {boolean} [options.skipCache] — força ignorar o cache de recentes
 * @returns {Promise<{ query: string, groups: Array<{ id: string, label: string, icon: string, unified: boolean, items: object[] }> }>}
 */
export async function runGlobalSearch(rawQuery, options = {}) {
  const {
    role = null,
    limitPerCategory = DEFAULT_LIMIT_PER_CATEGORY,
    skipCache = false,
  } = options;

  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) {
    return { query: rawQuery ?? '', groups: [] };
  }

  if (!skipCache) {
    const cached = readCache(role, normalizedQuery);
    if (cached) return cached;
  }

  const providers = getAllowedSearchProviders(role);

  const settled = await Promise.allSettled(
    providers.map((provider) => provider.search(normalizedQuery, {
      role,
      limit: limitPerCategory,
      rawQuery,
    })),
  );

  // HOTFIX — ranking global: em vez de um grupo por Provider, achata TODOS
  // os itens (já pontuados por `rankMatch` dentro de cada Provider) numa
  // única lista, com a categoria de origem anexada como `categoryTag`.
  const allItems = [];
  settled.forEach((outcome, index) => {
    const provider = providers[index];
    if (outcome.status !== 'fulfilled') {
      // Um Provider com erro (ex.: PocketBase fora do ar) nunca derruba a
      // busca inteira — as outras categorias continuam aparecendo. Erro fica
      // só no console, mesmo padrão de tolerância a falha já usado pelos
      // hooks de dado deste projeto (ex.: useHeaderStatusCounts).
      if (typeof console !== 'undefined') {
        console.error(`[GlobalSearchEngine] Provider "${provider?.id}" falhou:`, outcome.reason);
      }
      return;
    }
    const items = (outcome.value || []).slice(0, limitPerCategory);
    items.forEach((item) => {
      allItems.push({
        ...item,
        categoryTag: CATEGORY_TAG_BY_PROVIDER_ID[provider.id] || provider.label,
      });
    });
  });

  // Ordenação GLOBAL única por score — `Array.prototype.sort` é estável
  // (ECMA-262 / ES2019+), então empates preservam a ordem de chegada acima
  // (ordem de registro dos Providers) como critério de desempate
  // determinístico, sem precisar de um segundo campo de ordenação.
  allItems.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const rankedItems = allItems.slice(0, GLOBAL_RESULT_LIMIT);

  const groups = rankedItems.length
    ? [{
      id: 'resultados',
      label: 'Resultados',
      icon: null,
      unified: true,
      items: rankedItems,
    }]
    : [];

  const result = { query: rawQuery, groups };
  writeCache(role, normalizedQuery, result);
  return result;
}

export default runGlobalSearch;
