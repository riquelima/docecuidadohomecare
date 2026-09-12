# Smart Header / Sidebar / UserPopover — Arquitetura

## Escopo

Três áreas visuais do shell da aplicação, tratadas como um só domínio porque compartilham componentes, tokens e o mesmo conjunto de regras de layout:

- **Smart Header** — faixa central do cabeçalho (rotação/ticker de widgets institucionais e mensagens personalizadas). Componentes principais: `apps/web/src/components/header/SmartHeader.jsx`, `SmartHeaderPanelBody.jsx`, `SmartHeaderTicker.jsx`, `SmartHeaderContent.jsx`, `SmartHeaderAnimatedContent.jsx`; motor em `apps/web/src/lib/smartHeader/` (Registry, Engine, Providers, Widgets, `IconRegistry.js`, `PersonalizationRegistry.js`); modal de configuração em `apps/web/src/components/smart-header/` (`SmartHeaderSettingsModal.jsx`, `SmartHeaderPreview.jsx`, `SmartHeaderCustomMessagesSection.jsx`, `SmartHeaderWidgetList.jsx`, etc.).
- **Header (barra superior)** — `apps/web/src/components/Header.jsx` + regiões `apps/web/src/components/header/HeaderBreadcrumbRegion.jsx`, `HeaderCenterRegion.jsx`, `HeaderProfileRegion.jsx`; breadcrumb em `apps/web/src/components/RouteBreadcrumb.jsx`.
- **Sidebar** — `apps/web/src/components/Sidebar.jsx` (logo/marca institucional, rodapé com versão do sistema).
- **UserPopover** — `apps/web/src/components/user/UserPopover.jsx` (card do usuário logado, ícone/avatar/nome/cargo).

Este domínio é puramente de apresentação: não contém regra de negócio nem engine de domínio (Coverage/Alert/Financial/Document/Event Platform). Alterações aqui são de UX, layout e identidade visual, isoladas aos componentes acima.

---

## 1. Header — layout em barra única

O Header é **uma única barra**, `h-14`, montada por dois grids aninhados de duas colunas:

```
<header> <div class="grid grid-cols-[1fr_auto]... gap-4"> ← grid EXTERNO, 2 colunas
 ├─ <div class="grid grid-cols-[auto_1fr]... gap-4"> ← grid INTERNO, 2 colunas (coluna 1fr do externo)
 │ ├─ HeaderBreadcrumbRegion (auto) └─ RouteBreadcrumb
 │ └─ HeaderCenterRegion (1fr) └─ SmartHeader (ticker/rotação/mensagens)
 └─ <div class="flex items-center gap-4"> ← coluna auto do externo
 ├─ grupo Busca Global + Saúde do Sistema + Alertas (flex, marginLeft:-4 entre pares)
 ├─ divisor vertical (1px)
 └─ HeaderProfileRegion └─ UserPopover (nome completo sempre, nunca reduz a iniciais)
```

O `gap-4` (16px) é preservado em toda fronteira relevante: Home↔SmartHeader, SmartHeader↔ícones de status e Grupo↔Perfil.

**Regras congeladas desta arquitetura:**
- O Perfil (`UserPopover`) **nunca encolhe nem muda de posição**. Não existe lógica de "reduzir a iniciais quando falta espaço no ticker" — o Perfil vive numa coluna `auto` própria, que não compete por espaço com o Smart Header.
- O ticker Bloomberg/Marquee nunca deixa espaço vazio: o número de cópias da faixa de conteúdo é calculado dinamicamente (`tickerFillCalculator.js`) para que a largura total nunca fique menor que 2× o container visível. Um número fixo de cópias deixaria buraco quando houvesse poucos widgets ativos numa região central grande.
- O Breadcrumb (`RouteBreadcrumb.jsx`) **não mostra texto**: só o ícone "Início" (`Home`, Lucide), que navega para o Dashboard.
- O modal de configuração do Smart Header (`SmartHeaderSettingsModal.jsx`) usa `DialogContent` com `max-h-[85vh] flex flex-col overflow-hidden`; cabeçalho, Preview e rodapé (Cancelar/Salvar) são `shrink-0`, e só a área central de formulário rola (`flex-1 min-h-0 overflow-y-auto`). Isso garante que o rodapé do modal nunca seja empurrado para fora da tela, não importa o quanto o conteúdo cresça.
- O Preview do modal (`SmartHeaderPreview.jsx`) é isolado estruturalmente do resto do modal por um `PreviewViewport` com altura fixa, `position:relative`/`overflow:hidden`, e o conteúdo real dentro dele é `position:absolute` — por construção, nada dentro do Preview (ticker incluído) pode alterar o tamanho do modal.

---

## 2. Smart Header — motor, widgets e mensagens personalizadas

- **Widgets do catálogo:** Alertas, Coberturas, Escalas, Recebimentos, Pagamentos, **Aniversários** (pacientes e profissionais que fazem aniversário no dia corrente; a janela de tempo é só "hoje") e "Frase institucional". Como os demais, o widget de Aniversários some da rotação quando não há ninguém — a regra de "ocultar vazio" vale para todo o catálogo.
- **Mensagens personalizadas** são um widget **conceitualmente independente** de "Frase institucional": cada um tem seu próprio toggle na tela de configuração (`CUSTOM_MESSAGES_TOGGLE_ID` é separado de `frases`).
- Cada mensagem personalizada tem: texto, modo (**"Participar da rotação"** ou **"Fixar como destaque"**), cor opcional e um **ícone próprio**, escolhido no catálogo declarativo de `IconRegistry.js` — 22 opções, sendo 21 ícones Lucide mapeados por id curto (`{ id: 'calendar', icon: 'CalendarDays' }`) mais a logo Doce Cuidado como ícone de imagem. Mensagens gravadas antes de o campo de ícone existir migram na leitura para o ícone padrão (`message`/`MessageSquare`) — sem job em lote, sem perda de mensagem.
- O seletor visual do ícone (grade de opções) é um `Popover` do design system (Radix, renderizado via Portal em `document.body`), não um `<div>` posicionado localmente. É o Portal que impede a grade de ficar presa ou recortada dentro da área rolável do modal.
- O bloco de mensagens **fixas** ("Fixar como destaque", em `SmartHeaderPanelBody.jsx`) renderiza o ícone de cada mensagem, igual ao modo "Participar da rotação".
- O Preview do modal (`SmartHeaderPreview.jsx`) reaproveita literalmente o pipeline real (mesmo `resolverMensagensPersonalizadas()`, mesmo `SmartHeaderPanelBody`) — por construção, Preview e Smart Header real não podem divergir visualmente para o mesmo dado.
- **Personalização de cor** (`PersonalizationRegistry.js`): 3 controles independentes (Texto principal, Ícones dos widgets, Separadores), cada um com modo Automático/Tema/Personalizado (hex). O campo hex tem normalização incremental (`normalizarHexDigitado`) — adiciona `#` automaticamente, remove caracteres inválidos, limita a 6 dígitos — e é acompanhado por um `<input type="color">` nativo sincronizado nos dois sentidos.
- Cadeia de resolução de configuração: `user → organization_settings.smart_header_defaults → PREFERENCE_DEFAULTS`.

---

## 3. Sidebar — marca institucional, logo e rodapé

- **Fonte única de identidade:** o cabeçalho institucional da Sidebar usa `organization_settings`/`system_settings.company_identity` (Nome Fantasia, Subtítulo, Logo Sidebar/Compacta/Principal) como fonte de dados. `PLATFORM_NAME`/`COMPANY_SHORT` não são conteúdo exibido — permanecem apenas como **fallback de último nível**, quando os campos de identidade estão vazios. Cadeia de fallback de logo: Sidebar → Compacta → Principal → produto (`logoSalutis`).
- **Chip do logo (fundo):** `LOGO_CHIP_BG = radial-gradient(circle, #ffffff 0%, ${logoChipBottomColor} 100%)` — gradiente radial, branco no centro (onde fica o símbolo), esvaindo para a cor do corpo da Sidebar nas bordas. O chip em si **nunca tem** `filter` de brilho: só cor.
- **Brilho da logo:** `LOGO_BRIGHTNESS = 1.15` (reforço de contraste). `WORDMARK_BRIGHTNESS = 0.75` — o texto com o nome da marca — é um valor **independente**.
- **Cruz central do símbolo do logo:** vive em `logo-salutis-header.png`, uma variante derivada usada só no chip institucional; a logo oficial `logo-salutis.png` não é alterada por nada deste domínio. A cruz é preta e sólida, ~56×56px, e é ativo de imagem — não CSS. O preto existe para dar contraste contra o centro claro do gradiente radial, onde uma cruz branca desapareceria.
- **Rodapé da Sidebar (modo institucional):** mostra a versão do sistema (`PLATFORM_VERSION`, hoje `'v1.0.0'`, constante centralizada em `lib/branding.js` — nunca hardcoded em componente) com a mesma tipografia mono/10px/navy-400 do texto "powered by ISA" do cabeçalho. O texto é **centralizado** e o bloco tem ~25px de altura. Em modo colapsado o texto de versão fica oculto e a faixa do rodapé permanece. Não há botão "Sistema" no rodapé: essa porta é o item "Configurações" do menu principal.

---

## 4. UserPopover — card do usuário no Header

- Caixa quadrada institucional atrás das iniciais (avatar sem foto de perfil): `USER_AVATAR_BOX_SIZE_PX = SYSTEM_THEME.header.avatarSizePx - 3` = **29px**. O token compartilhado `avatarSizePx` (32px) continua valendo para os três ícones irmãos do Header — busca, alertas, status do sistema. Só a caixa do usuário é reduzida, o que rompe de propósito o alinhamento vertical perfeito entre os quatro elementos; é uma escolha deliberada e reversível.
- Iniciais do avatar (ex. "WM") e nome completo do usuário: ambos com `filter: brightness(PROFILE_DIM_BRIGHTNESS)`, `PROFILE_DIM_BRIGHTNESS = 0.75` — mesma técnica e mesmo valor usados na Sidebar para logo e wordmark.
- Nome completo: **13px** explícito (não `text-sm`).
- Iniciais do avatar: 12px.
- Cargo (ex. "Administrador"): sem ajuste de brilho nem de tamanho de fonte.

---

## 5. Fora do escopo deste documento

- A integração do Header com a Busca Global (Ctrl+K) — `HeaderGlobalSearchTrigger.jsx`, `GlobalSearchBar.jsx` — é tratada em [`docs/busca-global/`](../busca-global/).
