/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Pacientes: nome como presentable
  const pacientes = app.findCollectionByNameOrId("pacientes");
  const nomeField = pacientes.fields.getByName("nome");
  if (nomeField) { nomeField.presentable = true; }
  app.save(pacientes);

  // Cuidadoras: nome como presentable  
  const cuidadoras = app.findCollectionByNameOrId("cuidadoras");
  const nomeCuid = cuidadoras.fields.getByName("nome");
  if (nomeCuid) { nomeCuid.presentable = true; }
  app.save(cuidadoras);

  return;
}, (app) => {
  const pacientes = app.findCollectionByNameOrId("pacientes");
  const nomeField = pacientes.fields.getByName("nome");
  if (nomeField) { nomeField.presentable = false; }
  app.save(pacientes);
})
