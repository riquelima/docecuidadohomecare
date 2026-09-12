/**
 * vocabulary.js — Contrato de qualificação visual · tone × state × signal
 * ============================================================================
 * DS v1.0.0 · Fase 5.1. Formaliza a distinção que a documentação lado a lado
 * tornou evidente e que, sem registro, viraria um quarto nome na próxima
 * família.
 *
 * As props parecem a mesma ideia e não são. Unificá-las custaria mais do
 * que mantê-las separadas: cada uma responde a uma pergunta diferente, tem um
 * conjunto de valores diferente e é decidida por alguém diferente.
 *
 * FASE 6.0 — `category` entrou como QUARTO qualificador (DS-006 · ADR-DS-003),
 * pelo caminho que D37 previa: nenhuma quarta prop sem ADR. É a única que não
 * qualifica — classifica. As outras três respondem "o que isto quer dizer";
 * `category` responde "a que grupo isto pertence", e a resposta não significa
 * nada sozinha. Foi a Wave 1 que forçou a distinção: pintar o grupo
 * "Financeiro" com um tom semântico afirmava algo sobre o grupo que não era
 * verdade.
 */

/**
 * @typedef {object} Qualificador
 * @property {string} prop        Nome da prop.
 * @property {string} pergunta    O que a prop responde.
 * @property {string} decideQuem  Quem escolhe o valor.
 * @property {string[]} valores   Vocabulário fechado.
 * @property {string[]} familias  Onde aparece hoje.
 * @property {string} nota        Por que não se funde com as outras.
 */

/** @type {Readonly<Record<'tone'|'state'|'signal'|'category', Qualificador>>} */
export const DS_QUALIFIERS = Object.freeze({
  tone: Object.freeze({
    prop: 'tone',
    pergunta: 'Que papel semântico este conteúdo cumpre no produto?',
    decideQuem: 'o vocabulário do domínio — nunca o módulo que renderiza',
    valores: ['positive', 'attention', 'critical', 'info', 'neutral'],
    familias: ['Badge', 'Chip', 'Counter', 'StatusDot', 'WarningCard'],
    nota:
      'É aparência derivada de significado. "positive" não é uma cor: é o que quer dizer vigente, ativo, pago, aprovado e coberto. Por isso o tom vem de badgeVocabulary, e não do chamador.',
  }),

  state: Object.freeze({
    prop: 'state',
    pergunta: 'Em que situação de interação este controle está?',
    decideQuem: 'o próprio componente, a partir de disabled/readOnly/loading/invalid',
    valores: ['default', 'error', 'readonly', 'disabled', 'loading', 'success', 'warning'],
    familias: ['Field', 'Input', 'Textarea'],
    nota:
      'É o estado do CONTROLE, não do dado. Deriva-se sozinho na maior parte das vezes; a prop existe para os casos em que o chamador precisa forçar. Note que "error" e "success" aqui descrevem a validação do campo — não o papel semântico do conteúdo.',
  }),

  signal: Object.freeze({
    prop: 'signal',
    pergunta: 'Este dado exige atenção operacional agora?',
    decideQuem: 'a regra de negócio que lê o dado',
    valores: ['attention', 'critical'],
    familias: ['KpiCard'],
    nota:
      'É um alerta SOBRE o dado, não uma propriedade dele. Por isso é um ponto junto ao rótulo e nunca uma barra: um alerta nunca é maior que o dado que ele qualifica (AppShell, Turno 4, achado 14).',
  }),

  category: Object.freeze({
    prop: 'category',
    pergunta: 'A que grupo este item pertence?',
    decideQuem: 'a lista oficial de categorias do módulo, via mapaDeCategorias',
    valores: ['1', '2', '3', '4', '5', '6', '7', '8'],
    familias: ['Tag'],
    nota:
      'A única que CLASSIFICA em vez de qualificar. O degrau é ordinal e não significa nada: "4" não é pior que "2". É por isso que não reaproveita os cinco papéis semânticos — pintar o grupo "Financeiro" de critical afirmaria que o grupo é crítico. A cor agrupa; quem nomeia é sempre o texto (Cap. 14).',
  }),
});

/**
 * Nomes das props de qualificação. Nenhuma quinta sem ADR — `category` entrou
 * na Fase 6.0 por ADR-DS-003, que é exatamente o caminho previsto.
 */
export const DS_QUALIFIER_PROPS = Object.freeze(Object.keys(DS_QUALIFIERS));

/**
 * Verifica se uma prop de qualificação recebeu valor do vocabulário certo.
 * Usado pelos contratos — não é validação de runtime.
 *
 * @param {'tone'|'state'|'signal'} qualificador
 * @param {string} valor
 */
export const valorPermitido = (qualificador, valor) =>
  DS_QUALIFIERS[qualificador]?.valores.includes(valor) ?? false;
