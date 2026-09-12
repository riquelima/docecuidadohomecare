/**
 * rankMatch.js — HOTFIX Busca Global (revisão de relevância/ranking, sprint
 * "BUSCA GLOBAL — HOTFIX DE RELEVÂNCIA").
 *
 * Substitui, para os campos "título / aliases / breadcrumb / keywords", a
 * pontuação por PESO livre de `bestFieldScore` (`normalizeSearchText.js` —
 * ainda usado por quem só precisa de um score simples, não removido) por uma
 * hierarquia de 5 NÍVEIS ESTRITOS, pedida explicitamente na especificação:
 *
 *   5 — TITLE_EXACT   — correspondência exata do título
 *   4 — TITLE_PREFIX  — título começa com o termo digitado
 *   3 — ALIAS         — correspondência em aliases
 *   2 — BREADCRUMB    — correspondência no breadcrumb
 *   1 — KEYWORD       — correspondência em keywords/campos secundários
 *   0 — NONE          — sem match (item descartado)
 *
 * GARANTIA MATEMÁTICA (requisito explícito: "Keywords nunca poderão superar
 * uma correspondência exata no título"): o score final é
 * `tier * TIER_MULTIPLIER + fine`, com `fine` sempre < TIER_MULTIPLIER
 * (fine vem de `matchScore`/`multiWordScore`/`synonymScore`, no máximo 100).
 * Como cada tier ocupa uma faixa numérica inteira separada (0-100, 1000-1100,
 * 2000-2100, ...), NENHUMA combinação dentro de um tier inferior consegue
 * alcançar a faixa de um tier superior — não é uma coincidência de pesos
 * escolhidos a dedo (como era o esquema anterior), é uma invariante da
 * própria fórmula.
 *
 * Cada Provider que participa da Busca Global (`providers/*.js`) chama esta
 * função com os campos que tem disponíveis — Providers sem aliases/breadcrumb
 * curados (ex.: Pacientes, Contratos) simplesmente não passam esses campos;
 * o tier correspondente nunca é alcançado para eles, o que é o comportamento
 * correto (não têm esse conceito).
 */
import { normalizeSearchText, matchScore, multiWordScore, synonymScore } from './normalizeSearchText';

export const MATCH_TIER = Object.freeze({
  TITLE_EXACT: 5,
  TITLE_PREFIX: 4,
  ALIAS: 3,
  BREADCRUMB: 2,
  KEYWORD: 1,
  NONE: 0,
});

/** Rótulos em PT-BR dos tiers — só para logs/depuração/testes, não é exibido na UI (a UI mostra `categoryTag`, ver GlobalSearchEngine.js). */
export const MATCH_TIER_LABEL = Object.freeze({
  5: 'título (exato)',
  4: 'título (início)',
  3: 'alias',
  2: 'breadcrumb',
  1: 'keyword',
  0: 'sem match',
});

const TIER_MULTIPLIER = 1000;

/**
 * Pontuação "fina" (0-100) de um único campo — mesma hierarquia interna que
 * `bestFieldScore` já usava por campo (match direto 100/80/60/40, com
 * fallback para `multiWordScore`/`synonymScore` quando não há match direto),
 * só que aqui devolvida crua (sem multiplicar por peso) para ser somada à
 * base do tier em `rankMatch`.
 *
 * @param {string} normalizedQuery
 * @param {unknown} rawValue
 * @returns {number} 0-100
 */
function fieldFineScore(normalizedQuery, rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === '') return 0;
  const normalizedCandidate = normalizeSearchText(rawValue);
  const direct = matchScore(normalizedQuery, normalizedCandidate);
  if (direct > 0) return direct;
  return Math.max(
    multiWordScore(normalizedQuery, normalizedCandidate),
    synonymScore(normalizedQuery, normalizedCandidate),
  );
}

/** Melhor `fieldFineScore` dentre uma lista de valores (campo repetido — ex.: várias keywords). */
function bestFineScore(normalizedQuery, values) {
  let best = 0;
  for (const value of values) {
    const score = fieldFineScore(normalizedQuery, value);
    if (score > best) best = score;
  }
  return best;
}

/**
 * @param {string} normalizedQuery — já normalizado (mesmo contrato de `search()` em qualquer Provider)
 * @param {object} fields
 * @param {unknown} [fields.title] — campo principal do item (título da página/aba, nome do paciente, número do contrato, etc.)
 * @param {unknown[]} [fields.aliases] — sinônimos/apelidos curados (ex.: routeTree.js)
 * @param {unknown[]} [fields.breadcrumb] — segmentos do caminho hierárquico (ex.: ['Administração','Configurações','Sistema'])
 * @param {unknown[]} [fields.keywords] — palavras-chave e QUALQUER campo secundário não coberto pelos anteriores (descrição, cpf, telefone, status, âncora de sinônimo de categoria, etc.)
 * @returns {{ tier: number, score: number }} `tier` é um dos `MATCH_TIER`; `score` é o valor pronto para ordenação global (`Array.sort((a,b) => b.score - a.score)`)
 */
export function rankMatch(normalizedQuery, { title, aliases = [], breadcrumb = [], keywords = [] } = {}) {
  if (!normalizedQuery) return { tier: MATCH_TIER.NONE, score: 0 };

  const normalizedTitle = title ? normalizeSearchText(title) : '';

  // Tier 5/4 — só o TÍTULO disputa aqui, e só nos dois casos mais fortes
  // (igualdade exata / começa com). Qualquer outro tipo de match no título
  // (ex.: "contém" no meio da palavra) cai no tier 1 junto das keywords —
  // a especificação define só 5 níveis, sem um tier próprio para
  // "título contém"; ver HOTFIX_RANKING_RELATORIO.md, seção de decisões.
  if (normalizedTitle === normalizedQuery && normalizedTitle) {
    return { tier: MATCH_TIER.TITLE_EXACT, score: MATCH_TIER.TITLE_EXACT * TIER_MULTIPLIER + 100 };
  }
  if (normalizedTitle && normalizedTitle.startsWith(normalizedQuery)) {
    return { tier: MATCH_TIER.TITLE_PREFIX, score: MATCH_TIER.TITLE_PREFIX * TIER_MULTIPLIER + 80 };
  }

  // Tier 3 — aliases
  const aliasFine = bestFineScore(normalizedQuery, aliases);
  if (aliasFine > 0) {
    return { tier: MATCH_TIER.ALIAS, score: MATCH_TIER.ALIAS * TIER_MULTIPLIER + aliasFine };
  }

  // Tier 2 — breadcrumb
  const breadcrumbFine = bestFineScore(normalizedQuery, breadcrumb);
  if (breadcrumbFine > 0) {
    return { tier: MATCH_TIER.BREADCRUMB, score: MATCH_TIER.BREADCRUMB * TIER_MULTIPLIER + breadcrumbFine };
  }

  // Tier 1 — keywords + qualquer match mais fraco no próprio título (ex.:
  // "contém"/palavras separadas/sinônimo) que não se qualificou para os
  // tiers 5/4 acima.
  const keywordFine = Math.max(bestFineScore(normalizedQuery, keywords), fieldFineScore(normalizedQuery, title));
  if (keywordFine > 0) {
    return { tier: MATCH_TIER.KEYWORD, score: MATCH_TIER.KEYWORD * TIER_MULTIPLIER + keywordFine };
  }

  return { tier: MATCH_TIER.NONE, score: 0 };
}

export default rankMatch;
