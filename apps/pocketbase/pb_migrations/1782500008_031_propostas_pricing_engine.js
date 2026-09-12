/// <reference path="../pb_data/types.d.ts" />
// TASK-COM-003 — Integração oficial do Pricing Engine ao módulo de Propostas.
// Adiciona os campos de ENTRADA e SAÍDA do motor de precificação comercial
// (apps/web/src/lib/pricingEngine, EPIC-COM-002) à collection `propostas`.
//
// Decisões de arquitetura (aprovadas antes desta migration):
// - `tipo_precificacao` é um campo NOVO, distinto de `tipo_atendimento`
//   (que descreve o atendimento operacional/assistencial contratado, ex.:
//   "12h Diurno"/"Cobertura" — domínio de Escala). `tipo_precificacao` usa
//   exclusivamente o vocabulário oficial do pricingEngine (TIPOS_ATENDIMENTO)
//   e é o único campo lido por `pricingService.calcularPrecificacaoProposta`.
// - `valor_mensal_estimado` (input manual, digitado pelo usuário) é
//   REMOVIDO e substituído por `valor_mensal` (resultado oficial do motor,
//   nunca digitado à mão) — projeto sem dados em produção, sem necessidade
//   de compatibilidade retroativa.
migrate((app) => {
  const c = app.findCollectionByNameOrId("propostas");

  // valor_mensal_estimado (V1.1, input manual) → substituído por valor_mensal (oficial, calculado).
  try { c.fields.removeById("num_pr_v_mensal"); } catch (e) {}

  if (!c.fields.getByName("tipo_precificacao")) {
    c.fields.add(new Field({
      "id": "select_pr_tipoprecif", "name": "tipo_precificacao", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1,
      "values": ["doze_horas_diario", "vinte_quatro_horas", "segunda_a_sexta", "segunda_a_sabado", "finais_de_semana", "dias_personalizados", "quantidade_personalizada"]
    }));
  }
  if (!c.fields.getByName("valor_plantao")) {
    c.fields.add(new Field({ "id": "num_pr_v_plantao", "name": "valor_plantao", "type": "number", "required": false, "presentable": false, "system": false, "hidden": false, "max": null, "min": 0, "onlyInt": false }));
  }
  if (!c.fields.getByName("periodicidade")) {
    c.fields.add(new Field({ "id": "select_pr_periodicidade", "name": "periodicidade", "type": "select", "required": false, "presentable": false, "system": false, "hidden": false, "maxSelect": 1, "values": ["mensal", "quinzenal", "semanal"] }));
  }
  if (!c.fields.getByName("ciclo")) {
    c.fields.add(new Field({ "id": "select_pr_ciclo", "name": "ciclo", "type": "select", "required": false, "presentable": false, "system": false, "hidden": false, "maxSelect": 1, "values": ["mensal", "quinzenal", "semanal"] }));
  }
  if (!c.fields.getByName("data_inicio_periodo")) {
    c.fields.add(new Field({ "id": "date_pr_inicio_periodo", "name": "data_inicio_periodo", "type": "date", "required": false, "presentable": false, "system": false, "hidden": false, "max": "", "min": "" }));
  }
  if (!c.fields.getByName("data_fim_periodo")) {
    c.fields.add(new Field({ "id": "date_pr_fim_periodo", "name": "data_fim_periodo", "type": "date", "required": false, "presentable": false, "system": false, "hidden": false, "max": "", "min": "" }));
  }
  if (!c.fields.getByName("dias_selecionados")) {
    c.fields.add(new Field({ "id": "json_pr_dias_sel", "name": "dias_selecionados", "type": "json", "required": false, "presentable": false, "system": false, "hidden": false, "maxSize": 2000000 }));
  }
  if (!c.fields.getByName("quantidade_personalizada")) {
    c.fields.add(new Field({ "id": "num_pr_qtd_pers", "name": "quantidade_personalizada", "type": "number", "required": false, "presentable": false, "system": false, "hidden": false, "max": null, "min": 0, "onlyInt": false }));
  }
  if (!c.fields.getByName("exibir_memoria_calculo")) {
    c.fields.add(new Field({ "id": "bool_pr_exibir_mem", "name": "exibir_memoria_calculo", "type": "bool", "required": false, "presentable": false, "system": false, "hidden": false }));
  }
  if (!c.fields.getByName("quantidade_plantoes")) {
    c.fields.add(new Field({ "id": "num_pr_qtd_plantoes", "name": "quantidade_plantoes", "type": "number", "required": false, "presentable": false, "system": false, "hidden": false, "max": null, "min": 0, "onlyInt": true }));
  }
  if (!c.fields.getByName("valor_mensal")) {
    c.fields.add(new Field({ "id": "num_pr_v_mensal_oficial", "name": "valor_mensal", "type": "number", "required": false, "presentable": false, "system": false, "hidden": false, "max": null, "min": 0, "onlyInt": false }));
  }
  if (!c.fields.getByName("valor_por_periodo")) {
    c.fields.add(new Field({ "id": "num_pr_v_periodo", "name": "valor_por_periodo", "type": "number", "required": false, "presentable": false, "system": false, "hidden": false, "max": null, "min": 0, "onlyInt": false }));
  }
  if (!c.fields.getByName("valor_por_ciclo")) {
    c.fields.add(new Field({ "id": "num_pr_v_ciclo", "name": "valor_por_ciclo", "type": "number", "required": false, "presentable": false, "system": false, "hidden": false, "max": null, "min": 0, "onlyInt": false }));
  }
  if (!c.fields.getByName("memoria_calculo")) {
    c.fields.add(new Field({ "id": "json_pr_memoria", "name": "memoria_calculo", "type": "json", "required": false, "presentable": false, "system": false, "hidden": false, "maxSize": 2000000 }));
  }
  if (!c.fields.getByName("observacoes_precificacao")) {
    c.fields.add(new Field({ "id": "json_pr_obs_precif", "name": "observacoes_precificacao", "type": "json", "required": false, "presentable": false, "system": false, "hidden": false, "maxSize": 2000000 }));
  }
  if (!c.fields.getByName("configuracao_comercial")) {
    c.fields.add(new Field({ "id": "json_pr_config_com", "name": "configuracao_comercial", "type": "json", "required": false, "presentable": false, "system": false, "hidden": false, "maxSize": 2000000 }));
  }

  return app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId("propostas");
  ["select_pr_tipoprecif", "num_pr_v_plantao", "select_pr_periodicidade", "select_pr_ciclo", "date_pr_inicio_periodo", "date_pr_fim_periodo", "json_pr_dias_sel", "num_pr_qtd_pers", "bool_pr_exibir_mem", "num_pr_qtd_plantoes", "num_pr_v_mensal_oficial", "num_pr_v_periodo", "num_pr_v_ciclo", "json_pr_memoria", "json_pr_obs_precif", "json_pr_config_com"]
    .forEach(id => { try { c.fields.removeById(id); } catch (e) {} });
  if (!c.fields.getByName("valor_mensal_estimado")) {
    c.fields.add(new Field({ "id": "num_pr_v_mensal", "name": "valor_mensal_estimado", "type": "number", "required": false, "presentable": false, "system": false, "hidden": false, "max": null, "min": null, "onlyInt": false }));
  }
  return app.save(c);
})
