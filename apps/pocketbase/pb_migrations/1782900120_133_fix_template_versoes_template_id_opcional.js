/// <reference path="../pb_data/types.d.ts" />
// BUG-001 — Corrige bloqueio indevido na exclusão de templates (Modelos/SDP)
//
// CAUSA RAIZ (confirmada em pb_data/data.db):
//   `template_versoes.template_id` foi criado (migration 021) com
//   `required: true` + `cascadeDelete: false`. Assim que um template recebe
//   pelo menos 1 versão registrada (ex.: edição manual logo após duplicar —
//   ver TemplateFormModal.jsx linha 147, motivo "Edição manual"), o
//   PocketBase precisa, ao excluir o template, zerar a referência em
//   template_versoes. Como o campo é obrigatório, ele não pode ficar vazio
//   e a exclusão é BLOQUEADA — mesmo sem nenhum registro em
//   documentos_gerados apontando para o template.
//
//   A UI (GestaoDocumentosPage.jsx) então exibia a mensagem genérica
//   "possuem documentos vinculados", que presumia incorretamente a causa
//   (documentos_gerados), levando à investigação na tabela errada.
//
// CORREÇÃO: tornar template_id opcional (required:false), replicando o
// padrão já usado em documentos_gerados.template_id (required:false +
// cascadeDelete:false). Isso realiza a intenção original documentada no
// comentário da migration 021 ("histórico preservado mesmo se template
// deletado"): ao excluir o template, o PocketBase passa a limpar
// automaticamente a referência em template_versoes em vez de bloquear —
// nome_snapshot/conteudo/versao/motivo do histórico continuam intactos.
migrate((app) => {
  const col = app.findCollectionByNameOrId("pbc_tpl_versoes");
  const field = col.fields.getByName("template_id");
  if (field) {
    field.required = false;
    app.save(col);
    console.log("[133] template_versoes.template_id agora é opcional (required:false).");
  } else {
    console.log("[133] Campo template_id não encontrado em template_versoes — nada a fazer.");
  }
}, (app) => {
  try {
    const col = app.findCollectionByNameOrId("pbc_tpl_versoes");
    const field = col.fields.getByName("template_id");
    if (field) {
      field.required = true;
      app.save(col);
      console.log("[133] Rollback: template_id voltou a required:true.");
    }
  } catch (e) {
    console.error("[133] Rollback falhou:", e.message);
  }
});
