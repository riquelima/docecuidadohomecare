/**
 * DatePicker.classes.js — Composição de classes da família DatePicker
 * ============================================================================
 * DS v1.0.0 · Fase Data Entry Avançado (construção).
 *
 * REGRA DESTA FAMÍLIA: o GATILHO não tem classe própria de superfície — um
 * datepicker é um CAMPO, exatamente como o Select já estabeleceu ("um select
 * é um campo"). Reaproveita `INVOLUCRO_BASE`, `TAMANHOS_LINHA`,
 * `classesDoCampo` e `HOVER_EDITAVEL` da família Campos — os MESMOS, não
 * cópias. Só o PAINEL (superfície flutuante) e a GRADE DE DIAS são novos, e
 * são só eles que aparecem aqui como tokens de camada 3 próprios.
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

/**
 * Painel do calendário. Mesma convenção estrutural do painel do Select
 * (Fase 8): renderizado por portal, `position: fixed` calculado por
 * `overlay/useAnchoredPosition`, superfície própria (fundo, borda, raio,
 * sombra de overlay, parada de z-index) — nada de geometria aqui, isso é
 * conta da camada de overlay.
 */
export const PAINEL = cx(
  'z-ds-datepicker-panel overflow-hidden',
  'border rounded-ds-datepicker-panel shadow-ds-datepicker-panel',
  'bg-ds-datepicker-panel-bg border-ds-datepicker-panel-border',
);

/** Invólucro do gatilho — segue existindo para o descarte medir como "dentro". */
export const ANCORA = 'w-full';

/** Cabeçalho do painel: setas de navegação + Select de mês/ano. */
export const CABECALHO = 'flex items-center justify-between gap-ds-1 px-ds-2 pb-ds-1 pt-ds-2';
export const CABECALHO_NAV = 'flex flex-1 items-center justify-center gap-ds-1';

/**
 * Botão de navegação de mês (seta circular). Geometria própria — mede o
 * valor JÁ EM PRODUÇÃO no legado (h-6 w-6) — nunca reaproveita `IconButton`:
 * o alvo de toque do Button é maior que o medido aqui, e mudar o tamanho
 * mudaria a densidade do cabeçalho, que não é o problema desta construção.
 */
export const NAV_BOTAO = cx(
  'flex shrink-0 items-center justify-center rounded-ds-full',
  'h-ds-datepicker-nav w-ds-datepicker-nav',
  'text-ds-datepicker-day-text hover:bg-ds-datepicker-day-hover-bg',
  'disabled:cursor-not-allowed disabled:opacity-ds-disabled disabled:hover:bg-transparent',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-button-ring focus-visible:ring-offset-2',
  'transition-colors duration-ds-fast ease-ds-out motion-reduce:transition-none',
);

/** Grade de dias: cabeçalho de dia-da-semana + as células. */
export const GRADE = 'px-ds-2 pb-ds-2 pt-0';
export const GRADE_LINHA = 'grid grid-cols-7';
// SEM `uppercase`: E-06 (ADR-DS-007) proíbe caixa alta imposta por CSS em
// qualquer rótulo do Design System, com uma única exceção fechada (Badge,
// que é DADO, não nome de controle) — abreviação de dia da semana não é
// dado nem controle, é rótulo de coluna, e a régua vale para ela também.
export const DIA_SEMANA = 'flex h-ds-datepicker-cell w-ds-datepicker-cell items-center justify-center text-ds-micro font-medium text-ds-datepicker-weekday-text';

/** Rodapé: Limpar / Hoje. */
export const RODAPE = 'flex items-center justify-between border-t border-ds-datepicker-panel-border px-ds-2 py-ds-1';

/**
 * Base da célula de dia. Geometria e transição comuns a todo estado — a cor
 * de fundo/borda/tinta é resolvida à parte, em `classesDoDia`.
 */
const DIA_BASE = cx(
  'flex items-center justify-center select-none',
  'h-ds-datepicker-cell w-ds-datepicker-cell rounded-ds-datepicker-day',
  'font-ds-sans text-ds-small',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-button-ring focus-visible:ring-offset-1',
  'transition-colors duration-ds-fast ease-ds-out motion-reduce:transition-none',
);

const DIA_FUNDO = Object.freeze({
  selecionada: 'bg-ds-datepicker-day-selected-bg',
});

/** Borda sempre presente (transparente ou marcada) — nunca desloca layout. */
const DIA_BORDA = Object.freeze({
  hoje: 'border border-ds-datepicker-day-today-border',
  semMarca: 'border border-transparent',
});

const DIA_TINTA = Object.freeze({
  selecionada: 'text-ds-datepicker-day-selected-text',
  desabilitada: 'text-ds-datepicker-day-disabled-text',
  foraDoMes: 'text-ds-datepicker-day-outside-text',
  repouso: 'text-ds-datepicker-day-text',
});

const DIA_CURSOR = Object.freeze({
  clicavel: 'cursor-pointer',
  bloqueada: 'cursor-not-allowed',
});

/** Hover só existe quando nenhuma pista mais forte já pintou o dia. */
const DIA_HOVER = 'hover:bg-ds-datepicker-day-hover-bg';

/**
 * Resolve fundo, borda e tinta do dia em exatamente uma classe cada.
 *
 * Precedência: desabilitado > selecionado > hoje > fora do mês > repouso —
 * a mesma lógica de "a pista mais forte vence" que `classesDaOpcao` do
 * Select já estabeleceu, aplicada aqui à grade.
 *
 * @param {{ selecionada?: boolean, hoje?: boolean, foraDoMes?: boolean, desabilitada?: boolean }} estado
 */
export function classesDoDia({ selecionada = false, hoje = false, foraDoMes = false, desabilitada = false } = {}) {
  if (desabilitada) {
    return cx(DIA_BASE, DIA_CURSOR.bloqueada, DIA_BORDA.semMarca, DIA_TINTA.desabilitada);
  }
  if (selecionada) {
    return cx(DIA_BASE, DIA_CURSOR.clicavel, DIA_FUNDO.selecionada, DIA_BORDA.semMarca, DIA_TINTA.selecionada);
  }
  if (hoje) {
    return cx(DIA_BASE, DIA_CURSOR.clicavel, DIA_HOVER, DIA_BORDA.hoje, DIA_TINTA.repouso);
  }
  if (foraDoMes) {
    return cx(DIA_BASE, DIA_CURSOR.clicavel, DIA_HOVER, DIA_BORDA.semMarca, DIA_TINTA.foraDoMes);
  }
  return cx(DIA_BASE, DIA_CURSOR.clicavel, DIA_HOVER, DIA_BORDA.semMarca, DIA_TINTA.repouso);
}

/** Ícone decorativo do gatilho — parte fixa da anatomia, não é slot do consumidor. */
export const ICONE = 'shrink-0 text-ds-field-prefix';

/** Valor exibido no gatilho. */
export const VALOR = 'min-w-0 flex-1 truncate text-left';
export const VALOR_VAZIO = 'text-ds-field-placeholder';
