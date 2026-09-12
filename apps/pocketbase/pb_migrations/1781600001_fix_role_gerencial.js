/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Atualiza o campo role para aceitar 'gerencial'
  const collection = app.findCollectionByNameOrId("users");
  const roleField = collection.fields.getByName("role");
  if (roleField) {
    roleField.values = ["admin", "gerencial", "operacional"];
    app.save(collection);
  }

  // Migra usuários com role 'financeiro' para 'gerencial'
  try {
    const users = app.findRecordsByFilter("users", "role = 'financeiro'", "", 100, 0);
    users.forEach(u => {
      u.set("role", "gerencial");
      app.save(u);
    });
  } catch(e) {}
}, (app) => {});