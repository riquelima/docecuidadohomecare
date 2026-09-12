# Índice de ADRs do CRM

---

## ⚠️ Leia isto antes de qualquer coisa: existem DUAS ADRs com o número "ADR-CRM-004"

Não é duplicidade acidental — são dois documentos de naturezas diferentes
que compartilham o mesmo identificador porque um nasceu do outro:

1. **A proposta original** (`ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md`,
 27/07/2026) — **🟢 aprovada e implementada em 16/08/2026** (Programa de
 Implementação executado com autorização direta do responsável pelo
 domínio comercial): `leadEngine.STATUS_LEAD` voltou aos 8 estados, a
 origem do vazamento foi corrigida em `workflowExecutor.js`/
 `workflowDefinitions.js` e o catálogo `leads_catalogos` foi reconciliado
 pela migration 209.

2. **O encerramento oficial** (`ADR-CRM-004_ENCERRAMENTO_OFICIAL.md`,
 03/08/2026) — consolidação das seis fases de investigação do domínio
 comercial. É um documento normativo de conhecimento (princípios,
 limites de agregado, regras de negócio), **não** uma autorização de
 implementação.

**Conclusão prática:** a ADR aprovada já foi aplicada ao código; o
encerramento oficial registra os princípios que qualquer evolução futura
do domínio comercial deve respeitar.

---

## Índice

| ADR | Arquivo | Status | Observação |
|---|---|---|---|
| ADR-CRM-004 (proposta original) | [`adrs/ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md`](adrs/ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md) | 🟢 **Aprovada e implementada (16/08/2026)** | `leadEngine.STATUS_LEAD` voltou aos 8 estados; origem do vazamento corrigida em workflowExecutor.js/workflowDefinitions.js; catálogo reconciliado (migration 209). Ver `WORKFLOW.md` §Seção 1/§Seção 2 (notas de atualização). |
| ADR-CRM-004 (encerramento oficial) | [`adrs/ADR-CRM-004_ENCERRAMENTO_OFICIAL.md`](adrs/ADR-CRM-004_ENCERRAMENTO_OFICIAL.md) | ⚫ **Investigação encerrada e congelada (03/08/2026)** | Consolida princípios, limites de agregado e regras de negócio do domínio comercial. Não autoriza implementação. |
| ADR-009 | [`adrs/ADR-009-Aposentadoria-Workflow-Aprovacao-Simulacao.md`](adrs/ADR-009-Aposentadoria-Workflow-Aprovacao-Simulacao.md) | 🟢 **Aprovada** (Revisão 2, 2026-07-13) | Depreciação (não remoção física) do workflow `APROVACAO_SIMULACAO` (WF-020). |

## Referências cruzadas

- [`WORKFLOW.md`](WORKFLOW.md) — máquinas de estado hoje vigentes da cadeia comercial.
