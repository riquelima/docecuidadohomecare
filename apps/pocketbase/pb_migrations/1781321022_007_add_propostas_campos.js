/// <reference path="../pb_data/types.d.ts" />
// Propostas V1.1 — campos estruturais adicionais (aditivo, não altera o atual).
// Responsável financeiro, tipo de atendimento, início previsto e resumo financeiro.
migrate((app) => {
  const c = app.findCollectionByNameOrId("propostas");
  const addText = (id, name) => { if (!c.fields.getByName(name)) c.fields.add(new Field({ "id": id, "name": name, "type": "text", "required": false, "presentable": false, "system": false, "hidden": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" })); };
  const addNum = (id, name) => { if (!c.fields.getByName(name)) c.fields.add(new Field({ "id": id, "name": name, "type": "number", "required": false, "presentable": false, "system": false, "hidden": false, "max": null, "min": null, "onlyInt": false })); };

  addText("text_pr_resp_fin", "responsavel_financeiro");
  addText("text_pr_tel_fin", "telefone_financeiro");
  addText("text_pr_email_fin", "email_financeiro");

  if (!c.fields.getByName("tipo_atendimento")) {
    c.fields.add(new Field({
      "id": "select_pr_tipoatend", "name": "tipo_atendimento", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["12h_diurno", "12h_noturno", "24h", "fim_de_semana", "cobertura", "avulso", "personalizado"]
    }));
  }

  if (!c.fields.getByName("inicio_previsto_atendimento")) {
    c.fields.add(new Field({ "id": "date_pr_inicio_prev", "name": "inicio_previsto_atendimento", "type": "date", "required": false, "presentable": false, "system": false, "hidden": false, "max": "", "min": "" }));
  }

  addNum("num_pr_v_mensal", "valor_mensal_estimado");
  addNum("num_pr_v_equip", "valor_equipamentos");
  addNum("num_pr_v_insumos", "valor_insumos");
  addNum("num_pr_v_implant", "valor_implantacao");

  return app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId("propostas");
  ["text_pr_resp_fin", "text_pr_tel_fin", "text_pr_email_fin", "select_pr_tipoatend", "date_pr_inicio_prev", "num_pr_v_mensal", "num_pr_v_equip", "num_pr_v_insumos", "num_pr_v_implant"]
    .forEach(id => { try { c.fields.removeById(id); } catch (e) {} });
  return app.save(c);
})
