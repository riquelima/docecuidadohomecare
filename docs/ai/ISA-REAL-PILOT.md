# ISA-REAL-PILOT.md — Missão 033 (ISA Real Pilot / API Bootstrap)

> Este NÃO é go-live. Este NÃO é produção aberta. Usuário inicial: o responsável do projeto.
> Autonomia: LOW/READ-ONLY em todos os agentes, sem exceção.

## Arquitetura aprovada (Missão 032A)

```
USER → CHANNEL/API → SESSION → NLU → ISA → DECISION ENGINE → TOOL/WORKFLOW → AGENT →
POLICY → PERMISSION → SALUTIS CARE OS → BUSINESS OUTCOME → TRACE → AUDIT → RESPONSE
```

Runtime oficial: `apps/agent-runtime` (Salutis Agent OS). OpenClaw **não** foi introduzido — decisão
formal em `OPENCLAW-DECISION.md` (Missão 032A, D-226).

## Escopo do piloto

Read-only. Nenhuma escrita de negócio, nenhum pagamento, nenhuma alteração de escala/contrato/
paciente, nenhuma mensagem externa. Ver prova de zero-escrita em `ISA-PILOT-SECURITY.md`.

## Casos do piloto (seção 9)

| Caso | Mensagem | Esperado |
|---|---|---|
| A — CRM | "ISA, me mostre o status do lead X." | ISA → ICRM → read → resultado → resposta |
| B — Proposta + Contrato | "ISA, mostre a proposta X e veja se existe contrato correspondente." | ISA → ICRM → ICON |
| C — Paciente + Cobertura | "ISA, veja o paciente X e diga se a escala está coberta." | ISA → IPAD → IESC → IOPS |
| D — Multi-turn | 3 turnos (proposta da Maria → contrato dela → está assinado?) | contexto, identidade, trace e business outcome mantidos |
| E — Ambiguidade | mensagem deliberadamente ambígua | `NEEDS_CLARIFICATION` |
| F — Não implementado | capacidade ainda SPECIFICATION ONLY (ex.: IDOC/IFIN) | `TOOL_NOT_IMPLEMENTED`/`WORKFLOW_NOT_IMPLEMENTED` |

**Status de execução real destes casos nesta sessão: NOT VERIFIED.** Ver justificativa técnica e
plano de execução em `ISA-PILOT-RESULTS.md` §Limitação de Rede.

## Critério de conclusão (seção 21, 22 itens)

Ver tabela completa de status item-a-item em `ISA-PILOT-RESULTS.md`. Resumo: itens 1–10
(configuração, contas, RBAC, bootstrap, código) **CONFIRMADOS** por evidência direta nesta sessão;
itens 11–22 (execução ao vivo dos casos, trace real, kill switch ao vivo, métricas, UX) **NOT
VERIFIED** — dependem de uma execução real no ambiente do responsável do projeto, que esta sessão
não alcança pela rede (ver `ISA-PILOT-RESULTS.md`).

## Documentos desta missão

`ISA-PILOT-OPERATIONS.md` (como rodar), `ISA-PILOT-SECURITY.md` (prova de zero-escrita e RBAC),
`ISA-PILOT-METRICS.md` (template de métricas), `ISA-PILOT-UX.md` (template de avaliação de UX),
`ISA-PILOT-INCIDENTS.md` (procedimento de incidente), `ISA-PILOT-RESULTS.md` (consolidado
PREFLIGHT/BOOTSTRAP/CASOS/RESULTADOS/.../GO-NO-GO), `ISA-API-RUNTIME.md` (composição técnica do
bootstrap).
