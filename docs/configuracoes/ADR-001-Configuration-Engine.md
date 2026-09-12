# ADR-001 — Configuration Engine como Padrão Oficial de Configuração
## Architecture Decision Record · Salutis Care OS

| Campo | Valor |
|-------|-------|
| **ID** | ADR-001 |
| **Título** | Configuration Engine como padrão oficial para toda configuração do sistema |
| **Status** | ✅ Aceito |
| **Data** | 2026-07-09 |
| **Sprint** | Configuration Engine (migrations 063–065) |
| **Autor** | Architecture Squad — Salutis Care OS |
| **Revisão** | Permanente — não expira |

---

## Contexto

Durante o crescimento do Salutis Care OS, configurações e preferências foram
armazenadas em múltiplos lugares sem um padrão centralizado:

- `localStorage` com chaves `dc_*` espalhadas por componentes
- Campo JSON `preferences` dentro do registro do usuário em `users`
- Lógica de merge duplicada em diferentes partes do sistema
- Sem cache estruturado, sem auditoria, sem herança entre perfis e usuários

Isso gerava inconsistências visuais, perda de preferências entre dispositivos,
dificuldade de manutenção e impossibilidade de testes unitários.

---

## Decisão

**O Configuration Engine é o único subsistema autorizado a gerenciar configurações,
preferências e feature flags do Salutis Care OS.**

Todo acesso a configurações — leitura ou gravação — deve obrigatoriamente
seguir esta cadeia:

```
Componente React / Hook
 ↓
 usePreferences
 ↓
 PreferencesContext
 ↓
 configurationEngine.js (lógica pura)
 ↓
 CacheManager (Memory L1 → Local L2)
 ↓
 Services (settingsService, preferencesService, etc.)
 ↓
 PocketBase (fonte de verdade — L3)
```

**Nenhuma camada pode ser ignorada ou contornada.**

---

## Regras

### É PROIBIDO em qualquer módulo, componente ou service:

```
❌ localStorage.setItem para qualquer preferência ou configuração
❌ localStorage.getItem para preferências fora do engine
❌ sessionStorage para preferências ou configurações
❌ import pb direto em componentes React para ler/gravar preferências
❌ users.preferences — campo JSON deprecado desde migration 064
❌ Criar novo Context para preferências de módulo
❌ Criar novo service de configuração fora da arquitetura oficial
❌ Boolean simples em feature_flags — apenas { enabled, beta, readonly, experimental }
```

### É OBRIGATÓRIO:

```
✅ usePreferences para ler qualquer configuração em componentes React
✅ updatePreference('caminho.dot.notation', valor) para gravar preferências do usuário
✅ Registrar defaults em PREFERENCE_DEFAULTS.modules para novos módulos
✅ Usar settingsService para configurações de sistema e organização
✅ Usar featureFlagsService para visibilidade de módulos por perfil
✅ Usar permissionsService para RBAC (quem pode criar/editar/excluir)
✅ Chamar logAudit em toda ação administrativa de configuração
```

---

## Exceções documentadas (permanentes)

As exceções abaixo são aprovadas e não precisam ser refatoradas:

| Exceção | Arquivo(s) | Justificativa |
|---------|-----------|---------------|
| Cache L2 interno | `LocalCacheProvider.js` | É o próprio mecanismo de cache do engine. Correto por design. |
| Flag de migração | `configurationEngine.js` | `dc_pref_migrated_v2` — controle de migração única. Correto por design. |
| `migrateFromLocalStorage` | `configurationEngine.js` | Leitura única das chaves `dc_*` legadas. Roda apenas uma vez por browser. |
| Autenticação | `AuthContext.jsx` | `pb.authStore` é inseparável do SDK de autenticação. Exceção permanente. |
| URLs de arquivo | `Header.jsx`, `AnexoViewer.jsx`, `PacienteAnexosSection.jsx` | `pb.files.getURL` é utilitário de URL, não I/O de dados. |
| Operações dinâmicas admin | `ImportacaoModal.jsx`, `MotorEscalasAdmin.jsx`, `ConfiguracoesPage.jsx` | Iteração sobre coleções genéricas em runtime. Não substituível por service específico. |

---

## Exceções temporárias (deprecadas — migrar no próximo sprint)

| Arquivo | Uso | Plano |
|---------|-----|-------|
| `lib/themeLivePreview.js` (funções `apply*`, ex-`ConfiguracoesPage.jsx`) | Preview de tema via `dc_*` + eventos | **Parcialmente consolidado (2026-07-19):** extraído de `ConfiguracoesPage.jsx` para módulo próprio e reusado só pelo `ThemeEditor` em `mode="user"` (`livePreview=true`) — `mode="profile"`/`"system"` NUNCA chamam essas funções (ver CONFIGURATION_ENGINE.md § 6.1). `updatePreference('theme.X', v)` já é o caminho de persistência em todos os modos; o que resta em `dc_*`/localStorage é só a camada de prévia instantânea para Header/Sidebar/HelpTitleButton, ainda não migrada. |
| `menuConfig.js` (`getMenuOrder`, `saveMenuOrder`, `resetMenuOrder`) | Ordem do menu via `localStorage` | Substituir por `updatePreference('menu.order', paths)` |

Enquanto existirem, o PreferencesContext garante que os dados chegam ao PocketBase
via bridge de eventos (debounce 1.2s). Não há perda de dados.

---

## Consequências

### Positivas
- **Consistência**: toda preferência segue a mesma cadeia — sem surpresas
- **Testabilidade**: o engine é pura lógica sem dependências externas
- **Performance**: cache em 3 níveis reduz fetches ao PocketBase
- **Auditoria**: toda alteração administrativa é registrada em `settings_audit`
- **Herança**: mudança no perfil afeta todos os usuários daquele perfil automaticamente
- **Migração futura**: trocar PocketBase por outro banco afeta apenas os services

### Negativas (trade-offs aceitos)
- Curva de aprendizado: novos desenvolvedores precisam entender a cadeia antes de adicionar preferências
- Overhead mínimo para preferências simples: em vez de 1 linha de `localStorage.setItem`, são necessários 2 passos (registrar default + usar updatePreference)

---

## Verificação de conformidade

Executar antes de cada merge para garantir que nenhuma violação foi introduzida:

```bash
# Deve retornar APENAS LocalCacheProvider.js e configurationEngine.js:
grep -rn "localStorage\.(getItem|setItem|removeItem)" \
 apps/web/src/ \
 --include="*.js" --include="*.jsx" \
 | grep -v "configurationEngine"

# Deve retornar APENAS os arquivos listados nas exceções acima:
grep -rn "import pb" \
 apps/web/src/contexts/ \
 apps/web/src/components/ \
 apps/web/src/pages/ \
 --include="*.jsx"
```

**Resultado esperado após a sprint:**
- Zero ocorrências de `localStorage.setItem/getItem` em componentes ou pages
 (exceto as pontes temporárias documentadas acima)
- Zero ocorrências de `import pb` em contexts/components/pages sem tag `EXEMPT`

---

## Referências

- `docs/configuracoes/CONFIGURATION_ENGINE.md` — documentação técnica completa
- — inventário completo de usos de storage
- `src/lib/configurationEngine.js` — implementação do engine
- `src/lib/configurationEngine/providers/` — CacheManager (3 níveis)
- `src/services/settingsService.js` — CRUD de system_settings e organization_settings
- `src/services/preferencesService.js` — CRUD de user_preferences e profile_preferences
- `src/services/featureFlagsService.js` — feature flags por perfil (formato rico)
- `src/services/permissionsService.js` — RBAC (wraps permissions.js)
- `src/services/auditService.js` — log imutável de alterações
- `src/components/ThemeEditor.jsx` — editor de tema único, reusado por Usuário/Perfil/Sistema
- `src/lib/themeLivePreview.js` — conversões de cor e prévia ao vivo (DOM/`dc_*`), uso exclusivo do modo `user`

---

## Próximas ADRs planejadas

| ID | Título | Status |
|----|--------|--------|
| ADR-002 | Core Platform — estrutura `src/core/` para engines centrais | Planejado |
| ADR-003 | Workflow Engine — automação de processos operacionais | Planejado |
| ADR-004 | Permissions dinâmicos — migração para matriz no PocketBase | Planejado |

---

*Este documento é uma decisão arquitetural permanente.*
*Qualquer alteração requer aprovação explícita e nova data de revisão.*
