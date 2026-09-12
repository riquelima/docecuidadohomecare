/// <reference path="../pb_data/types.d.ts" />
// SDP CUTOVER FINAL — Documento Vivo (contratos_documento) migra o motor de
// RENDERIZAÇÃO do DocumentEngine para a SDP, sem alterar nada da arquitetura
// própria do Editor Contratual (versionamento em contratos_documento_versoes,
// checklist/revisão, Workflow Jurídico de 8 estados — tudo isso permanece
// intacto e é uma exceção arquitetural legítima: Documento Vivo é um EDITOR
// de rascunho, não um gerador de artefato final; nunca produz um
// `documentos_gerados`/Documento Lógico e nunca entra na Central de
// Documentos — ver ADR_DOCUMENTO_VIVO.md).
//
// CAUSA RAIZ do bloqueio estrutural (não só de código): `template_id`
// (migration 099) nasceu como relation OBRIGATÓRIA apontando só para a
// collection legada `templates`. Isso impede fisicamente gravar um
// documento vivo materializado a partir de um template do SDP Registry
// (`sdp_templates`, coleção diferente) — o PocketBase rejeitaria a relação.
//
// CORREÇÃO (Opção A — relation real, preferida sobre um identificador
// paralelo em texto): 1) `template_id` passa a opcional (mesmo padrão já
// usado em `documentos_gerados.template_id` e `template_versoes.template_id`,
// migration 133) — preservado só para documentos vivos JÁ existentes,
// materializados antes desta migration (histórico intacto, nunca
// retroativamente migrado); 2) novo campo `sdp_template_id`, relation real
// para `sdp_templates` (a mesma collection que já é a fonte de verdade do
// Template Registry para todo o resto da SDP) — não um código/versão em
// texto solto: a collection `templates` deixa de ser a origem da verdade
// para documentos vivos criados a partir de agora, sem inventar um segundo
// mecanismo de identidade. A versão usada no momento da materialização
// continua registrada de forma imutável em `manifesto_documento.template.
// versao` (JSON já existente, Bloco C.2) — não duplicada em coluna própria,
// já que `sdp_templates.versao_atual` é mutável (versão CORRENTE do
// template, não a de quando este documento nasceu).
migrate((app) => {
  const col = app.findCollectionByNameOrId("pbc_contratos_documento");
  const sdpTemplates = app.findCollectionByNameOrId("pbc_sdp_templates");

  const campoTemplateId = col.fields.getByName("template_id");
  if (campoTemplateId) {
    campoTemplateId.required = false;
    console.log("[152] contratos_documento.template_id agora é opcional (required:false).");
  } else {
    console.log("[152] Campo template_id não encontrado em contratos_documento — nada a fazer aqui.");
  }

  if (!col.fields.getByName("sdp_template_id")) {
    col.fields.add(new Field({
      "hidden": false,
      "id": "relation_ctrdoc_sdp_template",
      "name": "sdp_template_id",
      "presentable": true,
      "primaryKey": false,
      "required": false,
      "system": false,
      "type": "relation",
      "cascadeDelete": false,
      "collectionId": sdpTemplates.id,
      "displayFields": [],
      "maxSelect": 1, "minSelect": 0
    }));
    console.log("[152] Campo 'sdp_template_id' (relation → sdp_templates) adicionado a contratos_documento.");
  }

  const indexesAtuais = col.indexes || [];
  if (!indexesAtuais.some((sql) => sql.includes("idx_ctrdoc_sdp_template"))) {
    col.indexes = [
      ...indexesAtuais,
      "CREATE INDEX `idx_ctrdoc_sdp_template` ON `contratos_documento` (`sdp_template_id`)",
    ];
  }

  try {
    return app.save(col);
  } catch (e) {
    console.error("[152] Erro ao migrar contratos_documento para SDP:", e);
    throw e;
  }
}, (app) => {
  try {
    const col = app.findCollectionByNameOrId("pbc_contratos_documento");
    const campoTemplateId = col.fields.getByName("template_id");
    if (campoTemplateId) campoTemplateId.required = true;
    col.fields.removeByName("sdp_template_id");
    col.indexes = (col.indexes || []).filter((sql) => !sql.includes("idx_ctrdoc_sdp_template"));
    app.save(col);
    console.log("[152] Rollback: contratos_documento voltou ao estado pré-SDP.");
  } catch (e) {
    console.error("[152] Rollback falhou:", e.message);
  }
});
