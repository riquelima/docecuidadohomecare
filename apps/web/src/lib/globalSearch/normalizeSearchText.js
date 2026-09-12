/**
 * normalizeSearchText.js — utilitário puro de normalização/pontuação de texto
 * para a Busca Global (Ctrl+K).
 *
 * Sem imports, sem dependência de PocketBase/React — mesmo padrão de "leaf
 * node" já usado por `lib/domainEvents/eventTypes.js`/`lib/designTokens.js`
 * neste projeto. Testável isoladamente, reutilizável por qualquer Provider.
 *
 * Por que normalizar no cliente (não só via filtro `~` do PocketBase):
 * o operador `~` do PocketBase (LIKE do SQLite) é case-insensitive mas NÃO é
 * accent-insensitive — `nome ~ "joao"` nunca bate com um registro "João" no
 * banco. Como a Fase 1 exige "ignorar acentos" (requisito explícito), a
 * comparação real precisa acontecer aqui, em JS, depois que os Providers já
 * trouxeram o conjunto de candidatos (ver `providers/*.js` — cada um busca um
 * conjunto limitado e cacheado, e delega a este módulo o match/ranking).
 */

/**
 * Remove acentos/diacríticos e normaliza para minúsculas + trim.
 * `"João Pêssego"` → `"joao pessego"`.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeSearchText(value) {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'string' ? value : String(value);
  return str
    .normalize('NFD')
    // eslint-disable-next-line no-misleading-character-class -- range proposital de marcas diacriticas combinantes (Unicode ̀-ͯ), usado para remover acentos apos normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // marcas diacriticas (NFD) - acentos/til/cedilha
    .toLowerCase()
    .trim();
}

/**
 * Pontua o quão bem `normalizedQuery` casa com `normalizedCandidate` — ambos
 * já devem ter passado por `normalizeSearchText`. Maior = mais relevante.
 *
 * Hierarquia de ranking (requisito: "ranking por relevância"):
 *   100 — igualdade exata
 *    80 — começa com o termo (beginsWith)
 *    60 — termo aparece no início de uma palavra dentro do texto (fronteira)
 *    40 — contains genérico (substring em qualquer posição)
 *     0 — sem match
 *
 * @param {string} normalizedQuery
 * @param {string} normalizedCandidate
 * @returns {number}
 */
export function matchScore(normalizedQuery, normalizedCandidate) {
  if (!normalizedQuery || !normalizedCandidate) return 0;
  if (normalizedCandidate === normalizedQuery) return 100;
  if (normalizedCandidate.startsWith(normalizedQuery)) return 80;
  if (normalizedCandidate.includes(` ${normalizedQuery}`)) return 60;
  if (normalizedCandidate.includes(normalizedQuery)) return 40;
  return 0;
}

/**
 * SYNONYMS — Fase 1.1 (refinamento de ranking, requisito: "5. Sinônimos —
 * cliente → paciente"). Mapa de termo digitado → termos equivalentes no
 * vocabulário real do sistema. Deliberadamente pequeno e focado em
 * apelidos coloquiais de uso comum na operação de Home Care (não uma lista
 * exaustiva) — expandir aqui é seguro e não requer tocar em nenhum
 * Provider nem no Engine.
 */
export const SYNONYMS = {
  cliente: ['paciente'],
  clientes: ['pacientes'],
  paciente: ['cliente'],
  funcionaria: ['cuidadora', 'profissional'],
  funcionario: ['cuidadora', 'profissional'],
  cuidadora: ['profissional', 'funcionaria'],
  profissional: ['cuidadora', 'funcionaria'],
  enfermeira: ['profissional', 'cuidadora'],
  enfermeiro: ['profissional', 'cuidadora'],
  medico: ['profissional'],
  medica: ['profissional'],
  plantao: ['escala'],
  plantoes: ['escalas'],
  agenda: ['escala'],
  fatura: ['competencia', 'financeiro'],
  boleto: ['pagamento'],
  recibo: ['pagamento', 'recebimento'],
};

function wordsOf(normalizedText) {
  return normalizedText.split(/\s+/).filter(Boolean);
}

/**
 * Tier 4 do ranking da Fase 1.1 ("palavras separadas"): todas as palavras da
 * busca aparecem em algum lugar do candidato, em qualquer ordem — cobre o
 * caso "maria silva" encontrando o candidato "Silva, Maria" (que
 * `matchScore` sozinho, ao tratar a query como uma string única, não
 * encontra: a substring "maria silva" não existe ali). Só entra em jogo
 * para buscas com 2+ palavras — 100/80/60/40 (`matchScore`, tiers 1–3)
 * continuam tendo prioridade quando aplicável.
 *
 * @param {string} normalizedQuery
 * @param {string} normalizedCandidate
 * @returns {number} 25 (match) ou 0
 */
export function multiWordScore(normalizedQuery, normalizedCandidate) {
  const queryWords = wordsOf(normalizedQuery);
  if (queryWords.length < 2 || !normalizedCandidate) return 0;
  const allPresent = queryWords.every((word) => normalizedCandidate.includes(word));
  return allPresent ? 25 : 0;
}

/**
 * Tier 5 do ranking da Fase 1.1 ("sinônimos"): a busca é um apelido
 * conhecido (`SYNONYMS`) de um termo que de fato aparece no candidato.
 * Sempre a prioridade mais baixa (abaixo de "palavras separadas") — um
 * sinônimo amplia o alcance da busca sem nunca disputar posição com um
 * match direto no mesmo campo.
 *
 * @param {string} normalizedQuery
 * @param {string} normalizedCandidate
 * @returns {number} 15 (match) ou 0
 */
export function synonymScore(normalizedQuery, normalizedCandidate) {
  const synonyms = SYNONYMS[normalizedQuery];
  if (!synonyms || !normalizedCandidate) return 0;
  const hasSynonymMatch = synonyms.some((synonym) => matchScore(synonym, normalizedCandidate) > 0);
  return hasSynonymMatch ? 15 : 0;
}

/**
 * Aplica `matchScore` a uma lista de campos (com peso opcional por campo —
 * ex.: nome pesa mais que telefone) e devolve o melhor score encontrado.
 * Campos vazios/undefined são ignorados (sem lançar).
 *
 * Fase 1.1 — hierarquia de ranking completa (requisito: "1. Correspondência
 * exata, 2. Começa com, 3. Contém, 4. Palavras separadas, 5. Sinônimos"):
 * os 3 primeiros níveis continuam vindo de `matchScore` (100/80/40, tier 3
 * "contém" cobre tanto o valor 60 de fronteira de palavra quanto o 40
 * genérico — ambos já eram "contém" antes desta fase, só com pesos
 * internos diferentes). Os tiers 4/5 (`multiWordScore`/`synonymScore`) só
 * são consultados quando NENHUM dos 3 primeiros bateu naquele campo —
 * nunca sobrepõem um match direto, só preenchem a lacuna quando não há
 * nenhum. Compatível com todo comportamento anterior: para qualquer
 * entrada que já batia em `matchScore` (score > 0), o resultado de
 * `bestFieldScore` é idêntico ao de antes desta fase.
 *
 * @param {string} normalizedQuery
 * @param {Array<{ value: unknown, weight?: number }>} fields
 * @returns {number}
 */
export function bestFieldScore(normalizedQuery, fields) {
  let best = 0;
  for (const field of fields) {
    if (!field || field.value === null || field.value === undefined || field.value === '') continue;
    const weight = field.weight ?? 1;
    const normalizedCandidate = normalizeSearchText(field.value);
    const direct = matchScore(normalizedQuery, normalizedCandidate);
    const tierScore = direct > 0
      ? direct
      : Math.max(multiWordScore(normalizedQuery, normalizedCandidate), synonymScore(normalizedQuery, normalizedCandidate));
    const score = tierScore * weight;
    if (score > best) best = score;
  }
  return best;
}

export default normalizeSearchText;
