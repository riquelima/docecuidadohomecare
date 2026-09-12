/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Campos de contato para cuidadoras
  const cuidadoras = app.findCollectionByNameOrId("cuidadoras");
  ["cpf","telefone","email","endereco"].forEach(f => {
    if (!cuidadoras.fields.getByName(f)) {
      cuidadoras.fields.add(new TextField({ name: f, required: false }));
    }
  });
  app.save(cuidadoras);

  // Campos de contato para pacientes
  const pacientes = app.findCollectionByNameOrId("pacientes");
  ["cpf","telefone","email","endereco"].forEach(f => {
    if (!pacientes.fields.getByName(f)) {
      pacientes.fields.add(new TextField({ name: f, required: false }));
    }
  });
  app.save(pacientes);
}, (app) => {
  ["cuidadoras","pacientes"].forEach(col => {
    const c = app.findCollectionByNameOrId(col);
    ["cpf","telefone","email","endereco"].forEach(f => {
      if (c.fields.getByName(f)) c.fields.removeByName(f);
    });
    app.save(c);
  });
})
