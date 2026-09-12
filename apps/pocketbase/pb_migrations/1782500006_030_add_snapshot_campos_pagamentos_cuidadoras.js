/// <reference path="../pb_data/types.d.ts" />
// TASK-FIN-025 — rastreabilidade de Pagamento até o Snapshot que o originou.
// `snapshot_id`/`snapshot_versao` são opcionais no schema (registros
// legados, gerados pelo fluxo manual "Consolidar Mês", continuam válidos sem
// eles) — a obrigatoriedade é imposta em tempo de escrita por
// `competenciaGeracaoFinanceiraService`, nunca pela migration.
//
// Índice único (competencia_id, snapshot_versao, cuidadora_id): garante, no
// próprio banco, que a mesma versão de Snapshot nunca gera dois pagamentos
// para a mesma cuidadora na mesma Competência — defesa em profundidade além
// da checagem de idempotência feita em memória pelo service (protege até
// contra duas gerações concorrentes). SQLite trata cada NULL como distinto
// em índices únicos, então os milhares de registros legados sem
// competencia_id/snapshot_versao (todos NULL) não colidem entre si.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pagamentos_cuidadoras");
  const snapshots = app.findCollectionByNameOrId("pbc_competencia_snapshots");

  if (!collection.fields.getByName("snapshot_id")) {
    collection.fields.add(new Field({
      "id": "relation_pagsnap_001",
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
      "id": "number_pagsnap_versao",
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

  // Auditoria por lançamento (TASK-FIN-025): quem/onde disparou a geração.
  // "data" já existe (`created`, autodate); "versão" já é `snapshot_versao`.
  if (!collection.fields.getByName("gerado_por")) {
    collection.fields.add(new Field({
      "id": "text_pagsnap_geradopor", "name": "gerado_por", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }
  if (!collection.fields.getByName("origem_geracao")) {
    collection.fields.add(new Field({
      "id": "text_pagsnap_origem", "name": "origem_geracao", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  collection.addIndex("idx_pag_comp_snap_versao_cuidadora", true, ["competencia_id", "snapshot_versao", "cuidadora_id"], "");

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pagamentos_cuidadoras");
  collection.fields.removeById("relation_pagsnap_001");
  collection.fields.removeById("number_pagsnap_versao");
  collection.fields.removeById("text_pagsnap_geradopor");
  collection.fields.removeById("text_pagsnap_origem");
  collection.removeIndex("idx_pag_comp_snap_versao_cuidadora");
  return app.save(collection);
})
