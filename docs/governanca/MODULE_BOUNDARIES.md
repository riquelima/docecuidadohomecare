# MODULE_BOUNDARIES.md — fronteiras dos 7 apps do monorepo

> ✅ **ESTADO VERIFICADO — Fase 7, 11/09/2026 (HEAD `228556a`).**
> A regra de sentido único descrita aqui foi **medida, não presumida**:
> varredura dos **1.772 arquivos de código de `apps/web`** procurando qualquer
> import de `apps/agent-os-core` ou `apps/agent-runtime` devolveu
> **zero violações**. `apps/web` é folha no grafo entre apps.
>
> As arestas que existem, medidas nas duas pontas: `apps/agent-runtime` →
> `apps/web` (36 ocorrências, 32 arestas distintas, via `src/aliasLoader.mjs`);
> `apps/design-docs` → `apps/web` (17, via o alias `@ds`); `tools/train-shots`
> → `apps/web` (8 em 4 arquivos). `apps/site`, `apps/pocketbase` e
> `apps/agent-os-core` estão **fora** do grafo de imports.
>
> Inventário completo: REESTRUTURACAO_FASE7_2026-09.md §Q e §Y.

> Criado na Fase 3 da reestruturação (11/09/2026), depois do merge `83d9a43`
> que trouxe Salutis Care OS e Salutis Agent OS para uma linha só.
>
> Este documento **descreve e congela fronteiras que já existiam no código** —
> não propõe reorganização. A separação estava certa; o que faltava era estar
> escrita em algum lugar.

---

## 1. Os 7 apps

| App | Camada | Responsabilidade | Depende de | É consumido por |
|---|---|---|---|---|
| `apps/web` | **produto** | ERP React/Vite — todas as telas, engines de domínio, services | PocketBase SDK | `design-docs` (só `@ds`), `agent-runtime` (11 módulos) |
| `apps/pocketbase` | **produto** | Backend: 338 migrations, 18+ hooks, schema. **Substrato único de persistência, do produto E da plataforma** | — | todos |
| `apps/pocketbase-homolog` | **ambiente** | Instância isolada de homologação. Não é um app: só `README.md` + `package.json` | — | — |
| `apps/site` | **produto** | Site institucional estático. Zero dependências, zero acoplamento | — | — |
| `apps/design-docs` | **produto** | Documentação navegável do Design System | `apps/web` (alias `@ds` → `web/src/design-system`) | — |
| `apps/agent-os-core` | **plataforma** | Kernel de governança de agentes, genérico. Nenhuma regra de negócio do Salutis | só `node:*` | `agent-runtime` |
| `apps/agent-runtime` | **plataforma** | Runtime dos agentes (IOPS, IESC, IPAD, ICRM, ICON, ISA) | `agent-os-core` + `apps/web/src` (ver §3) | — |

**Produto:** web · pocketbase · pocketbase-homolog · site · design-docs
**Plataforma de agentes:** agent-os-core · agent-runtime

## 2. A regra de sentido único

```
agent-runtime ──→ agent-os-core
 │
 └────────→ apps/web/src (11 módulos — §3)

apps/web ──✗──→ apps/agent-* NUNCA
```

**`apps/web` nunca importa da plataforma de agentes.** Verificado: busca por
`agent-os-core|agent-runtime|agent-os` em `apps/web/src` retorna zero
ocorrências. O ERP é inteiramente alheio à existência dos agentes.

`agent-os-core` é genérico de verdade: seus únicos imports são `node:crypto`,
`node:async_hooks` e relativos `./*.js`.

`apps/site` é **destacável** — sem dependência de build, runtime ou dados com
nenhum outro app. Pode virar repositório próprio a qualquer momento.

## 3. Travessia autorizada: `agent-runtime` → `apps/web/src`

`apps/agent-runtime/src/aliasLoader.mjs:29,51-54` instala um resolve-hook ESM
que reescreve todo especificador `@/...` para dentro de `apps/web/src`,
replicando o alias do Vite.

**Isto é deliberado e deve ser preservado** — é a decisão registrada em
`docs/ai/RUNTIME-DECISION.md` (Opção C, Híbrido): os agentes reusam os engines e
services reais do ERP em vez de duplicar lógica de negócio. Duplicar seria pior.

### Superfície consumida hoje

| Especificador | Uso |
|---|---|
| `@/lib/coverageEngine` | IOPS, IESC — cobertura de plantões |
| `@/lib/escalaEngine/generator.js` | IOPS, IESC — geração de grade |
| `@/lib/leadEngine` | ICRM |
| `@/lib/domainEvents` | publicação de evento de domínio |
| `@/lib/pbClient`, `@/lib/pbErrorMessage` | DAL compartilhado |
| `@/lib/pocketbaseClient` | **sempre desviado** — ver §3.1 |
| `@/services/leadService.js` | ICRM |
| `@/services/estudoComercialService.js` | ICRM |
| `@/services/proposalsService.js` | ICRM |
| `@/services/timelineService.js` | ICRM |
| `@/services/contratoDocumentoService.js` | ICON |

> A descrição em `apps/agent-runtime/package.json` dizia apenas
> "reusa coverageEngine/escalaEngine" — a superfície real inclui **Services de
> domínio**, não só engines. Corrigido na Fase 3.

### 3.1 O desvio do cliente PocketBase é parte do contrato

`aliasLoader.mjs:48-50` intercepta `@/lib/pocketbaseClient` e o redireciona para
`src/networkIdentityClient.js`. **Isso não é um detalhe de implementação** — é o
que garante que cada agente use a própria conta técnica. Sem o desvio, um agente
usaria, sem saber, a identidade de rede de outro (foi um incidente real, PD-39).

**Nunca remover esse override.** Se a allowlist de §3.2 for implementada, ela
deve conter um caso que falhe se o desvio for apagado.

### 3.2 O que falta: DENY por omissão

Hoje o alias `@/` é um **catch-all sem allowlist**: qualquer caminho sob
`apps/web/src` resolve — `components/`, `pages/`, `contexts/`, `hooks/`,
`design-system/` inclusive. Nada impede um agente de importar um componente
React por acidente, e nenhum teste reprovaria.

Correção proposta (dentro de `apps/agent-runtime`, nada em `apps/web` muda):
uma constante congelada `PREFIXOS_PERMITIDOS` com exatamente os prefixos da
tabela acima, e um erro nomeado quando o especificador não casar. O modelo a
copiar já existe no repositório: declara
uma fronteira em prosa **e** a executa como assert.

### 3.3 Os engines consumidos não são puros — e está tudo bem

`escalaEngine/resolver.js:21` importa o cliente PocketBase; `coverageEngine`
publica em `domainEvents`. É precisamente por isso que o desvio de §3.1 existe.
Não é dívida a corrigir aqui: é a razão de a maquinaria de identidade de rede
existir. Ver a dívida R4.1 em `ENGINE_BOUNDARIES.md` para o plano do lado do ERP.

## 4. Travessia autorizada: schema da plataforma dentro do backend do produto

28 das 338 migrations e 3 dos hooks de `apps/pocketbase` pertencem à plataforma
de agentes (`agent_isa_sessoes`, `agent_audit`, `agent_fila_analise`,
`agent_decisoes_cobertura`, `agent_analises_escala`, `agent_gatilho_iesc`, …).

**Regra:** `apps/pocketbase` é o substrato de persistência **único**. A
plataforma de agentes **não tem banco próprio**, por desenho (Opção C, Híbrido).

**Convenção de nome, já praticada — agora norma:**
- collection de plataforma → prefixo `agent_` (ou `agentes_`)
- hook de plataforma → nome do arquivo com prefixo `agent-` ou `isa-`

É o que permite separar visualmente as duas naturezas dentro do mesmo diretório.

## 5. Alcance dos scripts da raiz

Depois da Fase 3:

| Verbo | Alcança |
|---|---|
| `dev` | web + pocketbase |
| `build` | web + site |
| `start` | pocketbase |
| `lint` | web |
| `test` | **web + agentes + site** |
| `test:web` · `test:site` | individuais |
| `test:agents` | agent-os-core + agent-runtime |
| `test:agent-core` · `test:agent-runtime` | individuais |
| `salutis*` | Launcher (ecossistema completo, com health check) |

**Lacunas conhecidas, não fechadas:** `build` e `lint` não alcançam
`apps/design-docs` (que tem build próprio); não há verbo npm para subir a ISA
(`apps/agent-runtime`) — hoje só o Launcher o faz.

### Duas fontes de verdade para "subir o sistema"

`tools/launcher/services.json` é um registro declarativo com portas, health
checks, ordem de partida e política de restart para 6 serviços
(pocketbase:8091, web:3001, isa:8095, iops-worker:9301, design-docs:3002,
site:4180). Os scripts npm da raiz são um segundo caminho, mais simples e sem
health check.

**Não unificar às pressas** — o Launcher tem garantias que o `concurrently` não
tem. O que vale registrar é qual é o ambiente de referência: **o Launcher**, para
subir o ecossistema; os scripts npm, para tarefas pontuais de um app só.

## 6. Hipóteses testadas que NÃO se confirmaram

Registradas para que a próxima auditoria não gaste esforço:

- **"`apps/web` consome o runtime da ISA por HTTP"** — não confirmada. Busca por
 `8095`, `ISA_`, `/isa` em `apps/web/src` só retorna comentários prospectivos e
 falsos positivos (`isActive`, `isAnimacaoContinua`). Nenhum cliente, nenhuma
 URL, nenhum import.
- **"`agent-os-core` depende de `apps/web`"** — não confirmada. As três menções a
 `apps/web` no módulo são comentário.
- **"Há duplicação de regra de negócio entre apps"** — não confirmada, com as
 duas exceções conhecidas (§3 e §4) e o motivo de cada uma.

## 7. O que NÃO muda

A plataforma chama-se **Salutis Agent OS**. Sua taxonomia (9 categorias, 21
siglas) e sua governança (níveis de autonomia, policy enforcement, regra de não
autoelevação) são **congeladas** por `docs/ai/GOVERNANCE-FREEZE.md` §16 e
`AGENT-TAXONOMY.md`. Renomear categoria ou alterar regra exige decisão explícita
de IRMA em `docs/governanca/DECISIONS.md`.

Nada neste documento pede, propõe ou executa mudança ali.
