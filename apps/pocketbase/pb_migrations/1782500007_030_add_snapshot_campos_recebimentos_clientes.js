/// <reference path="../pb_data/types.d.ts" />
// TASK-FIN-025 — rastreabilidade de Recebimento até o Snapshot que o
// originou, mais a referência de Contrato exigida pela tarefa ("quando
// aplicável" — opcional, pois nem todo paciente/atendimento tem
// necessariamente um contrato vigente resolvido no momento da apuração,
// mesmo achado já documentado em TASK-FIN-021/022).
//
// `snapshot_id`/`snapshot_versao`/`contrato_id` são opcionais no schema
// (registros legados do fluxo manual "Consolidar Mês" continuam válidos sem
// eles) — a obrigatoriedade de snapshot_id/snapshot_versao é imposta em
// tempo de escrita por `competenciaGeracaoFinanceiraService`, nunca pela
// migration.
//
// Índice único (competencia_id, snapshot_versao, paciente_id): garante, no
// próprio banco, que a mesma versão de Snapshot nunca gera dois recebimentos
// para o mesmo paciente na mesma Competência — defesa em profundidade além
// da checagem de idempotência em memória do service.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("recebimentos_clientes");
  const snapshots = app.findCollectionByNameOrId("pbc_competencia_snapshots");
  const contratos = app.findCollectionByNameOrId("pbc_contratos");

  if (!collection.fields.getByName("snapshot_id")) {
    collection.fields.add(new Field({
      "id": "relation_recsnap_001",
      "name": "snapshot_id",
      "type": "relation",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "cascadeDelete": false,
      "collectionId": snapshots.id,
      "maxSelect": 1,
      "minSelect": 0,
      "displayFields": []
    }));
  }

  if (!collection.fields.getByName("snapshot_versao")) {
    collection.fields.add(new Field({
      "id": "number_recsnap_versao",
      "name": "snapshot_versao",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "min": 1,
      "max": null,
      "onlyInt": true
    }));
  }

  if (!collection.fields.getByName("contrato_id")) {
    collection.fields.add(new Field({
      "id": "relation_reccontrato_001",
      "name": "contrato_id",
      "type": "relation",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "cascadeDelete": false,
      "collectionId": contratos.id,
      "maxSelect": 1,
      "minSelect": 0,
      "displayFields": []
    }));
  }

  // Auditoria por lançamento (TASK-FIN-025): quem/onde disparou a geração.
  // "data" já existe (`created`, autodate); "versão" já é `snapshot_versao`.
  if (!collection.fields.getByName("gerado_por")) {
    collection.fields.add(new Field({
      "id": "text_recsnap_geradopor", "name": "gerado_por", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }
  if (!collection.fields.getByName("origem_geracao")) {
    collection.fields.add(new Field({
      "id": "text_recsnap_origem", "name": "origem_geracao", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  collection.addIndex("idx_rec_comp_snap_versao_paciente", true, ["competencia_id", "snapshot_versao", "paciente_id"], "");

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("recebimentos_clientes");
  collection.fields.removeById("relation_recsnap_001");
  collection.fields.removeById("number_recsnap_versao");
  collection.fields.removeById("relation_reccontrato_001");
  collection.fields.removeById("text_recsnap_geradopor");
  collection.fields.removeById("text_recsnap_origem");
  collection.removeIndex("idx_rec_comp_snap_versao_paciente");
  return app.save(collection);
})
