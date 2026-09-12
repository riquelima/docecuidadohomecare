/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
// Expande a collection `estudos_comerciais` com ~25 campos novos:
// - lead_id (relation direta ao Lead de origem)
// - cliente_id (text, opcional — preenchido retroativamente no aceite)
// - Dados do paciente (~12 campos)
// - Avaliação clínica (~11 campos)
// - Necessidade informada (~4 campos)
// Ver docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Estudo Comercial"
// e docs/crm/anexos/ESTUDO_COMERCIAL.md §13.
migrate((app) => {
  const c = app.findCollectionByNameOrId("estudos_comerciais");
  const leads = app.findCollectionByNameOrId("leads");

  // ── Relations ───────────────────────────────────────────────────────────────
  if (!c.fields.getByName("lead_id")) {
    c.fields.add(new Field({
      "id": "rel_ec_lead", "name": "lead_id", "type": "relation",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "cascadeDelete": false, "collectionId": leads.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
    }));
  }

  if (!c.fields.getByName("cliente_id")) {
    c.fields.add(new Field({
      "id": "text_ec_cliente_id", "name": "cliente_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  // ── Paciente ────────────────────────────────────────────────────────────────
  const camposPaciente = [
    { id: "num_ec_pac_idade",        name: "paciente_idade",           type: "number",  onlyInt: true },
    { id: "select_ec_pac_sexo",      name: "paciente_sexo",            type: "select",  values: ["M", "F"] },
    { id: "date_ec_pac_nasc",        name: "paciente_data_nascimento", type: "date" },
    { id: "text_ec_pac_telefone",    name: "paciente_telefone",        type: "text" },
    { id: "text_ec_pac_endereco",    name: "paciente_endereco",        type: "text" },
    { id: "text_ec_pac_estado",      name: "paciente_estado",          type: "text", max: 2 },
    { id: "text_ec_pac_cep",         name: "paciente_cep",             type: "text" },
    { id: "text_ec_pac_bairro",      name: "paciente_bairro",          type: "text" },
    { id: "text_ec_pac_complemento", name: "paciente_complemento",     type: "text" },
    { id: "text_ec_pac_ponto_ref",   name: "paciente_ponto_referencia",type: "text" },
    { id: "text_ec_pac_cidade",      name: "paciente_cidade",          type: "text" },
  ];

  // ── Avaliação Clínica ───────────────────────────────────────────────────────
  const camposAvaliacao = [
    { id: "text_ec_hipotese",     name: "hipotese_diagnostica", type: "text" },
    { id: "select_ec_mobilidade", name: "mobilidade",           type: "select", values: ["independente", "assistida", "restrita", "acamado"] },
    { id: "select_ec_cognicao",   name: "cognicao",             type: "select", values: ["preservada", "leve", "moderada", "grave"] },
    { id: "json_ec_condicoes",    name: "condicoes",            type: "json" },
    { id: "json_ec_equipamentos", name: "equipamentos",         type: "json" },
    { id: "json_ec_riscos",       name: "riscos",               type: "json" },
    { id: "json_ec_medicamentos", name: "medicamentos",         type: "json" },
    { id: "text_ec_cuidados_esp", name: "cuidados_especiais",   type: "text" },
    { id: "text_ec_rotina_pac",   name: "rotina_paciente",      type: "text" },
    { id: "text_ec_ambiente",     name: "ambiente_domiciliar",  type: "text" },
    { id: "text_ec_obs_clinicas", name: "observacoes_clinicas",  type: "text" },
  ];

  // ── Necessidade Informada ───────────────────────────────────────────────────
  const camposNecessidade = [
    { id: "select_ec_tipo_atend",   name: "tipo_atendimento_desejado", type: "select", values: ["12h", "24h", "diurno", "noturno", "seg_sex", "finais_semana", "personalizado"] },
    { id: "date_ec_data_prevista",  name: "data_prevista_inicio",      type: "date" },
    { id: "select_ec_urgencia",     name: "urgencia",                  type: "select", values: ["baixa", "media", "alta", "imediata"] },
    { id: "text_ec_pref_familiares",name: "preferencias_familiares",   type: "text" },
  ];

  const todosCampos = [...camposPaciente, ...camposAvaliacao, ...camposNecessidade];

  todosCampos.forEach(campo => {
    if (!c.fields.getByName(campo.name)) {
      const fieldDef = {
        "id": campo.id,
        "name": campo.name,
        "type": campo.type,
        "required": false,
        "presentable": false,
        "system": false,
        "hidden": false,
      };

      if (campo.type === "text") {
        fieldDef.autogeneratePattern = "";
        fieldDef.max = campo.max || 0;
        fieldDef.min = 0;
        fieldDef.pattern = "";
      } else if (campo.type === "number") {
        fieldDef.max = null;
        fieldDef.min = null;
        fieldDef.onlyInt = campo.onlyInt || false;
      } else if (campo.type === "select") {
        fieldDef.maxSelect = 1;
        fieldDef.values = campo.values;
      } else if (campo.type === "date") {
        fieldDef.max = "";
        fieldDef.min = "";
      } else if (campo.type === "json") {
        fieldDef.maxSize = 2000000;
      }

      c.fields.add(new Field(fieldDef));
    }
  });

  app.save(c);
  console.log("[045] Estudos Comerciais expandido: lead_id, cliente_id + 26 campos (paciente/avaliação/necessidade).");
}, (app) => {
  const c = app.findCollectionByNameOrId("estudos_comerciais");
  const idsRemover = [
    "rel_ec_lead", "text_ec_cliente_id",
    "num_ec_pac_idade", "select_ec_pac_sexo", "date_ec_pac_nasc",
    "text_ec_pac_telefone", "text_ec_pac_endereco", "text_ec_pac_estado",
    "text_ec_pac_cep", "text_ec_pac_bairro", "text_ec_pac_complemento",
    "text_ec_pac_ponto_ref", "text_ec_pac_cidade",
    "text_ec_hipotese", "select_ec_mobilidade", "select_ec_cognicao",
    "json_ec_condicoes", "json_ec_equipamentos", "json_ec_riscos",
    "json_ec_medicamentos", "text_ec_cuidados_esp", "text_ec_rotina_pac",
    "text_ec_ambiente", "text_ec_obs_clinicas",
    "select_ec_tipo_atend", "date_ec_data_prevista",
    "select_ec_urgencia", "text_ec_pref_familiares",
  ];
  idsRemover.forEach(id => { try { c.fields.removeById(id); } catch (e) {} });
  app.save(c);
});
