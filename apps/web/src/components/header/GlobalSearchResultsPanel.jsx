import React, { useMemo } from 'react';
import * as Icons from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { normalizeSearchText } from '@/lib/globalSearch/normalizeSearchText';

/**
 * GlobalSearchResultsPanel.jsx — Busca Global (Ctrl+K), Fase 1 + 1.1 →
 * HOTFIX de relevância → REFINAMENTO DE UX DOS RESULTADOS.
 *
 * "Abrir abaixo do Header. Nunca centralizado. Deverá parecer conectado ao
 * cabeçalho." — renderizado como filho de `HeaderCenterRegion.jsx`
 * (`position: absolute; top: 100%`), a MESMA região `1fr` que hospeda
 * `GlobalSearchBar`: a largura do painel sempre acompanha a largura real da
 * barra de busca, nunca a tela inteira, nunca centralizado na página.
 *
 * Vocabulário visual clonado de `components/ui/dropdown-menu.jsx`/
 * `command.jsx` (`bg-popover`, `text-popover-foreground`, `rounded-md`,
 * `border`, `shadow-lg`, `z-50`, `bg-accent` no item ativo) — zero CSS
 * paralelo, mesmos tokens shadcn/Tailwind que qualquer outro overlay do
 * sistema já usa. Deliberadamente NÃO usa o componente `Command`
 * (`components/ui/command.jsx`, baseado em `cmdk`): aquele componente tem
 * sua própria máquina de estado de teclado/filtro internas (via
 * `CommandInput` próprio), incompatível com o input já controlado por
 * `useGlobalSearch` que vive dentro do Smart Header (`GlobalSearchBar`, fora
 * deste painel) — reaproveitar só o vocabulário visual evita duas fontes de
 * verdade concorrentes para "qual item está ativo".
 *
 * 100% controlado — recebe `groups`/`activeFlatIndex`/`loading` prontos de
 * `useGlobalSearch` e só renderiza; toda decisão (RBAC, ranking, limite por
 * categoria) já aconteceu no `GlobalSearchEngine` (busca) ou no próprio hook
 * (estado inicial — ver `buildEmptyStateGroups` em `useGlobalSearch.js`).
 *
 * HOTFIX (ranking global) — mudança de renderização, não de dado: quando
 * `GlobalSearchEngine` devolve um resultado de BUSCA (não o estado inicial),
 * `groups` agora tem NO MÁXIMO 1 entrada, com `unified: true` — os itens já
 * chegam ranqueados globalmente (título exato > início de título > alias >
 * breadcrumb > keyword, `rankMatch.js`), cada um com um `categoryTag` curto
 * ("Página", "Configuração", "Comando", ...). Esse grupo é renderizado como
 * LISTA ÚNICA, em ordem (não mais em colunas por categoria — requisito
 * explícito "eliminar a separação por categoria durante a ordenação"), com a
 * etiqueta de categoria exibida ao lado do título de cada item. O estado
 * inicial (Favoritos/Recentes/Comandos Rápidos, sem `unified`) continua
 * exatamente como antes — layout em colunas por categoria, sem etiqueta —
 * porque não é uma "busca" ranqueada, é uma vitrine de acesso rápido (fora
 * do escopo daquela hotfix, que foi só sobre ORDENAÇÃO DE RESULTADOS DE
 * BUSCA).
 *
 * REFINAMENTO DE UX DOS RESULTADOS (sprint atual) — puramente visual, sem
 * tocar ranking/score/providers/rotas/RBAC/navegação/deep links (nenhum
 * desses arquivos foi alterado nesta sprint):
 *
 *   1. Ícone por TIPO (`ICON_BY_TYPE`, abaixo) — antes, o ícone de cada
 *      resultado vinha de `item.icon` (só 3 dos 9 Providers preenchiam esse
 *      campo por item: Páginas/Configurações/Comandos; os outros 6 —
 *      Pacientes, Profissionais, Escalas, Financeiro, Contratos, Documentos —
 *      apareciam SEM ícone algum na lista ranqueada, porque o fallback era
 *      `group.icon`, que no grupo `unified` é sempre `null`). Resolvido
 *      centralizando a escolha do ícone no próprio Painel, por `item.type`
 *      (o mesmo campo que já indexa `CATEGORY_TAG_BY_PROVIDER_ID` em
 *      `GlobalSearchEngine.js` — nenhum campo novo, nenhuma mudança de
 *      contrato). Os ícones escolhidos são os MESMOS já declarados como
 *      `icon` de cada Provider (`providers/*.js`, campo de módulo) — não
 *      são ícones novos, é só passar a aplicá-los de forma consistente a
 *      TODO item daquele tipo, não só a alguns.
 *   2. Badge de categoria — mantido o rótulo de 1 palavra por tipo (Página,
 *      Configuração, Comando, Documento, Paciente, Profissional, Escala,
 *      Financeiro, Contrato), agora renderizado com o componente real
 *      `Badge` (`components/ui/badge.jsx`, variant="outline") em vez de um
 *      `<span>` com estilo próprio — ver `HOTFIX_UX_RESULTADOS_RELATORIO.md`
 *      para a justificativa completa de manter o rótulo por TIPO (não trocar
 *      para um vocabulário genérico tipo "Tela/Ação/Cadastro": isso
 *      colidiria exatamente no caso que motivou a sprint — "Backup/
 *      Restauração" em Página E em Configuração são as duas literalmente
 *      "uma tela", um rótulo por afordância os tornaria MENOS distinguíveis,
 *      não mais).
 *   3. Destaque do termo pesquisado — `highlightMatch()` (abaixo) envolve em
 *      `<mark>` só o trecho do TÍTULO que corresponde à busca (comparação
 *      accent/case-insensitive via `normalizeSearchText`, a mesma função que
 *      todo o ranking já usa — não é uma segunda lógica de comparação
 *      divergente). Nunca altera o texto, só a apresentação.
 *   4. Hierarquia tipográfica — título em `font-semibold` (era `font-medium`)
 *      para abrir mais contraste de peso visual contra o breadcrumb
 *      (`text-xs text-muted-foreground`, já secundário desde a Fase 2 —
 *      mantido, só reforçado pelo lado do título).
 *   5. Acessibilidade — `aria-label` explícito no botão do resultado
 *      (título + categoria + breadcrumb, a MESMA informação já visível,
 *      garantindo que leitores de tela anunciem resultados homônimos de
 *      forma tão distinta quanto a leitura visual) + anel de foco visível
 *      (`focus-visible:ring-1`) no botão principal (antes só o botão de
 *      favoritar tinha) + atributo `title` nativo (tooltip do navegador) no
 *      título/breadcrumb truncados.
 *
 * Nenhuma mudança de dado: `item.type`/`item.categoryTag`/`item.title`/
 * `item.subtitle`/`item.score`/`item.route` continuam exatamente como
 * `GlobalSearchEngine.js`/Providers entregam — este arquivo só decide COMO
 * desenhar o que já chega pronto.
 *
 * BUSCA GLOBAL — FASE FINAL (2026-08-03), item 4 (painel responsivo):
 * anteriormente o painel usava `left-0 right-0`, o que forçava sua largura a
 * SEMPRE acompanhar 100% da região `1fr` do Smart Header (`HeaderCenterRegion`)
 * — em telas largas (1920px+) isso produzia um painel esticado, bem além do
 * necessário para o conteúdo (ex.: um único resultado curto ocupando a
 * largura inteira do cabeçalho). Requisito explícito desta sprint: "o painel
 * de resultados NÃO deve seguir automaticamente a largura total do Smart
 * Header" + "largura mínima, largura ideal baseada no maior item encontrado,
 * largura máxima" — inspirado nos Command Palettes modernos (VS Code,
 * Raycast, Linear), que nunca esticam para a largura da janela.
 *
 * Dois comportamentos de largura, escolhidos por `isUnifiedRanking`
 * (já calculado abaixo, sem novo estado):
 *   - Lista única ranqueada (busca com termo digitado) — `w-max`: a caixa
 *     encolhe/cresce para o CONTEÚDO (o item mais largo dita a largura),
 *     sem precisar medir nada via JS — é o próprio algoritmo de
 *     "shrink-to-fit" do CSS. Um resultado curto ("Dashboard") produz um
 *     painel estreito; um breadcrumb longo produz um painel mais largo —
 *     sempre dentro de `min-w`/`max-w` abaixo.
 *   - Estado inicial (Favoritos/Recentes/Comandos, `columns-1 sm:columns-2`)
 *     e demais estados (loading/erro/vazio) — `w-full` (mantém o
 *     comportamento de preencher o espaço disponível, necessário para o
 *     layout em colunas calcular sua distribuição corretamente), mas agora
 *     sempre limitado pelo mesmo `max-w` — não é mais ilimitado.
 *
 * `max-w` original desta entrega: `min(28rem, calc(100vw-2rem))` (ramo
 * `w-max`) / `min(30rem, calc(100vw-2rem))` (ramo `w-full`) — nunca maior
 * que ~450-480px, E nunca maior que a viewport menos uma margem de 2rem
 * (proteção extra para telas estreitas/tablet). Esses dois valores foram
 * revistos logo abaixo (ver "POLIMENTO FINAL DO PAINEL") — a mecânica de
 * responsividade em si (viewport-aware, shrink-to-fit vs fill-available)
 * não mudou, só os números. Altura — inalterada desde então (`max-h-[70vh]
 * overflow-y-auto`, abaixo): já era adaptativa ao conteúdo (a caixa só
 * cresce até o conteúdo real, nunca reserva espaço vazio) e só rola quando
 * excede 70% da altura da viewport — comportamento que já atendia ao
 * requisito "altura adaptativa, scroll apenas quando necessário" sem
 * qualquer alteração necessária.
 *
 * BUSCA GLOBAL — POLIMENTO FINAL DO PAINEL (2026-08-03): a largura mínima
 * original desta sprint (`min-w-[20rem]`, 320px) foi um valor de bom senso,
 * não medido — na prática, menor que a barra de atalhos inferior
 * (`SHORTCUTS`, abaixo), que só aparece no estado sem busca (`!hasQuery`).
 * Resultado: com o painel no seu menor tamanho (ou em qualquer largura até
 * ~524px), a barra quebrava em 2 linhas ("Esc Fechar" caindo sozinho),
 * dando sensação de painel "espremido" mesmo havendo espaço de sobra na
 * tela. `min-width` NÃO pode ser um número arbitrário (requisito explícito
 * desta sprint) — foi MEDIDA a largura intrínseca real da barra de atalhos
 * (os 5 pares `<kbd>`+rótulo, com a MESMA fonte do produto — Inter/Plus
 * Jakarta Sans — e os mesmos `padding`/`gap` já declarados em `SHORTCUTS`/
 * className abaixo, forçando `white-space: nowrap` para achar o ponto exato
 * onde tudo cabe numa linha só) com Chromium headless (Playwright): **523px**
 * de conteúdo. Adicionados ~21px de margem de segurança (variação de
 * renderização de fonte entre navegadores/SO) e arredondado para um valor
 * de escala Tailwind: **34rem (544px)**.
 *
 * Como a barra de atalhos só existe no estado `!hasQuery` (nunca junto da
 * lista `unified`), o mínimo poderia, a rigor, valer só para o ramo
 * `w-full`. Optado por aplicar o MESMO `min-w` aos dois ramos (`w-max` e
 * `w-full`) por equilíbrio visual: sem isso, o painel "pularia" de largura
 * (de ~320px para ~544px) exatamente no instante em que o usuário digita o
 * primeiro caractere e a barra de atalhos desaparece — um salto abrupto,
 * mais perceptível que o pequeno ganho de compacidade que o `w-max` estreito
 * daria para 1 resultado curto (ajuste de acabamento visual, dentro da
 * autonomia desta sprint — não altera nenhum comportamento funcional).
 *
 * Consequência direta, mínima e necessária: como `max-width` nunca pode ser
 * menor que `min-width` (senão o navegador simplesmente ignora o teto), os
 * dois `max-w` (antes 28rem/30rem, ambos menores que o novo mínimo de
 * 34rem) subiram para **38rem (608px)** — mantendo ~4rem de faixa de
 * crescimento acima do mínimo em ambos os ramos (proporção semelhante à
 * faixa anterior), dentro da mesma família Command Palette (VS Code/Raycast
 * ficam nessa mesma ordem de grandeza). Nenhum outro comportamento
 * responsivo mudou: o teto por viewport (`calc(100vw-2rem)`) continua
 * igual, e passou a proteger também o `min-width` (`min-w-[min(34rem,
 * calc(100vw-2rem))]`) — sem isso, em uma viewport mais estreita que
 * 34rem+2rem o painel poderia forçar overflow horizontal, o que o requisito
 * "não permitir overflow horizontal" desta sprint proíbe explicitamente.
 *
 * BUSCA GLOBAL — REFINAMENTO DA TRANSIÇÃO ENTRE SMART HEADER E PAINEL DE
 * BUSCA (2026-08-04): a entrada do painel usava classes Tailwind
 * (`animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-200`, via
 * `tailwindcss-animate`) — animam SÓ entrada; a saída era instantânea
 * (unmount seco), o que o requisito desta sprint chama de "abrupta". Trocado
 * por `framer-motion` (`AnimatePresence`/`motion.div`, já usado no mesmo
 * padrão por `SmartHeaderAnimatedContent.jsx` — nenhuma biblioteca nova),
 * porque só ele anima ENTRADA e SAÍDA juntas antes do componente realmente
 * desmontar. O elemento raiz virou `motion.div` (não um wrapper externo
 * animado): `GlobalSearchResultsPanel` já é `position: absolute`
 * (`left-0 top-full`) — envolver de fora com um `motion.div` que recebe
 * `transform` criaria um novo "containing block" para esse `position:
 * absolute`, quebrando o posicionamento sob a barra de busca. Removido o
 * efeito `zoom-in-95` (escala) — o requisito pede "evitar efeitos pesados de
 * dropdown"; ficou só fade (opacidade) + pequeno deslocamento vertical
 * (8-12px), como pedido. Duração/easing e o hook de `prefers-reduced-motion`
 * — ver constantes `EASE_DECELERATE`/`EASE_ACCELERATE`/
 * `usePrefersReducedMotion` logo abaixo.
 */

/**
 * Curvas M3 "Emphasized" (Material Design 3) — a mesma família de curva por
 * trás de transições "premium" em Apple/Raycast/Linear: a entrada desacelera
 * suavemente até o repouso (sensação de precisão, nunca de solavanco); a
 * saída acelera e sai de cena rápido (sensação de leveza, nunca de atraso).
 * Preferidas a uma curva linear (proibida pelo requisito "evitar animações
 * lineares") e reaproveitadas tal-e-qual em `HeaderCenterRegion.jsx`, para
 * que a troca do Smart Header entre a busca e a entrada/saída deste painel
 * usem a MESMA linguagem de movimento (sem duas famílias de easing
 * concorrentes).
 */
const EASE_DECELERATE = [0.05, 0.7, 0.1, 1.0]; // M3 Emphasized Decelerate — entradas
const EASE_ACCELERATE = [0.3, 0.0, 0.8, 0.15]; // M3 Emphasized Accelerate — saídas

/**
 * Mesmo espírito de `usePrefereSistemaEscuro()` (`SmartHeader.jsx`):
 * `window.matchMedia` pode não existir (SSR, alguns ambientes de teste) —
 * nunca deixamos isso quebrar a renderização. Não há polyfill global de
 * `matchMedia` no harness de testes (`vitest.setup.js` só registra
 * `@testing-library/jest-dom/vitest`), então o guard
 * `typeof window === 'undefined' || !window.matchMedia` + try/catch aqui é
 * obrigatório, não decorativo. Usada em vez do `useReducedMotion()` embutido
 * do `framer-motion` para manter exatamente essa mesma rede de segurança já
 * validada neste projeto (`framer-motion` não conhece esse guard local).
 */
function usePrefersReducedMotion() {
  return useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }, []);
}

/**
 * Ícone por TIPO de resultado — chave = `item.type` (mesmo valor usado por
 * `CATEGORY_TAG_BY_PROVIDER_ID` em `GlobalSearchEngine.js`). Reaproveita
 * exatamente o ícone já declarado como `icon` de módulo em cada
 * `providers/*.js` (nenhum ícone novo inventado) — só passa a valer para
 * TODO item daquele tipo, e não só para os que o Provider já anotava por
 * item individualmente.
 */
export const ICON_BY_TYPE = {
  paginas: 'Compass', // PagesProvider.icon
  configuracoes: 'Settings', // SettingsProvider.icon
  comandos: 'Zap', // CommandsProvider.icon
  documentos: 'FileText', // DocumentsProvider.icon
  pacientes: 'UserCheck', // PatientsProvider.icon
  profissionais: 'Users', // ProfessionalsProvider.icon
  escalas: 'Calendar', // SchedulesProvider.icon
  financeiro: 'DollarSign', // FinancialProvider.icon
  contratos: 'FileSignature', // ContractsProvider.icon
};

/** Ícone de reserva para um tipo de resultado ainda não catalogado em `ICON_BY_TYPE` — nunca deixa um item sem ícone algum. */
export const DEFAULT_TYPE_ICON = 'FileQuestion';

/**
 * Resolve o nome do ícone (lucide-react) de um item.
 *
 * Decisão de prioridade (documentada — havia 2 leituras possíveis do
 * requisito "substituir o ícone genérico pelo ícone correspondente ao
 * tipo"): usar o ícone do TIPO sempre, incondicionalmente, para todo item
 * — ou só como PREENCHIMENTO de lacuna. Optado pela 2ª: `item.icon` (quando
 * o Provider já o define) continua vencendo. Motivo — 3 dos 9 Providers
 * (Páginas/Configurações/Comandos) já entregam um ícone PRÓPRIO por item,
 * mais específico que o ícone do tipo (ex.: o comando "Dashboard" usa
 * `LayoutDashboard`, não o `Zap` genérico de "Comando"; a página
 * "Pacientes" usa `UserCheck`, não o `Compass` genérico de "Página") —
 * forçar o ícone do tipo por cima disso faria TODOS os comandos (ou todas
 * as páginas) mostrarem o mesmo ícone entre si, perdendo distinção sem
 * necessidade. O problema real que motivou este item da sprint era outro:
 * os 6 Providers baseados em registro (Pacientes, Profissionais, Escalas,
 * Financeiro, Contratos, Documentos) nunca preenchem `item.icon` — esses
 * apareciam SEM ÍCONE ALGUM na lista ranqueada (`group.icon` é sempre
 * `null` no grupo `unified`). O ícone do tipo entra exatamente para esses
 * casos — preenche a lacuna, nunca substitui um ícone já específico.
 */
export function resolveIconName(item, group) {
  return item.icon || ICON_BY_TYPE[item.type] || group.icon || DEFAULT_TYPE_ICON;
}

function IconFor(name, className) {
  // eslint-disable-next-line import/namespace -- acesso computado ao namespace do lucide-react (nome do ícone vem do Provider em runtime), mesmo padrão de SmartHeaderContent.jsx
  const Icon = name ? Icons[name] : null;
  if (!Icon) return null;
  return <Icon className={className} aria-hidden="true" />;
}

/**
 * Destaque do termo pesquisado no título (REFINAMENTO DE UX DOS
 * RESULTADOS) — envolve em `<mark>` só o trecho de `text` que corresponde a
 * `rawQuery`, usando a MESMA normalização (`normalizeSearchText`) que todo
 * o ranking já usa (accent/case-insensitive). `normalizeSearchText` só
 * remove marcas diacríticas combinantes (NFD) e faz `toLowerCase` — nunca
 * insere/remove caracteres base — então o índice encontrado no texto
 * normalizado é válido também no texto original (mesma contagem de
 * caracteres, posição a posição). Não altera o texto; só marca a posição.
 * Quando o termo não aparece literalmente no título (ex.: o match veio de
 * alias/breadcrumb/keyword — tiers mais baixos de `rankMatch.js`), devolve
 * o texto sem nenhuma marcação — comportamento idêntico ao anterior.
 *
 * Cor do texto destacado — decisão de contraste (requisito "garantir
 * contraste adequado"): `--primary` (teal) NÃO varia entre tema claro/escuro
 * neste projeto (só `--popover`/`--foreground` variam — ver `index.css`),
 * então `text-primary` sobre `bg-popover` teria contraste bom no tema claro
 * (popover quase branco) mas RUIM no tema escuro (popover quase preto,
 * `--primary` continua um teal escuro — texto escuro sobre fundo escuro).
 * Por isso o destaque usa `text-foreground` (o mesmo par
 * `--foreground`/`--popover-foreground` que título/breadcrumb já usam neste
 * painel, e que É garantidamente de alto contraste nos 2 temas, por
 * definição — não é uma verificação nova, é reaproveitar o mesmo par de
 * tokens já validado para todo o resto do texto do componente) + `bg-primary/15`
 * (tingimento sutil, decorativo — não carrega a responsabilidade do
 * contraste, só o peso de fonte + fundo diferenciam visualmente o trecho).
 */
export function highlightMatch(text, rawQuery) {
  if (!text) return text;
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) return text;
  const normalizedText = normalizeSearchText(text);
  const start = normalizedText.indexOf(normalizedQuery);
  if (start === -1) return text;
  const end = start + normalizedQuery.length;
  return (
    <>
      {text.slice(0, start)}
      <mark
        data-testid="global-search-highlight"
        className="rounded-[2px] bg-primary/15 font-semibold text-foreground"
      >
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

const SHORTCUTS = [
  { keys: 'Ctrl K', label: 'Abrir/fechar' },
  { keys: '↑ ↓', label: 'Navegar' },
  { keys: 'Tab', label: 'Próxima categoria' },
  { keys: 'Enter', label: 'Abrir' },
  { keys: 'Esc', label: 'Fechar' },
];

function ResultsSkeleton() {
  return (
    <div className="space-y-3 px-3 py-3" role="status" aria-label="Buscando...">
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex items-center gap-2">
          <div className="h-4 w-4 shrink-0 animate-pulse rounded-full bg-muted" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-2.5 w-1/3 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Etiqueta pequena de categoria (HOTFIX ranking global; REFINAMENTO DE UX — agora sobre o componente real `Badge`) — só aparece no modo `unified` (lista ranqueada de busca), nunca no estado inicial. */
function CategoryTag({ label }) {
  if (!label) return null;
  return (
    <Badge
      variant="outline"
      data-testid="global-search-category-tag"
      className="shrink-0 gap-1 rounded-full border-muted-foreground/30 px-1.5 py-0 text-[10px] font-medium leading-none text-muted-foreground"
    >
      {label}
    </Badge>
  );
}

/** Botão de um item de resultado — extraído para ser reaproveitado tanto pela lista única `unified` quanto pelo layout em colunas do estado inicial (mesmo markup/estilo, só muda o que envolve). */
function ResultButton({ item, group, isActive, flatIndex, query, onSelectItem, onHoverItem, onToggleFavorite, isFavoriteItem, showCategoryTag }) {
  const favorited = isFavoriteItem(item);
  // REFINAMENTO DE UX — `aria-label` explícito: mesma informação já visível
  // (título + categoria + breadcrumb), garantindo que dois resultados
  // homônimos (ex.: "Backup / Restauração" em Página e em Configuração)
  // sejam anunciados de forma tão distinguível por leitor de tela quanto
  // visualmente (requisito "resultados homônimos... o usuário deve
  // identificar imediatamente").
  const accessibleLabel = [item.title, showCategoryTag ? item.categoryTag : null, item.subtitle]
    .filter(Boolean)
    .join(', ');
  return (
    <div className="group flex w-full items-center gap-1 rounded-sm pr-1">
      <button
        type="button"
        role="option"
        aria-selected={isActive}
        aria-label={accessibleLabel}
        data-testid="global-search-result-item"
        onClick={() => onSelectItem(item)}
        onMouseEnter={() => onHoverItem(flatIndex)}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring',
          // PREMIUM DO PAINEL (2026-08-03): o item ativo (teclado ou mouse)
          // usava `bg-accent`/`text-accent-foreground` — os mesmos tokens
          // shadcn de outros overlays do sistema, mas que neste tema
          // resolvem para um verde-menta (`--accent: 175 60% 94%`), lido
          // como um "sombreado verde" indesejado ao passar o mouse (feedback
          // do usuário, print anotado). Trocado por `bg-muted`, token neutro
          // que este mesmo arquivo já usa (rodapé de atalhos, linha do
          // `<kbd>`) — mantém o destaque de foco/hover, só sem a cor verde.
          isActive ? 'bg-muted text-foreground' : 'text-foreground',
        )}
      >
        {IconFor(resolveIconName(item, group), 'h-4 w-4 shrink-0 text-muted-foreground')}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-semibold" title={item.title}>{highlightMatch(item.title, query)}</span>
            {showCategoryTag && <CategoryTag label={item.categoryTag} />}
          </span>
          {item.subtitle && (
            // PREMIUM DO PAINEL (2026-08-03): removido `truncate` — a
            // descrição não deve mais cortar no meio da palavra ("Abrir
            // Pacient..."); agora quebra em 2ª linha quando necessário
            // (`whitespace-normal`, explícito para não depender do padrão
            // do navegador). Sem `line-clamp`: o texto aparece por inteiro.
            <span className="whitespace-normal text-xs text-muted-foreground">{item.subtitle}</span>
          )}
        </span>
      </button>
      <button
        type="button"
        onClick={() => onToggleFavorite(item)}
        aria-label={favorited ? `Remover ${item.title} dos favoritos` : `Favoritar ${item.title}`}
        aria-pressed={favorited}
        data-testid="global-search-favorite-toggle"
        className={cn(
          'shrink-0 rounded p-1 opacity-0 outline-none focus-visible:opacity-100 focus-visible:ring-1 focus-visible:ring-current group-hover:opacity-100',
          favorited && 'opacity-100',
        )}
      >
        {IconFor('Star', `h-3.5 w-3.5 ${favorited ? 'fill-current text-amber-500' : 'text-muted-foreground'}`)}
      </button>
    </div>
  );
}

const GlobalSearchResultsPanel = ({
  query,
  groups,
  loading,
  error = false,
  activeFlatIndex,
  flatItems,
  onSelectItem,
  onHoverItem,
  onToggleFavorite = () => {},
  isFavoriteItem = () => false,
}) => {
  const hasQuery = query.trim().length > 0;
  const isEmpty = hasQuery && !loading && !error && groups.length === 0;
  const isEmptyStateWithNothing = !hasQuery && !loading && groups.length === 0;
  // HOTFIX (ranking global) — resultado de busca real: 1 único grupo,
  // marcado pelo Engine (`GlobalSearchEngine.js`) com `unified: true`.
  // Distinto do estado inicial (Favoritos/Recentes/Comandos), que continua
  // em múltiplos grupos sem essa marca.
  const isUnifiedRanking = groups.length === 1 && groups[0].unified === true;
  // BUSCA GLOBAL — FASE FINAL, item 4 + POLIMENTO FINAL DO PAINEL: ver nota
  // de largura responsiva no cabeçalho do arquivo. `w-max` só na lista única
  // ranqueada (conteúdo linear, seguro para "shrink-to-fit"); `w-full`
  // (limitado por `max-w`) nos demais estados, que precisam de uma largura
  // determinada para o layout em colunas do estado inicial. `min-w`/`max-w`
  // (34rem/38rem, medidos a partir da barra de atalhos — ver nota acima) são
  // os MESMOS nos dois ramos, de propósito (evita um salto de largura entre
  // o estado sem busca e o estado com busca).
  const PANEL_MIN_WIDTH = 'min-w-[min(34rem,calc(100vw-2rem))]';
  const PANEL_MAX_WIDTH = 'max-w-[min(38rem,calc(100vw-2rem))]';
  const widthClass = isUnifiedRanking
    ? `w-max ${PANEL_MIN_WIDTH} ${PANEL_MAX_WIDTH}`
    : `w-full ${PANEL_MIN_WIDTH} ${PANEL_MAX_WIDTH}`;

  const reduceMotion = usePrefersReducedMotion();
  // REFINAMENTO DA TRANSIÇÃO: fade + pequeno deslocamento vertical (8-12px),
  // nunca `width`/`height`/`scale` (só `transform`/`opacity`, aceleradas por
  // GPU). O painel aparece depois de a barra de busca começar a expandir
  // (`delay`, passo 3 da sequência de microinterações do requisito —
  // "painel aparece alguns ms depois"), nunca junto, para reforçar a
  // sensação de continuidade em vez de tudo "piscar" ao mesmo tempo. Sob
  // `prefers-reduced-motion`, colapsa para opacidade quase instantânea, sem
  // deslocamento.
  //
  // AJUSTE (2026-08-04, pedido do usuário — "diminuir um pouquinho a
  // velocidade"): duração 0.2s→0.24s / atraso 0.05s→0.08s na entrada,
  // 0.14s→0.17s na saída — mesmo ~20-25% mais lento aplicado em
  // `HeaderCenterRegion.jsx` (mesma curva de easing, mesma proporção
  // entrada/saída), para a transição inteira continuar soando como um único
  // gesto, nunca duas velocidades diferentes coexistindo.
  const panelInitial = { opacity: 0, y: reduceMotion ? 0 : -10 };
  const panelAnimate = {
    opacity: 1,
    y: 0,
    transition: reduceMotion
      ? { duration: 0.01 }
      : { duration: 0.24, ease: EASE_DECELERATE, delay: 0.08 },
  };
  const panelExit = {
    opacity: 0,
    y: reduceMotion ? 0 : -8,
    transition: reduceMotion ? { duration: 0.01 } : { duration: 0.17, ease: EASE_ACCELERATE },
  };

  return (
    <motion.div
      id="global-search-results-panel"
      role="listbox"
      aria-label="Resultados da busca"
      data-testid="global-search-results-panel"
      initial={panelInitial}
      animate={panelAnimate}
      exit={panelExit}
      className={cn(
        // PREMIUM DO PAINEL, 3ª rodada (2026-08-03) — pedido: "abrir a caixa
        // ... abaixo do cabeçalho principal, 1px abaixo". `top-full` é
        // relativo ao wrapper da barra de busca (`HeaderCenterRegion.jsx`,
        // `.relative...items-stretch`), NÃO ao `<header>` inteiro — esse
        // wrapper mede 32px de altura e fica centralizado (`items-center`)
        // dentro da linha do cabeçalho, que é fixa em `h-14` (56px,
        // `Header.jsx`). Ou seja, sobra 12px de header abaixo do wrapper
        // ((56-32)/2, medido ao vivo no navegador) antes do cabeçalho
        // realmente terminar. O `mt-1.5` (6px) antigo não considerava essa
        // sobra — o painel abria ainda "dentro" do cabeçalho, 6px ANTES do
        // fim dele, em vez de abaixo. `mt-[13px]` = 12px (sobra) + 1px
        // (pedido) — painel agora começa exatamente 1px abaixo do fim do
        // cabeçalho (confirmado ao vivo: header termina em y=56, painel
        // passou a começar em y=57). Não muda a âncora horizontal (continua
        // `left-0` do mesmo wrapper — a largura do painel segue acompanhando
        // a barra de busca, nunca a tela inteira).
        //
        // REFINAMENTO DA TRANSIÇÃO (2026-08-04): removidas as classes
        // `animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-200`
        // — a animação de entrada/saída passou a ser feita por
        // `framer-motion` (props `initial`/`animate`/`exit` acima), que
        // consegue animar a SAÍDA também (Tailwind `animate-in` só anima
        // entrada). `zoom-in-95` (escala) não tem equivalente novo —
        // removido de propósito, per requisito "evitar efeitos pesados de
        // dropdown".
        'absolute left-0 top-full z-50 mt-[13px] max-h-[70vh] overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-lg',
        widthClass,
      )}
    >
      {loading && groups.length === 0 && <ResultsSkeleton />}

      {error && (
        <div className="px-3 py-6 text-center text-sm text-destructive" role="alert" data-testid="global-search-error">
          Não foi possível buscar agora. Tente novamente.
        </div>
      )}

      {isEmpty && (
        <div className="px-3 py-6 text-center text-sm text-muted-foreground">
          Nenhum resultado encontrado para "{query}"
        </div>
      )}

      {isEmptyStateWithNothing && (
        <div className="px-3 py-6 text-center text-sm text-muted-foreground">
          Comece a digitar para buscar em todo o sistema.
        </div>
      )}

      {/* HOTFIX (ranking global) — lista única ordenada, sem colunas: a
          posição vertical JÁ é o ranking (o item mais relevante é sempre o
          primeiro elemento visualmente), o que uma grade em 2 colunas
          quebraria (colunas preenchem de cima a baixo cada uma, então o
          2º/3º resultado por relevância nem sempre ficaria visualmente
          abaixo do 1º). */}
      {!error && isUnifiedRanking && (
        <div className="flex flex-col gap-0.5 p-1" role="group" aria-label={groups[0].label}>
          {groups[0].items.map((item) => {
            const flatIndex = flatItems.findIndex((entry) => entry.item === item);
            const isActive = flatIndex === activeFlatIndex;
            return (
              <ResultButton
                key={`${groups[0].id}-${item.id}`}
                item={item}
                group={groups[0]}
                isActive={isActive}
                flatIndex={flatIndex}
                query={query}
                onSelectItem={onSelectItem}
                onHoverItem={onHoverItem}
                onToggleFavorite={onToggleFavorite}
                isFavoriteItem={isFavoriteItem}
                showCategoryTag
              />
            );
          })}
        </div>
      )}

      {!error && !isUnifiedRanking && groups.length > 0 && (
        <div className="columns-1 gap-x-3 p-1 sm:columns-2">
          {groups.map((group) => (
            <div key={group.id} className="mb-1 break-inside-avoid overflow-hidden p-1" role="group" aria-label={group.label}>
              <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{group.label}</div>
              {group.items.map((item) => {
                const flatIndex = flatItems.findIndex((entry) => entry.item === item);
                const isActive = flatIndex === activeFlatIndex;
                return (
                  <ResultButton
                    key={`${group.id}-${item.id}`}
                    item={item}
                    group={group}
                    isActive={isActive}
                    flatIndex={flatIndex}
                    query={query}
                    onSelectItem={onSelectItem}
                    onHoverItem={onHoverItem}
                    onToggleFavorite={onToggleFavorite}
                    isFavoriteItem={isFavoriteItem}
                    showCategoryTag={false}
                  />
                );
              })}
            </div>
          ))}
        </div>
      )}

      {!hasQuery && !error && (
        <div
          data-testid="global-search-shortcuts"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-3 py-2 text-[11px] text-muted-foreground"
        >
          {SHORTCUTS.map((shortcut) => (
            <span key={shortcut.keys} className="flex items-center gap-1">
              <kbd className="rounded border bg-muted px-1 py-0.5 font-mono text-[10px]">{shortcut.keys}</kbd>
              {shortcut.label}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default GlobalSearchResultsPanel;
