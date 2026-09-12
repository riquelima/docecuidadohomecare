/**
 * Card.classes.js — Composição de classes da família Cards
 * ============================================================================
 * DS v1.0.0 · Cap. 5 / `API_REFERENCE.md` §4 · D32, E-02.
 *
 * Anatomia: borda surface 1px · raio 4 (6 quando flutua) · cabeçalho de 36
 * com hairline · inset de 16 · **sem sombra**. Elevação estrutural vem de
 * borda (Fundação 2.7) — sombra existiria só para separar cards adjacentes,
 * que é justamente o que o Cap. 5 proíbe.
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 *
 * `cx` vem de `tokens/cx.js` desde 2026-07-29 (correção do handoff §6.1/§8.2)
 * — não é mais definido aqui. Ver aquele módulo para o diagnóstico completo.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

/** Superfície do card. Sem sombra, por decreto. */
export const CARD_BASE = 'flex flex-col border bg-ds-card-bg border-ds-card-border text-ds-card-text';
export const CARD_RAIO = 'rounded-ds-card';
export const CARD_RAIO_FLUTUANTE = 'rounded-ds-card-floating';

/**
 * Estado interativo (Wave 8b — achado: `BaseKPICard` legado sinalizava
 * hover com sombra imperativa, incompatível com a regra "sem sombra nunca").
 * Opt-in via prop `interactive` do `Card`. Destaque de hover/foco vem de
 * BORDA e FUNDO — nunca de sombra, mesma régua da superfície (Fundação 2.7).
 * `cursor-pointer` sinaliza a affordance; o anel de foco (2px,
 * `:focus-visible` só, Cap. 14) usa a mesma largura do `Button`.
 *
 * HOVER PADRONIZADO (SDP-PO-015, 2026-08-16) — pedido do PO: todo card
 * clicável do sistema ganha "leve elevação, sombra e borda reforçadas" no
 * hover, no mesmo espírito do `hover:-translate-y-1` que
 * `AlertaSummaryCards.jsx` já usa. `Card.test.jsx` (linha ~202) trava
 * `expect(classes).not.toMatch(/shadow-/)` no card interativo — a MESMA
 * regra "elevação estrutural vem de borda, nunca de sombra" que Cap. 5 já
 * aplicava ao repouso (Wave 8b) continua valendo no hover; não é uma
 * omissão, é o dispositivo de elevação do Card sendo consistente em todos os
 * estados. A "sombra" pedida é entregue como PROFUNDIDADE — borda mais
 * escura (já existia) + um nudge vertical de 1px, o mesmo vocabulário que
 * `AlertaSummaryCards` já usa em produção, só com um deslocamento discreto o
 * bastante para não "crescer exagerado" em grades densas de KPI (regra do
 * pedido). `motion-reduce:` zera a transição e o deslocamento — Cap. 12 e o
 * pedido explícito de respeitar `prefers-reduced-motion`.
 */
export const CARD_INTERATIVO = cx(
  'cursor-pointer transition-all motion-reduce:transition-none',
  'duration-ds-fast ease-ds-out',
  'hover:border-ds-card-interactive-border-hover hover:bg-ds-card-interactive-bg-hover',
  'motion-safe:hover:-translate-y-px',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-card-interactive-ring focus-visible:ring-offset-2',
);

/**
 * Hover discreto para card INFORMATIVO — não clicável, mas que ainda ganha
 * destaque sutil ao passar o mouse: reforço de borda, sem `cursor-pointer`
 * (não é alvo de ação) e sem anel de foco (não é alcançável por teclado como
 * alvo — o conteúdo interno, se houver, mantém seu próprio foco).
 *
 * CORREÇÃO (2026-08-16, mesmo dia): SDP-PO-015 introduziu isto como opt-in
 * por composição, "não abrir frente de API nesta rodada". O PO revisou horas
 * depois: "todos os cards devem apresentar destaque discreto no hover" — sem
 * exceção de opt-in. `Card` (Card.jsx) agora aplica isto por padrão sempre
 * que `interactive` não estiver ligado (que já tem o hover mais forte,
 * `CARD_INTERATIVO`) e `disabled` não estiver ligado. Continua exportado
 * para quem monta um card à mão (fora do componente `Card`) reproduzir o
 * mesmo hover.
 */
export const CARD_INFORMATIVO = cx(
  'transition-colors motion-reduce:transition-none duration-ds-fast ease-ds-out',
  'hover:border-ds-card-interactive-border-hover',
);

/** Cabeçalho de 36 com hairline. No máximo uma ação (Cap. 5). */
export const CARD_HEADER = cx(
  'flex shrink-0 items-center justify-between gap-ds-2',
  'h-ds-card-header px-ds-card border-b border-ds-card-header-border',
);

/**
 * Cabeçalho de duas linhas (Fase 6.0 · E-04). É uma FORMA ALTERNATIVA, não
 * uma alteração da anterior: só entra quando existe `description`, e as duas
 * nunca se compõem — por isso a altura fixa de 36 dá lugar a padding
 * vertical em vez de conviver com ele (CT-DS-02).
 *
 * A faixa de 36 continua sendo a anatomia do cabeçalho simples, intacta.
 */
export const CARD_HEADER_EMPILHADO = cx(
  'flex shrink-0 items-start justify-between gap-ds-2',
  'px-ds-card py-ds-card-header-y border-b border-ds-card-header-border',
);

/** Pilha título + descrição. `min-w-0` é o que faz o `truncate` do título funcionar. */
export const CARD_HEADER_PILHA = 'flex min-w-0 flex-col gap-ds-1';

export const CARD_HEADER_TITULO = 'truncate font-ds-sans text-ds-h2 text-ds-card-title';

/** A descrição é apoio: tinta suave para o título continuar mandando. */
export const CARD_HEADER_DESCRICAO = 'font-ds-sans text-ds-small text-ds-card-description';

export const CARD_BODY = 'p-ds-card';
export const CARD_FOOTER = cx(
  'flex shrink-0 items-center justify-end gap-ds-2',
  'px-ds-card py-ds-3 border-t border-ds-card-footer-border',
);

/**
 * Filete de acento lateral — 3px (E-02).
 *
 * DUAS DIMENSÕES, NUNCA RECOMBINADAS:
 *   • SEVERIDADE (attention/critical/positive/info, abaixo) — "quão grave é
 *     esta MENSAGEM". Mensagem inline: `WarningCard`, `Alert`, `Toast`.
 *   • TAXONOMIA DE NEGÓCIO (recebimento/pagamento/documento/assistencial/
 *     conflito/operacional, abaixo) — "a qual DOMÍNIO este card pertence".
 *     Um card de negócio nunca é "crítico" ou "positivo" nesse sentido: ele
 *     É uma categoria. Quatro das nove chaves (attention/positive/info +
 *     o padrão genérico) são COMPARTILHADAS entre as duas dimensões — ver
 *     `CARD_TOM_GENERICO` abaixo — por decisão explícita do PO de não
 *     inventar tom novo onde um já serve o mesmo significado.
 *
 * HISTÓRICO DA REGRA (duas rodadas, mesmo dia — 16/08/2026)
 *   1. Até a manhã: o filete de contagem era uma EXCEÇÃO ÚNICA E NOMEADA, só
 *      para `components/AlertaSummaryCards.jsx` (Central de Alertas).
 *   2. SDP-PO-015: generaliza a Central de Alertas como REFERÊNCIA para todo
 *      "card de contagem/categoria" — mas com DUAS exceções ainda vigentes:
 *      KPI de métrica única (`BaseKPICard`) continuava sem filete, e card
 *      genérico sem categoria clara continuava neutro (nenhum filete).
 *   3. CORREÇÃO (mesmo dia, à tarde) — o PO revisou a diretriz depois de ler
 *      a entrega da rodada 2: as DUAS exceções acima foram REVOGADAS
 *      explicitamente. A regra vigente agora é "todo card REAL tem filete";
 *      não existe mais card sem cor por ser genérico ou por ser um KPI — o
 *      que resta, para esses casos, é escolher a cor certa
 *      (`CARD_TOM_GENERICO`, abaixo), nunca omitir o filete. `BaseKPICard` e
 *      a família de domínio (`components/kpi/`) agora also recebem filete —
 *      ver `BaseKPICard.jsx`, que deriva a cor do MESMO `tone`/`accentColor`
 *      que já tingia o ícone, garantindo por construção que filete e ícone
 *      nunca destoam (regra "ícone usa a mesma cor do filete").
 *
 * `AlertaSummaryCards.jsx` continua a implementação de referência (filete
 * sempre + ícone tonal só com ocorrência + número sempre preto), com sua
 * própria fonte de cor (`ALERTA_TIPO_CORES`, `lib/statusColors.js`) — os
 * tokens abaixo existem para que qualquer OUTRO card do sistema tenha de
 * onde puxar a mesma linguagem visual sem reinventar hex local.
 */
export const CARD_ACENTO = 'border-l-ds-accent';
export const CARD_ACENTO_TONS = Object.freeze({
  attention: 'border-l-ds-card-accent-attention',
  critical: 'border-l-ds-card-accent-critical',
  // DS-020G (2026-08-01) — evolução aditiva: os 2 tons que faltavam para
  // `Alert` cobrir os 4 estados semânticos universais (positive/info, além
  // de attention/critical já existentes). `WarningCard` (único outro
  // consumidor deste mapa) não é afetado — continua só usando os tons que
  // já usava; nenhuma chave existente mudou de valor.
  positive: 'border-l-ds-card-accent-positive',
  info: 'border-l-ds-card-accent-info',
  // SDP-PO-015 (2026-08-16) — Padronização Global de Cards. Taxonomia de
  // NEGÓCIO, não de severidade — ver o bloco de comentário acima. Mesmos
  // hex, byte a byte, de `ALERTA_TIPO_CORES.*.acento` (lib/statusColors.js).
  recebimento: 'border-l-ds-card-accent-recebimento',
  pagamento: 'border-l-ds-card-accent-pagamento',
  documento: 'border-l-ds-card-accent-documento',
  assistencial: 'border-l-ds-card-accent-assistencial',
  conflito: 'border-l-ds-card-accent-conflito',
  // CORREÇÃO (2026-08-16, mesmo dia) — única categoria realmente NOVA da
  // correção: "operação ou cobertura" (turnos, escalas, agenda). Teal
  // institucional (= --ds-brand-primary), distinto do teal-800 de `positive`.
  operacional: 'border-l-ds-card-accent-operacional',
});

/**
 * Tom padrão para card REAL sem categoria de negócio mais específica —
 * "genérico ou administrativo: cor institucional padrão, azul" (correção do
 * PO, 2026-08-16). Reaproveita `info` — não é um décimo tom novo. Usar este
 * export em vez de escrever `'info'` a fantasma pelo código: se o PO um dia
 * trocar o padrão institucional, muda aqui, uma vez só.
 */
export const CARD_TOM_GENERICO = 'info';

/**
 * Tinta do círculo do ícone quando um card de CONTAGEM tem ocorrência
 * (SDP-PO-015, 2026-08-16) — mesmo dispositivo que `AlertaSummaryCards.jsx`
 * já usa: fundo claro da categoria + traço na cor do próprio filete (par
 * `bg`/`fg` abaixo). Chaves iguais a `CARD_ACENTO_TONS` de propósito: quem
 * consome os dois sempre indexa pela MESMA categoria — filete e ícone nunca
 * destoam, por construção, nunca por convenção lembrada no ponto de uso.
 *
 * CORREÇÃO (2026-08-16, mesmo dia): `attention`/`positive`/`info` entraram
 * aqui — antes só os 5 pares de taxonomia de negócio tinham tint, porque só
 * eles eram usados em card de contagem; agora que a correção do PO faz
 * `attention`/`positive`/`info` também servirem de tom de taxonomia (e
 * `info` ser o padrão genérico via `CARD_TOM_GENERICO`), todo card de
 * contagem com QUALQUER um dos 10 tons tem de onde tingir o ícone.
 */
export const CARD_TINT_TONS = Object.freeze({
  attention: { bg: 'bg-ds-card-tint-attention', fg: 'text-ds-card-accent-attention' },
  positive: { bg: 'bg-ds-card-tint-positive', fg: 'text-ds-card-accent-positive' },
  info: { bg: 'bg-ds-card-tint-info', fg: 'text-ds-card-accent-info' },
  // ACHADO (2026-08-16, validação real em produção, mesmo dia — mais tarde):
  // `critical` ficou de fora da leva attention/positive/info acima por
  // engano — nenhum card de CONTAGEM usava esse tom até `IndicatorCard`
  // (Leads/Propostas/Contratos) mapear "negativo" para `critical`. Sem esta
  // entrada, `CARD_TINT_TONS.critical` era `undefined` e qualquer consumidor
  // que tentasse `CARD_TINT_TONS[tom].bg` quebrava em runtime — capturado
  // por `limparFiltros.acaoContextual.test.jsx` (ContratosPage/LeadsPage/
  // PropostasPage, que têm leads/propostas/contratos em status "perdido").
  critical: { bg: 'bg-ds-card-tint-critical', fg: 'text-ds-card-accent-critical' },
  recebimento: { bg: 'bg-ds-card-tint-recebimento', fg: 'text-ds-card-accent-recebimento' },
  pagamento: { bg: 'bg-ds-card-tint-pagamento', fg: 'text-ds-card-accent-pagamento' },
  documento: { bg: 'bg-ds-card-tint-documento', fg: 'text-ds-card-accent-documento' },
  assistencial: { bg: 'bg-ds-card-tint-assistencial', fg: 'text-ds-card-accent-assistencial' },
  conflito: { bg: 'bg-ds-card-tint-conflito', fg: 'text-ds-card-accent-conflito' },
  operacional: { bg: 'bg-ds-card-tint-operacional', fg: 'text-ds-card-accent-operacional' },
});

/** KPI — o dado manda; o sinal acompanha. */
export const KPI_PILHA = 'flex flex-col gap-ds-1 p-ds-card';
export const KPI_LABEL = 'font-ds-sans text-ds-small text-ds-kpi-label';
// REVERSÃO (2026-08-17): `font-ds-mono` era a "fonte numérica oficial" desde
// GO-LIVE-001 (B4-A-002) — decisão revertida pelo PO ao comparar a tela de
// Leads (fonte padrão, `IndicatorCard`) com as 8 telas financeiras (mono).
// Escolhido o formato de Leads como padrão único; `tabular-nums` mantido
// (alinhamento de dígitos independe da família tipográfica).
export const KPI_VALOR = 'tabular-nums text-ds-kpi text-ds-kpi-value';
export const KPI_UNIDADE = 'font-ds-sans text-ds-small text-ds-kpi-context';
export const KPI_CONTEXTO = 'font-ds-sans text-ds-small text-ds-kpi-context';
export const KPI_LINHA_VALOR = 'flex items-baseline gap-ds-1';

/** Delta: sobe, desce ou fica. O tom é do negócio, não da direção. */
export const KPI_DELTA_TONS = Object.freeze({
  positive: 'text-ds-kpi-delta-positive',
  critical: 'text-ds-kpi-delta-critical',
  neutral: 'text-ds-kpi-delta-neutral',
});
export const KPI_DELTA = 'font-ds-sans text-ds-small';

/** Empty state — a única aparição autorizada de gradiente em conteúdo. */
export const EMPTY_PILHA = 'flex flex-col items-center gap-ds-2 p-ds-card text-center bg-ds-empty';
export const EMPTY_TITULO = 'font-ds-sans text-ds-h3 text-ds-empty-title';
export const EMPTY_TEXTO = 'font-ds-sans text-ds-small text-ds-empty-text';

/**
 * Skeleton — movida para a família 8 (Fase Feedback, construção,
 * 2026-07-29): o skeleton é um conceito de Feedback, não de Card.
 * Reimportada aqui para o `CardSkeleton` continuar funcionando, mesmo
 * padrão que esta família já usa ao reimportar `DOT_TONS`/`DOT_PONTO` de
 * Badge para o sinal do KPI — uma só fonte de verdade, sem duplicar string.
 */
export { SKELETON_BASE } from '../Skeleton/Skeleton.classes.js';

/** Lista de pares rótulo/valor do SummaryCard. */
export const SUMMARY_LISTA = 'grid gap-ds-2 p-ds-card';
export const SUMMARY_LINHA = 'flex items-baseline justify-between gap-ds-4';
export const SUMMARY_ROTULO = 'font-ds-sans text-ds-small text-ds-kpi-label';
export const SUMMARY_VALOR = 'font-ds-sans text-ds-body-strong text-ds-card-title';

/** Sparkline: cinza é o padrão; a marca destaca só o ponto corrente. */
export const SPARKLINE_LINHA = 'stroke-ds-sparkline-line';
export const SPARKLINE_PONTO = 'fill-ds-sparkline-point';
