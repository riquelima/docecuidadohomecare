
import React from 'react';
import { Menu } from 'lucide-react';
import { usePreferences } from '@/contexts/PreferencesContext';
import HeaderBreadcrumbRegion from '@/components/header/HeaderBreadcrumbRegion';
import HeaderCenterRegion from '@/components/header/HeaderCenterRegion';
import HeaderProfileRegion from '@/components/header/HeaderProfileRegion';
import HeaderSystemStatus from '@/components/header/HeaderSystemStatus';
import HeaderAlertStatus from '@/components/header/HeaderAlertStatus';
import HeaderGlobalSearchTrigger from '@/components/header/HeaderGlobalSearchTrigger';
import GlobalSearchBar from '@/components/header/GlobalSearchBar';
import GlobalSearchResultsPanel from '@/components/header/GlobalSearchResultsPanel';
import UserPopover from '@/components/user/UserPopover';
import { useHeaderStatusCounts } from '@/hooks/useHeaderStatusCounts';
import { useBadgeRegistrar } from '@/contexts/BadgeContext';
import { useGlobalSearch } from '@/hooks/useGlobalSearch';
import { COMPANY_NAME, PLATFORM_NAME } from '@/lib/branding';
import logoSalutisHeader from '@/assets/logo-salutis-header.png';
import { SYSTEM_THEME } from '@/lib/designTokens';
// DS-020C — Consolidação Institucional do Theme: os fallbacks de última
// instância abaixo (usados só quando `preferences.theme.*` chega vazio)
// passam a ler direto de INSTITUTIONAL_THEME em vez de um 2º hex hardcoded
// aqui. Não é o cálculo de contraste (getLuminance/isDarkBg, que continua
// exatamente como estava) — é só a origem dos valores padrão.
import { INSTITUTIONAL_THEME } from '@/lib/designTokens';

/** Luminância relativa WCAG (0–1) de um hex #RRGGBB */
const getLuminance = (hex) => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
};

// ── Tema Global 2.0 — Header do Sistema (Reorganização Completa da
// Configuração Visual, 2026-07-25) — helper puro para headerBgMode==='gradient'.
// Mesmo mapa direção→CSS de buildSidebarNameGradientCss/buildSidebarBgCss
// (Sidebar.jsx), duplicado minimamente aqui (Header.jsx não importa de um
// componente irmão — sem relação de dependência entre os dois hoje).
//
// Tema Institucional Padrão (2026-07-25) — parâmetro `mid` NOVO: quando
// preenchido, insere uma 3ª parada de cor FIXA em 55% (ver comentário de
// `headerBgGradientMid` em configurationEngine.js — posição deliberadamente
// não configurável). Quando `mid` está vazio (''), o resultado é IDÊNTICO ao
// gradiente de 2 pontos de antes desta etapa — zero regressão para quem só
// configurou De/Para.
const buildHeaderBgGradientCss = (direction, from, mid, to) => {
  const stops = mid ? `${from} 0%, ${mid} 55%, ${to} 100%` : `${from}, ${to}`;
  switch (direction) {
    case 'vertical': return `linear-gradient(to bottom, ${stops})`;
    case 'diagonal': return `linear-gradient(135deg, ${stops})`;
    case 'radial':   return `radial-gradient(circle at left, ${stops})`;
    case 'angular':  return `conic-gradient(from 0deg, ${stops})`;
    case 'horizontal':
    default:          return `linear-gradient(to right, ${stops})`;
  }
};

// BRAND-001 (2026-08-01) — mesmo raciocínio do default de Sidebar.jsx: o
// default do PRODUTO é 'institucional' (`PREFERENCE_DEFAULTS.theme.
// brandingMode`), sempre passado explicitamente por AppShell.jsx. O default
// do PARÂMETRO aqui é 'legado' só como rede de segurança para quem monta
// `<Header />` isolado sem passar a prop (testes existentes, que nunca
// conheceram o modo Institucional) — preserva zero regressão.
const Header = ({ brandingMode = 'legado', isMobile = false, onOpenMobileMenu }) => {
  const { preferences, companyIdentity } = usePreferences();
  const institucional = brandingMode === 'institucional';
  // HDR-STATUS (2026-08-01) — contadores de itens críticos para os botões de
  // Saúde do Sistema / Alertas do Header (ver useHeaderStatusCounts.js).
  const { saudeCriticos, alertasCriticos } = useHeaderStatusCounts();
  // BUGFIX-001 (CLEAN-002, achado #4): `useBadgeRegistrar` existia desde a
  // criação do BadgeContext mas nunca era chamado por nenhuma página —
  // `counts` ficava sempre `{}` e o badge do item "Alertas" na Sidebar nunca
  // aparecia (Sidebar já lê `counts[item.path]` corretamente, ver
  // Sidebar.jsx). Publicado aqui (Header, sempre montado dentro de
  // BadgeProvider — ver AppShell.jsx/App.jsx) em vez de em AlertasPage.jsx
  // (exemplo original do JSDoc): reaproveita a MESMA contagem de alertas
  // críticos já calculada por useHeaderStatusCounts (mesma fonte de
  // verdade do botão "Alertas" do Header, já com seu próprio polling de
  // 10min) — o badge fica correto em qualquer página, não só depois de
  // visitar /alertas, sem duplicar consulta ao banco.
  useBadgeRegistrar('/alertas', alertasCriticos);
  // BUSCA GLOBAL (Ctrl+K), Fase 1 — único ponto de estado da feature (ver
  // useGlobalSearch.js). `search.containerRef` é anexado ao grid do Header
  // logo abaixo — cobre lupa + campo + painel de resultados como "dentro",
  // então clicar em qualquer um deles nunca aciona o fechamento por
  // clique-fora.
  const search = useGlobalSearch();

  // Lidos do contexto de preferências — sincronizados entre dispositivos
  const sidebarStyle = preferences.theme.sidebarStyle;
  const sidebarColor = preferences.theme.sidebarColor;
  // Cor explícita do header — quando definida, sobrepõe a cor da barra lateral
  const headerColor  = preferences.theme.headerColor;

  // Se há cor explícita do header, ela sobrepõe a lógica da barra lateral
  const resolvedHeaderColor = headerColor || (sidebarStyle === 'colored' ? sidebarColor : null);

  // DS-020C: '#FFFFFF' aqui NÃO é um fallback de valor institucional (não
  // está sujeito à consolidação em INSTITUTIONAL_THEME) — é uma comparação
  // contra o valor que o próprio admin escolheu explicitamente no Theme
  // Editor (headerColor), para detectar o caso "branco explícito". Natureza
  // diferente do fallback de gradiente logo abaixo.
  const isHeaderWhite = headerColor === '#FFFFFF'; // cor explícita branco
  const isWhite       = !headerColor && sidebarStyle === 'white';
  const isDark        = !headerColor && sidebarStyle === 'dark';
  const isColored     = !isWhite && !isDark; // any explicit color or colored sidebar

  // Contraste automático: luminância da cor efetiva
  const effectiveLum = isColored && resolvedHeaderColor ? getLuminance(resolvedHeaderColor) : 0;
  const isDarkBg     = isDark || (isColored && effectiveLum < 0.35);

  // ── Hierarquia tipográfica refinada (2026-07-16, refinamento visual) ──
  // Nenhum texto em branco/preto puro, sempre com um leve véu de
  // transparência, para uma leitura mais discreta e sofisticada.
  // Empresa/data saíram do Header (2026-07-16, vivem na Sidebar). O
  // Breadcrumb voltou ao Header em 2026-07-17 e reaproveita os mesmos tons:
  //   textSecondary (~90%/80%) — nome do usuário e página atual do Breadcrumb
  //   textTertiary  (~70%/55%, = antigo "textMuted") — níveis anteriores do
  //                                                     Breadcrumb e texto do Smart Header
  //   textFaint     (~60%/40%) — cargo do usuário (claramente secundário)
  const textSecondaryCalc = (isHeaderWhite || isWhite)
    ? 'rgba(15,23,42,0.80)'
    : isDarkBg ? 'rgba(255,255,255,0.90)' : 'rgba(15,23,42,0.80)';
  const textTertiaryCalc = (isHeaderWhite || isWhite)
    ? 'hsl(var(--muted-foreground))'
    // 0.55/0.70 — mantém o mesmo nível de contraste que o antigo "textMuted"
    // (2026-07-09), agora renomeado para refletir seu lugar na hierarquia de 4 níveis.
    : isDarkBg ? 'rgba(255,255,255,0.70)' : 'rgba(15,23,42,0.55)';
  const textFaintCalc = (isHeaderWhite || isWhite)
    ? 'rgba(15,23,42,0.40)'
    : isDarkBg ? 'rgba(255,255,255,0.60)' : 'rgba(15,23,42,0.40)';
  const userBgCalc = (isHeaderWhite || isWhite)
    ? 'hsl(var(--muted))'
    : isDarkBg ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.08)';

  // ── Tema Global 2.0 — conteúdo do Header (2026-07-25): cada campo, vazio,
  // cai EXATAMENTE no cálculo de contraste automático acima (`*Calc`) — zero
  // mudança visual sem override do admin. Mapeamento (sem correspondência
  // 1:1 óbvia pré-existente — decisão documentada no relatório desta etapa):
  //   headerTextColor       → tom "secundário" (texto principal: Smart
  //                           Header/"Hoje", e nome do usuário no Perfil
  //                           quando headerAvatarText está vazio).
  //   headerIconColor       → tom "terciário" (mutedColor) — reaproveitado
  //                           porque hoje NENHUM ícone do Header (Home do
  //                           Breadcrumb, ícones do Smart Header) tem cor
  //                           própria: todos herdam `currentColor` do tom
  //                           muted ao redor. Não duplica token.
  //   headerBreadcrumbColor → cor PRÓPRIA da região Home/"Hoje", com
  //                           precedência sobre headerTextColor só ali.
  //   headerAvatarBg/Text   → fundo/texto do bloco de Perfil (UserPopover).
  const headerTextColorField       = preferences.theme.headerTextColor;
  const headerIconColorField       = preferences.theme.headerIconColor;
  const headerBreadcrumbColorField = preferences.theme.headerBreadcrumbColor;
  const headerAvatarBgField        = preferences.theme.headerAvatarBg;
  const headerAvatarTextField      = preferences.theme.headerAvatarText;

  const textSecondary = headerTextColorField || textSecondaryCalc;
  const textTertiary  = headerIconColorField || textTertiaryCalc;
  const textFaint     = textFaintCalc; // sem campo dedicado nesta etapa — cálculo atual preservado
  const userBg         = headerAvatarBgField || userBgCalc;

  // Breadcrumb (região Home/"Hoje") tem cor própria, distinta do texto geral
  // do Header — só essa região usa headerBreadcrumbColor quando definido.
  const breadcrumbTextColor = headerBreadcrumbColorField || textSecondary;
  // Perfil (UserPopover) — nome do usuário usa headerAvatarText quando
  // definido; cargo (textFaint) não tem campo dedicado, cálculo preservado.
  const profileTextSecondary = headerAvatarTextField || textSecondary;

  // Fundo do header — headerBgMode 'gradient' é um modo novo (Tema Global
  // 2.0); 'solid' (default, headerBgMode vazio também cai aqui) preserva
  // 100% o cálculo atual (headerColor/sidebarStyle já resolvidos acima em
  // resolvedHeaderColor).
  const headerBgMode = preferences.theme.headerBgMode || 'solid';
  const headerStyle = headerBgMode === 'gradient'
    ? {
        background: buildHeaderBgGradientCss(
          preferences.theme.headerBgGradientDirection || INSTITUTIONAL_THEME.header.gradientDirection,
          preferences.theme.headerBgGradientFrom || INSTITUTIONAL_THEME.header.fallbackGradientFrom,
          preferences.theme.headerBgGradientMid  || '',
          preferences.theme.headerBgGradientTo   || INSTITUTIONAL_THEME.header.fallbackGradientTo,
        ),
      }
    : (isWhite || isHeaderWhite)
      ? {}
      : isDark
        ? { backgroundColor: INSTITUTIONAL_THEME.darkSurface }
        : { backgroundColor: resolvedHeaderColor };

  const headerClass = (isWhite || isHeaderWhite)
    ? 'bg-card border-b border-border'
    : isDark
      ? 'border-b border-white/5'
      : 'border-b border-white/10';

  // BRAND-001 (2026-08-01) — modo Institucional: o Header não pinta mais
  // fundo/borda próprios (o plano de gradiente é do AppShell — ver
  // AppShell.jsx, "regra arquitetural: não é opcional") e usa a paleta FIXA
  // do README (§3), não o cálculo de contraste automático acima (que só se
  // aplica no modo Legado, onde o admin pode configurar qualquer cor de
  // fundo). Nada disso roda quando `brandingMode === 'legado'` — os valores
  // `*Calc`/`headerStyle`/`headerClass` originais, acima, permanecem
  // intactos e são exatamente o que era usado antes do BRAND-001.
  const finalHeaderStyle = institucional ? { background: 'transparent' } : headerStyle;
  const finalHeaderClass = institucional ? '' : headerClass;
  const finalBreadcrumbColor = institucional ? '#FFFFFF' : breadcrumbTextColor;
  const finalBreadcrumbMuted = institucional ? SYSTEM_THEME.header.breadcrumbParentColor : textTertiary;
  const finalTextSecondary = institucional ? '#FFFFFF' : textSecondary;
  const finalTextTertiary = institucional ? SYSTEM_THEME.header.breadcrumbParentColor : textTertiary;
  const finalTextFaint = institucional ? SYSTEM_THEME.header.roleColor : textFaint;
  const finalUserBg = institucional ? SYSTEM_THEME.header.avatarBg : userBg;
  const finalProfileTextSecondary = institucional ? '#FFFFFF' : profileTextSecondary;

  if (isMobile) {
    const mobileBrandName = companyIdentity?.name || COMPANY_NAME;
    return (
      <header
        className={`relative z-40 shrink-0 ${finalHeaderClass}`}
        style={{
          ...finalHeaderStyle,
          paddingTop: 'env(safe-area-inset-top)',
        }}
        data-testid="mobile-header"
      >
        <div ref={search.containerRef} className="relative flex items-center justify-between h-14 gap-2 px-3">
          {search.isOpen ? (
            <div className="relative flex-1 min-w-0 flex items-center">
              <GlobalSearchBar
                query={search.query}
                onChange={search.setQuery}
                onKeyDown={search.handleInputKeyDown}
                inputRef={search.inputRef}
                onClose={search.close}
              />
              <GlobalSearchResultsPanel
                query={search.query}
                groups={search.groups}
                loading={search.loading}
                error={search.error}
                activeFlatIndex={search.activeFlatIndex}
                flatItems={search.flatItems}
                onSelectItem={search.selectItem}
                onHoverItem={search.setActiveFlatIndex}
                onToggleFavorite={search.toggleFavoriteItem}
                isFavoriteItem={search.isFavoriteItem}
              />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={onOpenMobileMenu}
                  aria-label="Abrir menu"
                  data-testid="mobile-header-menu-button"
                  className="flex h-11 w-11 -ml-1.5 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/10 active:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
                <img
                  src={logoSalutisHeader}
                  alt={PLATFORM_NAME}
                  className="h-7 w-7 rounded object-contain shrink-0 bg-white/95 p-0.5"
                />
                <span className="truncate text-sm font-semibold tracking-tight text-white">
                  {mobileBrandName}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {institucional && (
                  <>
                    <HeaderGlobalSearchTrigger onClick={search.toggle} isOpen={search.isOpen} />
                    <HeaderAlertStatus count={alertasCriticos} />
                  </>
                )}
                <div className="ml-0.5">
                  <UserPopover
                    textSecondary={finalProfileTextSecondary}
                    textFaint={finalTextFaint}
                    userBg={finalUserBg}
                    institucional={institucional}
                    compact
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className={`relative z-40 ${finalHeaderClass}`} style={finalHeaderStyle}>
      {/* ── Fase 5.4 ("Abandonar a separação em duas linhas independentes —
          reestruturar como uma única barra em 3 regiões fixas") ──────────
          Supersessão intencional da arquitetura de 2 linhas da Fase 5.3
          (HeaderTop/HeaderDivider/HeaderBottom): virou 1 única linha, 1
          único CSS Grid `[auto_1fr_auto]` — Breadcrumb | Smart Header |
          Perfil, lado a lado, sem nenhuma borda/divisória entre as 3
          regiões (Etapa "Separadores" — só espaçamento via `gap`).

          `auto_1fr_auto` (não `1fr_auto_1fr`, usado até a Fase 5.3): a
          região central agora é a fração `1fr` — recebe TODO o espaço
          sobrando, ao contrário do antigo grid "holy-grail" (que reservava
          frações IGUAIS `1fr`/`1fr` nas laterais, mesmo quando uma delas —
          o Breadcrumb — não precisava de tanto). Breadcrumb e Perfil usam
          `auto`: cada um ocupa exatamente o espaço do seu próprio
          conteúdo, nunca mais nem menos — é essa combinação de track sizing
          (não uma medição em JS) que cumpre por construção as regras
          "Breadcrumb ocupa apenas o espaço necessário" / "Perfil ocupa
          largura fixa" / "Breadcrumb nunca interfere na largura do Smart
          Header" / "Smart Header nunca interfere no Perfil".

          Fase 5.2, Etapa 6 ("Perfil no modo Bloomberg — reduz a iniciais
          quando falta espaço") foi REMOVIDA nesta fase — supersessão
          intencional: esta fase pede explicitamente o oposto ("Perfil ...
          Nunca encolher ... Nunca mudar de posição"). `useLinha1SemEspaco`/
          `perfilCompacto` (que mediam overflow via ResizeObserver e
          trocavam nome completo por iniciais) não existem mais —
          `HeaderProfileRegion` explica a garantia estrutural que substitui
          essa lógica (ver o cabeçalho daquele arquivo). */}
      {/* Ajuste 2026-07-20 (revisão estrutural pedida pelo usuário —
          "eliminar a coluna vazia entre o ícone Home e o Smart Header,
          sem margens negativas"): o grid externo, que antes tinha 3
          colunas (`auto_1fr_auto` — Breadcrumb | Smart Header | Perfil,
          com `gap-4` IGUAL nos dois espaços), virou 2 colunas
          (`1fr_auto` — Grupo Home+Smart Header | Perfil). O `gap-4`
          externo agora separa só o Grupo do bloco de Perfil — exatamente
          a mesma distância de antes nesse lado, "bloco do perfil" não foi
          alterado. Dentro do Grupo, um grid interno próprio (`auto_1fr`)
          coloca Home e Smart Header lado a lado.
          Ajuste 2026-07-20 (mesmo dia, "aumentar levemente o espaçamento
          entre 'Hoje' e 'Pagamentos previstos'"): o grid interno, que
          tinha gap zero, ganhou `gap-1.5` (6px) — só nessa fronteira
          específica (Home ↔ Smart Header). `SmartHeader.jsx` (seu próprio
          `px-4`/lógica/widgets) não foi tocado, e o `gap-4` externo
          (Grupo ↔ Perfil) continua exatamente o mesmo — nenhum efeito
          colateral do lado do Perfil.
          Ajuste 2026-08-02 (pedido do usuário — "aumentar o espaçamento
          entre o fim do Smart Header e a palavra Hoje em mais 10px"):
          `gap-1.5` (6px) virou `gap-[16px]` (6 + 10 = 16px) — só essa
          MESMA fronteira (Home ↔ Smart Header), nada mais no grid mudou.
          Ajuste 2026-08-02, 2ª rodada (pedido do usuário — "equalizar essa
          distância com a outra fronteira, a do ícone de Saúde do Sistema"):
          medido o valor real da OUTRA fronteira (Smart Header ↔ grupo dos
          ícones de status) — é o `gap-4` do grid EXTERNO logo abaixo (não
          sobrescrito no `tailwind.config.js`, ver comentário "Camada 3" lá
          — `gap-4` = 1rem = 16px, sem nenhum root font-size customizado em
          `index.css`). Ou seja, as duas fronteiras já eram numericamente
          iguais (16px = 16px) — troquei `gap-[16px]` (valor arbitrário)
          pela classe `gap-4` (a MESMA usada na fronteira de referência),
          pra garantir que as duas sempre fiquem iguais por construção, sem
          depender de manter dois números em sincronia manualmente. */}
      <div ref={search.containerRef} className="grid grid-cols-[1fr_auto] items-center h-14 gap-4 px-6">
        <div className="grid grid-cols-[auto_1fr] items-center gap-4 min-w-0">
          <HeaderBreadcrumbRegion textColor={finalBreadcrumbColor} mutedColor={finalBreadcrumbMuted} />
          <HeaderCenterRegion textColor={finalTextSecondary} mutedColor={finalTextTertiary} search={search} />
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {/* BUSCA GLOBAL (Ctrl+K), Fase 1.1 (refinamento visual, 2026-08-02)
              — ANTES: a lupa era filha direta deste container `gap-4`
              (16px), enquanto Saúde↔Alertas já usavam um agrupamento à
              parte com espaçamento bem mais justo (`marginLeft: -4`, ver
              histórico abaixo). Resultado: 🔍→🛡️ ficava com 16px e 🛡️→🔔
              com -4px — dois espaçamentos DIFERENTES entre os 3 ícones,
              percebidos como "vão excessivo" antes da lupa. Requisito da
              Fase 1.1: os 3 ícones devem ter EXATAMENTE o mesmo espaçamento
              entre si, igual ao que já existia entre Saúde e Alertas — não
              o inverso (não é "abrir" o espaçamento apertado, é "fechar" o
              da lupa para igualar). Fix: a lupa entra no MESMO grupo
              agrupado (flex sem gap) que Saúde/Alertas, com o mesmo padrão
              `marginLeft: -4` entre cada par consecutivo — 🔍↔🛡️ e 🛡️↔🔔
              passam a ter a mesma distância, por construção (mesmo valor,
              não dois números mantidos em sincronia manualmente). O
              `gap-4` deste container externo agora só separa (a) este
              grupo dos 3 ícones, (b) o divisor, e (c) o Perfil — igual a
              antes, nenhum efeito colateral nessas duas fronteiras.
              Redução do Smart Header: continua 100% automática via o CSS
              Grid `[1fr_auto]` do container pai — a coluna `1fr` cede
              exatamente a largura que este grupo `auto` ocupa, sem cálculo
              manual; como o grupo ficou mais compacto (perdeu o gap-4 de
              16px que a lupa tinha antes), a redução efetiva no Smart
              Header também ficou proporcionalmente menor. */}
          {/* Indicadores de status — só no modo Institucional (README §3).
              Ajuste 4: sempre presentes, nunca escondidos — ver
              HeaderSystemStatus.jsx.
              HDR-STATUS (2026-08-01): botões de Saúde do Sistema / Alertas
              lado a lado, cada um com seu próprio contador de críticos e
              navegação direta (ver useHeaderStatusCounts.js).
              Ajuste 2026-08-02 (pedido do usuário — "juntar mais os
              icones"): os dois botões ficam num grupo próprio, em vez de
              herdar o `gap-4` (16px) do container externo — essa mudança
              NÃO afeta o espaçamento deste grupo até o divisor nem o
              divisor até o Perfil, que continuam com `gap-4` (16px),
              exatamente como antes.
              Ajuste 2026-08-02, 2ª rodada (pedido do usuário — "aproximar
              os dois ícones um pouco, em torno de 5px"): o `gap-1` (4px)
              virou SEM gap + `marginLeft: -1` no 2º ícone — remove os 4px
              do gap e ainda sobrepõe 1px, total de 5px mais próximo do que
              estava. Só a distância ENTRE os dois ícones muda; nenhum dos
              dois, nem o resto do grupo, teve tamanho/posição alterados.
              Ajuste 2026-08-02, Fase 1.1: a lupa entrou neste MESMO grupo
              (ver comentário acima) — grupo passou de 2 pra 3 ícones,
              todos com o mesmo `marginLeft: -4` entre pares consecutivos. */}
          {institucional && (
            <div className="flex items-center">
              <HeaderGlobalSearchTrigger onClick={search.toggle} isOpen={search.isOpen} />
              <div style={{ marginLeft: -4 }}>
                <HeaderSystemStatus count={saudeCriticos} />
              </div>
              <div style={{ marginLeft: -4 }}>
                <HeaderAlertStatus count={alertasCriticos} />
              </div>
            </div>
          )}
          {institucional && (
            <span
              aria-hidden="true"
              className="shrink-0"
              style={{ width: 1, height: SYSTEM_THEME.header.dividerHeightPx, background: SYSTEM_THEME.header.dividerColor }}
            />
          )}
          <HeaderProfileRegion
            textSecondary={finalProfileTextSecondary}
            textFaint={finalTextFaint}
            userBg={finalUserBg}
            institucional={institucional}
          />
        </div>
      </div>
    </header>
  );
};

export default Header;
