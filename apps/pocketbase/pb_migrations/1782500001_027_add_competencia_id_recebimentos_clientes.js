/// <reference path="../pb_data/types.d.ts" />
// EPIC-FIN-002 (Fase 2) — prepara recebimentos_clientes para a futura entidade
// Competência. Campo opcional (required:false), sem valor padrão, sem
// impacto em nenhum registro existente e sem nenhum consumidor ainda —
// nenhum código lê ou grava este campo até a implementação real de
// Competências. cascadeDelete:false: apagar uma competência não deve apagar
// recebimentos já consolidados.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("recebimentos_clientes");
  const competenciasCollection = app.findCollectionByNameOrId("competencias");

  if (!collection.fields.getByName("competencia_id")) {
    collection.fields.add(new Field({
      "id": "relation_reccomp_001",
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
  const collection = app.findCollectionByNameOrId("recebimentos_clientes");
  collection.fields.removeById("relation_reccomp_001");
  return app.save(collection);
})
