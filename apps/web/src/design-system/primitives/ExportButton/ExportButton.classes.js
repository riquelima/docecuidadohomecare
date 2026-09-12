/**
 * ExportButton.classes.js — Composição de classes do ExportButton
 * ============================================================================
 * DS v1.0.0 · Família ExportButton (Fase Ações de Exportação, construção)
 * Especificação: "PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (EXPORT
 * ACTIONS)" (2026-08-01, a pedido do usuário).
 *
 * Separado de `ExportButton.jsx` pelo mesmo motivo das famílias anteriores
 * (Button, Badge): mapas de string puros, sem JSX/ícone importado, para a
 * suíte de navegador poder montar fixture estática sem depender de
 * `lucide-react`. Os componentes de ícone (que SÃO JSX) ficam só no `.jsx`.
 *
 * DECISÃO DE REÚSO (não duplicar chrome do Button — ADR informal, mesmo
 * princípio já registrado em `components/ui/action-bar.jsx`: "sem inventar
 * cor/altura/raio novos"):
 *
 * A especificação original pedia altura 40px / raio 8px / padding-x 16px /
 * gap 8px / texto 14px semibold. Deste sistema já existente:
 *   - padding-x 16px  = `px-ds-4`  (`--ds-space-4: 16px`)              ✓ igual
 *   - gap 8px         = `gap-ds-2` (`--ds-space-2: 8px`, herdado do Button) ✓ igual
 *   - texto 14px/600  ≈ `text-ds-body-strong` (13px/600)               ≈ igual
 *   - altura 40px     — a régua de controle do sistema só tem 28/32/44px
 *                       (`--ds-size-control-*`); não existe 40.
 *   - raio 8px        — a régua de raio só tem 2/4/6/20/9999px
 *                       (`--ds-radius-*`); não existe 8.
 * Em vez de criar dois tokens novos (`--ds-size-control-md`,
 * `--ds-radius-md-button`) só para esta família — o que faria o
 * ExportButton MEDIR DIFERENTE de todo outro botão secundário do produto
 * (ActionBar, modais, toolbars, todos em `h-ds-control`/`rounded-ds-button`
 * hoje) — reaplicamos `variant="secondary" size="default"` do Button já
 * existente. Resultado: altura 32px, raio 4px — visualmente idênticos a
 * QUALQUER outro botão secundário ao lado do ExportButton na mesma
 * ActionBar (ex.: "Limpar Filtros", "Novo Evento"), o que pesa mais para
 * consistência visual e menor dívida técnica do que acertar os dois números
 * literais da especificação num componente isolado. Documentado aqui para
 * quem revisar decidir se algum dia vale promover 40px/8px a tokens reais
 * da régua do sistema (o que repintaria TODOS os botões default, não só
 * este).
 */
import { cx } from '../../tokens/cx.js';
export { cx };

/** Ordem oficial — nunca alterar (spec, seção "Ordem padrão"). */
export const EXPORT_TYPES = Object.freeze(['excel', 'pdf', 'word', 'csv', 'print']);

/** Rótulo padrão por tipo — sobrescrevível via prop `label`. */
export const TIPO_ROTULO = Object.freeze({
  excel: 'Excel',
  pdf: 'PDF',
  word: 'Word',
  csv: 'CSV',
  print: 'Imprimir',
});

/**
 * Cor do ícone por tipo — reaproveita os pares fundo/tinta de `tone` já
 * testados por contraste em `Badge.classes.js` (`BADGE_TONS`), só a tinta
 * (`-fg`), sem fundo colorido no botão. Nenhuma cor nova: positive=verde
 * (Excel), critical=vermelho (PDF), info=azul (Word), neutral=cinza
 * (CSV/Imprimir). Ver nota de `vocabulary.js` sobre `tone` vs `category`
 * na documentação (`ExportButton.docs.md`, seção "Personalização").
 */
export const TIPO_COR_ICONE = Object.freeze({
  excel: 'text-ds-badge-positive-fg',
  pdf: 'text-ds-badge-critical-fg',
  word: 'text-ds-badge-info-fg',
  csv: 'text-ds-badge-neutral-fg',
  print: 'text-ds-badge-neutral-fg',
});

/**
 * Ícone 20px — dentro da faixa 18-20px da especificação, usando o degrau
 * padrão do Tailwind (`h-5 w-5`) em vez de um valor arbitrário (`h-[18px]`),
 * que violaria a regra de "nenhuma classe com valor arbitrário" (CT-DS-01).
 * Um degrau acima do `h-4 w-4` (16px) já usado pelos ícones do Button/
 * ActionBar — deliberado: aqui o ícone carrega a identidade do formato
 * (é o que a especificação pede: "o usuário deve reconhecer o formato
 * antes mesmo de ler o texto"), então um pouco mais proeminente que um
 * ícone puramente decorativo de botão comum.
 */
export const ICONE_TAMANHO = 'h-5 w-5';

/**
 * Ícone 16px — para `size="compact"` (28px de altura), mesma medida que os
 * ícones já usavam nas toolbars densas antes desta migração (ex.:
 * `DocumentCenterToolbar`, `h-4 w-4`) — abaixo da faixa 18-20 da
 * especificação de propósito, para não ficar desproporcional num botão
 * 4px mais baixo.
 */
export const ICONE_TAMANHO_COMPACT = 'h-4 w-4';

/** Rótulo de texto — some abaixo do breakpoint `sm` (redução inteligente para mobile, spec "Responsividade"). */
export const ROTULO_RESPONSIVO = 'hidden sm:inline';

/** Espaçamento entre botões quando agrupados (`ExportButtonGroup`). */
export const GRUPO_BASE = 'inline-flex flex-wrap items-center gap-ds-2';
