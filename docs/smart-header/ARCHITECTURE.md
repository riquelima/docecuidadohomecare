# Smart Header / Sidebar / UserPopover — Arquitetura Consolidada

> Nenhum fato novo foi inventado — cada afirmação abaixo é rastreável a uma ou mais notas originais, listadas na seção "Fontes" ao final de cada bloco e na tabela cronológica completa.

## Escopo

Três áreas visuais do shell da aplicação, tratadas como um só domínio porque compartilham componentes, tokens e o mesmo fluxo de revisão incremental:

- **Smart Header** — faixa central do cabeçalho (rotação/ticker de widgets institucionais e mensagens personalizadas). Componentes principais: `apps/web/src/components/header/SmartHeader.jsx`, `SmartHeaderPanelBody.jsx`, `SmartHeaderTicker.jsx`, `SmartHeaderContent.jsx`, `SmartHeaderAnimatedContent.jsx`; motor em `apps/web/src/lib/smartHeader/` (Registry, Engine, Providers, Widgets, `IconRegistry.js`, `PersonalizationRegistry.js`); modal de configuração em `apps/web/src/components/smart-header/` (`SmartHeaderSettingsModal.jsx`, `SmartHeaderPreview.jsx`, `SmartHeaderCustomMessagesSection.jsx`, `SmartHeaderWidgetList.jsx`, etc.).
- **Header (barra superior)** — `apps/web/src/components/Header.jsx` + regiões `apps/web/src/components/header/HeaderBreadcrumbRegion.jsx`, `HeaderCenterRegion.jsx`, `HeaderProfileRegion.jsx`; breadcrumb em `apps/web/src/components/RouteBreadcrumb.jsx`.
- **Sidebar** — `apps/web/src/components/Sidebar.jsx` (logo/marca institucional, rodapé com versão do sistema).
- **UserPopover** — `apps/web/src/components/user/UserPopover.jsx` (card do usuário logado, ícone/avatar/nome/cargo).

Nenhuma regra de negócio, engine de domínio (Coverage/Alert/Financial/Document/Event Platform) ou dado foi tocado por nenhum dos ajustes documentados aqui — todos são, por auditoria própria de cada nota-fonte, mudanças de UX/layout/visual isoladas a estes componentes.

---

## 1. Header — layout em barra única (estado atual)

Desde a **Fase 5.4** (substituindo a arquitetura de 2 linhas da Fase 5.3), o Header é **uma única barra**, h-14. **Estado atual do código.**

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

`HeaderProfileRegion`/`UserPopover` continuam nunca encolhendo nem mudando de posição (garantia da Fase 5.4 preservada) — apenas a estrutura de grid que produz esse resultado mudou de "1 grid de 3 colunas" para "2 grids aninhados de 2 colunas", com `gap-4` (16px) preservado em toda fronteira relevante (Grupo↔Perfil, e — desde o ajuste de 02/08 — Home↔SmartHeader e SmartHeader↔ícones de status, equalizados à mesma classe `gap-4`).

**Regras congeladas nesta arquitetura (Fase 5.4, reafirmadas por não terem sido revertidas em nenhum ajuste posterior):**
- O Perfil (`UserPopover`) **nunca encolhe nem muda de posição** — a lógica de "reduzir a iniciais quando falta espaço no Bloomberg", implementada na Fase 5.2, foi **removida por completo** na Fase 5.4 (deixou de fazer sentido: o Perfil vive numa coluna `auto` própria, que não compete por espaço com o Smart Header).
- O ticker Bloomberg/Marquee nunca deixa espaço vazio: o número de cópias da faixa de conteúdo é calculado dinamicamente (`tickerFillCalculator.js`) para a largura total nunca ficar menor que 2× o container visível — antes (Fase 5.2/5.3) eram sempre 2 cópias fixas, o que podia deixar espaço vazio quando havia poucos widgets ativos numa região central grande.
- O Breadcrumb (`RouteBreadcrumb.jsx`) **não mostra mais texto** — desde o **Hotfix Final** (20/07), mostra só o ícone "Início" (`Home`, Lucide), que continua navegando para o Dashboard. Isso substituiu o sistema de 3 níveis de detalhe responsivo (Grande/Médio/Pequeno) introduzido na própria Fase 5.4 um pouco antes — ambos existiram no mesmo dia, o segundo revertendo/simplificando o primeiro a pedido do usuário.
- O modal de configuração do Smart Header (`SmartHeaderSettingsModal.jsx`) usa `DialogContent` com `max-h-[85vh] flex flex-col overflow-hidden`; cabeçalho, Preview e rodapé (Cancelar/Salvar) são `shrink-0`, só a área central de formulário rola (`flex-1 min-h-0 overflow-y-auto`) — garante que o rodapé do modal nunca é empurrado para fora da tela, não importa o quanto o conteúdo cresça.
- O Preview do modal (`SmartHeaderPreview.jsx`) é isolado estruturalmente do resto do modal por um `PreviewViewport` com altura fixa, `position:relative`/`overflow:hidden`, e o conteúdo real dentro dele é `position:absolute` — por construção, nada dentro do Preview (Bloomberg incluído) pode alterar o tamanho do modal.

---

## 2. Smart Header — motor, widgets e mensagens personalizadas (estado atual)

- **Widgets do catálogo:** Alertas, Coberturas, Escalas, Recebimentos, Pagamentos, **Aniversários** (adicionado em 24/07 — combina pacientes + profissionais que fazem aniversário no dia corrente; janela de tempo é só "hoje"; some da rotação quando não há ninguém, mesma regra de "ocultar vazio" dos demais widgets), e "Frase institucional".
- **Mensagens personalizadas** são um widget **conceitualmente independente** de "Frase institucional" — cada um tem seu próprio toggle na tela de configuração (`CUSTOM_MESSAGES_TOGGLE_ID` separado de `frases`). Essa independência foi corrigida no **Hotfix Final de Consolidação** depois de uma fusão indevida dos dois num hotfix anterior no mesmo dia.
- Cada mensagem personalizada tem: texto, modo (**"Participar da rotação"** ou **"Fixar como destaque"**), cor opcional, e um **ícone próprio**, escolhido entre 21 opções cadastradas em `IconRegistry.js` (catálogo declarativo id-curto ↔ nome do componente Lucide, ex.: `{ id: 'calendar', icon: 'CalendarDays' }`). Mensagens gravadas antes do ícone existir migram automaticamente na leitura para o ícone padrão (`message`/`MessageSquare`) — sem job em lote, sem perda de mensagem.
- O seletor visual do ícone (grade de 21 opções) é um `Popover` do design system (Radix, renderizado via Portal em `document.body`) — não um `<div>` posicionado localmente. Essa troca (**Hotfix Seletor de Ícones**) corrigiu um bug em que a grade ficava presa/recortada dentro da área rolável do modal.
- O bloco de mensagens **fixas** ("Fixar como destaque", dentro de `SmartHeaderPanelBody.jsx`) renderiza o ícone de cada mensagem desde o **Hotfix Correção de Mensagens** — antes disso, só o modo "Participar da rotação" mostrava ícone; o modo fixo sempre ignorou `icon`/`tone` (bug histórico, não notado antes por só existir "ícone por mensagem" a partir do hotfix de consolidação).
- O Preview do modal (`SmartHeaderPreview.jsx`) reaproveita literalmente o pipeline real (mesmo `resolverMensagensPersonalizadas()`, mesmo `SmartHeaderPanelBody`) — por construção, Preview e Smart Header real nunca podem divergir visualmente para o mesmo dado.
- **Personalização de cor** (`PersonalizationRegistry.js`): 3 controles independentes (Texto principal, Ícones dos widgets, Separadores), cada um com modo Automático/Tema/Personalizado (hex). O campo hex tem normalização incremental (`normalizarHexDigitado`, adicionada no **Hotfix Final**) — adiciona `#` automaticamente, remove caracteres inválidos, limita a 6 dígitos — e é acompanhado por um `<input type="color">` nativo sincronizado nos dois sentidos.
- Cadeia de resolução de configuração (`user → organization_settings.smart_header_defaults → PREFERENCE_DEFAULTS`) não foi alterada por nenhuma das notas revisadas.

---

## 3. Sidebar — marca institucional, logo e rodapé (estado atual)

- **Fonte única de identidade (BRAND-005):** o cabeçalho institucional da Sidebar usa `organization_settings`/`system_settings.company_identity` (Nome Fantasia, Subtítulo, Logo Sidebar/Compacta/Principal) como fonte de dados — nunca mais `PLATFORM_NAME`/`COMPANY_SHORT` hardcoded como conteúdo exibido (esses só permanecem como **fallback de último nível** quando os campos de identidade estão vazios). Cadeia de fallback de logo: Sidebar → Compacta → Principal → produto (`logoSalutis`).
- **Chip do logo (fundo):** `LOGO_CHIP_BG = radial-gradient(circle, #ffffff 0%, ${logoChipBottomColor} 100%)` — gradiente radial, branco no centro (onde fica o símbolo), esvaindo para a cor do corpo da Sidebar nas bordas. Substituiu um gradiente linear vertical (claro em cima, escuro embaixo) usado até a rodada de ajustes de 04/08. O chip em si **nunca tem** `filter` de brilho — só cor.
- **Brilho da logo:** `LOGO_BRIGHTNESS = 1.15` (reforço de contraste) — valor original, restaurado na mesma rodada em que o chip virou radial, depois de ter sido temporariamente reduzido a `0.75`. `WORDMARK_BRIGHTNESS = 0.75` (o texto "Salutis Care OS"/nome da marca) é **independente** e não foi tocado nessa reversão.
- **Cruz central do símbolo do logo** (`logo-salutis-header.png`, variante derivada usada só no chip institucional — a logo oficial `logo-salutis.png` nunca foi tocada por nenhum destes ajustes): historicamente branca; recolorida para verde (`#66C57D`, amostrado da cauda do "S") quando o novo gradiente radial deixou o branco quase invisível contra o centro claro; depois aumentada em 1px (dilatação morfológica da máscara de alpha) e recolorida para preto sólido, para maximizar o contraste. Estado atual: cruz preta, ~56×56px, ativo de imagem (não CSS).
- **Rodapé da Sidebar (modo institucional):** não tem mais o botão "Sistema" (removido por ser redundante com o item "Configurações" do menu principal). Mostra a versão do sistema (`PLATFORM_VERSION`, hoje `'v1.0.0'`, constante centralizada em `lib/branding.js` — nunca hardcoded em componente) com a mesma tipografia mono/10px/navy-400 do texto "powered by ISA" do cabeçalho. Texto **centralizado** (não mais alinhado à esquerda) e altura do bloco ~25px (redução de 50% em relação ao original, seguida de aumento de 15% sobre essa redução). Em modo colapsado, o texto de versão fica oculto; a faixa do rodapé permanece.

---

## 4. UserPopover — card do usuário no Header (estado atual)

- Caixa quadrada institucional atrás das iniciais (avatar sem foto de perfil): `USER_AVATAR_BOX_SIZE_PX = SYSTEM_THEME.header.avatarSizePx - 3` = **29px** (o token compartilhado `avatarSizePx`, 32px, continua valendo para os 3 ícones irmãos do Header — busca, alertas, status do sistema; só a caixa do usuário foi reduzida, a pedido explícito, o que quebrou o alinhamento vertical perfeito que existia entre os 4 elementos — mudança intencional, documentada como reversível).
- Iniciais do avatar (ex. "WM") e nome completo do usuário: ambos com `filter: brightness(PROFILE_DIM_BRIGHTNESS)`, `PROFILE_DIM_BRIGHTNESS = 0.75` (mesma técnica/valor já usados na Sidebar para o logo/wordmark).
- Nome completo: fonte reduzida de 14px (`text-sm`) para **13px** explícito.
- Iniciais do avatar: fonte **não** alterada (12px, inalterada — o pedido de reduzir 1px foi restrito ao nome).
- Cargo (ex. "Administrador"): **não tocado** por nenhum dos ajustes — nem brilho nem tamanho de fonte.

---

## 5. Linha do tempo (ordem cronológica das 15 notas-fonte)

|---|---|---|---|
| 1 | 20/07/2026 | `SMART_HEADER_FASE5_2_RELATORIO.md` | Preview em tempo real, mensagens personalizadas (1ª versão), cores de ícone/separador, "Selecionar/Desmarcar todos", perfil compacto no Bloomberg (depois removido na Fase 5.4), Breadcrumb em 2ª linha, correção do bug de "recentralizar" do Grid. |
| 2 | 20/07/2026 | `SMART_HEADER_FASE5_3_RELATORIO.md` | Header em 2 componentes de linha (`HeaderTop`/`HeaderDivider`/`HeaderBottom`), `PreviewViewport` (contenção estrutural do Preview/Bloomberg), `max-h-[85vh]` no modal. |
| 3 | 20/07/2026 | `SMART_HEADER_FASE5_4_RELATORIO.md` | Header vira barra única `[auto_1fr_auto]` (substitui a arquitetura de 2 linhas da Fase 5.3); ticker com nº de cópias dinâmico (sem espaço vazio); remove a redução do Perfil a iniciais; Breadcrumb com 3 níveis responsivos. |
| 4 | 20/07/2026 | `SMART_HEADER_HOTFIX_FINAL_CONSOLIDACAO_RELATORIO.md` | Corrige fusão indevida de "Frase institucional"/"Mensagens personalizadas"; cria `IconRegistry.js` (21 ícones) e ícone por mensagem, com migração automática na leitura. |
| 5 | 20/07/2026 | `SMART_HEADER_HOTFIX_SELETOR_ICONES_RELATORIO.md` | Seletor de ícone (grade de 21) passa de `<div>` absoluto local para `Popover` via Portal — corrige sobreposição/recorte dentro da área rolável do modal. |
| 6 | 20/07/2026 | `SMART_HEADER_HOTFIX_CORRECAO_MENSAGENS_RELATORIO.md` | Corrige ícone ausente no bloco "Fixar como destaque" (`SmartHeaderPanelBody.jsx`); corrige guard de validação do modal que podia bloquear "Salvar" indevidamente. |
| 7 | 20/07/2026 | `SMART_HEADER_HOTFIX_FINAL_RELATORIO.md` | Breadcrumb passa a mostrar só o ícone "Início" (remove os 3 níveis de texto da Fase 5.4); campo HEX ganha normalização incremental + Color Picker nativo sincronizado. |
| 8 | 24/07/2026 | `SMART_HEADER_FEATURE_ANIVERSARIOS_RELATORIO.md` | Campo "Data de Nascimento" em Profissionais; novo widget "Aniversários" (pacientes + profissionais, dia atual). |
| 9 | 01/08/2026 | `RODAPE_SIDEBAR_2026-08-01_RELATORIO.md` | Remove botão "Sistema" do rodapé da Sidebar; reduz altura em 50%; adiciona texto de versão (`PLATFORM_VERSION`). |
| 10 | 01/08/2026 | `RODAPE_SIDEBAR_2026-08-01_AJUSTE2_RELATORIO.md` | Centraliza o texto de versão; aumenta a altura do rodapé em 15% sobre o ajuste anterior. |
| 11 | 01/08/2026 (auditoria datada, aplicado em sessão posterior) | `BRAND-005_RELATORIO.md` | Cabeçalho institucional da Sidebar passa a usar Subtítulo/Logo configurados (Identidade da Empresa) em vez de `PLATFORM_NAME`/logo do produto hardcoded; cadeia de fallback de logo completada. |
| 12 | 04/08/2026 | `USERPOPOVER_BRILHO_NOTA.md` | Brilho reduzido (`0.75`) nas iniciais do avatar e no nome do usuário; nome reduzido para 13px. |
| 13 | 04/08/2026 | `AJUSTES_RODADA3_NOTA.md` | Caixa do avatar do usuário reduzida para 29px (token `avatarSizePx - 3`); chip do logo da Sidebar vira gradiente radial (centro→bordas); brilho da logo revertido para `1.15`. |
| 14 | 04/08/2026 | `CRUZ_VERDE_NOTA.md` | Cruz central do logo (chip da Sidebar) recolorida de branco para verde (`#66C57D`) — o branco ficou quase invisível contra o novo centro claro do gradiente radial. |
| 15 | 04/08/2026 | `CRUZ_PRETA_1PX_NOTA.md` | Cruz central aumentada em 1px (dilatação morfológica) e recolorida de verde para preto — maximiza contraste. |

Notas 12–15 formam uma única sessão contínua de ajustes visuais finos (04/08/2026), cada uma explicitamente "em seguida" da anterior, conforme registrado no próprio texto de cada nota.

---

## 6. Fora do escopo deste documento

- A integração do Header com a Busca Global (Ctrl+K) — `HeaderGlobalSearchTrigger.jsx`, `GlobalSearchBar.jsx` — existe no código atual mas não é descrita em nenhuma das 15 notas revisadas aqui; é tratada em [`docs/busca-global/`](../busca-global/).
- A Fase 5.4 (item 3 da linha do tempo) foi entregue **"aguardando validação visual em ambiente real"** e o próprio relatório da fase evita declará-la formalmente concluída. Nenhuma nota posterior registra essa validação formal — mas todo o trabalho subsequente (itens 4–15) constrói sobre essa arquitetura sem revertê-la, e o código atual confirma que ela está em produção. Pendência formal (não bloqueante): não existe um registro explícito de "Fase 5.4 validada e encerrada".
