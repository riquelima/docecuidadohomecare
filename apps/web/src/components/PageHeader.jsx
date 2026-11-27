import React from 'react';
import { usePageHeaderContext } from '@/contexts/PageHeaderContext';
import HelpTitleButton from '@/components/HelpTitleButton';

/**
 * PageHeader — cabeçalho de página persistente do Salutis Care OS.
 *
 * Vive no AppShell (App.jsx), entre o Header global e o <main>.
 * NUNCA é desmontado durante a navegação — apenas seus dados são atualizados
 * via PageHeaderContext (alimentado por usePageHeader em cada página).
 *
 * Arquitetura:
 *   AppShell
 *    ├── Sidebar
 *    ├── Header (global — contexto da sessão: empresa/data ficam na Sidebar;
 *    │           Breadcrumb e usuário ficam aqui)
 *    ├── PageHeader  ← este componente (sticky, montado 1x por sessão)
 *    └── <main>      (scrollável — conteúdo das páginas)
 *
 * Elimina o artefato de composição GPU que ocorria quando o sticky header
 * era recriado a cada troca de rota (auditoria 2026-07-10, BUG-StickyRemount).
 *
 * Campos renderizados:
 *   - title      : h1 com icon e HelpTitleButton
 *   - subtitle   : parágrafo de descrição
 *   - fluxo      : cadeia de etapas (pequena, muted)
 *   - headerActions: SLOT (div vazio) de ações à direita — o conteúdo é
 *                    injetado por portal pela própria página; ver
 *                    BUG-HEADERACTIONS-001 em PageHeaderContext.jsx
 *
 * Breadcrumb: NÃO vive mais aqui. Chegou a ser movido para cá em 2026-07-17,
 * mas no mesmo dia o usuário pediu para voltar ao Header global (posição
 * original) — ver Header.jsx para a implementação atual do RouteBreadcrumb.
 *
 * Campos preparados para uso futuro:
 *   - toolbar, tabs (no context, não renderizados ainda)
 *
 * Não renderiza nada se title está vazio — estado inicial antes do
 * primeiro usePageHeader() ser chamado.
 *
 * 2026-07-17 (Fase 1.1 — refinamento visual, a pedido do usuário):
 * a Action Bar "flutuava" visualmente distante do título — havia um
 * espaço vazio entre este bloco e o conteúdo da página logo abaixo
 * (PageLayout). Ajuste mantido: pb-4→pb-3, aproximando o bloco
 * título/descrição/botões da borda inferior (ver também pt-4 em
 * PageLayout.jsx, ajuste simétrico logo abaixo).
 *
 * Nesse mesmo refinamento chegou a ser adicionado um border-b border-border
 * neste <div>, para tornar explícita a separação entre cabeçalho e
 * conteúdo. Após revisão, o usuário decidiu não incorporar essa borda ao
 * Design System (2026-07-17) — removida. O espaçamento pt-5/pb-3
 * permanece; a separação volta a ser só espaço em branco, sem linha.
 */
const PageHeader = () => {
  const { config, registrarSlotDeAcoes } = usePageHeaderContext();
  const { title, icon: Icon, subtitle, fluxo, titleSize = 'text-2xl' } = config;

  // Não ocupa espaço na tela de Login (rota pública, onde a página
  // não chama usePageHeader).
  if (!title) return null;

  const responsiveTitleSize = titleSize === 'text-2xl' ? 'text-xl sm:text-2xl' : titleSize;

  return (
    <div className="bg-background px-4 sm:px-6 pt-3 sm:pt-5 pb-2.5 sm:pb-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex-1 min-w-0">
          <h1 className={`${responsiveTitleSize} font-bold text-foreground tracking-tight flex items-center flex-wrap gap-2`}>
            {Icon && <Icon className="h-6 w-6 sm:h-7 sm:w-7 shrink-0" />}
            <span className="min-w-0 break-words">{title}</span>
            <HelpTitleButton />
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm sm:text-base text-muted-foreground">{subtitle}</p>
          )}
          {fluxo && (
            <p className="mt-1 text-xs text-muted-foreground">{fluxo}</p>
          )}
        </div>

        {/* Slot das ações do cabeçalho (BUG-HEADERACTIONS-001).
            Este `<div>` é só o DESTINO: quem renderiza dentro dele é a
            página, por portal (`usePageHeader` devolve o portal, `PageLayout`
            o renderiza). `empty:hidden` preserva byte a byte o layout de
            antes — sem ações, o elemento sai do fluxo flex e não consome o
            `gap-4` do container, exatamente como quando o antigo bloco
            condicional não era renderizado. */}
        <div ref={registrarSlotDeAcoes} className="shrink-0 empty:hidden flex flex-wrap items-center gap-2" data-slot="page-header-actions" />
      </div>
    </div>
  );
};

export default PageHeader;
