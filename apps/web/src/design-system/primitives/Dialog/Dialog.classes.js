/**
 * Dialog.classes.js — Composição de classes da família Dialog
 * ============================================================================
 * DS v1.0.0 · Cap. 8 · Fase 9 · ADR-DS-006.
 *
 * Separado do componente pelo mesmo motivo das famílias anteriores: a suíte
 * de navegador monta fixture estática com estas strings e não pode importar
 * JSX. Fixture e componente não têm como divergir.
 *
 * ANATOMIA, e o motivo de cada parte:
 *
 *   véu       cobre a tela inteira e é o que torna o resto inalcançável
 *   painel    superfície de contorno, raio flutuante, sombra de overlay
 *   cabeçalho altura fixa, nunca rola
 *   corpo     ÚNICO ponto de rolagem do diálogo
 *   rodapé    altura fixa, botões nunca saem da viewport
 *
 * Essa divisão não é estética: é o contrato de layout que o `BaseModal` já
 * provou em produção — cabeçalho e rodapé presos, corpo rolando, e o
 * conjunto nunca ultrapassando a viewport. Reproduzi-lo é o que permite
 * migrar sem mexer em nenhuma tela.
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 *
 * `cx` vem de `tokens/cx.js` desde 2026-07-29 (correção do handoff §6.1/§8.2)
 * — não é mais definido aqui. Ver aquele módulo para o diagnóstico completo.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

/**
 * Véu. Cobre o viewport inteiro na parada de z-index modal.
 *
 * A cor e a opacidade são tokens separados de propósito: o Theme Global
 * alcança a cor sem que ninguém precise recalcular um `rgba` literal.
 */
export const VEU = cx(
  'fixed inset-0 z-ds-dialog',
  'bg-ds-dialog-backdrop opacity-ds-dialog-backdrop',
);

/**
 * Área que centraliza o painel. É irmã do véu, não filha: filha herdaria a
 * opacidade do véu e o diálogo inteiro nasceria translúcido.
 */
export const PALCO = cx(
  'fixed inset-0 z-ds-dialog',
  'flex items-center justify-center p-ds-4',
);

/** Superfície do diálogo. Sombra aqui é autorizada — a camada flutua. */
export const PAINEL = cx(
  'relative flex w-full flex-col overflow-hidden',
  'max-h-ds-dialog',
  'border rounded-ds-dialog shadow-ds-dialog',
  'bg-ds-dialog-bg border-ds-dialog-border',
  // Foco programático no próprio painel não desenha anel: quem recebe o
  // foco inicial é o primeiro controle, e o painel só é alvo de recurso.
  'focus:outline-none',
);

/** As cinco larguras do padrão já em produção. */
export const LARGURAS = Object.freeze({
  sm: 'max-w-ds-dialog-sm',
  md: 'max-w-ds-dialog-md',
  lg: 'max-w-ds-dialog-lg',
  xl: 'max-w-ds-dialog-xl',
  '2xl': 'max-w-ds-dialog-2xl',
});

export const TAMANHOS = Object.freeze(Object.keys(LARGURAS));

/** Cabeçalho — altura fixa, hairline embaixo, nunca rola. */
export const CABECALHO = cx(
  'flex shrink-0 flex-col gap-ds-1',
  'px-ds-dialog py-ds-4 border-b border-ds-dialog-header-border',
);

export const TITULO = 'font-ds-sans text-ds-h2 text-ds-dialog-title';
export const DESCRICAO = 'font-ds-sans text-ds-small text-ds-dialog-description';

/**
 * Corpo — o único ponto de rolagem. `min-h-0` é o que faz o `overflow`
 * funcionar dentro de um flex container: sem ele, o corpo cresce além do
 * painel e a rolagem some.
 */
export const CORPO = 'min-h-0 flex-1 overflow-y-auto px-ds-dialog py-ds-4';

/**
 * Rodapé — altura fixa. `flex-wrap` porque rodapé com cinco botões estourava
 * a largura do painel e o `overflow-hidden` os cortava em silêncio; com
 * quebra, os que não cabem descem de linha.
 */
export const RODAPE = cx(
  'flex shrink-0 flex-wrap items-center justify-end gap-ds-2',
  'px-ds-dialog py-ds-3 border-t border-ds-dialog-footer-border',
);
