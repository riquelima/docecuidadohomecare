/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 054 — Workflow por Estados do Versionamento de Propostas
// (TASK-HML-007 — Homologação Definitiva do Versionamento de Propostas / DEC-005)
// ═══════════════════════════════════════════════════════════════════════════════
//
// DECISÃO ARQUITETURAL (DEC-005, ADR-D033): o PocketBase não oferece
// transação multi-collection — em vez de simular rollback "best effort",
// operações que tocam múltiplas collections passam a seguir o padrão
// "Workflow por Estados + Operações Idempotentes": o registro em progresso
// fica visível em um estado intermediário (`processando_versionamento`),
// nunca invisível/perdido, e pode ser retomado ou cancelado explicitamente.
//
// Campos adicionados a `propostas`:
//   - status: novo valor "processando_versionamento" (select existente).
//   - workflow_etapa (text): última etapa executada/tentada do workflow
//     (ex.: "copiando_itens", "validando", "atualizando_v1"...).
//   - workflow_erro (text): mensagem do erro que interrompeu o workflow,
//     se houver — exibida na UI de recuperação.
//   - workflow_origem_id (text): id da proposta (versão anterior) da qual
//     esta versão está sendo gerada — só relevante enquanto
//     status = processando_versionamento.
//   - workflow_iniciado_em (date): quando o workflow começou.
//   - workflow_travado_em (date): marcado na versão ANTERIOR (V1) enquanto
//     sua nova versão está sendo processada — mitiga (não elimina; PocketBase
//     não tem compare-and-swap) o risco de duplo-clique gerar 2 versões.
//   - workflow_payload (json): cópia dos itens editados pendentes de
//     sincronização — permite retomar o workflow sem pedir ao usuário para
//     digitar tudo de novo. Limpo ao concluir com sucesso.
//
// Aditivo — não remove/altera nenhum campo ou valor existente.
// ═══════════════════════════════════════════════════════════════════════════════
migrate((app) => {
  const c = app.findCollectionByNameOrId("propostas");

  const statusField = c.fields.getByName("status");
  if (statusField && !statusField.values.includes("processando_versionamento")) {
    statusField.values = [...statusField.values, "processando_versionamento"];
  }

  const novosCampos = [
    { id: "text_pr_wf_etapa", name: "workflow_etapa", type: "text", max: 100 },
    { id: "text_pr_wf_erro", name: "workflow_erro", type: "text", max: 2000 },
    { id: "text_pr_wf_origem", name: "workflow_origem_id", type: "text", max: 50 },
  ];
  for (const cfg of novosCampos) {
    if (!c.fields.getByName(cfg.name)) {
      c.fields.add(new Field({
        id: cfg.id, name: cfg.name, type: "text",
        required: false, presentable: false, system: false, hidden: false,
        max: cfg.max,
      }));
    }
  }

  if (!c.fields.getByName("workflow_iniciado_em")) {
    c.fields.add(new Field({
      id: "date_pr_wf_inicio", name: "workflow_iniciado_em", type: "date",
      required: false, presentable: false, system: false, hidden: false,
    }));
  }
  if (!c.fields.getByName("workflow_travado_em")) {
    c.fields.add(new Field({
      id: "date_pr_wf_lock", name: "workflow_travado_em", type: "date",
      required: false, presentable: false, system: false, hidden: false,
    }));
  }
  if (!c.fields.getByName("workflow_payload")) {
    c.fields.add(new Field({
      id: "json_pr_wf_payload", name: "workflow_payload", type: "json",
      required: false, presentable: false, system: false, hidden: false, maxSize: 1000000,
    }));
  }

  app.save(c);
  console.log("[054] Propostas: campos de workflow de versionamento adicionados.");
}, (app) => {
  const c = app.findCollectionByNameOrId("propostas");
  const statusField = c.fields.getByName("status");
  if (statusField) statusField.values = statusField.values.filter((v) => v !== "processando_versionamento");
  for (const id of ["text_pr_wf_etapa", "text_pr_wf_erro", "text_pr_wf_origem", "date_pr_wf_inicio", "date_pr_wf_lock", "json_pr_wf_payload"]) {
    try { c.fields.removeById(id); } catch (e) {}
  }
  app.save(c);
});
