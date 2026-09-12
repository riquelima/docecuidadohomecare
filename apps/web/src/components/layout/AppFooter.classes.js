/**
 * AppFooter.classes.js — classes Tailwind puras do Rodapé Institucional Global
 * ============================================================================
 * UX-FOOTER-001 (2026-08-01, execução autônoma).
 *
 * Por que um `.classes.js` separado, fora do Design System: o mesmo motivo
 * de `design-system/primitives/*​/*.classes.js` (ver `ExportButton.classes.js`)
 * — nenhum JSX/ícone aqui, só strings, para que uma fixture de teste em
 * navegador real (`__browser__/AppFooter.spec.ts`) monte o HTML sem precisar
 * importar React. `AppFooter` não é um primitivo de Component Library (não
 * é reutilizável tela a tela — só existe UMA instância, dentro do AppShell),
 * por isso vive em `components/layout/`, não em `design-system/primitives/`.
 *
 * IDENTIDADE VISUAL — "mesma identidade do Header" (texto literal da wave:
 * "Mesmo: gradiente, profundidade, bordas, transparências, sombras, brilho.
 * Não criar uma terceira identidade."):
 *
 *   Fundo   → `[background:var(--ds-gradient-chrome)]`, o MESMO token que o
 *             AppShell usa para pintar o plano de 56px do cabeçalho
 *             institucional (AppShell.jsx, comentário BRAND-001 — "único
 *             dono do gradiente institucional"). Não é uma cópia dos 3 stops
 *             de cor: é o mesmo `var()`. Se o gradiente institucional mudar,
 *             os dois planos mudam juntos, por construção.
 *   Altura  → AJUSTE 2026-08-01 (pedido direto do usuário, depois da
 *             entrega original em 56px — `--ds-size-chrome`/`h-ds-chrome`,
 *             o mesmo token do Header): "reduzir o rodapé principal pela
 *             metade". Metade de 56px é 28px — e 28px já é um token
 *             existente (`--ds-size-control-compact`, classe
 *             `h-ds-control-compact`, a altura "compact" que `Button`/
 *             `IconButton` já usam em todo o resto do produto), não um
 *             número novo inventado para a ocasião. Deixa de reaproveitar
 *             literalmente a altura do Header (a exigência original de
 *             "48–56px, nunca maior" foi uma diretriz da wave anterior,
 *             substituída por instrução explícita e posterior do usuário —
 *             o gradiente/borda/texto continuam idênticos ao Header, só a
 *             altura do próprio rodapé encolheu).
 *   Borda   → `border-white/10`, a MESMA classe que `Header.jsx` já usa em
 *             modo Legado (`finalHeaderClass`, linha "border-b border-white/10").
 *             `white`/`black` são as duas cores nativas do Tailwind com
 *             suporte a canal alfa sem depender de `var()` — não é um valor
 *             novo, é a mesma convenção já em produção neste componente
 *             irmão.
 *   Texto   → graduação de opacidade branca (70% título, 60% links, 40%
 *             separador) no mesmo DEGRAU que o Header institucional usa
 *             para texto secundário/terciário (`SYSTEM_THEME.header.
 *             roleColor`/`breadcrumbParentColor`, ~60–62%) — mesmo peso
 *             visual, expresso pelo modificador nativo `/NN` do Tailwind
 *             (token-safe, não é `rgba()` literal).
 *
 * PROIBIÇÕES DA WAVE (texto literal: "Proibido: hex, rgba, style inline,
 * sombras inline, cores inline"): nenhuma classe abaixo usa um valor
 * arbitrário `[...]` que não seja `var(--ds-*)`, nenhum hex, nenhum rgba().
 * Verificado por `AppFooter.arquitetura.test.js` (varredura de regex, mesmo
 * mecanismo do contrato CT-DS-01, com o escopo apertado só a este arquivo).
 */

export const cx = (...args) => args.filter(Boolean).join(' ');

/** Container do `<footer>` — layout responsivo em 3 faixas (mobile/tablet/desktop). */
export const FOOTER_BASE = cx(
  // Base — mobile (<640px): coluna, duas linhas centralizadas, respiro
  // reduzido pela metade junto com a altura (py-ds-2 → py-ds-1) — mesmo
  // pedido "reduzir pela metade" aplicado à faixa mobile, que não tem
  // altura fixa (a altura real nasce do conteúdo + padding).
  'shrink-0 w-full flex flex-col items-center justify-center text-center',
  'gap-ds-1 py-ds-1 px-ds-4',
  // sm (≥640px, tablet) — uma única linha, metade da altura do Header
  // (28px = h-ds-control-compact — ver comentário de topo).
  'sm:h-ds-control-compact sm:flex-row sm:items-center sm:justify-between',
  'sm:gap-ds-2 sm:py-0 sm:px-ds-4',
  // lg (≥1024px, desktop) — mesmo layout de linha única, respiro pleno.
  'lg:gap-ds-4 lg:px-ds-6',
  // Identidade visual — ver cabeçalho do arquivo.
  '[background:var(--ds-gradient-chrome)] border-t border-white/10',
);

/**
 * Texto da esquerda (copyright). `sm:flex-1 sm:text-center` (2026-08-01,
 * pedido direto do usuário — "centralizar o escrito que está a esquerda"):
 * em vez de ficar cravado na borda esquerda (comportamento anterior,
 * `sm:text-left` no container), o parágrafo passa a ocupar todo o espaço
 * que sobra à esquerda do `<nav>` (`flex-1`, dentro do MESMO `flex` que já
 * existia) e centraliza o próprio texto dentro desse espaço
 * (`text-center`) — o `<nav>` de links não muda de lugar (continua
 * encostado na borda direita, exatamente como antes), só o texto da
 * esquerda passa a ser centralizado na área que é dele. Mobile não muda:
 * já herda `text-center` do container desde a entrega original.
 *
 * `max-w-none` — sem isto, `flex-1` não tinha efeito visível: `index.css`
 * define um reset GLOBAL `p { max-width: 65ch }` (legibilidade de texto
 * longo, usado em telas de prosa — RichTextEditor, DocumentoViewer etc.,
 * sempre acompanhado de `max-w-none` nelas também quando precisam de
 * largura total, ver `prose max-w-none` já usado em vários arquivos). Esse
 * teto de 65ch (≈433px neste tamanho de fonte) cabe DEPOIS do cálculo de
 * `flex-grow` — a caixa "queria" crescer até a borda do `<nav>`, mas o
 * `max-width` do elemento cortava o resultado ali. `max-w-none` (mesma
 * classe que os outros arquivos já usam para neutralizar esse mesmo
 * reset) devolve `max-width: none`, sem inventar valor novo.
 *
 * `text-ds-micro` (2026-08-01, pedido direto do usuário: "diminuir a fonte
 * ... em 2 níveis"). A escala tipográfica do Design System só tem UM
 * degrau abaixo do tamanho anterior (`ds-small`, 12px): `ds-micro`
 * (10px) — não existe um segundo degrau sem criar um valor novo fora do
 * padrão de tokens. Perguntado ao usuário, que confirmou usar `ds-micro`
 * (opção recomendada). `ds-micro` é o menor texto já definido no Design
 * System (hoje usado em Badge/Counter/legendas de data) — aqui SEM
 * `font-ds-mono` (a família que o Badge sempre pareia com `ds-micro`):
 * este é texto corrido (copyright/links), não um rótulo de dado, e o
 * `DatePicker` já usa `text-ds-micro` sozinho, sem forçar mono, pelo
 * mesmo motivo (ver `DIA_SEMANA` em `DatePicker.classes.js`) — família
 * sans padrão, só o tamanho/peso/tracking vêm do token.
 *
 * `text-ds-footer` + `font-ds-sans` (2026-08-02, substitui `text-ds-micro`
 * acima — pedido direto do usuário: "colocar a letra do rodapé do sidebar
 * igual a letra do rodapé principal, mesma letra" + "aumentar a letra ...
 * para 11px" nos dois rodapés). Correção 2026-08-02 (auditoria de
 * inconsistência): esta troca já estava documentada (ver `Sidebar.jsx`,
 * bloco do rodapé institucional) como concluída dos dois lados, mas nunca
 * tinha sido de fato aplicada aqui — este arquivo continuava em
 * `text-ds-micro` (10px), então os dois rodapés não só divergiam de
 * tamanho como nenhum dos dois estava realmente em 11px (o lado da
 * Sidebar também quebrou silenciosamente — ver `--ds-text-footer-*` em
 * `tokens.css`). `font-ds-sans` explícito (novo aqui): antes a família
 * ficava só implícita/herdada; agora pina o MESMO token
 * (`--ds-text-footer-family` → `var(--ds-font-sans)`) que a Sidebar usa
 * via style inline, para os dois rodapés não poderem mais divergir de
 * letra por engano numa edição futura — exatamente o objetivo já
 * registrado do lado da Sidebar.
 */
export const COPYRIGHT_TEXT = 'text-ds-footer font-ds-sans text-white/70 max-w-none sm:flex-1 sm:text-center';

export const NAV_LINKS = 'flex items-center gap-ds-2 text-ds-footer font-ds-sans text-white/60';

/** Cada link — foco visível (AA) + estado hover, sem inventar cor nova. */
export const LINK_BASE = cx(
  'rounded-ds-xs bg-transparent border-0 p-0 cursor-pointer',
  'underline-offset-2 transition-colors duration-ds-fast',
  'hover:text-white hover:underline',
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
);

export const SEPARATOR = 'text-white/40';
