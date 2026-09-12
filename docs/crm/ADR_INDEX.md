# ADR_INDEX.md — Índice de ADRs do CRM

---

## ⚠️ Leia isto antes de qualquer coisa: existem DUAS ADRs com o número "ADR-CRM-004"

Não é duplicidade acidental — são dois documentos de naturezas diferentes
que compartilham o mesmo identificador porque um nasceu do outro:

1. **A proposta original** (`ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md`,
 27/07/2026) — **🟢 aprovada e implementada em 16/08/2026** (Programa de
 Implementação executado com autorização direta do responsável pelo
 domínio comercial). Ver `CHANGELOG_INTERNO.md` e o relatório final da
 implementação para o detalhamento completo (arquivos alterados,
 migration 209, testes).

**Conclusão prática:** nenhuma das duas autoriza alterar `WORKFLOW.md`/`PIPELINE_COMERCIAL.md` hoje.

---

## Índice

| ADR | Arquivo | Status | Observação |
|---|---|---|---|
| ADR-CRM-004 (proposta original) | [`adrs/ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md`](adrs/ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md) | 🟢 **Aprovada e implementada (16/08/2026)** | `leadEngine.STATUS_LEAD` voltou aos 8 estados; origem do vazamento corrigida em workflowExecutor.js/workflowDefinitions.js; catálogo reconciliado (migration 209). Ver `WORKFLOW.md` §1/§2 (notas de atualização) e o relatório final da implementação. |
| ADR-009 | [`adrs/ADR-009-Aposentadoria-Workflow-Aprovacao-Simulacao.md`](adrs/ADR-009-Aposentadoria-Workflow-Aprovacao-Simulacao.md) | 🟢 **Aprovada** (Revisão 2, 2026-07-13) | Depreciação (não remoção física) do workflow `APROVACAO_SIMULACAO` (WF-020). |

## Referências cruzadas

- [`WORKFLOW.md`](WORKFLOW.md) — documento hoje vigente que a ADR-CRM-004 (proposta) planeja substituir em parte.
