import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import PageHeader from '@/components/PageHeader';
import HelpPanel from '@/components/HelpPanel';
import AppFooter from '@/components/layout/AppFooter';
import ErrorBoundary from '@/components/ErrorBoundary';
import { usePreferences } from '@/contexts/PreferencesContext';
import { SYSTEM_THEME } from '@/lib/designTokens';

// Persistência do colapso da Sidebar — mesmo padrão de `dc_menu_order`
// (lib/menuConfig.js): localStorage direto, sem novo mecanismo de estado
// global. Vive AQUI (não em Sidebar.jsx) porque tanto a Sidebar quanto a
// geometria da interseção abaixo precisam da MESMA largura efetiva no mesmo
// render — ver comentário do BRAND-001 mais abaixo.
const SIDEBAR_COLLAPSE_STORAGE_KEY = 'dc_sidebar_collapsed';

// GO-LIVE-001 (B4-F-002) — breakpoint de auto-colapso da Sidebar em
// viewport estreito. Mesmo valor do breakpoint `lg` padrão do Tailwind
// (1024px) — não é um número novo inventado, é o limiar já usado em todo
// o resto do projeto para "tablet/notebook pequeno para baixo".
const SIDEBAR_AUTO_COLLAPSE_BREAKPOINT_PX = 1024;

/**
 * AppShell.jsx
 *
 * Extração MÍNIMA de layout (2026-07-25, pedido do cliente) — só a árvore
 * JSX PURAMENTE VISUAL que antes vivia inline em App.jsx (Sidebar + coluna
 * Header/PageHeader/main/HelpPanel). App.jsx continua 100% responsável por
 * providers (ProtectedRoute/PreferencesProvider/BadgeProvider/HelpProvider/
 * PageHeaderProvider), rotas e autenticação — nada disso foi movido para cá.
 * `focusMode` e o conteúdo de `<Routes>` (via `children`) são as únicas duas
 * coisas que App.jsx precisa passar; todo o resto (`{!focusMode && ...}` em
 * cada peça) é preservado exatamente como estava.
 *
 * FASE 0 — RESET CONTROLADO (2026-07-25): uma implementação experimental de
 * interseção visual entre Header e Sidebar (`HeaderIntersection.jsx`, mais
 * um bloco em index.css) chegou a viver aqui. Foi rejeitada do ponto de
 * vista visual e removida por completo. O comentário original dizia que uma
 * "nova implementação, baseada em referência visual oficial diferente,
 * pode voltar a usar este mesmo AppShell como ponto de extensão no futuro"
 * — é exatamente o que o bloco abaixo é.
 *
 * BRAND-001 (2026-08-01) — Aplicação da identidade "Executive ERP 1c
 * refinado" (README de Branding). AppShell passa a ser o dono da geometria
 * do chrome: o plano de gradiente de 56px e o filete/arco da interseção
 * (README, seção "2. Geometria do AppShell — a parte que exige precisão").
 *
 * Ajuste 1 da revisão de ETAPA 3 do PO ("não duplicar AppShell"): este
 * continua sendo o ÚNICO componente/árvore de renderização — não existem
 * dois AppShells nem dois JSX completos. O esqueleto de layout (Sidebar +
 * coluna Header/PageHeader/main/HelpPanel) é IDÊNTICO nos dois
 * `brandingMode`; só a camada de PINTURA do chrome (os 4 elementos
 * `aria-hidden` abaixo — plano, filete, arco, linha) é condicional. Em
 * `brandingMode === 'legado'` essa camada simplesmente não é renderizada —
 * o restante do JSX (Sidebar/Header/PageHeader/main/HelpPanel) roda
 * exatamente como antes do BRAND-001, porque Sidebar.jsx/Header.jsx
 * continuam pintando o próprio fundo a partir de `preferences.theme.*`
 * quando não estão no modo institucional (ver Header.jsx/Sidebar.jsx).
 *
 * Geometria (README): o filete desce 36px a partir do topo do plano, curva
 * num arco de 20px (== --ds-radius-shell, técnica CSS do "quarter circle":
 * uma caixa 20×20 com borda colorida só em left+bottom e raio só nesse
 * canto) e termina numa linha horizontal que esvai para transparente a 45%
 * do percurso. Os três "20"s (arco, raio da superfície de conteúdo, 36+20=
 * 56) são o MESMO valor derivado — por isso todos remetem a
 * `SYSTEM_THEME.radiusShellPx`/`intersection.fileteArcoPx`, nunca um número
 * solto reescrito em cada lugar. Quando a Sidebar colapsa, o filete
 * acompanha (nasce em `sizeSidebarCollapsedPx - 2 = 54px`, mesma regra do
 * expandido `sizeSidebarPx - 2 = 238px`) — a geometria vertical não muda.
 *
 * GO-LIVE-001 (B4-F-002, 2026-08-01) — responsividade estrutural do chrome
 * (BRAND-004 apontou a Sidebar/Header sem nenhuma adaptação abaixo de
 * notebook). Solução: 100% arquitetura existente, zero componente novo —
 * `viewportNarrow` só ALIMENTA o mesmo estado `collapsed`/mesma prop que já
 * existia para o toggle manual do usuário (ver `SIDEBAR_COLLAPSE_STORAGE_KEY`
 * acima). Abaixo de `SIDEBAR_AUTO_COLLAPSE_BREAKPOINT_PX`, a Sidebar força o
 * modo ícone-only (56px, já suportado).
 *
 * UX-002 (UX-P0-01, 2026-08-01) — na entrega original acima, o toggle manual
 * ficava desligado nessa faixa (`onToggleCollapsed=undefined`): o botão
 * continuava desenhado (Sidebar.jsx sempre o renderiza quando `collapsed`),
 * mas clicar não tinha efeito — o usuário ficava preso no modo ícone-only
 * sem nenhuma saída (UX-001, achado P0). Corrigido com `narrowOverrideExpanded`
 * (estado novo, mas só local a este arquivo, não persistido, não
 * compartilhado) — o toggle volta a funcionar mesmo com o colapso forçado
 * por viewport, sem alterar a preferência manual persistida
 * (`SIDEBAR_COLLAPSE_STORAGE_KEY`): ao voltar para tela larga, ou ao a
 * tela ficar estreita de novo mais tarde, o override é zerado e o
 * comportamento forçado recomeça do zero.
 * Header.jsx só recebeu ajuste de padding/gap (px-6→px-3, gap-4→gap-2) nas
 * larguras estreitas — a região de Perfil e o indicador de status
 * (HeaderSystemStatus) permanecem INTOCADOS: os comentários daquele arquivo
 * documentam que ambos foram deliberadamente tornados "nunca encolher/nunca
 * esconder" numa fase anterior, restrição respeitada aqui. Um drawer
 * off-canvas completo para largura de celular NÃO foi construído nesta
 * wave — exigiria arquitetura nova (hambúrguer, overlay próprio), fora do
 * escopo "preservar arquitetura atual, não criar componentes novos"; fica
 * registrado no relatório como item residual/backlog.
 */
export default function AppShell({ focusMode, children }) {
  const { preferences } = usePreferences();
  // SDP-PO-013 rodada 20 (decisão do PO): o tema LEGADO foi eliminado — o
  // chrome é sempre a identidade Institucional (valores antigos de
  // theme.brandingMode persistidos em preferências são ignorados).
  const brandingMode = 'institucional';
  const institucional = brandingMode === 'institucional' && !focusMode;

  const [collapsed, setCollapsed] = useState(() => {
    try { return window.localStorage.getItem(SIDEBAR_COLLAPSE_STORAGE_KEY) === '1'; }
    catch { return false; }
  });
  useEffect(() => {
    try { window.localStorage.setItem(SIDEBAR_COLLAPSE_STORAGE_KEY, collapsed ? '1' : '0'); }
    catch { /* localStorage indisponível (ex.: modo privado) — colapso só não persiste, sem crash */ }
  }, [collapsed]);

  // B4-F-002 — colapso FORÇADO por viewport estreito, independente da
  // preferência manual acima (`collapsed`, persistida). Não escreve em
  // localStorage: é um estado de exibição, não uma escolha do usuário.
  const [viewportNarrow, setViewportNarrow] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(`(max-width: ${SIDEBAR_AUTO_COLLAPSE_BREAKPOINT_PX}px)`);
    const handler = (e) => setViewportNarrow(e.matches);
    handler(mq);
    if (mq.addEventListener) mq.addEventListener('change', handler);
    else mq.addListener(handler); // Safari antigo
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', handler);
      else mq.removeListener(handler);
    };
  }, []);

  // UX-002 (UX-P0-01, 2026-08-01) — antes, `onToggleCollapsed` era
  // desligado por completo abaixo do breakpoint (`institucional &&
  // !viewportNarrow`, ver JSX abaixo): o botão de expandir ficava
  // renderizado (Sidebar.jsx sempre mostra o botão quando `collapsed`),
  // mas clicar nele não fazia nada — o usuário ficava preso no modo
  // ícone-only sem nenhuma saída. Ajuste LOCALIZADO só aqui no AppShell,
  // sem tocar Sidebar.jsx nem criar arquitetura nova: um único estado
  // adicional, não persistido (é uma sobreposição temporária da tela
  // estreita, não uma preferência), que deixa o usuário reabrir a Sidebar
  // mesmo com o colapso forçado. Zerado sempre que a tela deixa de ser
  // estreita, para que a próxima vez que ficar estreita comece do mesmo
  // estado forçado de novo (sem "vazar" uma expansão antiga).
  const [narrowOverrideExpanded, setNarrowOverrideExpanded] = useState(false);
  useEffect(() => {
    if (!viewportNarrow) setNarrowOverrideExpanded(false);
  }, [viewportNarrow]);

  const collapsedEffective = viewportNarrow ? !narrowOverrideExpanded : collapsed;
  const sidebarWidthPx = collapsedEffective ? SYSTEM_THEME.sizeSidebarCollapsedPx : SYSTEM_THEME.sizeSidebarPx;
  const fileteX = sidebarWidthPx - SYSTEM_THEME.intersection.fileteOffsetDaBordaPx;
  const { fileteDescidaPx, fileteArcoPx, fileteLarguraPx, fileteFadeHorizontalPercent } = SYSTEM_THEME.intersection;

  return (
    <div className={`flex h-screen overflow-hidden bg-background ${institucional ? 'relative' : ''}`}>
      {institucional && (
        <>
          {/* Plano do chrome — único dono do gradiente institucional (README,
              "regra arquitetural: não é opcional"). 56px, largura total. */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 pointer-events-none"
            style={{ height: SYSTEM_THEME.sizeChromePx, background: 'var(--ds-gradient-chrome)', zIndex: 0 }}
          />
          {/* Filete vertical — 36px, transparente → teal-500 */}
          <div
            aria-hidden="true"
            className="absolute pointer-events-none"
            style={{
              left: fileteX,
              top: 0,
              width: fileteLarguraPx,
              height: fileteDescidaPx,
              background: 'linear-gradient(to bottom, transparent, var(--ds-color-teal-500))',
              zIndex: 2,
            }}
          />
          {/* Arco de 20px — "quarter circle": borda colorida só em left+bottom,
              raio só nesse canto (bate exatamente com (238,36)→(258,56)). */}
          <div
            aria-hidden="true"
            className="absolute pointer-events-none"
            style={{
              left: fileteX,
              top: fileteDescidaPx,
              width: fileteArcoPx,
              height: fileteArcoPx,
              borderLeft: `${fileteLarguraPx}px solid var(--ds-color-teal-500)`,
              borderBottom: `${fileteLarguraPx}px solid var(--ds-color-teal-500)`,
              borderTop: `${fileteLarguraPx}px solid transparent`,
              borderRight: `${fileteLarguraPx}px solid transparent`,
              borderBottomLeftRadius: SYSTEM_THEME.radiusShellPx,
              zIndex: 2,
            }}
          />
          {/* Linha horizontal — a partir do fim do arco, esvai a 45% do percurso */}
          <div
            aria-hidden="true"
            className="absolute pointer-events-none"
            style={{
              left: fileteX + fileteArcoPx,
              right: 0,
              top: SYSTEM_THEME.sizeChromePx - fileteLarguraPx,
              height: fileteLarguraPx,
              background: `linear-gradient(to right, var(--ds-color-teal-500) 0%, transparent ${fileteFadeHorizontalPercent}%)`,
              zIndex: 2,
            }}
          />
        </>
      )}

      {!focusMode && (
        <Sidebar
          brandingMode={brandingMode}
          collapsed={institucional ? collapsedEffective : false}
          onToggleCollapsed={
            !institucional
              ? undefined
              : viewportNarrow
                ? () => setNarrowOverrideExpanded((v) => !v)
                : () => setCollapsed((c) => !c)
          }
        />
      )}
      <div
        className={`flex flex-1 flex-col overflow-hidden ${institucional ? 'relative' : ''}`}
        style={institucional ? { zIndex: 1 } : undefined}
      >
        {!focusMode && <Header brandingMode={brandingMode} />}
        {/* PageHeader: montado 1x por sessão — nunca remontado durante navegação.
            Recebe dados via PageHeaderContext (usePageHeader em cada página).
            Elimina artefato de composição GPU do sticky header por-página.
            BUG-StickyRemount — auditoria 2026-07-10. */}
        {!focusMode && <PageHeader />}
        <main
          className={`flex-1 overflow-y-auto ${institucional ? 'bg-ds-bg-content' : ''}`}
          style={institucional ? {
            borderTopLeftRadius: SYSTEM_THEME.radiusShellPx,
            boxShadow: SYSTEM_THEME.intersection.surfaceInsetShadow,
          } : undefined}
        >
          {/* Ajuda contextual: o "?" fica dentro do <h1> de cada
              página (HelpTitleButton), não mais aqui. */}
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </main>
        {/* UX-FOOTER-001 (2026-08-01) — Rodapé Institucional Global. Filho de
            flex desta MESMA coluna (Header/PageHeader/main/Footer), depois de
            `main` (que é `flex-1`): a altura do Footer é automaticamente
            descontada da área disponível para `main` por construção do flex,
            sem precisar calcular padding-bottom manualmente em lugar nenhum
            — "reservar espaço inferior" e "nunca sobrepor conteúdo" (pedido
            da wave) são consequência da própria árvore, não de um número
            mágico. `shrink-0` (dentro de `AppFooter.classes.js`) garante que
            o Footer nunca é espremido quando o conteúdo de `main` é maior
            que a viewport.
            Só no modo Institucional — mesmo critério do plano/filete/arco
            acima: é a identidade visual do chrome atual (gradiente
            `--ds-gradient-chrome`); o modo Legado tem paleta livre definida
            pelo admin no Theme Editor, e um rodapé com gradiente fixo do
            chrome institucional quebraria contra qualquer tema legado
            (regressão visual real, não um "detalhe pequeno"). Documentado no
            relatório final da wave como decisão autônoma.
            `!focusMode` — mesmo critério de Header/PageHeader/Sidebar acima:
            o Footer é chrome, não conteúdo; foco total esconde todo chrome. */}
        {!focusMode && institucional && <AppFooter />}
        <HelpPanel />
      </div>
    </div>
  );
}
