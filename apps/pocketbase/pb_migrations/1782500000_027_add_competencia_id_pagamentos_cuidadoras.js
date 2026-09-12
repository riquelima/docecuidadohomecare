/// <reference path="../pb_data/types.d.ts" />
// EPIC-FIN-002 (Fase 2) — prepara pagamentos_cuidadoras para a futura entidade
// Competência. Campo opcional (required:false), sem valor padrão, sem
// impacto em nenhum registro existente e sem nenhum consumidor ainda —
// nenhum código lê ou grava este campo até a implementação real de
// Competências. cascadeDelete:false: apagar uma competência não deve apagar
// pagamentos já consolidados.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pagamentos_cuidadoras");
  const competenciasCollection = app.findCollectionByNameOrId("competencias");

  if (!collection.fields.getByName("competencia_id")) {
    collection.fields.add(new Field({
      "id": "relation_pagcomp_001",
      "name": "competencia_id",
      "type": "relation",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "cascadeDelete": false,
      "collectionId": competenciasCollection.id,
      "maxSelect": 1,
      "minSelect": 0,
      "displayFields": []
    }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pagamentos_cuidadoras");
  collection.fields.removeById("relation_pagcomp_001");
  return app.save(collection);
})
