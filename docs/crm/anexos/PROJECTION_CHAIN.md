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
| 3 | Cenário → Proposta (espelho) | **commercialProjectionEngine** | `espelharCenarioNaProposta` (açúcar de №2) | idem | E0 | idem |
| 8* | Contrato → PAD / Escalas / Documento | **commercialProjectionEngine** (planejado) | `espelharContratoNoPAD/NaEscala/NoDocumento` | (fases E2.4 seguintes, cada uma homologada) | pendente | nascem com a fase |

## Regras da cadeia

Cada uma delas nasceu de uma quebra real e continua valendo:

- **Princípio do Espelhamento** — domínio operacional nunca toca a ENTIDADE
 Cenário nem as projeções que partem dela (`buildScenarioProjection`,
 `espelharCenarioNaProposta`, `buildNegotiationSnapshot`). Consumo fora da
 allowlist é violação.
- **Decisões arquiteturais executáveis** — o WF-020 não volta; payload comercial
 não é montado à mão; a impureza R4.1 não reaparece; favorito não entra em
 decisão.
- **Contrato da projeção** — mudar o shape do `ScenarioProjection` exige
 incrementar o Projection Schema Version.
- **Valores comerciais** — nenhum valor projetado muda em silêncio.
- **Serialização do snapshot** — o snapshot é JSON-seguro e congelado contra
 mutação acidental.
- **Espelhamento financeiro** — os dois consumidores da config não divergem, a
 montagem manual não renasce, e as invariantes INV-F1…F5 valem sempre.
- **Invariantes de domínio** — nunca 2 aprovados, 2 favoritos ou 2 Base; nenhum
 código ou ordem duplicada; nenhuma regressão de estado.
- **Fluxo dourado** — o caminho Lead → … → Contrato funciona de ponta a ponta.

**Nota de evolução (E2.4-Financeiro):** domínios operacionais podem importar o `commercialProjectionEngine` para consumir os SALTOS DO ESPELHO (`espelharPropostaNoContrato`, `espelharContratoNoFinanceiro`, …); continuam proibidos de usar as projeções que partem do Cenário. A fronteira fina é a lista `TOKENS_PROJECAO_DO_CENARIO`.
