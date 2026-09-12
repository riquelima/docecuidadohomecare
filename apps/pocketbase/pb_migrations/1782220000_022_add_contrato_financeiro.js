/// <reference path="../pb_data/types.d.ts" />
// Sprint 9 — Integração Motor Documental com Contratos
// Adiciona campos financeiros e operacionais à collection contratos:
//
//   valor_mensal          (number)  — valor mensal contratado
//   valor_diario          (number)  — valor diário equivalente
//   forma_cobranca        (select)  — mensal, quinzenal, semanal, diario, avulso
//   dia_vencimento        (number)  — dia do mês para vencimento (1-31)
//   tipo_servico          (text)    — descrição do serviço prestado
//   carga_horaria         (text)    — ex: "12h diurno + 12h noturno"
//   plantoes_mes          (number)  — quantidade de plantões no mês
//   profissional_responsavel (text) — nome do profissional responsável
//   cpf_responsavel_financeiro (text) — CPF do responsável financeiro (cliente_pagador)
//
// Idempotente: verifica campos existentes antes de adicionar.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_contratos");

  const camposExistentes = new Set(collection.fields.map(f => f.name));

  const novoCampo = (def) => {
    if (camposExistentes.has(def.name)) {
      console.log(`[022-contrato-financeiro] Campo '${def.name}' já existe, ignorando.`);
      return null;
    }
    return def;
  };

  const campos = [
    novoCampo({
      "hidden": false,
      "id": "number_ct_vmensal",
      "name": "valor_mensal",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "onlyInt": false,
      "min": null,
      "max": null
    }),
    novoCampo({
      "hidden": false,
      "id": "number_ct_vdiario",
      "name": "valor_diario",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "onlyInt": false,
      "min": null,
      "max": null
    }),
    novoCampo({
      "hidden": false,
      "id": "select_ct_forma",
      "name": "forma_cobranca",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "maxSelect": 1,
      "values": ["mensal", "quinzenal", "semanal", "diario", "avulso"]
    }),
    novoCampo({
      "hidden": false,
      "id": "number_ct_dvenc",
      "name": "dia_vencimento",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "onlyInt": true,
      "min": 1,
      "max": 31
    }),
    novoCampo({
      "hidden": false,
      "id": "text_ct_tpserv",
      "name": "tipo_servico",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0,
      "min": 0,
      "pattern": ""
    }),
    novoCampo({
      "hidden": false,
      "id": "text_ct_cargahor",
      "name": "carga_horaria",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0,
      "min": 0,
      "pattern": ""
    }),
    novoCampo({
      "hidden": false,
      "id": "number_ct_planmes",
      "name": "plantoes_mes",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "onlyInt": true,
      "min": null,
      "max": null
    }),
    novoCampo({
      "hidden": false,
      "id": "text_ct_profres",
      "name": "profissional_responsavel",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0,
      "min": 0,
      "pattern": ""
    }),
    novoCampo({
      "hidden": false,
      "id": "text_ct_cpfrespfin",
      "name": "cpf_responsavel_financeiro",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0,
      "min": 0,
      "pattern": ""
    }),
  ].filter(Boolean);

  if (campos.length === 0) {
    console.log("[022-contrato-financeiro] Todos os campos já existem. Nenhuma alteração necessária.");
    return;
  }

  campos.forEach(campo => collection.fields.add(new Field(campo)));

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[022-contrato-financeiro] Erro ao adicionar campos:", e);
    throw e;
  }
}, (app) => {
  // Rollback: remover os campos adicionados
  const collection = app.findCollectionByNameOrId("pbc_contratos");
  const paraRemover = [
    "valor_mensal", "valor_diario", "forma_cobranca", "dia_vencimento",
    "tipo_servico", "carga_horaria", "plantoes_mes",
    "profissional_responsavel", "cpf_responsavel_financeiro"
  ];
  // API JSVM: FieldsList não possui remove(). Usar removeByName() — não faz nada se não existir.
  paraRemover.forEach(nome => {
    collection.fields.removeByName(nome);
  });
  return app.save(collection);
});
