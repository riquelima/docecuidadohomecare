/// <reference path="../pb_data/types.d.ts" />
// SDP CUTOVER FINAL · Etapa 3.3 (2026-07-22) — Camada de Workflow Documental
// independente (lib/document-workflow/), que passa a ser a única responsável
// pelas transições de estado de `documentos_gerados` (o DocumentEngine
// aposenta essa responsabilidade — ver relatório da Etapa 3.3).
//
// Duas mudanças ADITIVAS em `documentos_gerados`, nenhuma remove/renomeia
// campo existente, nenhum registro atual é afetado:
//
//   1. `status`: adiciona o valor "excluido" ao select (hoje 8 valores —
//      ver migration 021 — vira 9). Decisão de arquitetura (ver
//      ADR-014-document-center.md D-08, "sem exclusão física pela UI, só
//      Arquivar/Restaurar"): a ação "Excluir" pedida pelo usuário nesta
//      etapa é SOFT DELETE — um estado terminal reversível, distinto de
//      "arquivado" (arquivamento é fim de ciclo de vida normal; exclusão é
//      remoção da listagem por engano/limpeza, mas com histórico e registro
//      preservados — nunca DELETE físico da collection).
//
//   2. `estado_anterior_workflow` (text, opcional): grava o `status` que o
//      documento tinha IMEDIATAMENTE ANTES de ser arquivado ou excluído —
//      permite que "Restaurar" volte ao estado certo (não existe hoje
//      nenhum jeito de saber "de onde" um documento arquivado veio; sem
//      isso, Restaurar teria que adivinhar ou sempre cair num estado fixo).
//      Populado/limpo só pelo novo módulo `lib/document-workflow/index.js` —
//      nenhum outro caminho de escrita usa este campo.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");

  const statusField = collection.fields.getByName("status");
  if (!statusField) {
    throw new Error("[151] Campo 'status' não encontrado em documentos_gerados.");
  }
  if (!statusField.values.includes("excluido")) {
    statusField.values = [...statusField.values, "excluido"];
  } else {
    console.log("[151] valor 'excluido' já presente em status.values, ignorando essa parte.");
  }

  const jaExisteCampo = collection.fields.getByName("estado_anterior_workflow");
  if (!jaExisteCampo) {
    collection.fields.add(new Field({
      "hidden": false,
      "id": "text_dg_estado_anterior_wf",
      "name": "estado_anterior_workflow",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    }));
  } else {
    console.log("[151] Campo 'estado_anterior_workflow' já existe em documentos_gerados, ignorando.");
  }

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[151] Erro ao atualizar documentos_gerados para o Workflow Documental:", e);
    throw e;
  }
}, (app) => {
  // Rollback: remove o campo novo e o valor "excluido" do select (mantém os 8 originais da migration 021).
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  collection.fields.removeByName("estado_anterior_workflow");
  const statusField = collection.fields.getByName("status");
  if (statusField) {
    statusField.values = ["rascunho", "gerado", "em_revisao", "aprovado", "pdf_gerado", "assinado", "arquivado", "cancelado"];
  }
  return app.save(collection);
});
