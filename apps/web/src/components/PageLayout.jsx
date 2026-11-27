import React from 'react';
import usePageHeader from '@/hooks/usePageHeader';
import { cn } from '@/lib/utils';

/**
 * PageLayout — "Layout Base" oficial de página do Salutis Care OS.
 *
 * Centraliza a sequência e os espaçamentos oficiais:
 *
 *   [PageHeader — no AppShell, nunca desmontado]
 *     ↓ (pb-3 do PageHeader + pt-4 deste wrapper — refinamento 2026-07-17,
 *        ver nota em PageHeader.jsx; sem linha divisória entre os dois,
 *        só espaçamento — o usuário avaliou um border-b e decidiu não
 *        incorporá-lo ao Design System)
 *   Indicadores
 *     ↓ (gap reduzido — 16px)
 *   Filtros
 *     ↓ (gap padrão — 24px)
 *   Conteúdo (tabela/Kanban/formulário)
 *     ↓ (gap padrão — 24px, se houver)
 *   Nota/rodapé de ajuda
 *
 * 2026-07-10 (BUG-StickyRemount): o header sticky foi EXTRAÍDO deste componente
 * e elevado para o AppShell via PageHeaderContext + PageHeader.jsx.
 *
 * ANTES: sticky header estava dentro de cada página → remontado a cada navegação
 * → artefato de composição GPU ("véu") no Chromium a cada troca de rota.
 *
 * AGORA: PageLayout registra title/subtitle/actions via usePageHeader() e
 * retorna apenas o wrapper de conteúdo. O header visual vive no AppShell
 * (PageHeader.jsx) — montado 1x por sessão, zero remount, zero artefato.
 *
 * Compatibilidade: API de props mantida. Nenhuma página precisa ser alterada.
 *
 * @param {string}              title         — título da página (h1)
 * @param {React.ComponentType} [icon]        — ícone lucide-react opcional
 * @param {string}              [subtitle]    — subtítulo/descrição
 * @param {string}              [fluxo]       — texto curto opcional exibido abaixo do
 *                                             subtítulo (mesma classe visual, "text-xs
 *                                             text-muted-foreground"). DS-022 FASE 3
 *                                             (2026-08-03): deixou de ser usado como cadeia
 *                                             de etapas de navegação ("Lead → Proposta →
 *                                             ...") — esse uso foi removido por diretriz do
 *                                             PO em Leads/Propostas/Contratos/Plano
 *                                             Assistencial/Competências (fluxos horizontais
 *                                             de etapas no cabeçalho poluíam a interface,
 *                                             ver DS022_PHASE3_IMPLEMENTATION_REPORT.md).
 *                                             DS-022 FASE 4, Item 1 (2026-08-03): o último
 *                                             consumidor restante (SystemHealthPage.jsx,
 *                                             texto de status "Última verificação: ...")
 *                                             também deixou de usar este slot — o texto foi
 *                                             movido para dentro do card de resultado da
 *                                             própria página (ver
 *                                             DS022_PHASE4_IMPLEMENTATION_REPORT.md). Prop
 *                                             mantida na API por compatibilidade (nenhuma
 *                                             mudança de assinatura/comportamento de
 *                                             `PageLayout` em si), mas atualmente SEM
 *                                             NENHUM consumidor em `src/pages` — confirmado
 *                                             por varredura completa nesta Wave.
 * @param {React.ReactNode}     [headerActions] — botões à direita do título.
 *                                             BUG-HEADERACTIONS-001 (2026-08-16):
 *                                             chegam ao cabeçalho por PORTAL, então
 *                                             podem depender livremente do estado da
 *                                             página (`temFiltrosAtivos ? <Limpar/> :
 *                                             null` funciona sozinho). Ver
 *                                             `PageHeaderContext.jsx`.
 * @param {number|string}      [headerActionsVersion] — OBSOLETO desde
 *                                             BUG-HEADERACTIONS-001 (2026-08-16): a
 *                                             prop continua aceita e inócua (nenhuma
 *                                             página precisou mudar), mas não é mais
 *                                             necessária para nada — não usar em código
 *                                             novo. A documentação histórica do hotfix
 *                                             que a criou fica abaixo, porque explica
 *                                             POR QUE o mecanismo antigo existia:
 *                                             hotfix "ActionBar do Dashboard
 *                                             desabilitada até troca de layout" (2026-07-30):
 *                                             o `useLayoutEffect` de `usePageHeader()` só
 *                                             regrava o `headerActions` persistido no
 *                                             `PageHeaderContext` quando algo no array de
 *                                             dependências dele muda — `headerActions` em si
 *                                             NÃO está nesse array (é lido via ref,
 *                                             deliberadamente, para não re-renderizar o
 *                                             `PageHeader` a cada render da página). Se os
 *                                             botões de `headerActions` mudam de aparência
 *                                             (ex.: habilitado/desabilitado por `loading`)
 *                                             sem que `title`/`icon`/`subtitle`/`fluxo`/
 *                                             `titleSize` também mudem, o
 *                                             cabeçalho persistente nunca fica sabendo — foi
 *                                             exatamente o bug do Dashboard. Repasse aqui
 *                                             qualquer valor que mude sempre que o CONTEÚDO
 *                                             VISUAL de `headerActions` mudar (default `0`,
 *                                             idêntico ao comportamento de sempre para quem
 *                                             não passar nada — nenhum consumidor existente
 *                                             de `PageLayout` precisa mudar). Mesmo mecanismo
 *                                             já usado por páginas que chamam
 *                                             `usePageHeader()` diretamente (ex.:
 *                                             `ConferenciaCompetenciaPage.jsx`,
 *                                             `PendenciasPage.jsx`, `AgendaEventosPage.jsx`) —
 *                                             `PageLayout` só não expunha essa prop até agora.
 * @param {React.ReactNode}     [filtros]     — bloco de filtros
 * @param {React.ReactNode}     [indicadores] — bloco de KPIs/indicadores
 * @param {React.ReactNode}     children      — conteúdo principal
 * @param {React.ReactNode}     [footer]      — nota no rodapé da página
 * @param {string}              [titleSize]   — classe Tailwind do h1 (default 'text-2xl')
 * @param {boolean}             [printSafe]   — DS-022 FASE 2 (2026-08-03): zera, via
 *                                             `print:p-0`/`print:mt-0`, o padding/margin que
 *                                             este wrapper normalmente aplica, quando a página
 *                                             é impressa (`window.print()`). Default `false` —
 *                                             nenhum consumidor existente muda de comportamento.
 *                                             Motivo: `ConferenciaCompetenciaPage.jsx` é a única
 *                                             página do sistema com um fluxo real de impressão
 *                                             (botão "Imprimir" via `ExportButton type="print"`)
 *                                             e, antes desta migração, controlava isso com
 *                                             `print:p-0` no seu próprio wrapper — que deixava
 *                                             de existir ao migrar para `PageLayout`. Confirmado
 *                                             por grep em `src/pages/*.jsx` que nenhuma outra
 *                                             página usa `print:p-0`/`print:-m*`, ou seja, isto
 *                                             é uma necessidade isolada, não sistêmica — por isso
 *                                             opt-in em vez de comportamento padrão.
 * @param {boolean}             [fillHeight]  — DS-022 FASE 2 (2026-08-03): quando `true`,
 *                                             `PageLayout` NÃO aplica nenhum wrapper próprio
 *                                             (sem `px-6 pt-4 pb-6`, sem `mt-6`, sem os slots
 *                                             `filtros`/`indicadores`/`footer`) — apenas registra
 *                                             o header via `usePageHeader()` (mesmo mecanismo de
 *                                             sempre) e devolve `children` intacto. Default
 *                                             `false` — nenhum consumidor existente muda de
 *                                             comportamento. Motivo: `DocumentStudioPage.jsx` é
 *                                             uma UI de 3 colunas que precisa preencher 100% da
 *                                             altura de `<main>` (`h-full` em cascata, colunas
 *                                             com scroll próprio via `overflow-y-auto`/
 *                                             `min-h-0`) com padding próprio (`p-4 gap-4`,
 *                                             diferente do `px-6 pt-4 pb-6` padrão). O wrapper
 *                                             padrão de `PageLayout` é `display:block` sem altura
 *                                             própria — inserido entre `<main>` e o conteúdo,
 *                                             quebraria a cadeia de `height:100%` (a página
 *                                             passaria a crescer pelo conteúdo em vez de caber na
 *                                             viewport) e mudaria o padding visível, violando
 *                                             "nenhuma tela pode mudar visualmente". `fillHeight`
 *                                             evita recriar essa página como uma 3ª arquitetura à
 *                                             parte (proibido por `DS-022_HEADER_PAGE_STANDARD.md`
 *                                             §1 — só as exceções formais "Página pública" e
 *                                             "Workspace" existem, e nenhuma nova é permitida):
 *                                             a página continua chamando exclusivamente
 *                                             `<PageLayout>`, único ponto oficial de registro do
 *                                             header — a saída apenas espelha byte a byte o DOM
 *                                             que a página já produzia sozinha antes da migração.
 */
const PageLayout = ({
  title,
  icon,
  subtitle,
  fluxo,
  headerActions,
  headerActionsVersion = 0,
  filtros,
  indicadores,
  children,
  footer,
  titleSize = 'text-2xl',
  printSafe = false,
  fillHeight = false,
}) => {
  // Registra os metadados no PageHeaderContext.
  // O componente PageHeader no AppShell renderiza o header visual — nunca remontado.
  // headerActionsVersion (2026-07-30, ver doc acima): default 0 é o MESMO
  // valor default que `usePageHeader()` já usa internamente quando a prop
  // não é passada — então não informar `headerActionsVersion` continua
  // produzindo exatamente o comportamento de antes desta mudança, para
  // toda página que já usa `PageLayout` hoje.
  // breadcrumbs (removido — DS-022 FASE 1, item 3, 2026-08-03): esta prop
  // existiu aqui desde 2026-07-17, mas nunca teve consumidor visual (ver
  // achado 3.2 em DS022_AUDITORIA.md e a nota de remoção em
  // PageHeaderContext.jsx). As 5 páginas que passavam `breadcrumbs` (Escala,
  // Eventos Assistenciais — via `PageLayout`; Histórico, Config. Financeira,
  // Agenda de Eventos — via `usePageHeader()` direto) tiveram a prop
  // removida na mesma Wave, já reauditadas para confirmar que nenhuma
  // dependia do efeito colateral de re-sincronização que o campo também
  // causava (ver DS022_PHASE1_IMPLEMENTATION_REPORT.md).
  // BUG-HEADERACTIONS-001 (2026-08-16): `usePageHeader` passou a DEVOLVER o
  // portal das ações do cabeçalho (ver o JSDoc do hook e o cabeçalho de
  // PageHeaderContext.jsx). Renderizá-lo aqui é o que faz `headerActions`
  // acompanhar o estado da página — inclusive os botões contextuais do tipo
  // "Limpar Filtros", que antes ficavam presos no snapshot do primeiro
  // render. É um portal: não ocupa espaço nem altera o DOM deste wrapper,
  // sai no `<div>` reservado pelo PageHeader.
  const portalDeAcoes = usePageHeader({ title, icon, subtitle, fluxo, headerActions, headerActionsVersion, titleSize });

  // fillHeight (ver JSDoc acima): nenhum wrapper próprio — devolve `children`
  // exatamente como a página o produz, preservando 100% do layout/altura
  // que ela já tinha antes de migrar para `PageLayout`. O fragmento com o
  // portal não introduz nenhum elemento no DOM da página (portal + children),
  // então a cadeia de `height:100%` continua intacta.
  if (fillHeight) {
    return (
      <>
        {portalDeAcoes}
        {children}
      </>
    );
  }

  return (
    <>
      {portalDeAcoes}
      <div className={cn('px-4 sm:px-6 pt-3 sm:pt-4 pb-6', printSafe && 'print:p-0')}>
        {(filtros || indicadores) && (
          <div className={cn('mt-2 space-y-4', printSafe && 'print:mt-0')}>
            {indicadores}
            {filtros}
          </div>
        )}

        <div className={cn('mt-4 sm:mt-6', printSafe && 'print:mt-0')}>{children}</div>

        {footer && <div className={cn('mt-6', printSafe && 'print:mt-0')}>{footer}</div>}
      </div>
    </>
  );
};

export default PageLayout;
