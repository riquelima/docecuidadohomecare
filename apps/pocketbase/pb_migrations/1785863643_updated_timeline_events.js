/// <reference path="../pb_data/types.d.ts" />
// ENV-001 (07/08/2026): a collection referenciada aqui era "pbc_tl_events",
// um id que nunca existiu em nenhuma migration commitada — a collection real
// (criada em 1782700003_043_created_timeline_events.js) tem id "pbc_timeline"
// e nome "timeline_events". Em um banco criado do zero a partir das
// migrations, o id errado fazia esta migration falhar com
// "sql: no rows in result set" e o PocketBase nunca subia. Corrigido para
// usar o identificador real da collection. Nenhuma regra de negócio foi
// alterada — a mudança de deleteRule abaixo é idêntica à original.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("timeline_events")

  // update collection data
  unmarshal({
    "deleteRule": "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'comercial')"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("timeline_events")

  // update collection data
  unmarshal({
    "deleteRule": null
  }, collection)

  return app.save(collection)
})
