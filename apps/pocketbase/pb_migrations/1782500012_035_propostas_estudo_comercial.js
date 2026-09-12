/// <reference path="../pb_data/types.d.ts" />
// EPIC-CORE-001 — A Proposta deixa de ser o centro do processo comercial e
// passa a ser "uma publicação do Estudo Comercial": referencia uma versão do
// Estudo, nunca guarda seu próprio cálculo independente (ver
// docs/crm/anexos/ESTUDO_COMERCIAL.md). Campos aditivos, não-destrutivos —
// os campos de precificação já existentes em `propostas` (migration 031)
// permanecem por compatibilidade de leitura (PropostaViewModal, documentos
// gerados) enquanto EPIC-COM-004 (Propostas 2.0, ver ROADMAP_CRM.md) não
// migrar o caminho de leitura para resolver exclusivamente via a relação
// abaixo. Ver ESTUDO_COMERCIAL.md §"Modelo transitório: cálculo único,
// dupla escrita".
migrate((app) => {
  const c = app.findCollectionByNameOrId("propostas");
  const estudos = app.findCollectionByNameOrId("estudos_comerciais");

  if (!c.fields.getByName("estudo_comercial_id")) {
    c.fields.add(new Field({
      "id": "rel_pr_estudo_com", "name": "estudo_comercial_id", "type": "relation",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "cascadeDelete": false, "collectionId": estudos.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
    }));
  }
  if (!c.fields.getByName("estudo_versao")) {
    c.fields.add(new Field({ "id": "num_pr_estudo_versao", "name": "estudo_versao", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true }));
  }

  return app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId("propostas");
  ["rel_pr_estudo_com", "num_pr_estudo_versao"].forEach(id => { try { c.fields.removeById(id); } catch (e) {} });
  return app.save(c);
})
