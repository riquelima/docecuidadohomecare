/// <reference path="../pb_data/types.d.ts" />
// ENV-001 (07/08/2026): mesma correção de identificador da migration
// 1785863643_updated_timeline_events.js — "pbc_tl_events" nunca existiu em
// nenhuma migration commitada; a collection real é "timeline_events"
// (id "pbc_timeline", criada em 1782700003_043_created_timeline_events.js).
// Nenhuma regra de negócio foi alterada.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("timeline_events")

  // update collection data
  unmarshal({
    "updateRule": "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'comercial')"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("timeline_events")

  // update collection data
  unmarshal({
    "updateRule": null
  }, collection)

  return app.save(collection)
})
