# DEPENDENCY_MATRIX.md — Matriz Oficial de Dependências por Camada

> Criado pela TASK-ARCH-002 (Service Boundary Enforcement). Consolida, em
> um único documento, o que cada camada da arquitetura pode e não pode
> consumir — com motivo e exemplo real do código para cada regra.

## As 6 camadas oficiais

```
UI (Pages / Components / Modais)
 ↓
Hooks
 ↓
Services
 ↓
Engines
 ↓
DAL (pbClient / services de collection)
 ↓
PocketBase
```

## Regras por camada

### UI (Pages, Components, Modais)

| Pode consumir | Não pode consumir | Motivo | Exemplo |
|---|---|---|---|
| Hooks | Engine (`@/lib/*Engine`) diretamente | UI não deve conhecer onde/como a regra é calculada — apenas o resultado via um contrato estável de Service | Antes: `PacienteFormModal.jsx` importava `@/lib/comercialEngine`. Depois: importa `@/services/comercialService` |
| Services | DAL/`pbClient` diretamente | UI nunca deve montar filtro PocketBase ou conhecer nome de collection | — |
| Services | Collections (nomes de coleção) | Mesmo motivo acima — collections são detalhe de implementação do Service | — |
| Services | Workflow (`@/lib/workflowEngine`) diretamente | Orquestração cross-domain é decisão de Service/Hook, não de UI | Antes: `PacienteFormModal.jsx:751` chamava `await import('@/lib/workflowEngine')`. Depois: `@/services/workflowService` |

**Exceção documentada, não uma violação**: componentes puramente
apresentacionais (`FinancialIndicatorCard`, `AlertCard`, `ui/*`) não têm
regra alguma de negócio — não se aplicam a esta matriz.

### Hooks

| Pode consumir | Não pode consumir | Motivo | Exemplo |
|---|---|---|---|
| Services (qualquer) | Engine diretamente | Mesma razão da UI — Hook é código de apresentação (estado React), não de regra de negócio | Antes: `useGerarEscala.js` importava `@/lib/escalaEngine`, `@/lib/operationalStateEngine`, `@/lib/financialEngine`, `@/lib/coverageEngine` (4 engines). Depois: os 4 `@/services/*Service` correspondentes |
| Outros Hooks | PocketBase (`pbClient`) diretamente | DAL é responsabilidade do Service | — |

### Services

| Pode consumir | Não pode consumir | Motivo | Exemplo |
|---|---|---|---|
| Um Engine (via `index.js` público) | Arquivo interno de um Engine (`calculator.js`, `resolver.js` etc.) | Encapsulamento — o Engine decide o que expor | `pricingService.js` importa `calcularPrecificacao` de `@/lib/pricingEngine` (index.js), nunca de `pricingEngine/calculator.js` |
| Outro Service (para dados de apoio) | — | Composição de Services é aceitável (ex.: `comercialEngine` chama `financeiroService`/`contratosService` internamente) | — |
| PocketBase (via `pbClient`/`pbClient` wrappers) | — | Service é a camada de IO por definição | `financeiroService.js` chama `pb.collection(...)` |

### Engines

| Pode consumir | Não pode consumir | Motivo | Exemplo |
|---|---|---|---|
| Outro Engine, **via seu `index.js` público** | React, Hooks, Pages | Engine é lógica pura de domínio — não pode depender de camadas acima de si | `dashboardEngine` importa `calcFluxoCaixaMes` de `@/lib/financialEngine` (index.js) |
| Bibliotecas puras (`date-fns`, etc.) | Arquivo interno de outro Engine | Mesmo motivo do Service — nunca pular o `index.js` público de outro Engine | Zero ocorrências encontradas na auditoria (padrão já respeitado) |
| PocketBase, **como exceção documentada** (não o padrão-alvo) | — | Alguns Engines (`escalaEngine/resolver.js`, `documentEngine/index.js`, `financialEngine/resolver.js`, `operationalStateEngine`) fazem IO direto por razão histórica — não é o padrão-alvo, mas não foi alterado nesta TASK (fora de escopo: só a fronteira UI→Engine foi fechada) | `documentEngine/index.js` importa `@/lib/pocketbaseClient` |

### DAL / PocketBase

| Pode consumir | Não pode consumir | Motivo |
|---|---|---|
| PocketBase SDK (`pb.collection(...)`) | Nada acima — é a camada mais baixa | Ponto único de acesso HTTP ao backend |

## Fluxo de chamada oficial (exemplo real, ponta-a-ponta)

```
PropostaFormModal.jsx (UI)
 → usePropostas.js (Hook)
 → pricingService.js (Service) — calcularPrecificacaoProposta()
 → pricingEngine/index.js (Engine) — calcularPrecificacao()
 → pricingEngine/calculator.js (interno do Engine, nunca importado fora)
```

```
DashboardPage.jsx (UI)
 → (sem Hook intermediário — chama Service direto, aceitável quando não há estado React derivado)
 → dashboardService.js (Service) — buscarDashboardExecutivo()
 → dashboardEngine/index.js (Engine) — gerarDashboardExecutivo()
 → financialEngine/index.js (Engine, via fachada pública) — calcFluxoCaixaMes()
 → proposalsService.js / contratosService.js / financeiroService.js (Services de apoio, IO)
 → PocketBase
```

## Nota sobre Hooks sem Service intermediário direto (aceitável)

Alguns Hooks (ex.: `useFluxoCaixa.js`) chamam diretamente uma função pura
reexportada por `financialService.js` (facade), sem um Service de domínio
"grosso" no meio — isso é aceitável porque `financialService.js` **é** o
Service da camada (uma fachada fina sobre o Engine é ainda um Service).
O que a matriz proíbe é o Hook importar **o Engine em si**
(`@/lib/financialEngine`), não o padrão de fachada fina.

## Débito técnico remanescente (fora do escopo desta TASK)

- Alguns Engines fazem IO direto (`escalaEngine/resolver.js`,
 `documentEngine/index.js`, `financialEngine/resolver.js`,
 `operationalStateEngine`) — não corrigido, pois o escopo da TASK-ARCH-002
 era exclusivamente a fronteira UI→Engine, não a pureza interna dos
 Engines.
- Os novos Services-fachada (`financialService.js`, `escalaEngineService.js`,
 `coverageService.js`, `operationalStateService.js`,
 `documentEngineService.js`, `workflowService.js`) são, por ora,
 **barrels puros** (`export * from '@/lib/xEngine'`) — a próxima evolução
 natural (fora de escopo aqui) é enriquecê-los com validação/composição
 própria quando um caso de uso concreto exigir, sem jamais devolver ao
 padrão de import direto do Engine.
