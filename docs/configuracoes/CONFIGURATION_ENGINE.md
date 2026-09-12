# Configuration Engine — Arquitetura Definitiva
## Salutis Care OS · Sprint Configuration Engine

> **Este documento é uma referência arquitetural obrigatória.**
> Todo desenvolvedor que adicionar configurações, preferências, feature flags ou permissões
> ao Salutis Care OS deve ler e seguir este documento.

> **Estado atual do código.** Duas
> divergências objetivas identificadas por leitura direta do código:
> (1) o componente citado nas
> seções 4 e 6.1 foi removido e substituído por
> `apps/web/src/components/theme-editor/ThemeEditorShell.jsx` (mesmo
> contrato de props `mode/theme/onChange/livePreview/disabled/showResetButton`,
> conforme comentário de cabeçalho do novo arquivo) — hoje com um único
> call site ativo em `ConfiguracoesPage.jsx` (`mode="system"`); os modos
> `user`/`profile` descritos no diagrama da seção 6.1 não têm mais
> call site (a edição de conforto pessoal do nível Usuário migrou para
> `apps/web/src/components/ComfortPreferencesEditor.jsx`, e o nível Perfil
> não edita mais tema/branding, conforme comentário em
> `ConfiguracoesPage.jsx`, "Refatoração da Personalização", 2026-07-24).
> (2) o item "Fase 2 — Empresa (`companyOverrides`)" (seção 15/roadmap)
> segue marcado `[ ] Status: Planned` para o nível Empresa como um todo,
> mas o subconjunto `smartHeader` desse nível já está implementado em
> código: `resolveChain` em `configurationEngine.js` lê
> `companySettings.smart_header_defaults` (comentário no próprio código:
> "ATIVO (Fase 2, item 3 'Company Settings')"), com migration dedicada
> (`apps/pocketbase/pb_migrations/1782900230_150_smart_header_persistence.js`),
> service (`smartHeaderService.js`) e UI de gravação
> (`SmartHeaderSettingsModal.jsx`). O restante do nível Empresa (tema/
> branding via `mode="company"` do `ThemeEditorShell`) permanece dormente,
> sem call site de gravação — isso confirma a parte "não ativo para tema"
> da seção 4, mas não a alegação de que o nível Empresa como um todo seja
> só `{}`/planejado. Reescrita completa das seções 4/6.1/15 para refletir
> isso com precisão não foi feita aqui por ser mudança arquitetural
> extensa — registrada como pendência para o PO/tech lead do módulo.

---

## 1. Objetivo

O Configuration Engine é o subsistema responsável por **toda** gestão de configurações
e preferências do Salutis Care OS.

Ele existe para resolver quatro problemas que aparecem em todo ERP que cresce:

1. **Espalhamento**: preferências em `localStorage`, no banco, no código e em `Context` ao mesmo tempo, sem regra clara.
2. **Conflito de herança**: quem ganha — o padrão do sistema, a configuração da empresa ou a preferência do usuário?
3. **Performance**: sem cache, cada navegação busca preferências do servidor.
4. **Acoplamento**: componentes que falam diretamente com PocketBase não podem ser testados e são difíceis de mover.

O engine resolve todos esses problemas com uma única cadeia de responsabilidade.

---

## 2. Regra Absoluta

```
É PROIBIDO qualquer módulo acessar diretamente localStorage, sessionStorage
ou PocketBase para ler ou gravar configurações e preferências.

Toda operação deve passar pelo Configuration Engine.

Esta regra vale para todos os módulos atuais e futuros:
CRM, Escalas, Financeiro, Contratos, IA, WhatsApp, etc.
```

**Por que esta regra existe?**

Sem ela, cada módulo inventa sua própria solução. Em 6 meses existem 12 soluções
paralelas incompatíveis entre si. Migrações se tornam impossíveis. Bugs de preferência
aparecem em produção sem causa clara. O Configuration Engine é a solução única.

---

## 3. Camadas da Arquitetura

```
┌─────────────────────────────────────────────────────────────────┐
│ CAMADA 1 — UI (React) │
│ │
│ Componentes (Header, Sidebar, ConfiguracoesPage, etc.) │
│ Nunca acessam localStorage nem PocketBase diretamente. │
│ Consomem APENAS via usePreferences hook. │
└───────────────────────┬─────────────────────────────────────────┘
 │ usePreferences
 ▼
┌─────────────────────────────────────────────────────────────────┐
│ CAMADA 2 — Context (React) │
│ │
│ PreferencesContext.jsx │
│ • Estado reativo das preferências resolvidas │
│ • Orquestra o fluxo de carregamento │
│ • ZERO importação de PocketBase (verificável com grep) │
│ • Não conhece localStorage — delega ao engine │
└───────────────────────┬─────────────────────────────────────────┘
 │ funções puras
 ▼
┌─────────────────────────────────────────────────────────────────┐
│ CAMADA 3 — Configuration Engine (lógica pura) │
│ │
│ src/lib/configurationEngine.js │
│ • PREFERENCE_DEFAULTS (valores padrão hardcoded) │
│ • resolveChain — herança de 5 níveis │
│ • deepMerge — merge sem sobrescrever null/undefined │
│ • setPath — setter por notação de ponto │
│ • applyThemeToDom — aplica CSS vars ao:root │
│ • getCached/setCached/clearCache — fachada sobre CacheManager │
│ • migrateFromLocalStorage — migração única dos dados legados │
│ │
│ ZERO dependências de PocketBase ou services. │
│ Testável unitariamente sem mocks externos. │
└───────────────────────┬─────────────────────────────────────────┘
 │ CacheManager
 ▼
┌─────────────────────────────────────────────────────────────────┐
│ CAMADA 4 — Cache (3 níveis) │
│ │
│ src/lib/configurationEngine/providers/ │
│ │
│ ┌──────────────────────────────────────────────┐ │
│ │ L1: MemoryCacheProvider (Map) │ TTL: 5 min │
│ │ Volátil, por sessão de browser. │ < 1ms │
│ └──────────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────────┐ │
│ │ L2: LocalCacheProvider (localStorage) │ TTL: 30min │
│ │ Persiste entre refreshes de página. │ < 5ms │
│ │ Prefixo isolado: ce_pref_ │ │
│ └──────────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────────┐ │
│ │ L3: PocketBase (fonte de verdade) │ ~200ms │
│ │ Acessado apenas via Services. │ │
│ └──────────────────────────────────────────────┘ │
│ │
│ CacheManager.js orquestra os 3 níveis. │
│ Miss em L1 → tenta L2 (promove para L1). │
│ Miss em L2 → caller busca em PocketBase via service. │
└───────────────────────┬─────────────────────────────────────────┘
 │ CRUD isolado
 ▼
┌─────────────────────────────────────────────────────────────────┐
│ CAMADA 5 — Services │
│ │
│ src/services/ │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ settingsService.js system_settings, org_settings │ │
│ │ preferencesService.js user_preferences, profile_prefs │ │
│ │ auditService.js settings_audit (fire-and-forget)│ │
│ │ featureFlagsService.js feature_flags em profile_prefs │ │
│ │ permissionsService.js wraps permissions.js (RBAC) │ │
│ └─────────────────────────────────────────────────────────┘ │
│ │
│ Cada service tem responsabilidade única. │
│ Não contém lógica de merge, defaults nem cache. │
└───────────────────────┬─────────────────────────────────────────┘
 │ pb.collection
 ▼
┌─────────────────────────────────────────────────────────────────┐
│ CAMADA 6 — PocketBase │
│ │
│ system_settings · organization_settings · user_preferences │
│ profile_preferences · settings_audit │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. Cadeia de Herança de Preferências

Quando um usuário carrega o sistema, as preferências são resolvidas nesta ordem:

```
Sistema
 │
 ▼
Empresa (Status: Planned — Fase 2, ver nota abaixo)
 │
 ▼
Perfil
 │
 ▼
Usuário
 │
 ▼
applyThemeToDom
```

Este é o fluxograma oficial da cadeia de herança — do nível mais baixo de
prioridade (Sistema) até o efeito final observável (`applyThemeToDom`
escrevendo as variáveis CSS no `:root`, chamado por `PreferencesContext`
logo após `resolveChain` resolver o objeto `theme` — ver seção 5).

```
PREFERENCE_DEFAULTS ← nível 5 (mais baixo — último recurso, hardcoded)
 ↑
 system_settings ← nível 4 (default_theme, configurações técnicas)
 ↑
 organization_settings ← nível 3 (Status: Planned — Fase 2, ver nota "Nível Empresa" abaixo)
 ↑
 profile_preferences ← nível 2 (defaults por perfil: coordenação, financeiro, comercial...)
 ↑
 user_preferences ← nível 1 (mais alto — preferência individual do usuário)
```

**Regra de prioridade:** o nível mais alto sempre vence.
Se um usuário definiu `theme.primary`, esse valor prevalece sobre qualquer padrão abaixo.
Se não definiu, sobe a cadeia até encontrar um valor. Nenhum nível intermediário
precisa de um valor "completo" — `deepMerge` é campo a campo, então um perfil pode
definir só `theme.primary` e herdar todo o resto do sistema/defaults.

**Implementação:** `resolveChain(system, org, profile, user)` em `configurationEngine.js`.

**Nível Empresa (organization_settings) — Status: Planned (Fase 2 do roadmap multiempresa), não ativo para tema:**
`resolveChain` recebe `companySettings` como parâmetro, mas a variável
`companyOverrides` é propositalmente `{}` — este nível nunca contribui para o
tema hoje, independentemente do que exista em `organization_settings`. É
extensão prevista para multiempresa/multi-tenant (franquias/filiais), não
código morto por engano — ver comentário técnico em `configurationEngine.js`
junto à declaração de `companyOverrides`. **Não confundir** com a Brand
Layer (`lib/sdp/dds/brand-layer/`), que também lê `organization_settings`
mas resolve um `CompanyTheme` só para a identidade visual de documentos
gerados (contratos, atas...) — os dois são isolados por design.

**Editor de Tema (ThemeEditor):** os três níveis com escrita hoje (Sistema,
Perfil, Usuário) compartilham um único componente de edição visual —
 — em vez de reimplementar cores,
tipografia, bordas e sombras em cada tela. Ver seção 6.1 abaixo.

**Modo claro/escuro (Fase 1.6):** o campo `theme.mode` (`'light' | 'dark'`)
participa desta MESMA cadeia de herança, como qualquer outro campo de
`PREFERENCE_DEFAULTS.theme` — não é mais um mecanismo separado. Antes da
Fase 1.6, o modo claro/escuro era gerido pela biblioteca `next-themes`
(Context/`localStorage` próprios, fora da Engine, sem herança
Sistema/Perfil/Usuário). Ver seção 16.

---

## 5. Fluxo de Leitura (do carregamento ao render)

```
Browser abre o sistema
 │
 ▼
PreferencesProvider monta
 │
 ├─ getCached(userId)
 │ │
 │ ├─ L1 (Memory) hit → aplica tema no DOM imediatamente ──────────┐
 │ ├─ L1 miss → L2 (localStorage) hit → promove para L1 → aplica ─┘
 │ └─ miss total → continua sem flash (usa PREFERENCE_DEFAULTS)
 │
 ├─ isMigrated?
 │ └─ não → migrateFromLocalStorage → setUserPreferences → markMigrated
 │
 ├─ Promise.all([
 │ getAllSystemSettings, ← system_settings
 │ getOrganizationSettings, ← organization_settings (slug: 'main') — lido mas
 │ ainda não contribui para o tema, ver seção 4
 │ getProfilePreferences(role), ← profile_preferences
 │ getUserPreferences(userId), ← user_preferences
 │ ])
 │
 ├─ resolveChain(system, org, profile, user)
 │ └─ deepMerge(DEFAULTS ← system ← [org, hoje {}] ← profile ← user)
 │
 ├─ setCached(userId, resolved) → salva em L1 e L2
 ├─ applyThemeToDom(theme) → CSS vars no:root
 └─ setPreferences(resolved) → React state atualizado
```

---

## 6. Fluxo de Escrita (updatePreference)

```
Usuário altera uma preferência (ex.: muda a cor primária)
 │
 ▼
updatePreference('theme.primary', '#0F766E')
 │
 ├─ setPath(prev, 'theme.primary', value) → nova cópia imutável
 ├─ setCached(userId, next) → L1 + L2 atualizados
 ├─ setPreferences(next) → React re-render imediato (otimista)
 │
 └─ background (sem bloquear UI):
 getUserPreferences(userId) → busca versão atual
 setPath(existing, path, value) → aplica mudança
 setUserPreferences(userId, updated) → persiste no PocketBase
```

**Otimismo:** a UI reflete a mudança antes da confirmação do PocketBase.
Se o PocketBase falhar, o cache ainda tem o valor correto na sessão.

---

## 6.1 Editor de Tema (ThemeEditor) — gravação nos níveis Perfil e Sistema

Até o "Fechamento da Hierarquia de Temas" (2026-07-19), `resolveChain` já
sabia mesclar tema vindo de `profile_preferences` e de `system_settings`,
mas **não existia nenhuma tela** que gravasse tema nesses dois níveis —
`setProfilePreferences` só editava `defaultPage`/`sidebar.collapsed`, e
`setSystemSetting` não tinha nenhum chamador de UI. Só o nível Usuário
(aba "Personalizar") gravava tema de fato.

A correção não duplicou os controles visuais (cores, tipografia, bordas,
sombras, densidade) em três telas — eles vivem em um único componente
controlado,, usado nos três
lugares com escrita:

```
ThemeEditor(theme, onChange, mode, livePreview)
 │
 ├─ mode="user" (ConfiguracoesPage → AbaPersonalizar)
 │ onChange(field, value) → updatePreference(`theme.${field}`, value)
 │ livePreview=true → também aplica no DOM/localStorage do navegador
 │ atual via lib/themeLivePreview.js (prévia instantânea)
 │ Grava direto, sem botão "Salvar" — igual a antes.
 │
 ├─ mode="profile" (ConfiguracoesPage → AbaConfigPerfis → Dialog por role)
 │ onChange(field, value) → rascunho local (setThemeDraft)
 │ livePreview=false → NUNCA aplica no navegador do admin editando
 │ "Salvar" → setProfilePreferences(role, {...current, theme: draft })
 │
 └─ mode="system" (ConfiguracoesPage → AbaConfigSistema)
 onChange(field, value) → rascunho local (setSystemTheme)
 livePreview=false
 "Salvar" → setSystemSetting('default_theme', draft)
```

**Por que `livePreview` é `false` em `profile`/`system`:** aplicar o tema
ao vivo no DOM usa `document.documentElement`/`localStorage` do navegador de
quem está editando — correto quando a pessoa está editando o PRÓPRIO tema,
errado quando está editando o tema de outro perfil ou do sistema (mudaria
visualmente a tela do admin, não de quem o tema afeta). Por isso o preview
nesses dois modos fica só nos próprios controles do ThemeEditor (swatches,
blocos de "Prévia"), nunca em `lib/themeLivePreview.js`.

**Nível Perfil e o campo JSON:** `profile_preferences.preferences` é
substituído por inteiro a cada `setProfilePreferences` (não é mesclado
pelo PocketBase). Por isso "Restaurar padrão" de um perfil (que já existia,
zera `defaultPage`/`sidebar`/`menu`/`modules`) também remove qualquer tema
salvo — o perfil volta a herdar do sistema/defaults, que é o comportamento
correto de "restaurar" para esse nível.

### 6.1.1 Responsabilidade

`ThemeEditor` é o único componente autorizado a renderizar controles de
edição visual de tema (cores, tipografia, bordas, sombras, densidade,
estilo de sidebar) em todo o Salutis Care OS. Ele **não decide onde
persistir** — isso é responsabilidade exclusiva do componente pai, via
`onChange`. Qualquer novo nível de configuração de tema que vier a existir
no futuro (ex.: o nível Empresa, Status: Planned — Fase 2) **deve consumir
este mesmo componente**, nunca reimplementar os controles — ver nota de
proteção arquitetural no cabeçalho de `ThemeEditor.jsx`.

### 6.1.2 Props

| Prop | Tipo | Obrigatório | Default | Descrição |
|---|---|---|---|---|
| `theme` | `object` (15 campos — mesmo shape de `PREFERENCE_DEFAULTS.theme`, inclui `mode` desde a Fase 1.6) | Não | `PREFERENCE_DEFAULTS.theme` | Tema atualmente exibido/editado. Componente 100% controlado — não guarda o tema em si, só buffers de digitação de hex. |
| `onChange` | `(field: string, value: string) => void` | Recomendado (sem ele o componente só exibe, não notifica) | — | Chamado a cada alteração de campo. O CALLER decide o destino: `updatePreference` (Usuário), rascunho local + `setProfilePreferences` (Perfil), ou rascunho local + `setSystemSetting` (Sistema). |
| `mode` | `'user' \| 'profile' \| 'system'` | Não | `'user'` | Define o texto do banner (`MODE_COPY`) e o default de `livePreview`. |
| `livePreview` | `boolean` | Não | `mode === 'user'` | Se `true`, aplica a mudança IMEDIATAMENTE no DOM/localStorage do navegador atual via `lib/themeLivePreview.js`. **Nunca deve ser `true` em `mode="profile"`/`"system"`** (ver 6.1.3). |
| `disabled` | `boolean` | Não | `false` | Desabilita o `<fieldset>` inteiro (ex.: durante o `await` do "Salvar" em Perfil/Sistema). |
| `showResetButton` | `boolean` | Não | `true` | Mostra/esconde o botão "Restaurar padrão do sistema". A `AbaPersonalizar` (mode="user") o esconde (`showResetButton={false}`) porque já tem seu próprio "Resetar tudo" com escopo maior (tema + menu). |

### 6.1.3 livePreview — regra crítica

Aplicar o tema ao vivo no DOM usa `document.documentElement`/`localStorage`
do navegador de **quem está com o editor aberto** — correto quando essa
pessoa está editando o PRÓPRIO tema (`mode="user"`), incorreto quando está
editando o tema de outro perfil ou do sistema (mudaria visualmente a tela
de quem edita, não de quem o tema afeta). Por isso `livePreview` só é
`true` por padrão em `mode="user"`, e o preview em `mode="profile"`/
`"system"` fica restrito aos próprios controles do `ThemeEditor` (swatches
ativos, blocos de "Prévia" internos) — nunca em `lib/themeLivePreview.js`.
Coberto por teste automatizado — ver 6.1.5.

### 6.1.4 Integração com a Configuration Engine

`ThemeEditor` não importa `resolveChain`/`deepMerge`/serviços do PocketBase
— ele só conhece `PREFERENCE_DEFAULTS.theme` (para o fallback de exibição
e o "Restaurar padrão"). A integração com a cadeia de herança acontece
inteiramente nos componentes pai, em `ConfiguracoesPage.jsx`:

- **Leitura:** cada aba lê o nível correspondente já resolvido/carregado
 (`preferences.theme` do `usePreferences` para Usuário; `getAllSystemSettings`
 para Sistema; `getProfilePreferences(role)` por perfil) — nunca chama
 `resolveChain` diretamente.
- **Escrita:** cada modo grava no nível certo (`updatePreference`,
 `setProfilePreferences`, `setSystemSetting`) — `resolveChain` só entra
 em ação na PRÓXIMA leitura (próximo carregamento de `PreferencesContext`
 ou `refreshPreferences`), recalculando a cadeia inteira com o novo
 valor gravado.

### 6.1.5 Testes automatizados

| Arquivo | Cobre | Ambiente |
|---|---|---|
| | Cadeia de herança Sistema → Perfil → Usuário (cenários 1–7 + 2b: prevalência, remoção em cascata, merge parcial, imutabilidade de `PREFERENCE_DEFAULTS`, herança granular de `theme.mode`) | `node` (lógica pura) |
| (Fase 1.6) | Modules (reset/merge/fallback com o schema corrigido), Dashboard (`dashboard.layoutAtivoId` — persistência e herança), Feature Flags (trava a decisão de remoção: `feature_flags` nunca sobrevive à resolução) | `node` (lógica pura) |
| | Renderização por modo, callback `onChange`, buffer de hex inválido, `livePreview` ligado/desligado por modo, `disabled`, `showResetButton`, controle "Modo" claro/escuro (Fase 1.6) | `jsdom` (component testing) |

`ThemeEditor.test.jsx` é o único teste de COMPONENTE React do projeto —
requer `jsdom` + `@testing-library/react` (adicionados a `devDependencies`
na Fase 1) e roda com `// @vitest-environment jsdom` só nesse arquivo (o
resto do projeto continua em `environment: 'node'`, sem DOM). Rodar com
`npm run test` (dentro de `apps/web`) executa todos. **Nota operacional
(Fase 1.6):** neste ciclo, `npx vitest run` executou normalmente para todos
os arquivos `node` (93 testes, incluindo os novos desta fase) — mas
`jsdom` continua ausente do `node_modules` do ambiente usado nesta entrega,
então `ThemeEditor.test.jsx` permanece syntax-checked (via `esbuild`) mas
NÃO executado; rodar `npm install` localmente/CI antes de confiar no
resultado desse arquivo especificamente.

---

## 7. Fluxo de Cache

```
getCached(userId)
 │
 ├─ L1: MemoryCacheProvider.get('user_userId')
 │ TTL: 5 minutos. Rápido como uma Map lookup.
 │ Hit → retorna imediatamente.
 │
 └─ L1 miss:
 L2: LocalCacheProvider.get('ce_pref_user_userId')
 TTL: 30 minutos. Persiste entre refreshes.
 Hit → MemoryCacheProvider.set (warm-up L1) → retorna.
 Miss → retorna null → caller busca no PocketBase.

setCached(userId, prefs)
 Escreve simultaneamente em L1 (5min) e L2 (30min).

clearCache(userId)
 Remove de L1 e L2. Forçar re-fetch do PocketBase.
```

---

## 8. Como Registrar um Novo Módulo com Preferências

Quando um módulo novo precisar de preferências do usuário (ex.: `agenda`), siga estes passos:

### Passo 1 — Adicionar defaults em `configurationEngine.js`

```js
// Em PREFERENCE_DEFAULTS.modules:
agenda: {
 view: 'month', // day | week | month
 columns: null,
 pageSize: 20,
},
```

### Passo 2 — Usar `updatePreference` no componente

```jsx
// No componente React:
const { preferences, updatePreference } = usePreferences;

// Leitura:
const view = preferences.modules?.agenda?.view ?? 'month';

// Escrita:
await updatePreference('modules.agenda.view', 'week');
```

### Passo 3 — Não é necessário mais nada

O engine já persiste em `user_preferences` e atualiza o cache automaticamente.
Sem localStorage. Sem fetch manual. Sem Context novo.

---

## 9. Feature Flags — REMOVIDO (Fase 1.6, decisão arquitetural definitiva)

> **Não existe mais um mecanismo de "feature flags" no Salutis Care OS.**
> `services/featureFlagsService.js` foi removido na Fase 1.6 (Platform
> Consolidation, 2026-07-19) por auditoria ter confirmado **zero
> consumidores em produção** — o serviço era completamente construído
> (defaults ricos por role, `getFlagsForRole`/`hasAccess`/`isReadonly`/
> `setFlagsForRole`, persistência em `profile_preferences.feature_flags`),
> mas nenhuma tela, hook ou rota jamais o importou. Ver
> `CONFIGURATION_ENGINE_AUDIT_2026-07-19.md`.

**Decisão: remover, não integrar.** Integrar exigiria construir UI/rotas
novas para consumir os flags — fora do escopo de uma consolidação de
plataforma ("não criar novas funcionalidades"). Se uma necessidade real de
feature flags surgir no futuro, trate como um item de roadmap novo (ver
Fase 6), reavaliando desde o zero se o formato rico do serviço removido
ainda faz sentido — não basta "reativar" o arquivo antigo sem revisão.

**"Este módulo aparece no menu para este perfil?" continua sendo decidido
por RBAC estático**, não por uma preferência da Engine:

```js
// lib/menuConfig.js / lib/roles.js — hardcoded por design, mesmo padrão
// de permissionsService.js (ver seção 10). Não é responsabilidade da
// Configuration Engine — RBAC nunca deve virar uma preferência editável.
import { podeAcessar } from '@/lib/roles';
if (!podeAcessar(role, '/agenda')) return <Navigate to="/dashboard" />;
```

**O campo `profile_preferences.feature_flags` (migration 065) continua
existindo fisicamente na coleção PocketBase** — removê-lo exigiria uma
migration tocando uma coleção usada por outras partes do sistema, fora do
escopo mínimo desta fase. Ele está e permanece **inerte**: nenhum código do
frontend o lê ou grava, e `resolveChain` já o descartava antes mesmo
desta fase (`_stripMeta` sempre removeu `feature_flags` do objeto
resolvido — ver seção 14.2). Testado e travado em
`configurationEngine.platform.test.js`.

---

## 10. Como Adicionar uma Nova Permissão (RBAC)

Permissões controlam o que o usuário pode fazer dentro de um módulo.

### Passo 1 — Adicionar o módulo em `lib/permissions.js`

```js
// Em MODULES:
export const MODULES = Object.freeze({
 //... módulos existentes...
 AGENDA: 'agenda',
});

// Na matriz PERMISSIONS, para cada role:
admin: {
 [MODULES.AGENDA]: FULL,
},
coordenacao: {
 [MODULES.AGENDA]: WRITE,
},
financeiro: {
 [MODULES.AGENDA]: NONE,
},
//...
```

### Passo 2 — Usar no componente via permissionsService

```js
import { can, MODULES, ACTIONS } from '@/services/permissionsService';

// Em um hook:
const podeCriar = await can(role, MODULES.AGENDA, ACTIONS.CREATE);
```

---

## 11. Como Adicionar uma Setting de Sistema

Settings de sistema são configurações técnicas que se aplicam a todos os usuários
(ex.: tema padrão, limite de sessão, modo de manutenção).

```js
import { getSystemSetting, setSystemSetting } from '@/services/settingsService';

// Leitura:
const tema = await getSystemSetting('default_theme');

// Escrita (apenas admins — enforçado pelas API rules do PocketBase):
await setSystemSetting('default_theme', { primary: '175 78% 26%' });
```

A setting `default_theme` entra automaticamente na cadeia de herança via `resolveChain`.

`default_theme` especificamente já tem UI própria — aba "Sistema" em
Configurações, seção "Tema Padrão do Sistema" (ver seção 6.1). Para
qualquer OUTRA setting de sistema sem tela dedicada, os exemplos acima
(`getSystemSetting`/`setSystemSetting` direto) continuam sendo o caminho.

---

## 12. Coleções PocketBase

| Coleção | Migration | Propósito |
|---------|-----------|-----------|
| `system_settings` | 001 | Configurações técnicas globais (chave/valor) |
| `profile_preferences` | 062 | Preferências por role. Campo `feature_flags` existe (migration 065) mas está **inerte** desde a Fase 1.6 — ver seção 9 |
| `settings_audit` | 063+065 | Log imutável de todas as alterações |
| `user_preferences` | 064+065 | Preferências individuais por usuário — campos `theme`, `sidebar`, `menu`, `modules`, `dashboard`, `notifications` |
| `organization_settings` | 065 | Dados da organização (slug: 'main' hoje, multiempresa no futuro) |

---

## 13. Convenções e Restrições

### Proibido

```
❌ import pb from '@/lib/pocketbaseClient' dentro de Context ou componentes
❌ localStorage.getItem/setItem para preferências fora do configurationEngine
❌ users.preferences (campo JSON no registro do usuário) — deprecated desde migration 064
❌ Boolean simples em feature_flags — usar sempre { enabled, beta, readonly, experimental }
❌ Criar novo Context para preferências de módulo — usar updatePreference('modules.x.y', v)
```

### Obrigatório

```
✅ Todo componente usa usePreferences para ler configurações
✅ Toda gravação usa updatePreference(path, value)
✅ Todo novo módulo registra seus defaults em PREFERENCE_DEFAULTS.modules
✅ Toda ação admin de configuração chama logAudit (fire-and-forget)
✅ Toda nova feature flag usa formato rico { enabled, beta, readonly, experimental }
```

---

## 14. Verificação de Conformidade

Para verificar que nenhum módulo está acessando PocketBase diretamente para configurações:

```bash
# Nenhum resultado deve aparecer em contexts/ e components/:
grep -r "import pb" src/contexts/ src/components/ --include="*.jsx" --include="*.js"

# Nenhum resultado fora do configurationEngine/ e providers/:
grep -r "localStorage.getItem\|localStorage.setItem" src/ \
 --include="*.jsx" --include="*.js" \
 --exclude-dir=configurationEngine

# Deve aparecer APENAS em configurationEngine.js e providers/:
grep -r "ce_pref_\|dc_pref_migrated" src/ --include="*.js"
```

## 14.1 Auditoria — Hardening Fase 1 (2026-07-19)

Auditoria executada como parte do encerramento da Fase 1. Resultado:

- **Nenhum componente duplicado:** `grep` por `COLOR_PALETTE`/`HEADER_PRESETS`/
 `BG_PRESETS`/`RADIUS_OPTIONS` no projeto só retorna `ThemeEditor.jsx` — nenhuma
 outra tela reimplementa os controles de tema.
- **Nenhum controle de tema fora do ThemeEditor:** `THEME_FIELD_APPLIERS`/
 `hexToHslString`/`applyFullTheme`/`loadSavedAppearance` só são importados por
 `ThemeEditor.jsx` (consumidor), `lib/themeLivePreview.js` (definição) e
 `ConfiguracoesPage.jsx` (só o bootstrap FOUC — chamada única no boot do
 módulo, documentada, não é um controle de UI).
- **Nenhuma chamada órfã a `updatePreference`/`setProfilePreferences`/
 `setSystemSetting`:** todas as chamadas encontradas têm caller conhecido e
 esperado —`ConfiguracoesPage.jsx` (Usuário/Perfil/Sistema, incluindo tema),
 mais usos legítimos e não relacionados a tema em `CuidadorasTable.jsx`,
 `Sidebar.jsx` e `useDataTableController.js` (colunas de tabela, grupos de
 sidebar — o próprio propósito do Configuration Engine ser genérico). A
 única ocorrência de `updatePreference(` dentro de `ThemeEditor.jsx` está no
 comentário de exemplo do cabeçalho, não em código — o componente nunca
 grava diretamente, sempre via `onChange`.
- **Nenhuma escrita direta de tema fora do fluxo oficial:** toda gravação de
 `theme` passa por `updatePreference`/`setProfilePreferences`/`setSystemSetting`
 (services), nunca por `pb.collection(...).update` direto em componente.

**Achado fora do escopo desta entrega (não corrigido — ver "NÃO ALTERAR"):**
ao rodar a suíte já existente (`configurationEngine.test.js` +
`configurationEngine.migration.test.js`, 68 testes, preexistentes a este
hardening) como baseline antes de adicionar os novos testes, 2 testes já
falhavam antes de qualquer mudança desta entrega:
1. `deepMerge > não propaga null — mantém valor do base` — o comentário de
 `deepMerge` documenta que `null` não deveria sobrescrever, mas o código
 só protege contra `undefined`; um valor explicitamente `null` em um
 source ainda sobrescreve o base.
2. `campos meta são sempre removidos da resolução` — `_stripMeta` (dentro
 de `configurationEngine.js`) remove `id/user_id/version/schema_version/
 created/updated/role/label/feature_flags/defaultPage`, mas **não remove
 `migrated_from`** — esse campo (presente no retorno real de
 `getUserPreferences`) vaza para o objeto resolvido.

Ambos vivem dentro de `deepMerge`/`resolveChain`, explicitamente
protegidos pela regra "NÃO ALTERAR" desta entrega — não foram tocados.
Registrados aqui para rastreabilidade; recomenda-se abrir um item de
correção separado, fora do escopo de "hardening sem mudança de
comportamento".

---

## 14.2 Auditoria — Platform Consolidation Fase 1.6 (2026-07-19)

Fase de IMPLEMENTAÇÃO (não auditoria) que executou as ações que a Fase 1.5
apenas documentou. Ver seção 16 para o mapa definitivo da plataforma
resultante. Resumo da verificação de conformidade após as mudanças:

- **Um único mecanismo de tema/modo:** `grep -rn "next-themes"` em `src/`
 não retorna nenhum `import` (só comentários explicativos históricos).
 `theme.mode` é o único lugar onde claro/escuro é decidido, resolvido pela
 mesma `resolveChain` que todo o resto do tema.
- **Um único mecanismo de feature flags — nenhum:** `featureFlagsService.js`
 removido; `grep -rn "featureFlagsService"` em `src/` só retorna comentários
 explicativos em `permissionsService.js`/`preferencesService.js`, sem
 nenhum `import`.
- **Schema de `modules` consistente:** as 12 chaves de
 `PREFERENCE_DEFAULTS.modules` batem 1:1 com o `module` passado a
 `useDataTableController` em produção (`grep -rn "module: '" src/pages
 src/components`) — nenhuma chave declarada sem uso, nenhum uso sem chave
 declarada. `profissionais`/`financeiro`/`escala` removidos (confirmados
 sem leitor/escritor); `documentos_gerados`/`modelos`/`plano_assistencial`/
 `despesas`/`adiantamentos`/`recebimentos` adicionados.
- **Dashboard persistente:** `DashboardPage.jsx` não tem mais `useState`
 para `layoutAtivoId` — lê/grava via `usePreferences`/`updatePreference`,
 mesmo padrão de qualquer outro domínio da Engine.
- **Código morto removido:** `components/ui/sidebar.jsx` (cookie
 `sidebar_state`, zero importadores) e `services/featureFlagsService.js`
 (zero importadores) — confirmados via `grep -rln` antes da remoção.
- **`resolveChain`/`deepMerge`/`applyThemeToDom` preservados:** as
 duas primeiras não foram tocadas nesta fase (só uma extensão aditiva em
 `PREFERENCE_DEFAULTS` — nenhuma alteração de lógica). `applyThemeToDom`
 ganhou um bloco aditivo para `theme.mode` (toggle de classe `.dark`/
 `.light`, mesmo mecanismo que `next-themes` já usava) — extensão, não
 reescrita; todo o comportamento existente (cores, fontes, densidade)
 permanece byte-a-byte igual.
- **APIs públicas inalteradas:** `resolveChain`, `updatePreference`,
 `setProfilePreferences`, `setSystemSetting`, `ThemeEditor` continuam
 sendo exatamente as únicas APIs de uso permitido em componentes/páginas —
 ver seção 16.2.
- **Suíte de testes:** `npx vitest run` nos 4 arquivos de teste pura-lógica
 do Configuration Engine (`configurationEngine.test.js`,
 `.migration.test.js`, `.inheritance.test.js`, `.platform.test.js`, novo
 nesta fase) — 91 passando, 2 falhando. As 2 falhas são as MESMAS já
 registradas na seção 14.1 (`deepMerge` não propaga `null`; `_stripMeta`
 não remove `migrated_from`), pré-existentes à Fase 1.6, dentro da regra
 "NÃO ALTERAR `resolveChain`/`deepMerge`" — não foram tocadas.
 `ThemeEditor.test.jsx` permanece syntax-checked apenas (ambiente sem
 `jsdom` — ver seção 6.1.5).

---

## 15. Roadmap Arquitetural

### Concluído
- [x] **Fechamento da Hierarquia de Temas (2026-07-19)** — UI de gravação de
 tema para os níveis Perfil (`AbaConfigPerfis`) e Sistema
 (`AbaConfigSistema`), reaproveitando um único `ThemeEditor` (ver seção
 6.1). Antes só o nível Usuário tinha tela. `resolveChain`/`deepMerge`
 não foram alterados — o motor já suportava os 4 níveis.
- [x] **Hardening da Configuration Engine — Fase 1 (2026-07-19)** — suíte de
 testes automatizados da cadeia de herança (`configurationEngine.inheritance.test.js`,
 8 cenários) e do `ThemeEditor` (`ThemeEditor.test.jsx`, component
 testing); seção 6.1 expandida com props/modos/testes; fluxograma
 oficial da cadeia atualizado (seção 4, agora terminando em
 `applyThemeToDom`); comentário de proteção arquitetural em
 `ThemeEditor.jsx`. Nenhuma mudança de comportamento — ver seção 14.1.
- [x] **Platform Stabilization — Fase 1.5 (2026-07-19)** — auditoria completa
 de configuração fora da Engine em todo o frontend, `CONFIGURATION_ENGINE_CONTRACT.md`
 (contrato formal: responsabilidades, APIs públicas/internas, regras
 proibidas), `CONFIGURATION_ENGINE_DEVELOPER_GUIDE.md` (guia prático) e
 este roadmap por fases. Auditoria pura — nenhum código de produção
 alterado. Ver `CONFIGURATION_ENGINE_AUDIT_2026-07-19.md` para o
 inventário completo, a matriz de responsabilidade e os achados de
 duplicidade.

### Fase 1.6 — Concluída (2026-07-19) — itens da Fase 1.5 implementados
- [x] **Migrar modo claro/escuro para dentro da Engine** — `next-themes`
 removido; `theme.mode` agora é um campo normal de
 `PREFERENCE_DEFAULTS.theme`, resolvido pela mesma `resolveChain` de
 todo o resto do tema. Ver seção 4 e 16.
- [x] **Decisão arquitetural sobre `featureFlagsService.js`** — REMOVIDO
 (não integrado) por zero consumidores em produção. Ver seção 9.
- [x] **Corrigir schema drift em `PREFERENCE_DEFAULTS.modules`** —
 `financeiro`/`profissionais`/`escala` removidos (sem leitor/escritor
 real); `documentos_gerados`/`modelos`/`plano_assistencial`/`despesas`/
 `adiantamentos`/`recebimentos` adicionados (usados em runtime, não
 constavam no schema). `columns`/`pageSize` mantidos no shape por
 módulo — `columns` é lido/gravado de fato para `cuidadoras`
 (`CuidadorasTable.jsx`); os demais o herdam do schema para consistência
 futura, sem quebrar `deepMerge`.
- [x] **Persistir `dashboard.layoutAtivoId`** — `DashboardPage.jsx` não usa
 mais `useState` local; lê/grava via `usePreferences`/`updatePreference`.
 Novo domínio `PREFERENCE_DEFAULTS.dashboard` registrado.
- [x] **Remover código morto** — `components/ui/sidebar.jsx` e
 `services/featureFlagsService.js` removidos (zero importadores
 confirmados antes da remoção).

**Itens da Fase 1.5 que permanecem pendentes (fora do escopo mínimo da
Fase 1.6 — não eram parte das 8 etapas solicitadas):**
- [ ] **Concluir migração de `menuConfig.js`** — `dc_menu_order` via
 `localStorage`, já marcado `@deprecated` no próprio código; caminho
 novo (`updatePreference('menu.order',...)`) já existe e funciona em
 paralelo — falta remover o legado.
- [ ] Campo `notifications` para configuração de alertas por usuário (campo
 já existe no schema de `preferencesService.js`, ainda não populado por
 nenhuma tela)

**Decisão explícita de produto (2026-07-19):** a evolução da Configuration
Engine encerra na Fase 1.6. Os dois itens acima ficam registrados para
quando/se houver necessidade real, mas não são prioridade — o próximo
investimento de engenharia do Salutis Care OS vai para a estabilização do
CRM/Fluxo Comercial.

### Fase 2 — Empresa (`companyOverrides`)
- [ ] **Status: Planned** — Ativar o Nível Empresa (`companyOverrides` em
 `configurationEngine.js`, hoje `{}` de propósito) — popular a partir de
 `organization_settings` quando o sistema suportar múltiplos slugs
 (franquias/filiais). Não exige tocar em `resolveChain`/`deepMerge`/
 `applyThemeToDom` — ver nota técnica junto à declaração de
 `companyOverrides` e seção 4 acima.
- [ ] Suporte a múltiplos slugs em `organization_settings` (franquias, filiais)
- [ ] RBAC dinâmico: migrar `permissionsService` para buscar matrix do PocketBase
 (hoje hardcoded por design — ver Contrato § 2 — reavaliar só quando
 houver necessidade real de customização por empresa)

*Trilhas paralelas, não sequenciais a esta fase — parte da visão de "IA
Operacional Futura" já descrita na documentação de produto do Salutis Care
OS (coordenadora virtual, WhatsApp/Evolution API, n8n):*
- [ ] Preferências do agente IA em `user_preferences.ai_prefs`
- [ ] Sincronização via WhatsApp/Evolution API usando `session_id` de `settings_audit`

### Fase 3 — Multitenant
- [ ] Isolamento completo de dados por tenant (queries, auditoria, billing) —
 evolução de "múltiplos slugs" (Fase 2) para tenants de fato isolados
- [ ] Onboarding self-service de nova empresa/tenant
- [ ] Nível Empresa (Fase 2) passa a ser resolvido por tenant, não por slug único

### Fase 4 — Remote Configuration
- [ ] `ConfigurationRegistry` — registro declarativo de módulos com seus defaults
- [ ] `SchemaRegistry` — controle de versão do schema de preferências (teria
 evitado o achado de *schema drift* da Fase 1.5)
- [ ] `Configuration Events` (`ConfigurationChanged`) — desacoplamento entre
 módulos, base técnica para push de configuração sem reload
- [ ] `Observers` — módulos escutam eventos em vez de polling
- [ ] Alterar `system_settings` sem deploy, propagando em tempo real
 (WebSocket/SSE) para sessões já abertas

### Fase 5 — A/B Testing
- [ ] Variantes de configuração por coorte de usuários (depende de
 `ConfigurationRegistry`/`Configuration Events` da Fase 4)
- [ ] Métricas de exposição/conversão vinculadas a `settings_audit`

### Fase 6 — Feature Rollout
- [ ] Admin UI para gerenciar feature flags por perfil sem tocar no banco —
 a Fase 1.6 decidiu REMOVER `featureFlagsService.js` (zero consumidores),
 não integrá-lo; qualquer feature flag futura parte do zero (novo desenho,
 não reativação do serviço removido — ver seção 9)
- [ ] Rollout gradual de features por %, por perfil, por empresa (depende de
 Multitenant — Fase 3 — e A/B Testing — Fase 5 — para segmentação)
- [ ] Kill-switch remoto por feature

---

## 16. Fase 1.6 — Mapa Definitivo da Plataforma (Platform Consolidation, 2026-07-19)

Esta seção é o estado FINAL da Configuration Engine como plataforma única
de configuração — encerramento da evolução ativa desta engine (ver decisão
de produto registrada na seção 15, Fase 1.6). Consolida em um só lugar o
que antes estava espalhado entre a auditoria (`CONFIGURATION_ENGINE_AUDIT_2026-07-19.md`)
e o Contrato (`CONFIGURATION_ENGINE_CONTRACT.md`).

### 16.1 Fluxo final (único, sem mecanismos paralelos)

```
Componente React / Hook
 │
 ▼
 usePreferences ← ÚNICO ponto de leitura em componentes
 │
 ▼
 PreferencesContext.jsx ← orquestração (cache, fila de escrita, migração)
 │
 ▼
 configurationEngine.js ← resolveChain, deepMerge, applyThemeToDom
 │ (theme.mode incluído — não é mais next-themes)
 ▼
 CacheManager (Memory L1 → Local L2)
 │
 ▼
 Services (settingsService, preferencesService)
 │
 ▼
 PocketBase ← fonte de verdade (L3)
```

Domínios de `PREFERENCE_DEFAULTS` (schema oficial e definitivo desta fase):
`theme` (15 campos, incluindo `mode`), `sidebar`, `menu`, `modules` (12
chaves, batendo 1:1 com produção), `dashboard` (`layoutAtivoId`).
`notifications` existe no schema de persistência (`preferencesService.js`)
mas ainda não tem default nem consumidor — não é um domínio ativo.

### 16.2 APIs públicas (finais desta fase — uso permitido em componentes/páginas)

| API | Camada | Uso |
|---|---|---|
| `usePreferences` → `{ preferences, loading, updatePreference, refreshPreferences, defaults }` | `PreferencesContext.jsx` | Ler qualquer preferência resolvida; gravar no nível Usuário |
| `updatePreference(path, value)` | `PreferencesContext.jsx` | Gravar UMA preferência do usuário atual (`'theme.mode'`, `'dashboard.layoutAtivoId'`, `'modules.leads.tabela'`, etc.) |
| `<ThemeEditor mode="user\|profile\|system" theme={...} onChange={...} livePreview disabled showResetButton />` | `components/ThemeEditor.jsx` | Único componente de edição visual de tema — agora inclui o controle "Modo" (claro/escuro) |
| `getAllSystemSettings`, `setSystemSetting(key, value)` | `services/settingsService.js` | Ler/gravar `system_settings` — uso restrito a telas administrativas |
| `getProfilePreferences(role)`, `setProfilePreferences(role, preferences)` | `services/preferencesService.js` | Ler/gravar `profile_preferences` — uso restrito a telas administrativas |
| `useDataTableController({ module,... })` | `hooks/useDataTableController.js` | Padrão único de paginação/ordenação/busca por tabela |

### 16.3 APIs internas (NÃO importar diretamente em componentes/páginas)

| API | Camada | Por quê é interna |
|---|---|---|
| `resolveChain`, `deepMerge`, `setPath` | `configurationEngine.js` | Só `PreferencesContext.jsx` chama |
| `applyThemeToDom` | `configurationEngine.js` | Efeito colateral de DOM — só `PreferencesContext.jsx` chama |
| `getCached/setCached/clearCache` | `configurationEngine.js` | Cache é implementação interna |
| `THEME_FIELD_APPLIERS`, `apply*` (incluindo `applyMode`, novo na Fase 1.6) | `lib/themeLivePreview.js` | Uso exclusivo do `ThemeEditor` em `mode="user"` |
| `_stripMeta` | `configurationEngine.js` | Privada ao módulo |

### 16.4 Tabela de responsabilidade (o que decide o quê)

| Pergunta | Quem responde | Não é responsabilidade de |
|---|---|---|
| "Qual o tema/cor/modo claro-escuro resolvido para este usuário?" | Configuration Engine (`resolveChain`, `theme.*` incl. `mode`) | — |
| "Este módulo aparece no menu para este perfil?" | RBAC estático (`lib/menuConfig.js`/`roles.js`) | Configuration Engine (não é mais feature flags — serviço removido, seção 9) |
| "O usuário pode criar/editar/excluir neste módulo?" | `permissionsService.js` (RBAC, matriz `PERMISSIONS`) | Configuration Engine |
| "Qual a ordenação/paginação/busca salva desta tabela?" | Configuration Engine (`modules.<módulo>.tabela` via `useDataTableController`) | — |
| "Qual layout do Dashboard este usuário vê?" | Configuration Engine (`dashboard.layoutAtivoId`, Fase 1.6) | Estado local de componente (removido nesta fase) |
| "Este cadastro (paciente, contrato, plantão) está correto?" | CRUD do próprio módulo (Financeiro/CRM/Escalas/Document Studio) | Configuration Engine — nunca é preferência |

### 16.5 Encerramento

A Configuration Engine é considerada **estável e completa** para o escopo
atual do Salutis Care OS a partir desta entrega. Não há débito técnico
conhecido remanescente dentro do seu próprio domínio (tema, módulos,
dashboard) — os dois testes pré-existentes com falha (seção 14.1/14.2)
vivem dentro de `deepMerge`/`resolveChain`, explicitamente fora do
escopo de alteração, e não afetam nenhum fluxo em produção observado. Novos
investimentos de engenharia devem priorizar a estabilização do CRM/Fluxo
Comercial (ver decisão de produto, seção 15) — a Engine só deve voltar a
receber mudanças estruturais se um novo domínio de configuração genuíno
surgir (não uma correção de dívida, já não há nenhuma conhecida).

---

*Documento criado: 2026-07-09*
*Última atualização: 2026-07-19 — Configuration Engine Fase 1.6, Platform Consolidation (tema unificado, feature flags removido, schema de módulos corrigido, dashboard persistente, código morto removido; ver seção 16 para o mapa definitivo e CONFIGURATION_ENGINE_CONTRACT.md/CONFIGURATION_ENGINE_DEVELOPER_GUIDE.md/CONFIGURATION_ENGINE_AUDIT_2026-07-19.md para os documentos de apoio)*
*Responsável: Architecture Squad — Salutis Care OS*
*Vigência: permanente — encerramento de evolução ativa registrado na seção 15 (Fase 1.6); manter atualizado só se um novo domínio de configuração genuíno surgir*
