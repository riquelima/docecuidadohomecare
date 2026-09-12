/**
 * badgeVocabulary.js — Vocabulário fechado de estados por domínio
 * ============================================================================
 * DS v1.0.0 · Cap. 7 / `API_REFERENCE.md` §3.
 *
 * "Implementar como mapa tipado para que o mesmo estado tenha o mesmo tom em
 * todos os módulos — **é isso que impede deriva**."
 *
 * Sem este mapa, "A VENCER" seria âmbar em Contratos e vermelho em
 * Pagamentos, e a coluna Situação deixaria de ser escaneável. Com ele, o
 * usuário para de ler badge e começa a ver padrão.
 *
 * PENDÊNCIA 3 DO HANDOFF: os termos aqui são os propostos pelo design e
 * ainda não foram confirmados contra o que o negócio usa ("suspenso" vs
 * "inativo"). O mapa está travado por contrato justamente para que a
 * confirmação seja a alteração de uma linha, e não uma caçada por módulo.
 */

/** @typedef {'positive'|'attention'|'critical'|'info'|'neutral'} Tom */

/**
 * Domínio → estado → tom. Chaves em caixa alta porque é assim que o rótulo
 * aparece na tela (mono, caixa alta, Cap. 7).
 * @type {Readonly<Record<string, Readonly<Record<string, Tom>>>>}
 */
export const BADGE_VOCABULARY = Object.freeze({
  paciente: Object.freeze({
    ATIVO: 'positive',
    ADMISSÃO: 'attention',
    SUSPENSO: 'critical',
    ALTA: 'neutral',
  }),
  pagamento: Object.freeze({
    PAGO: 'positive',
    'A VENCER': 'attention',
    VENCIDO: 'critical',
    'EM PROCESSAMENTO': 'info',
  }),
  contrato: Object.freeze({
    VIGENTE: 'positive',
    'A VENCER': 'attention',
    ENCERRADO: 'critical',
    RASCUNHO: 'neutral',
  }),
  documento: Object.freeze({
    ASSINADO: 'positive',
    AGUARDANDO: 'attention',
    RASCUNHO: 'neutral',
    PUBLICADO: 'info',
  }),
  escala: Object.freeze({
    COBERTO: 'positive',
    'EM ABERTO': 'attention',
    FALTA: 'critical',
    TROCA: 'info',
  }),
});

/**
 * Prioridade e risco NÃO são badge — são `StatusDot` com rótulo (Cap. 7).
 * Um badge por linha; risco vira ponto ou coluna própria, nunca segundo badge.
 * @type {Readonly<Record<string, Tom>>}
 */
export const PRIORIDADE_TONS = Object.freeze({
  Alto: 'critical',
  Médio: 'attention',
  Baixo: 'neutral',
});

/** Domínios cobertos pelo vocabulário. */
export const DOMINIOS = Object.freeze(Object.keys(BADGE_VOCABULARY));

/**
 * Resolve o tom de um estado dentro de um domínio.
 *
 * @param {string} dominio Um de `DOMINIOS`.
 * @param {string} estado Rótulo em caixa alta, como aparece na tela.
 * @returns {Tom} O tom mapeado. `neutral` quando o estado é desconhecido —
 *   nunca lança: um estado novo no banco não pode derrubar a tela. Em
 *   desenvolvimento, avisa.
 */
export function tomDoEstado(dominio, estado) {
  const mapa = BADGE_VOCABULARY[dominio];
  const tom = mapa?.[estado];
  if (tom) return tom;
  if (import.meta.env?.DEV) {
    console.warn(
      `[design-system/Badge] "${estado}" não está no vocabulário de "${dominio}". Renderizado como neutral. Estado novo passa pela governança (Cap. 15), não pelo componente.`,
    );
  }
  return 'neutral';
}

/** Quantidade de degraus da escala categórica (DS-006). */
const CATEGORIAS = 8;

/**
 * Distribui um conjunto de chaves pelos oito degraus da escala categórica.
 *
 * Existe pelo mesmo motivo de `BADGE_VOCABULARY`: sem um lugar único que
 * decida, "Financeiro" seria o degrau 2 numa tela e o 5 na seguinte, e a cor
 * pararia de significar "mesmo grupo". Com ele, a atribuição é função da
 * ORDEM da lista — determinística e reproduzível.
 *
 * A ordem que entra é a que manda: passe as chaves na ordem em que o negócio
 * as lista, não em ordem de descoberta, ou incluir uma categoria nova no meio
 * repinta todas as seguintes.
 *
 * Acima de oito chaves a escala dá a volta e dois grupos passam a dividir o
 * mesmo degrau — o aviso em desenvolvimento diz o que fazer: agrupar, não
 * inventar o nono degrau.
 *
 * @param {readonly string[]} chaves Categorias, na ordem oficial.
 * @returns {Readonly<Record<string, number>>} chave → degrau (1..8).
 */
export function mapaDeCategorias(chaves) {
  const lista = [...new Set(chaves ?? [])];

  if (lista.length > CATEGORIAS && import.meta.env?.DEV) {
    console.warn(
      `[design-system/Tag] ${lista.length} categorias para ${CATEGORIAS} degraus: as excedentes repetem cor. Acima de ${CATEGORIAS} o olho não separa mais os grupos — agrupe as categorias (DS-006).`,
    );
  }

  return Object.freeze(
    Object.fromEntries(lista.map((chave, i) => [chave, (i % CATEGORIAS) + 1])),
  );
}
