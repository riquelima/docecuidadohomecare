/// <reference path="../pb_data/types.d.ts" />
// PA-1 — Itens do Plano Assistencial (linhas operacionais). Pertencem a UMA versão.
migrate((app) => {
  const planos = app.findCollectionByNameOrId("planos_assistenciais");
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "plano_itens",
    "type": "base",
    "system": false,
    "id": "pbc_plano_itens",
    "indexes": [ "CREATE INDEX `idx_planoitens_plano` ON `plano_itens` (`plano_assistencial_id`)" ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_pli_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "rel_pli_plano", "name": "plano_assistencial_id", "type": "relation", "required": true, "presentable": false, "system": false, "cascadeDelete": true, "collectionId": planos.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "select_pli_natureza", "name": "natureza", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["modalidade_assistencial", "servico_assistencial", "recurso_material"] },
      { "hidden": false, "id": "select_pli_modalidade", "name": "modalidade", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["24h", "12h_diurno", "12h_noturno", "8h", "fim_de_semana", "cobertura", "avulso"] },
      { "hidden": false, "id": "select_pli_servico", "name": "servico", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["supervisao_enfermagem", "fisioterapia", "nutricao", "fonoaudiologia", "psicologia", "terapia_ocupacional", "outros"] },
      { "hidden": false, "id": "select_pli_recurso", "name": "recurso", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["equipamento", "insumo"] },
      { "hidden": false, "id": "text_pli_desc", "name": "descricao", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_pli_perfil", "name": "perfil_profissional_requerido", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["cuidador", "tecnico_enfermagem", "auxiliar_enfermagem", "enfermeiro", "fisioterapeuta", "nutricionista", "fonoaudiologo"] },
      { "hidden": false, "id": "select_pli_freq", "name": "frequencia", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["diaria", "semanal", "quinzenal", "mensal", "a_cada_x_dias", "personalizada"] },
      { "hidden": false, "id": "num_pli_intervalo", "name": "intervalo_dias", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "select_pli_dias", "name": "dias_semana", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 7, "values": ["seg", "ter", "qua", "qui", "sex", "sab", "dom"] },
      { "hidden": false, "id": "select_pli_turno", "name": "turno", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["diurno", "noturno", "parcial"] },
      { "hidden": false, "id": "num_pli_carga", "name": "carga_horaria", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": false },
      { "hidden": false, "id": "num_pli_qtd", "name": "quantidade_profissionais", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "text_pli_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_pli_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_pli_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("plano_itens já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_plano_itens")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
