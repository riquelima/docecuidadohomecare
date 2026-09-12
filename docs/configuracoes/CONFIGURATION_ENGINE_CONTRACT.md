# Configuration Engine — Contrato Arquitetural

## Salutis Care OS · Fase 1.5 (Platform Stabilization)

| Campo | Valor |
|---|---|
| **Status** | ✅ Vigente — atualizado na Fase 1.6 (Platform Consolidation). Evolução ativa da Engine encerrada; ver `CONFIGURATION_ENGINE.md` § 15/16 |
| **Data** | 2026-07-19 (Fase 1.5) · revisado 2026-07-19 (Fase 1.6) |
| **Escopo** | Todo o frontend (`apps/web/src/`) do Salutis Care OS |
| **Autoridade** | Este documento é a fonte única de verdade sobre o que É e o que NÃO É a Configuration Engine. Em caso de conflito com comentários de código, PRs antigos ou hábito, **este contrato vence** — corrija o código, não o contrato, salvo aprovação explícita de mudança aqui |
| **Documentos relacionados** | `CONFIGURATION_ENGINE.md` (documentação técnica detalhada — § 16 tem o mapa definitivo pós-Fase 1.6), `CONFIGURATION_ENGINE_DEVELOPER_GUIDE.md` (como fazer), `CONFIGURATION_ENGINE_AUDIT_2026-07-19.md` (auditoria que originou este contrato — snapshot histórico da Fase 1.5, achados já corrigidos na Fase 1.6), `ADR-001-Configuration-Engine.md` (decisão arquitetural original) |

---

> **Estado atual do código.** Todas as
> referências a `components/ThemeEditor.jsx` neste contrato (§4, §6 regra 4,
> §7) apontam para um arquivo que não existe mais no código — foi
> substituído por `apps/web/src/components/theme-editor/ThemeEditorShell.jsx`
> (mesmo contrato de props, conforme comentário de cabeçalho do novo
> arquivo). Além disso, hoje há um único call site ativo com
> `mode="system"` (`ConfiguracoesPage.jsx`) — os modos `user`/`profile`
> citados em `<ThemeEditor mode="user|profile|system"... />` (§4) não têm
> mais call site (edição de conforto do nível Usuário migrou para
> `ComfortPreferencesEditor.jsx`; nível Perfil não edita mais tema). Ver
> nota equivalente, mais detalhada, em `CONFIGURATION_ENGINE.md`. Por se
> tratar de contrato formal ("mudanças aqui exigem aprovação explícita"),
> a atualização normativa completa do texto abaixo não foi feita aqui —
> registrada como pendência para aprovação do PO/tech lead.

## 1. O que é a Configuration Engine

A Configuration Engine é a infraestrutura oficial e única para **configurações e preferências** do Salutis Care OS: qualquer valor que (a) tem um default, (b) pode ser sobrescrito em algum nível organizacional (Sistema, Empresa, Perfil ou Usuário), e (c) deve ser lido de forma resolvida (já mesclada) por qualquer componente que precise dele.

Ela é composta por quatro camadas, cada uma com uma responsabilidade e só uma:

```
Componente React / Hook
 ↓
 usePreferences() ← ÚNICO ponto de leitura em componentes
 ↓
 PreferencesContext.jsx ← orquestração (cache, fila de escrita, migração)
 ↓
 configurationEngine.js ← lógica pura (resolveChain, deepMerge, setPath)
 ↓
 CacheManager (Memory L1 → Local L2)
 ↓
 Services (settingsService, preferencesService)
 ↓
 PocketBase ← fonte de verdade (L3)
```

## 2. Responsabilidades

### A Configuration Engine É responsável por:

- Resolver a hierarquia de preferências (Sistema → Empresa\* → Perfil → Usuário → `PREFERENCE_DEFAULTS`).
- Fornecer um único hook de leitura (`usePreferences()`) e uma única função de escrita por nível (`updatePreference`, `setProfilePreferences`, `setSystemSetting`).
- Cachear o resultado resolvido (3 níveis: memória, `localStorage`, PocketBase) para performance e para eliminar FOUC.
- Fornecer o componente único de edição de tema (`ThemeEditor`), reusado pelos três níveis de escrita hoje ativos.
- Registrar, em `PREFERENCE_DEFAULTS`, o schema oficial de toda preferência do sistema (o que existe, seu formato, seu valor padrão).

\* Nível Empresa: **Status: Planned — Fase 2**, ver seção 8.

### A Configuration Engine NÃO é responsável por:

- **Autorização/RBAC** — "o que este perfil PODE fazer" é `permissions.js`/`permissionsService.js`, propositalmente hardcoded e fora da Engine (ver seção 4).
- **Dados de negócio/domínio** — cadastros (pacientes, contratos, centros de custo), mesmo que tenham forma de "configuração", são dados mestres com CRUD próprio, não preferências hierárquicas.
- **Rascunhos de formulário/autosave** — ex.: `wizard/storageAdapters.js` (ADR-011). Rascunho é estado transitório de UMA edição em andamento, não uma preferência persistente do usuário.
- **Segredos/infraestrutura de build** — URLs de backend, chaves de captcha, versão do app: são `import.meta.env.VITE_*`, resolvidos em build-time, nunca em runtime pela Engine.
- **Autenticação** — `pb.authStore` é gerenciado pelo SDK do PocketBase via `AuthContext.jsx`, exceção permanente documentada no ADR-001.
- **Estado efêmero de composição de UI** — contadores ao vivo (`BadgeContext`), painel de ajuda aberto (`HelpContext`), metadados de header por rota (`PageHeaderContext`): nada disso é persistido, e não deve ser gerenciado pela Engine enquanto for puramente transitório.

## 3. Hierarquia oficial

```
Sistema
 │
 ▼
Empresa (Status: Planned — Fase 2)
 │
 ▼
Perfil
 │
 ▼
Usuário
 │
 ▼
applyThemeToDom() / estado resolvido em `preferences`
```

Regra de prioridade: **o nível mais alto sempre vence, campo a campo** (não objeto inteiro). `deepMerge()` mescla profundamente — um Perfil pode definir só `theme.primary` e herdar todo o resto do Sistema/defaults. Nenhum nível precisa de um valor "completo".

## 4. APIs públicas (uso permitido em componentes/páginas)

| API | Camada | Uso |
|---|---|---|
| `usePreferences()` → `{ preferences, loading, updatePreference, refreshPreferences, defaults }` | `PreferencesContext.jsx` | Ler qualquer preferência resolvida; gravar no nível Usuário |
| `updatePreference(path, value)` | `PreferencesContext.jsx` (via `usePreferences()`) | Gravar UMA preferência do usuário atual, notação de ponto (`'theme.primary'`, `'sidebar.groups'`, `'modules.leads.tabela'`) |
| `<ThemeEditor mode="user\|profile\|system" theme={...} onChange={...} livePreview disabled showResetButton />` | `components/ThemeEditor.jsx` | Único componente de edição visual de tema — ver `CONFIGURATION_ENGINE.md` § 6.1 para props completas |
| `getAllSystemSettings()`, `setSystemSetting(key, value)` | `services/settingsService.js` | Ler/gravar `system_settings` (nível Sistema) — uso restrito a telas administrativas |
| `getProfilePreferences(role)`, `setProfilePreferences(role, preferences)` | `services/preferencesService.js` | Ler/gravar `profile_preferences` (nível Perfil) — uso restrito a telas administrativas |
| `useDataTableController({ module,... })` | `hooks/useDataTableController.js` | Padrão único de paginação/ordenação/busca por tabela, já persiste via `updatePreference` internamente |

## 5. APIs internas (NÃO importar diretamente em componentes/páginas)

| API | Camada | Por quê é interna |
|---|---|---|
| `resolveChain()`, `deepMerge()`, `setPath()` | `configurationEngine.js` | Lógica pura de resolução — só `PreferencesContext.jsx` deve chamá-las. Um componente que precisa de dado resolvido usa `usePreferences()`, nunca resolve a cadeia sozinho |
| `applyThemeToDom()` | `configurationEngine.js` | Efeito colateral de DOM — só `PreferencesContext.jsx` chama, após `resolveChain()` |
| `getCached/setCached/clearCache` | `configurationEngine.js` (fachada sobre `CacheManager`) | Cache é implementação interna da Engine; componentes não devem ler/gravar cache diretamente |
| `THEME_FIELD_APPLIERS`, `apply*` (`hexToHslString`, `applyPrimary`, etc.) | `lib/themeLivePreview.js` | Uso exclusivo do `ThemeEditor` em `mode="user"` (`livePreview=true`) — nenhuma outra tela deve importar essas funções |
| `_stripMeta()` | `configurationEngine.js` | Privada ao módulo (nem exportada) |

## 6. Regras de utilização (obrigatórias)

1. Toda LEITURA de preferência em componente React usa `usePreferences()`. Nunca ler `system_settings`/`profile_preferences`/`user_preferences` direto via `pb.collection(...)` em componente.
2. Toda ESCRITA de preferência de Usuário usa `updatePreference(path, value)`. Nunca gravar `user_preferences` direto.
3. Toda nova preferência precisa de um default registrado em `PREFERENCE_DEFAULTS` **antes** de qualquer código gravar ou ler essa chave (ver guia do desenvolvedor, "Como adicionar uma nova configuração").
4. Todo novo controle de edição de tema reutiliza `<ThemeEditor />` — nenhuma tela reimplementa paleta de cores, seletor de fonte, etc. (ver comentário de proteção arquitetural no topo de `ThemeEditor.jsx`).
5. Toda tela de listagem/tabela usa `useDataTableController` para paginação/ordenação/busca — não implementa `useState` próprio para isso.
6. Toda chave de `PREFERENCE_DEFAULTS.modules` deve corresponder a um `module` real passado para `useDataTableController` em produção — schema e runtime não podem divergir (ver auditoria 2026-07-19, achado de *schema drift* em `financeiro`/`profissionais`; correção agendada, ver roadmap).
7. Qualquer decisão de "este perfil pode ver/fazer X" passa por `permissionsService.js` (RBAC) — nunca por uma preferência da Engine, mesmo que pareça conveniente.

## 7. Regras proibidas

```
❌ localStorage.setItem()/getItem() para qualquer preferência ou configuração de produto
 (exceções permanentes: LocalCacheProvider.js — cache interno da própria Engine;
 pb.authStore — autenticação; migrateFromLocalStorage() — migração única legada)
❌ sessionStorage para preferências ou configurações
 (exceção: storageAdapters.js — rascunho de formulário, não é preferência)
❌ document.cookie para qualquer estado de UI persistente
 (achado da auditoria: components/ui/sidebar.jsx usa cookie mas está morto/não importado —
 removê-lo, não estendê-lo)
❌ Novo React Context para preferências de módulo — usar PREFERENCE_DEFAULTS.modules.<nome>
❌ Novo componente de edição de tema fora de ThemeEditor.jsx
❌ Ler/gravar profile_preferences.feature_flags — decisão TOMADA na Fase 1.6:
 featureFlagsService.js foi REMOVIDO (zero consumidores em produção), não integrado.
 O campo continua existindo na coleção mas é inerte; nenhum código deve voltar a
 lê-lo/gravá-lo sem uma decisão arquitetural nova e documentada (ver CONFIGURATION_ENGINE.md § 9)
❌ Usar next-themes ou qualquer biblioteca externa de dark mode — REMOVIDO na Fase 1.6;
 modo claro/escuro é theme.mode, resolvido por resolveChain() como qualquer outro campo
❌ Reimplementar RBAC ou "visibilidade de módulo por perfil" via preferência da Engine —
 isso é autorização, pertence a permissionsService.js
❌ Gravar dado de negócio/domínio (cadastros, contratos, centros de custo) como se fosse
 preferência — isso tem CRUD e coleção próprios
```

## 8. Nível Empresa — Status: Planned (Fase 2)

`resolveChain()` já recebe `companySettings` como parâmetro, mas a variável `companyOverrides` é propositalmente `{}` — nunca contribui para o tema hoje. Extensão prevista para multiempresa/multi-tenant (franquias/filiais), sem exigir tocar em `resolveChain`/`deepMerge`/`applyThemeToDom` quando for ativado (ver comentário técnico em `configurationEngine.js` e roadmap, seção 15 de `CONFIGURATION_ENGINE.md`). **Não confundir** com a Brand Layer (`lib/sdp/dds/brand-layer/`), que também lê `organization_settings` mas resolve identidade visual de DOCUMENTOS GERADOS — os dois são isolados por design (regra SC-BRD-02).

## 9. Fluxo de leitura (resumo — detalhado em `CONFIGURATION_ENGINE.md` § 5)

`PreferencesProvider` monta → `bootstrapTheme()` aplica cache síncrono (sem FOUC) → `loadPreferences()` busca `[system_settings, organization_settings, profile_preferences, user_preferences]` em paralelo → `resolveChain()` mescla → `setCached()` + `applyThemeToDom()` + `setPreferences()`.

## 10. Fluxo de escrita (resumo — detalhado em `CONFIGURATION_ENGINE.md` § 6)

- **Usuário:** `updatePreference(path, value)` → atualização otimista local + `setPath()` + gravação serializada (fila) em `user_preferences`.
- **Perfil:** tela administrativa monta rascunho local → `setProfilePreferences(role, preferences)` → substitui o campo `preferences` inteiro (PocketBase não faz merge parcial de JSON).
- **Sistema:** tela administrativa monta rascunho local → `setSystemSetting(key, value)` → upsert em `system_settings`.
- Em todos os três, a leitura seguinte (próximo `loadPreferences()`/`refreshPreferences()`) é quem recalcula a cadeia — a escrita nunca aplica a hierarquia sozinha.

---

*Este é um documento de contrato — mudanças aqui exigem aprovação explícita, assim como o ADR-001. Revisar a cada sprint que alterar a superfície pública da Configuration Engine.*
