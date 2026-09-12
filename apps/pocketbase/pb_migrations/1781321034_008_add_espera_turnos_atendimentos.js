/// <reference path="../pb_data/types.d.ts" />
// PA-3.1.1 — expectativa operacional EXPLÍCITA no atendimento (gerada pelo Plano).
// A Escala passa a ler a expectativa do próprio atendimento, sem depender da
// modalidade do paciente. Aditivo: registros antigos ficam com false (e caem no
// fallback da grade do paciente no classificador).
migrate((app) => {
  const c = app.findCollectionByNameOrId("atendimentos");
  const addBool = (id, name) => { if (!c.fields.getByName(name)) c.fields.add(new Field({ "id": id, "name": name, "type": "bool", "required": false, "presentable": false, "system": false, "hidden": false })); };
  addBool("bool_at_esp_d", "espera_diurno");
  addBool("bool_at_esp_n", "espera_noturno");
  addBool("bool_at_esp_p", "espera_parcial");
  return app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId("atendimentos");
  ["bool_at_esp_d", "bool_at_esp_n", "bool_at_esp_p"].forEach(id => { try { c.fields.removeById(id); } catch (e) {} });
  return app.save(c);
})
