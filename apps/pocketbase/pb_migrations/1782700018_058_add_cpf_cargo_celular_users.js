/// <reference path="../pb_data/types.d.ts" />
// TASK-USR-001 — Cadastro de usuário deve conter, para TODOS os perfis:
// Nome completo (já existe: campo "name" da auth collection), CPF, Cargo,
// Celular e Email (já existe: campo "email"). Esta migration adiciona os 3
// campos que ainda faltavam — cpf, cargo, celular — na collection "users".
//
// Aditiva e reversível, mesmo padrão da 057 (add_altura_peso_leads). Os
// campos são criados como NÃO obrigatórios no schema do PocketBase de
// propósito: usuários já existentes não têm esses dados preenchidos e, se o
// campo fosse "required" no banco, qualquer atualização futura de um usuário
// antigo (ex.: trocar apenas o perfil de acesso) seria rejeitada até alguém
// preencher CPF/Cargo/Celular retroativamente — quebrando o módulo de Usuários
// para contas legadas. A obrigatoriedade "para criação/edição de todos os
// perfis" pedida pelo usuário é aplicada na camada de UI (UserFormModal, em
// UsuariosPage.jsx), que já bloqueia o submit sem esses 3 campos — sem expor
// o sistema ao risco de travar dados legados.
migrate((app) => {
  const c = app.findCollectionByNameOrId("users");

  const campos = [
    { id: "txt_usr_cpf",     name: "cpf",     max: 14 }, // "000.000.000-00"
    { id: "txt_usr_cargo",   name: "cargo",   max: 100 },
    { id: "txt_usr_celular", name: "celular", max: 20 }, // "(11) 91234-5678"
  ];

  campos.forEach(campo => {
    if (!c.fields.getByName(campo.name)) {
      c.fields.add(new Field({
        "id": campo.id,
        "name": campo.name,
        "type": "text",
        "required": false,
        "presentable": false,
        "system": false,
        "hidden": false,
        "min": 0,
        "max": campo.max,
        "pattern": "",
      }));
    }
  });

  app.save(c);
  console.log("[058] Users: adicionados cpf, cargo e celular (obrigatórios via UI em UserFormModal).");
}, (app) => {
  const c = app.findCollectionByNameOrId("users");
  ["txt_usr_cpf", "txt_usr_cargo", "txt_usr_celular"].forEach(id => { try { c.fields.removeById(id); } catch (e) {} });
  app.save(c);
});
