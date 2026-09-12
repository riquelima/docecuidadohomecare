# PROJECTION_CHAIN.md — Cadeia Oficial de Projeção Comercial

> 2026-07-13 · Criado na E2.4-Financeiro por recomendação do product owner. **Referência visual única da cadeia** — toda auditoria de espelhamento começa por este documento. Regras-mãe: Princípio do Espelhamento (`ARQUITETURA_ESPELHAMENTO_CENARIO_APROVADO.md`) + REGRA PROIBITIVA (`ENGINE_BOUNDARIES.md`): é proibido copiar manualmente qualquer campo comercial — sempre pelo Projection Engine, sempre `espelharOrigemNoDestino`.

```
Pricing
 │ calcularPrecificacao — fonte única de TODO cálculo comercial
 ▼
Cenário (Scenario)
 │ entidade comercial versionável (estudos_comerciais_simulacoes)
 ▼
ScenarioProjection ◄── contrato oficial { campos, itens, origem, pricingAtivo }
 │ buildScenarioProjection (Projection Schema Version = 1)
 ▼
Proposta
 │ espelho flat + snapshot_comercial.opcoes[] (envio/aceite) + decision_id
 ▼
Contrato
 │ espelharPropostaNoContrato + decision_id (mig 110)
 ▼
Config. de Faturamento (FinancialProjection)
 │ espelharContratoNoFinanceiro — 2 consumidores, 1 fonte
 ▼
Competência ─► Recebimentos (a jusante: leem SÓ contrato+config — nunca Cenário)

Ramificações planejadas a partir do Contrato (nascem nas próximas fases):
 Contrato ─► PAD espelharContratoNoPAD (E2.4-PAD)
 Contrato ─► Escalas espelharContratoNaEscala (E2.4-Escalas)
 Contrato ─► Documento espelharContratoNoDocumento (E2.4-Documento)
```

## Tabela oficial da cadeia

| # | Salto | Engine responsável | Método oficial | Consumidores | Doc/ADR | Teste permanente |
|---|---|---|---|---|---|---|
| 1 | (cálculo) → Pricing | **pricingEngine** | `calcularPrecificacao` | simulacaoService, PropostaFormModal, EC (todos via fachadas de delegação) | ADR-D002 | `lib/pricingEngine/index.test.js` (A1 — 7 tipos golden, PE001–PE008, memória, datas limite, regressão camelCase) + golden da projeção |
| 2 | Cenário → Projeção | **commercialProjectionEngine** ⭐ | `buildScenarioProjection` | executor (GERAR_PROPOSTA_RASCUNHO), UI via fachada `cenarioService`, propostaVersioningService | E0 / `ARQUITETURA_ESPELHAMENTO_CENARIO_APROVADO.md` | `index.test.js` (regressão golden) + `contract.test.js` (chaves congeladas) |
| 3 | Cenário → Proposta (espelho) | **commercialProjectionEngine** | `espelharCenarioNaProposta` (açúcar de №2) | idem | E0 | idem |
| 4 | Negociação → Snapshot | **commercialProjectionEngine** | `buildNegotiationSnapshot` (Projection Schema Version por opção) | propostaVersioningService (envio congela; aceite marca escolhida/arquivadas) | E2.3 / `COMMERCIAL_STATE_MACHINE.md` | `snapshot-serialization.test.js` (roundtrip + freeze) |
| 5 | Proposta → Contrato | **commercialProjectionEngine** | `espelharPropostaNoContrato` | executor (`criarContratoRascunhoWF`) | E2.4-Contrato / mig 110 (`decision_id`) | `espelhamento-financeiro.test.js` (1b — cadeia completa) |
| 6 | Contrato → Financeiro | **commercialProjectionEngine** | `espelharContratoNoFinanceiro` | executor (`criarConfigFaturamentoWF`) **e** comercialEngine (`montarPayloadConfig` — criar/atualizar/sincronizar) | E2.4-Financeiro / DEC-007 | `espelhamento-financeiro.test.js` (4 garantias: espelho, paridade dupla, contrato congelado, invariantes INV-F1…F5) |
| 7 | Config → Competência → Recebimentos | **competenciaEngine** (+ apuração/geração) | fluxo de fechamento mensal (lê contrato+config, NUNCA Cenário) | telas Financeiro | fora do escopo E2.4 (já consolidado) | `arquitetura-espelhamento.test.js` |
| 8* | Contrato → PAD / Escalas / Documento | **commercialProjectionEngine** (planejado) | `espelharContratoNoPAD/NaEscala/NoDocumento` | (fases E2.4 seguintes, cada uma homologada) | pendente | nascem com a fase |

## Guardas executáveis da cadeia (quebram `npm test`)

| Guarda | Arquivo | O que impede |
|---|---|---|
| Princípio do Espelhamento | `lib/__tests__/arquitetura-espelhamento.test.js` | Domínio operacional tocando a ENTIDADE Cenário ou as projeções que partem dela (`buildScenarioProjection`/`espelharCenarioNaProposta`/`buildNegotiationSnapshot`); consumo fora da allowlist |
| ADT (decisões executáveis) | `lib/__tests__/decisoes-arquiteturais.test.js` | Reativação do WF-020; montagem manual de payload comercial (campo-sonda); impureza R4.1; favorito em decisão |
| Contrato da projeção | `lib/commercialProjectionEngine/contract.test.js` | Mudança de shape do `ScenarioProjection` sem incrementar o Projection Schema Version |
| Regressão de valores | `lib/commercialProjectionEngine/index.test.js` | Alteração silenciosa de valores comerciais projetados |
| Serialização do snapshot | `lib/commercialProjectionEngine/snapshot-serialization.test.js` | Snapshot não-JSON-seguro; mutação acidental (freeze) |
| Espelhamento financeiro | `lib/commercialProjectionEngine/espelhamento-financeiro.test.js` | Divergência entre os 2 consumidores da config; montagem manual renascendo; violação das invariantes INV-F1…F5 |
| Invariantes de domínio | `lib/__tests__/scenario-invariants.test.js` | 2 aprovados; 2 favoritos; 2 Base; regressões de estado; códigos/ordens duplicados |
| Fluxo dourado | + | Quebra do fluxo Lead→…→Contrato de ponta a ponta (E2E) |

**Nota de evolução (E2.4-Financeiro):** domínios operacionais podem importar o `commercialProjectionEngine` para consumir os SALTOS DO ESPELHO (`espelharPropostaNoContrato`, `espelharContratoNoFinanceiro`, …); continuam proibidos de usar as projeções que partem do Cenário. Regra fina automatizada no teste de arquitetura (`TOKENS_PROJECAO_DO_CENARIO`).
