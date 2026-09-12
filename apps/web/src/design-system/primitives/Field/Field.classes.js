/**
 * Field.classes.js — Composição de classes da família Campos
 * ============================================================================
 * DS v1.0.0 · Especificação: Biblioteca Cap. 4 / `API_REFERENCE.md` §2.
 * Decisões: ADR-DS-002 (camada 3), D31 (Valores Institucionais Default).
 *
 * Separado do componente pelo mesmo motivo do Button: a suíte de navegador
 * monta fixture estática com estas strings e não pode importar JSX. Fixture e
 * componente não têm como divergir.
 *
 * Toda classe resolve para um token da CAMADA 3 (`--ds-field-*`). Nenhum
 * primitivo e nenhum semântico é acessado diretamente pelo componente — é o
 * que permite ao Theme Global repintar campo sem repintar botão, link ou
 * gráfico junto.
 *
 * `cx` vem de `tokens/cx.js` desde 2026-07-29 (correção do handoff §6.1/§8.2)
 * — não é mais definido aqui. Ver aquele módulo para o diagnóstico completo.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

/**
 * Casca do controle. A borda, o fundo e o halo de foco vivem no INVÓLUCRO,
 * não no `<input>`: é o que permite prefixo ("R$"), sufixo e spinner dentro
 * da mesma moldura sem recorrer a padding arbitrário para abrir espaço.
 * O foco continua sendo do input real — o invólucro só reage com
 * `focus-within`, então teclado e leitor de tela não percebem diferença.
 */
export const INVOLUCRO_BASE = cx(
  'flex w-full items-center gap-ds-field-gap',
  'border rounded-ds-field font-ds-sans',
  'transition-colors duration-ds-fast ease-ds-out motion-reduce:transition-none',
  // Foco: borda da marca + halo de 3px, instantâneo (Cap. 4).
  'focus-within:border-ds-field-focus-border',
  'focus-within:ring-ds-field focus-within:ring-ds-field-focus-ring focus-within:ring-offset-0',
);

/**
 * Tamanhos (Fase 5.1). Duas alturas, como no botão — o sistema tem duas
 * alturas de controle e o campo não inventa uma terceira.
 *
 *   md  32 · corpo 13  → padrão, idêntico ao comportamento anterior
 *   sm  28 · small 12  → toolbar, filtro, ação em linha
 *
 * O tamanho de fonte sai daqui, não da base: base e tamanho disputariam a
 * mesma propriedade CSS, que é exatamente o que CT-DS-02 proíbe.
 */
export const TAMANHOS_LINHA = Object.freeze({
  md: 'h-ds-field px-ds-field-x text-ds-body',
  sm: 'h-ds-field-sm px-ds-field-x text-ds-small',
});

/** Textarea: a moldura cresce com o conteúdo; só a tipografia muda. */
export const TAMANHOS_AREA = Object.freeze({
  md: 'items-start py-ds-field-stack px-ds-field-x text-ds-body',
  sm: 'items-start py-ds-field-stack px-ds-field-x text-ds-small',
});

/** Nomes dos tamanhos, para matriz, contrato e testes. */
export const TAMANHOS = Object.freeze(Object.keys(TAMANHOS_LINHA));

/** O controle real, sem moldura própria — ela é do invólucro. */
export const CAMPO_INTERNO = cx(
  'w-full min-w-0 border-0 bg-transparent p-0 text-inherit',
  'placeholder:text-ds-field-placeholder',
  'focus:outline-none disabled:cursor-not-allowed disabled:text-inherit',
);

/** Textarea: mínimo de três linhas, redimensionável só na vertical (Cap. 4). */
export const CAMPO_AREA = 'resize-y';

/**
 * ── Por que variante e estado NÃO são duas strings concatenadas ────────────
 * `bg-ds-field-default-bg` e `bg-ds-field-disabled-bg` são a MESMA propriedade
 * CSS. Emitir as duas no mesmo elemento deixa o resultado por conta da ordem
 * em que o Tailwind gerou a folha — não da ordem em que escrevemos a string.
 * Isso foi observado na prática: `readonly` e `disabled` perdiam a tinta para
 * a cor de conteúdo. A composição abaixo resolve antes de emitir: **uma única
 * classe por propriedade**, sempre.
 *
 * `default` é a aparência congelada no Cap. 4 — fundo branco, borda de
 * controle. `filled`, `outline` e `ghost` são Valores Institucionais Default.
 */
const FUNDO_VARIANTE = Object.freeze({
  default: 'bg-ds-field-default-bg',
  filled: 'bg-ds-field-filled-bg',
  outline: 'bg-ds-field-outline-bg',
  ghost: 'bg-ds-field-ghost-bg',
});

const BORDA_VARIANTE = Object.freeze({
  default: 'border-ds-field-default-border',
  filled: 'border-ds-field-filled-border',
  outline: 'border-ds-field-outline-border',
  ghost: 'border-ds-field-ghost-border',
});

/** Estados que substituem o fundo da variante. */
const FUNDO_ESTADO = Object.freeze({
  readonly: 'bg-ds-field-readonly-bg',
  disabled: 'bg-ds-field-disabled-bg',
});

/**
 * Estados que substituem a borda da variante. Os cinco primeiros vêm da
 * tabela "Estados → token" do Cap. 4; `success` e `warning` são Valores
 * Institucionais Default.
 */
const BORDA_ESTADO = Object.freeze({
  loading: 'border-ds-field-loading-border',
  error: 'border-ds-field-error-border',
  success: 'border-ds-field-success-border',
  warning: 'border-ds-field-warning-border',
  readonly: 'border-ds-field-readonly-border',
  disabled: 'border-ds-field-disabled-border',
});

/** Estados que substituem a tinta do conteúdo. */
const TINTA_ESTADO = Object.freeze({
  readonly: 'text-ds-field-readonly-text',
  disabled: 'text-ds-field-disabled-text',
});

const TINTA_PADRAO = 'text-ds-field-text';

/**
 * `hover` não é estado de prop: é comportamento de CSS, aplicado só quando o
 * campo está editável — campo desabilitado ou somente leitura não reage ao
 * ponteiro, porque reagir sugeriria que aceita edição.
 */
export const HOVER_EDITAVEL = 'hover:border-ds-field-hover-border';

/**
 * Resolve fundo, borda e tinta em exatamente uma classe cada.
 * @param {'default'|'filled'|'outline'|'ghost'} variant
 * @param {'default'|'error'|'readonly'|'disabled'|'loading'|'success'|'warning'} estado
 */
export function classesDoCampo(variant, estado) {
  return cx(
    FUNDO_ESTADO[estado] ?? FUNDO_VARIANTE[variant],
    BORDA_ESTADO[estado] ?? BORDA_VARIANTE[variant],
    TINTA_ESTADO[estado] ?? TINTA_PADRAO,
  );
}

/** Nomes das variantes, para matriz e testes. */
export const VARIANTES = Object.freeze(Object.keys(FUNDO_VARIANTE));
/** Nomes dos estados, para matriz e testes. */
export const ESTADOS = Object.freeze([
  'default', 'error', 'success', 'warning', 'readonly', 'disabled', 'loading',
]);

/** Alinhamento do valor. `right` é automático em número e moeda (Cap. 4). */
export const ALINHAMENTO = Object.freeze({
  left: 'text-left',
  right: 'text-right',
});

/** Valor comparável linha a linha é mono tabular (Fundação, regra do Cap. 2.4). */
export const NUMERICO = 'font-ds-mono tabular-nums';

/**
 * Rótulo do campo — sans 12, peso 500, caixa natural.
 *
 * ── Por que deixou de ser o micro-label de caixa alta ─────────────────────
 * A forma anterior (`uppercase text-ds-micro font-ds-mono`, 10px com
 * 0,12em de tracking) funciona para rótulo de UMA palavra. O ERP tem
 * rótulos de quatro: "Responsável Financeiro E-mail" em caixa alta com
 * tracking elevado vira um bloco que se lê letra a letra.
 *
 * Caixa alta também **apaga a informação que a capitalização carrega** —
 * foi assim que `dataEmissao` chegou à tela como `DATAEMISSAO`. Corrigir a
 * humanização resolveu a separação; a caixa natural é o que impede a classe
 * inteira de defeito de voltar.
 *
 * ── Por que 12 e não 10 ───────────────────────────────────────────────────
 * O Cap. 14 fixa o piso de 12px e abre **uma** exceção: o micro-label de
 * 10px. A exceção é concedida à FORMA — caixa alta, mono, tracking largo —
 * que compensa o tamanho. Sem essa forma, não há exceção a invocar, e o piso
 * volta a valer. Manter 10px em caixa natural seria contrariar o capítulo
 * que autoriza o 10.
 *
 * Peso, cor e espaçamento vertical continuam os mesmos: `font-medium`
 * restitui o 500 que o nível `small` traz como 400, a tinta segue em
 * `--ds-field-label` e a pilha não mudou.
 */
export const LABEL = 'block text-ds-small font-medium text-ds-field-label';

/** Ajuda permanente e mensagens abaixo do controle. */
export const AJUDA = 'block text-ds-small text-ds-field-hint';
export const MENSAGEM = Object.freeze({
  error: 'block text-ds-small text-ds-field-error-text',
  success: 'block text-ds-small text-ds-field-success-text',
  warning: 'block text-ds-small text-ds-field-warning-text',
});

/** Empilhamento label → controle → ajuda/erro. */
export const PILHA = 'flex flex-col gap-ds-field-stack';

/** Marca de obrigatório, quando a maioria dos campos é opcional (Cap. 4). */
export const OBRIGATORIO = 'text-ds-field-required';

/** Prefixo e sufixo — decorativos, fora do fluxo de foco. */
export const ADORNO = 'pointer-events-none shrink-0 text-ds-field-prefix text-ds-small';
export const SPINNER = cx(
  'h-ds-field-spinner w-ds-field-spinner shrink-0',
  'animate-ds-spin motion-reduce:animate-none text-ds-field-prefix',
);
