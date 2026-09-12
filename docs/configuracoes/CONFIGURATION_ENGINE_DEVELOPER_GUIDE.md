# Configuration Engine — Guia para Desenvolvedores

## Salutis Care OS · Fase 1.5 (Platform Stabilization)

Guia prático de "como fazer". Para o que É/NÃO É a Engine, ver `CONFIGURATION_ENGINE_CONTRACT.md`. Para detalhes técnicos profundos, ver `CONFIGURATION_ENGINE.md`.

> **Estado atual do código.** Os
> exemplos de código abaixo usando `<ThemeEditor mode="user|profile|system"... />`
> e o teste de referência
> apontam para caminhos que não existem mais: o componente foi renomeado
> para `apps/web/src/components/theme-editor/ThemeEditorShell.jsx` (mesmo
> contrato de props) e o teste correspondente é
>.
> Hoje só o `mode="system"` tem call site ativo — os exemplos de
> `mode="user"`/`mode="profile"` não refletem mais nenhum chamador real
> (ver nota equivalente em `CONFIGURATION_ENGINE.md`/`CONFIGURATION_ENGINE_CONTRACT.md`).
> Também quanto à seção "Como adicionar um NOVO NÍVEL de herança": o
> subdomínio `smartHeader` do nível Empresa já foi ativado em código
> (`companySettings.smart_header_defaults` em `resolveChain`), então o
> passo 6 ("remover o rótulo 'Status: Planned'") já é parcialmente
> aplicável — não reescrito aqui por exigir decisão de escopo do PO sobre
> o que documentar como "ativado".

---

## Como adicionar uma nova configuração de USUÁRIO

Exemplo: adicionar `preferences.dashboard.layoutAtivoId` (achado real da auditoria 2026-07-19 — o layout do Dashboard hoje se perde a cada reload).

**Passo 1 — Registrar o default em `apps/web/src/lib/configurationEngine.js`:**
```js
export const PREFERENCE_DEFAULTS = Object.freeze({
 theme: { /*... */ },
 sidebar: { /*... */ },
 menu: { /*... */ },
 modules: { /*... */ },
 dashboard: { // ← novo domínio
 layoutAtivoId: null, // null = usa o primeiro layout disponível do perfil (comportamento atual)
 },
});
```
Isso é OBRIGATÓRIO antes de qualquer `updatePreference('dashboard.layoutAtivoId',...)` — sem o default, `resolveChain` não sabe que o campo existe para usuários que nunca o definiram.

**Passo 2 — Usar `updatePreference` no componente:**
```jsx
// pages/DashboardPage.jsx
const { preferences, updatePreference } = usePreferences;
const layoutAtivoId = preferences.dashboard.layoutAtivoId ?? layoutsDisponiveis[0]?.id;

const trocarLayout = (id) => updatePreference('dashboard.layoutAtivoId', id);
```

**Passo 3 — Não precisa de mais nada.** `resolveChain`/`deepMerge` já suportam qualquer chave nova sem alteração — eles são genéricos por design. Não é necessário migration de PocketBase (o campo `theme`/`sidebar`/`menu`/`modules`/`dashboard` já existe na coleção `user_preferences` OU, se for um domínio novo de fato, criar o campo JSON correspondente — ver "Como criar migrations" abaixo).

---

## Como criar um novo DOMÍNIO (grupo de configurações, ex.: `dashboard`, `notifications`)

Um domínio é uma chave de topo-nível em `PREFERENCE_DEFAULTS` (`theme`, `sidebar`, `menu`, `modules`, e futuramente `dashboard`, `notifications`). Antes de criar um novo:

1. Pergunte: essa configuração varia por USUÁRIO, PERFIL ou SISTEMA? Se a resposta for "não, é igual para todo mundo e não devia mudar em runtime" → **não é domínio da Engine**, é `system_settings` fixo ou uma constante de código.
2. Se a coleção PocketBase (`user_preferences`, `profile_preferences`) ainda não tem um campo para esse domínio, crie uma migration (ver seção própria abaixo) adicionando o campo JSON.
3. Registre o shape completo em `PREFERENCE_DEFAULTS.<dominio>` — isso é o schema oficial. `preferencesService.js` (`getUserPreferences`/`setUserPreferences`) precisa listar o novo campo explicitamente nos objetos que monta (ver `theme`/`sidebar`/`menu`/`modules` como exemplo — são campos nomeados, não um spread genérico).
4. Escreva testes em `configurationEngine.inheritance.test.js` (ou um arquivo próprio, se o domínio for grande) cobrindo pelo menos: default aplicado quando nada foi definido, sobrescrita por usuário, e (se o domínio participar de herança Sistema/Perfil) os mesmos 5 cenários da suíte de tema.

**Erro comum a evitar:** criar um novo React Context para o domínio (ex.: `DashboardConfigContext`). Isso é proibido pelo contrato (seção 7) — o domínio vive dentro de `preferences` (via `usePreferences`), nunca em um Context paralelo.

---

## Como usar o `ThemeEditor`

Ver `CONFIGURATION_ENGINE.md` § 6.1 para a referência completa de props. Resumo de uso:

```jsx
// Nível Usuário — grava direto, com prévia ao vivo
<ThemeEditor
 mode="user"
 theme={preferences.theme}
 onChange={(field, value) => updatePreference(`theme.${field}`, value)}
 livePreview
 showResetButton={false}
/>

// Nível Perfil — rascunho local + botão "Salvar" externo, sem prévia ao vivo
<ThemeEditor
 mode="profile"
 theme={themeDraft}
 onChange={(field, value) => setThemeDraft(prev => ({...prev, [field]: value }))}
 disabled={themeSaving}
/>
<button onClick={ => setProfilePreferences(role, {...current, theme: themeDraft })}>Salvar</button>

// Nível Sistema — mesmo padrão do Perfil
<ThemeEditor mode="system" theme={systemTheme} onChange={handleSystemThemeField} disabled={systemThemeSaving} />
<button onClick={ => setSystemSetting('default_theme', systemTheme)}>Salvar</button>
```

**Nunca** copie os controles internos do `ThemeEditor` (paleta de cores, seletor de fonte, etc.) para uma tela nova — se um caso de uso não se encaixa nos três `mode`s existentes, converse com o time antes de estender o componente, não duplique.

---

## Como adicionar um NOVO NÍVEL de herança (ex.: ativar o nível Empresa)

Isso é trabalho de Fase 2, mas o caminho já está desenhado para não exigir refatoração:

1. `resolveChain(systemSettings, companySettings, profilePrefs, userPrefs)` já recebe `companySettings` como parâmetro — hoje ignorado (`companyOverrides = {}` sempre).
2. Popular `companyOverrides` a partir de `companySettings.theme` (mesmo formato de `PREFERENCE_DEFAULTS.theme`), mantendo a posição atual no `deepMerge` (entre `systemTheme` e `profileClean`).
3. **Não** alterar a assinatura de `resolveChain` nem a ordem dos parâmetros existentes — isso já está certo.
4. Se o novo nível precisar de UI de escrita, reusar `<ThemeEditor mode="company"... />` (adicionar `MODE_COPY.company` e uma entrada em `permissionsService`/rota administrativa) — nunca criar um editor paralelo.
5. Atualizar `configurationEngine.inheritance.test.js` com os cenários equivalentes (Empresa prevalece sobre Sistema, Perfil prevalece sobre Empresa, remoção em cascata).
6. Atualizar o fluxograma oficial em `CONFIGURATION_ENGINE.md` § 4 e o Contrato (§ 3, § 8) — remover o rótulo "Status: Planned" e marcar como ativo.

---

## Como criar migrations relacionadas à Configuration Engine

- Migrations vivem em `apps/pocketbase/pb_migrations/`, nomeadas `<timestamp>_<numero>_<descricao>.js`.
- Para um novo domínio de preferências: **não** é necessário alterar o schema da coleção `user_preferences`/`profile_preferences` se ela já é um campo JSON genérico o suficiente — confirme no schema atual antes de criar uma migration nova.
- Para seed de dados (ex.: um novo `system_settings.default_theme` ou uma nova linha em `profile_preferences` para um role novo), siga o padrão de `1782800003_062_add_system_preferences.js` (já existente) como referência de estilo.
- Nunca insira, numa migration, um valor de default que não esteja também espelhado em `PREFERENCE_DEFAULTS` — a migration semeia o banco, o `PREFERENCE_DEFAULTS` é o fallback de código; os dois devem concordar (é exatamente o tipo de checagem que faltou no achado de *schema drift* de `modules.financeiro`/`profissionais`, ver auditoria).

---

## Como evitar duplicação (checklist antes de abrir um PR)

- [ ] Este valor já existe em `PREFERENCE_DEFAULTS` sob outro nome? (Busque antes de criar.)
- [ ] Estou prestes a usar `localStorage`/`sessionStorage`/`document.cookie` para algo que um usuário "prefere"? Se sim, **pare** — use `updatePreference` (ver exceções permitidas na seção 7 do Contrato).
- [ ] Estou prestes a criar um novo React Context para guardar uma preferência? **Pare** — use o domínio dentro de `PREFERENCE_DEFAULTS` + `usePreferences`.
- [ ] Estou prestes a adicionar um controle de cor/fonte/borda fora do `ThemeEditor`? **Pare** — estenda o `ThemeEditor` com um novo campo, não duplique os controles.
- [ ] Estou decidindo "o que este perfil pode ver/fazer"? Isso é RBAC (`permissionsService.js`), não uma preferência — não crie uma flag na Engine para isso.
- [ ] Se estou adicionando uma chave em `PREFERENCE_DEFAULTS.modules`, confirmei que o nome bate exatamente com o `module` passado para `useDataTableController` na tela real? (Ver achado de *schema drift* na auditoria — é o erro mais fácil de repetir.)

---

*Guia vivo — atualizar sempre que a Configuration Engine ganhar um novo padrão de uso ou nível de herança.*
