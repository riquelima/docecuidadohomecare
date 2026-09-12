# DATA_ACCESS_LAYER.md — Sprint A0.3

**Data:** 2026-06-28
**Status:** ✅ HOMOLOGADO

---

## Fluxo oficial de acesso a dados

```
PocketBase
 ↓
Services (src/services/)
 ↓
Hooks (src/hooks/)
 ↓
Pages (src/pages/)
 ↓
Components (src/components/)
```

Nenhuma camada pode "pular" a camada anterior para acessar PocketBase diretamente.

---

## Responsabilidades por camada

### PocketBase
- Banco de dados persistente (SQLite via PocketBase v0.x).
- Acessado **somente** pela camada Services.

### Services (`src/services/`)
- **Único ponto de contato com PocketBase.**
- Responsáveis por: queries, filtros, paginação, expand, ordenação, $autoCancel.
- **Não contêm regras de negócio.**
- Retornam: `Record[]` (lista simples) ou `{ dados, paginacao }` (paginado).
- Nunca retornam `ListResult` cru.

### lib/pbClient.js (`src/lib/pbClient.js`)
- Wrapper de baixo nível sobre `pb.collection()`.
- Expõe: `paginado()` → `{ dados, paginacao }`, `listaLimitada()` → `Record[]`, `primeiro()` → `Record`, `contar()` → `number`.
- Usado internamente pelos Services.

### Hooks (`src/hooks/`)
- Consomem exclusivamente Services.
- Gerenciam estado React (loading, error, dados).
- Expõem para Pages/Components: `{ dados, paginacao, loading, error,... }`.
- **Nunca chamam `pb.collection()` diretamente.**

### Pages (`src/pages/`)
- Orquestram layout e navegação.
- Consomem Hooks ou, para fetches simples não-reativos, Services diretamente.
- **Nunca importam `pb` / `pocketbaseClient`.**

### Components (`src/components/`)
- Recebem dados via props ou consomem Hooks/Services para fetches internos.
- **Nunca importam `pb` / `pocketbaseClient`.**

---

## Services registrados

| Arquivo | Coleções cobertas |
|---|---|
| `pacientesService.js` | `pacientes` |
| `cuidadorasService.js` | `cuidadoras`, `config_pagamento`, `profissional_clientes` |
| `atendimentosService.js` | `atendimentos` |
| `contratosService.js` | `contratos`, `planos_assistenciais`, `plano_itens`, `reajustes_contratos` |
| `financeiroService.js` | `recebimentos_clientes`, `pagamentos_cuidadoras`, `adiantamentos`, `despesas`, `config_faturamento`, `historico_pagamentos`, `competencias` |
| `documentosService.js` | `documentos_gerados`, `templates`, `template_versoes`, `documentos_cuidadoras` |
| `escalasService.js` | `escalas_padrao`, `regras_escala`, `tipos_escala`, `turnos`, `tipos_atendimento` |
| `eventosAssistenciaisService.js` | `eventos_assistenciais` |
| `proposalsService.js`[^1] | `propostas`, `proposta_itens` |

[^1]: **Revalidado 04/08/2026:** o arquivo real chama-se `proposalsService.js` (grafia em inglês), não `propostasService.js` como constava aqui. A linha `relatoriosService.js` foi removida desta tabela — não existe (nem nunca existiu sob esse nome) um service dedicado a relatórios; `RelatoriosPage.jsx` consome `pacientesService`/`cuidadorasService`/`atendimentosService`/`alertasService`/`financeiroService` diretamente. Esta tabela também não reflete os ~46 arquivos de service adicionados desde 28/06/2026 (ver pendência em `anexos/SERVICES_MASTER.md`) — fora do escopo desta revalidação pontual, que só corrigiu divergências objetivamente comprováveis nos itens já listados.

---

## Exceções documentadas (EXEMPT A0.3)

Arquivos que mantêm `import pb` por necessidade arquitetural justificada.

| Arquivo | Motivo | Linhas |
|---|---|---|
| `BackupPage.jsx` | Itera coleções dinamicamente em loop de backup/restore | 274, 407, 415, 428 |
| `ConfiguracoesPage.jsx` | Reset e backup iterados sobre lista dinâmica de coleções | 309–396 |
| `UsuariosPage.jsx` | `handleReset` itera coleções dinamicamente | 183–184 |
| `ImportacaoModal.jsx` | Recebe nome de coleção em runtime para importação CSV | 233 |
| `MotorEscalasAdmin.jsx` | Delete genérico: `deletando.collection` determinado em runtime | 585 |

**Critério de isenção:** `pb.collection(varName)` onde `varName` é resolvido em runtime a partir de configuração ou dado do usuário. Impossível tipificar em service sem mudar o modelo de dados.

---

## Contagem final (Sprint A0.3)

| Métrica | Valor |
|---|---|
| Chamadas `pb.collection()` auditadas no início da Sprint | ~120 em Pages/Components/Hooks |
| Migradas para Services | ~105 |
| Remanescentes EXEMPT (dinâmicas justificadas) | 15 |
| Chamadas em Hooks: diretas não-autorizadas | 0 |
| Chamadas em Services (única camada autorizada) | 139 |
| Services criados/expandidos | 10 arquivos, 14 namespaces |

---

## Contrato de dados entre Services e UI

### Lista simples (sem paginação)
```ts
Record[] // array direto, nunca ListResult
```

### Lista paginada (via Hooks)
```ts
{
 dados: Record[],
 paginacao: {
 page: number,
 perPage: number,
 totalItems: number,
 totalPages: number,
 }
}
```

**Regra:** Services nunca retornam `ListResult` cru à UI. O wrapper `pbClient.paginado()` realiza a transformação.

---

## Evolução futura

Quando o backend migrar para PostgreSQL + API própria:
- Alterar **somente** os Services.
- Hooks, Pages e Components permanecem intactos.
- Nenhuma mudança na UI é necessária para trocar o banco de dados.

---

## Anexo — Contratos de Dados detalhados

> **Conteúdo consolidado a partir de:** `HOOK_CONTRACTS.md` (Sprints A0.2/A0.3, 28/06/2026). Traz o detalhamento original dos contratos PB → Services → Hooks → UI que fundamentou o Fluxo Oficial de Acesso a Dados descrito acima.

# HOOK_CONTRACTS.md — Contratos de Dados PB → Services → Hooks → UI
**Criado em:** 28/06/2026 | **Sprint:** A0.2 — Padronização de Contratos
**Atualizado em:** 28/06/2026 | **Sprint:** A0.3 — Data Access Layer (DAL completa)

---

## OBJETIVO

Eliminar a classe de erro `TypeError: X.map is not a function` causada por `ListResult` do PocketBase
sendo usada diretamente como array em Pages e Components.

Antes da Sprint A0.2, era possível escrever:

```js
// ❌ PROIBIDO — padrão que causou o bug ConfigFinanceiraPage
const result = await pb.collection('pacientes').getList(1, 500);
setPacientes(result); // result é ListResult, não array
// → pacientes.map is not a function
```

A partir da A0.2, qualquer dado que sai do PocketBase passa por um contrato tipado
antes de chegar à UI.

---

## ARQUITETURA DE CAMADAS

```
┌─────────────────────────────────────────────────────────────────┐
│ POCKETBASE SDK │
│.getList() → ListResult { items, page, perPage, totalItems, │
│ totalPages } │
│.getFullList() → Record[] │
└────────────────────────┬────────────────────────────────────────┘
 │
 ▼
┌─────────────────────────────────────────────────────────────────┐
│ CAMADA: lib/pbClient.js (wrapper centralizado — A0.2) │
│ │
│ paginado() → { dados: Record[], paginacao: {...} } │
│ listaLimitada() → Record[] │
│ primeiro() → Record | null │
│ contar() → number │
└──────┬───────────────────────────────────────────────────────────┘
 │
 ├──────────────────────────────────┐
 ▼ ▼
┌──────────────────┐ ┌─────────────────────────────────┐
│ services/ │ │ hooks/ │
│ (chamam pb │ │ (chamam pb diretamente — │
│ diretamente, │ │ migração incremental para │
│ retornam tipos │ │ pbClient prevista em A0.3) │
│ primitivos) │ │ │
│ │ │ Retorno OBRIGATÓRIO: │
│ Corretos: ✅ │ │ • Paginado: { dados, paginacao }│
│ Zero ListResult │ │ • Lista: Record[] │
│ exposta │ │ • Item: Record | null │
└──────┬───────────┘ └───────────────┬─────────────────┘
 │ │
 └──────────────────┬─────────────────────┘
 ▼
┌─────────────────────────────────────────────────────────────────┐
│ CAMADA: Pages e Components (UI) │
│ │
│ ✅ PERMITIDO: │
│ const r = await fetchXxx(page, filters); │
│ setData(r.dados); │
│ setTotalPages(r.paginacao.totalPages); │
│ │
│ ❌ PROIBIDO: │
│ result.items ← acessa ListResult interna do PB │
│ result.totalPages ← acessa ListResult interna do PB │
│ pb.collection(...).getList(...).then(setState) ← vazamento │
└─────────────────────────────────────────────────────────────────┘
```

---

## CONTRATOS OFICIAIS POR CAMADA

### Hook — Retorno de lista paginada

Quando o hook oferece paginação para uma tabela UI:

```ts
type PaginadoResult<T> = {
 dados: T[];
 paginacao: {
 page: number;
 perPage: number;
 totalItems: number;
 totalPages: number;
 };
};
```

**Exemplo correto:**

```js
// hooks/useAlertas.js
const result = await pb.collection('alertas').getList(page, perPage, opts);
return {
 dados: result.items,
 paginacao: {
 page: result.page,
 perPage: result.perPage,
 totalItems: result.totalItems,
 totalPages: result.totalPages,
 },
};
```

### Hook — Retorno de lista simples (sem paginação UI)

```ts
type ListaResult<T> = T[];
```

**Exemplo correto:**

```js
// hooks/usePacientes.js — lookup para dropdown
const items = await pb.collection('pacientes').getFullList({ sort: 'nome' });
return items; // Record[] diretamente
```

### Hook — Retorno de item único

```ts
type ItemResult<T> = T | null;
```

### Page/Component — Consumo de hook paginado

```js
// ✅ CORRETO
const result = await fetchAlertas(page, filters, sort, perPage);
setData(result.dados);
setTotalPages(result.paginacao.totalPages);
setTotalItems(result.paginacao.totalItems); // se necessário
```

```js
// ❌ PROIBIDO — acessa internals do ListResult
const result = await fetchAlertas(page, filters);
setData(result.items); // ← erro potencial
setTotalPages(result.totalPages); // ← erro potencial
```

---

## WRAPPER lib/pbClient.js

**Localização:** `apps/web/src/lib/pbClient.js`

Funções disponíveis:

| Função | Parâmetros | Retorno | Uso |
|---|---|---|---|
| `paginado()` | collection, page, perPage, options | `{ dados, paginacao }` | Tabelas com paginação UI |
| `listaLimitada()` | collection, limite, options | `Record[]` | Lookups internos, dropdowns |
| `primeiro()` | collection, options | `Record \| null` | Busca de registro único por filtro |
| `contar()` | collection, options | `number` | Contagem sem retornar dados |

**Exemplo de uso:**

```js
import { paginado, listaLimitada, contar } from '@/lib/pbClient';

// Tabela paginada
const result = await paginado('alertas', page, 20, { filter: '...', sort: '-created' });
setData(result.dados);
setTotalPages(result.paginacao.totalPages);

// Dropdown
const cuidadoras = await listaLimitada('cuidadoras', 500, { sort: 'nome' });

// Badge de contagem
const pendentes = await contar('pagamentos_cuidadoras', { filter: 'status="pendente"' });
```

---

## HOOKS PADRONIZADOS (Sprint A0.2)

Os seguintes hooks foram migrados para retornar `{ dados, paginacao }`:

| Hook | Função paginada | Callers atualizados |
|---|---|---|
| `useAdiantamentos` | `fetchAdiantamentos` | `AdiantamentosPage.jsx` |
| `useAlertas` | `fetchAlertas` | `AlertasPage.jsx` |
| `useAtendimentos` | `fetchAtendimentos` | — (sem caller ativo na tabela principal) |
| `useDespesas` | `fetchDespesas` | `DespesasPage.jsx` |
| `useDocumentos` | `fetchDocumentos` | `DocumentosPage.jsx` |
| `useReajustes` | `fetchReajustes` | — (sem callers externos) |
| `usePagamentos` | `fetchPagamentos` | — (sem callers externos) |

---

## DÍVIDA ARQUITETURAL DOCUMENTADA

### Categoria: Pages/Components chamando pb diretamente

A auditoria da Sprint A0.2 identificou **40 arquivos** que ainda chamam `pb.collection()`
diretamente em vez de usar hooks ou `pbClient`:

- 18 Pages
- 22 Components

Estes arquivos utilizam o padrão `const result = await pb...getList(); result.items` — que é
tecnicamente correto (extrai `.items` do ListResult), mas viola o isolamento de camadas.

**Status:** Não são bugs ativos — funcionam corretamente. A migração é incremental e está
programada para a **Sprint A0.3**.

**Regra para novos arquivos:** A partir de A0.2, qualquer novo hook, page ou component DEVE
usar `pbClient.js` ou um hook existente. Chamadas diretas a `pb.collection()` fora de hooks
e services são consideradas violação arquitetural.

---

## O BUG QUE ORIGINOU ESTE DOCUMENTO

**Data:** 28/06/2026 | **Arquivo:** `ConfigFinanceiraPage.jsx` | **Sprint:** A0.2

```js
// ❌ CAUSA RAIZ — Sprint P1 (PERF-030) converteu getFullList → getList
// mas não atualizou o.then() para extrair.items

pb.collection('pacientes').getList(1, 1500, { filter: 'status="ativo"', sort: 'nome' })
.then(setPacientes) // ← setPacientes recebeu ListResult, não array
.catch(() => {});

// Depois, na UI:
pacientes.map(...) // → TypeError: pacientes.map is not a function
```

**Correção aplicada:**
```js
pb.collection('pacientes').getList(1, 1500, { filter: 'status="ativo"', sort: 'nome' })
.then(r => setPacientes(r.items)) // ← extrai o array corretamente
.catch(() => {});
```

**Prevenção estrutural:** a Sprint A0.2 criou `pbClient.js` e padronizou os 7 hooks paginados
para que `ListResult` nunca vaze para a camada de UI.

---

## CHECKLIST DE REVISÃO DE CÓDIGO

Antes de aprovar qualquer PR que envolva queries PocketBase, verificar:

- [ ] Hooks paginados retornam `{ dados, paginacao }` — nunca `result` diretamente
- [ ] Pages acessam `result.dados` e `result.paginacao.totalPages` — nunca `result.items`
- [ ] Novos lookups em pages usam `pbClient.listaLimitada()` ou hook existente
- [ ] Padrão `.getList(...).then(setState)` não existe (sempre extrair `.items` se necessário)
- [ ] `getFullList()` só é usado em coleções bounded (N pequeno documentado)

---

## ATUALIZAÇÃO A0.3 — Data Access Layer

**Sprint A0.3** elevou os contratos ao nível de arquitetura completa.

### Regras vigentes a partir de A0.3

| Camada | Pode importar `pb`? | Acessa PocketBase? |
|---|---|---|
| Services (`src/services/`) | ✅ Sim — obrigatório | ✅ Sim — única camada autorizada |
| Hooks (`src/hooks/`) | ❌ Não | Indiretamente via Services |
| Pages (`src/pages/`) | ❌ Não* | Não |
| Components (`src/components/`) | ❌ Não* | Não |
| Engines/lib (`src/lib/`) | ✅ Sim — arquitetura de engine | Internamente |

*\* Exceto arquivos com `// EXEMPT A0.3` — coleções dinâmicas em runtime.*

### Checklist adicional A0.3

- [ ] Nenhuma Page ou Component importa `pb` sem comentário `// EXEMPT A0.3`
- [ ] Novos fetches em Components usam `*Service.*` importado diretamente
- [ ] Novos fetches em Pages usam hook ou `*Service.*` — jamais `pb.collection()`
- [ ] Novos Services adicionam método ao arquivo de service correspondente à coleção
- [ ] `pb.collection(varName)` com nome dinâmico só é aceito em arquivos EXEMPT documentados

### Exceções EXEMPT A0.3 (imutáveis sem refatoração de modelo)

| Arquivo | Motivo |
|---|---|
| `BackupPage.jsx` | Loop de backup/restore sobre array de coleções |
| `ConfiguracoesPage.jsx` | Reset e backup sobre lista dinâmica de coleções |
| `UsuariosPage.jsx` | `handleReset` itera coleções dinamicamente |
| `ImportacaoModal.jsx` | Importação CSV: coleção determinada pelo arquivo de entrada |
| `MotorEscalasAdmin.jsx` | Delete genérico: `deletando.collection` resolvido em runtime |

---

*Documento gerado ao término da Sprint A0.2 — Padronização de Contratos — 28/06/2026*

---

## Documentos relacionados

Este documento é o master de arquitetura do módulo PocketBase (fusão de `DATA_ACCESS_LAYER.md` + `HOOK_CONTRACTS.md`, ambos da mesma frente de trabalho Sprint A0.2/A0.3, 28/06/2026).

**Base de conhecimento técnica** (anexos, sem alteração de conteúdo — cada um cobre uma camada distinta do código, gerados por leitura direta do código-fonte em 2026-07-03, TASK-KNOWLEDGE-001; ver pendência sobre desatualização no [README.md](README.md)):

- anexos/COMPONENTS_MASTER.md
- [anexos/ENGINES_MASTER.md](anexos/ENGINES_MASTER.md)
- [anexos/FLOWS_MASTER.md](anexos/FLOWS_MASTER.md)
- [anexos/HOOKS_MASTER.md](anexos/HOOKS_MASTER.md)
- [anexos/SERVICES_MASTER.md](anexos/SERVICES_MASTER.md)
- anexos/CODIGO_MORTO_E_VIOLACOES.md

- `DATA_ACCESS_LAYER.md`
- `HOOK_CONTRACTS.md`
- `COLLECTIONS_MASTER.md` (versão sem o apêndice do inventário)
- `INVENTARIO_COLECOES.md`
