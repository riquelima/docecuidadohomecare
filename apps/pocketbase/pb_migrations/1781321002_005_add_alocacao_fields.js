/// <reference path="../pb_data/types.d.ts" />
// Evolui profissional_clientes para "Alocação": além dos valores, passa a
// guardar as condições operacionais do atendimento daquele profissional com
// aquele paciente — tipo de atendimento, escala (ex.: 12x36) e turno.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("profissional_clientes");

  if (!collection.fields.getByName("tipo_atendimento")) {
    collection.fields.add(new Field({
      "id": "text_tatd_001",
      "name": "tipo_atendimento",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "autogeneratePattern": "",
      "max": 0,
      "min": 0,
      "pattern": ""
    }));
  }

  if (!collection.fields.getByName("escala")) {
    collection.fields.add(new Field({
      "id": "text_esc_001",
      "name": "escala",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "autogeneratePattern": "",
      "max": 0,
      "min": 0,
      "pattern": ""
    }));
  }

  if (!collection.fields.getByName("turno")) {
    collection.fields.add(new Field({
      "id": "select_trn_001",
      "name": "turno",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "maxSelect": 1,
      "values": ["diurno", "noturno", "24h"]
    }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("profissional_clientes");
  collection.fields.removeById("text_tatd_001");
  collection.fields.removeById("text_esc_001");
  collection.fields.removeById("select_trn_001");
  return app.save(collection);
})
