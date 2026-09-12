/// <reference path="../pb_data/types.d.ts" />
// TASK-CRM-003 — Aditivo Contratual (Fluxo 001, etapa pós-Contrato).
//
// Cria a collection `contrato_aditivos`: formaliza alteração de escopo/valor
// ou reajuste em um Contrato Vigente, com vínculo ao contrato original,
// numeração própria e ciclo de vida simples (mesmo padrão dos outros 3
// níveis do CRM — rascunho até vigente/cancelado).
//
// Diferente de `reajustes_contratos` (migration 004): aquela collection é
// vinculada a `paciente_id` e só ajusta `pacientes.valor_diario` (workflow
// REAJUSTE_CONTRATUAL) — não tem vínculo com `contratos`, não tem status,
// não gera documento. `contrato_aditivos` é uma entidade nova e distinta,
// vinculada a `contrato_id`, cobrindo o pedido do usuário (aditivo formal do
// Contrato, gerando o documento "Aditivo Contratual" já seedado na migration
// 070, nunca usado até agora).
//
// Baseado no spec docs/crm/anexos/ADITIVO_CONTRATUAL.md —
// MVP cobre: vínculo com contrato original, numeração própria, motivo,
// alterações, histórico (múltiplos aditivos por contrato), status.
// Fora do MVP (registrado, não implementado agora): assinatura eletrônica,
// integração ISA — não existem no sistema hoje.
migrate((app) => {
  const contratosCollection = app.findCollectionByNameOrId("contratos");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_adit_id",
        "max": 15,
        "min": 15,
        "name": "id",
        "pattern": "^[a-z0-9]+$",
        "presentable": false,
        "primaryKey": true,
        "required": true,
        "system": true,
        "type": "text"
      },
      { "hidden": false, "id": "relation_adit_contrato", "name": "contrato_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": true, "collectionId": contratosCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "text_adit_numero", "name": "numero", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_adit_motivo", "name": "motivo", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "select", "maxSelect": 1, "values": ["reajuste_valor", "mudanca_escopo", "outro"] },
      { "hidden": false, "id": "text_adit_alteracoes", "name": "alteracoes", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "number_adit_valor_anterior", "name": "valor_anterior", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "number", "max": null, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "number_adit_valor_novo", "name": "valor_novo", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "number", "max": null, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "date_adit_vigencia", "name": "data_vigencia", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "select_adit_status", "name": "status", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "select", "maxSelect": 1, "values": ["rascunho", "emitido", "assinado", "vigente", "cancelado"] },
      { "hidden": false, "id": "text_adit_observacoes", "name": "observacoes", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_adit_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate_adit_updated", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_contrato_aditivos",
    "indexes": [],
    "listRule": "@request.auth.id != ''",
    "name": "contrato_aditivos",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''"
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("[083-contrato-aditivos] Collection already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("pbc_contrato_aditivos");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("[083-contrato-aditivos] Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
