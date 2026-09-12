/// <reference path="../pb_data/types.d.ts" />
// TASK-CRM-004+ — Altura e Peso do paciente (aba Paciente do Lead), pedido do
// usuário para calcular o IMC direto na tela de pré-cadastro. Mesmo padrão
// aditivo da migration 047 (expand_leads_precadastro_completo): 2 campos
// number novos, opcionais, sem valor default. O IMC em si NÃO é persistido —
// é sempre recalculado no frontend a partir de altura/peso (mesmo padrão já
// usado para "Idade", calculada ao vivo a partir de paciente_data_nascimento,
// nunca gravada como campo próprio).
migrate((app) => {
  const c = app.findCollectionByNameOrId("leads");

  const campos = [
    { id: "num_ld_pac_altura", name: "paciente_altura", type: "number" }, // metros (ex.: 1.75)
    { id: "num_ld_pac_peso",   name: "paciente_peso",   type: "number" }, // quilogramas (ex.: 78.5)
  ];

  campos.forEach(campo => {
    if (!c.fields.getByName(campo.name)) {
      c.fields.add(new Field({
        "id": campo.id,
        "name": campo.name,
        "type": "number",
        "required": false,
        "presentable": false,
        "system": false,
        "hidden": false,
        "max": null,
        "min": 0,
        "onlyInt": false,
      }));
    }
  });

  app.save(c);
  console.log("[057] Leads: adicionados paciente_altura (m) e paciente_peso (kg) para cálculo de IMC.");
}, (app) => {
  const c = app.findCollectionByNameOrId("leads");
  ["num_ld_pac_altura", "num_ld_pac_peso"].forEach(id => { try { c.fields.removeById(id); } catch (e) {} });
  app.save(c);
});
