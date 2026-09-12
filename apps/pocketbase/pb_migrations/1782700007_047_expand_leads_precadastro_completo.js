/// <reference path="../pb_data/types.d.ts" />
// TASK-CRM-004 — Consolidação do Fluxo Comercial para Homologação.
// Expande a collection `leads` para pré-cadastro completo:
// - Responsável (nome, CPF, parentesco, telefone, whatsapp, email)
// - Endereço completo (CEP, logradouro, numero, complemento, referencia)
// - Dados do paciente (nome, data nascimento, sexo)
// - Situação clínica (diagnóstico, condições checkbox, observações)
// - Necessidade inicial (tipo atendimento, previsão, urgência, objetivo)
// - Informações comerciais (quem indicou, concorrente, valor pago, expectativa)
//
// DECISÃO ARQUITETURAL (aprovada 2026-07-06): esses campos representam a
// COLETA INICIAL (fotografia do momento da captação). Após o Workflow
// CONVERSAO_LEAD_EC, a Fonte Oficial migra para o Estudo Comercial.
// O Lead fica congelado e esses dados tornam-se somente-leitura (histórico).
migrate((app) => {
  const c = app.findCollectionByNameOrId("leads");

  const campos = [
    // ── Responsável ─────────────────────────────────────────────────────────
    { id: "text_ld_resp_nome",       name: "responsavel_nome",        type: "text" },
    { id: "text_ld_resp_cpf",        name: "responsavel_cpf",         type: "text" },
    { id: "text_ld_resp_parentesco", name: "responsavel_parentesco",  type: "text" },
    { id: "text_ld_resp_telefone",   name: "responsavel_telefone",    type: "text" },
    { id: "text_ld_resp_whatsapp",   name: "responsavel_whatsapp",    type: "text" },
    { id: "text_ld_resp_email",      name: "responsavel_email",       type: "text" },

    // ── Endereço completo ───────────────────────────────────────────────────
    { id: "text_ld_end_cep",         name: "endereco_cep",            type: "text" },
    { id: "text_ld_end_logradouro",  name: "endereco_logradouro",     type: "text" },
    { id: "text_ld_end_numero",      name: "endereco_numero",         type: "text" },
    { id: "text_ld_end_complemento", name: "endereco_complemento",    type: "text" },
    { id: "text_ld_end_referencia",  name: "endereco_referencia",     type: "text" },

    // ── Dados do paciente ───────────────────────────────────────────────────
    { id: "text_ld_pac_nome",        name: "paciente_nome",           type: "text" },
    { id: "date_ld_pac_nasc",        name: "paciente_data_nascimento",type: "date" },
    { id: "select_ld_pac_sexo",      name: "paciente_sexo",           type: "select", values: ["M", "F"] },

    // ── Situação clínica ────────────────────────────────────────────────────
    { id: "text_ld_diagnostico",     name: "diagnostico_principal",   type: "text" },
    { id: "json_ld_condicoes",       name: "condicoes_clinicas",      type: "json" },
    { id: "text_ld_obs_clinicas",    name: "observacoes_clinicas",    type: "text" },

    // ── Necessidade inicial ─────────────────────────────────────────────────
    { id: "select_ld_tipo_atend",    name: "tipo_atendimento",        type: "select", values: ["6h", "8h", "12h_diurno", "12h_noturno", "24h", "segunda_a_sexta", "final_de_semana", "personalizado"] },
    { id: "date_ld_previsao_inicio", name: "previsao_inicio",         type: "date" },
    { id: "select_ld_urgencia",      name: "urgencia",                type: "select", values: ["baixa", "media", "alta", "imediata"] },
    { id: "text_ld_objetivo",        name: "objetivo_atendimento",    type: "text" },

    // ── Informações comerciais ──────────────────────────────────────────────
    { id: "text_ld_quem_indicou",    name: "quem_indicou",            type: "text" },
    { id: "text_ld_concorrente",     name: "concorrente_atual",       type: "text" },
    { id: "num_ld_valor_pago",       name: "valor_atualmente_pago",   type: "number" },
    { id: "text_ld_expectativa",     name: "expectativa_financeira",  type: "text" },
  ];

  campos.forEach(campo => {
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
        fieldDef.max = 0;
        fieldDef.min = 0;
        fieldDef.pattern = "";
      } else if (campo.type === "number") {
        fieldDef.max = null;
        fieldDef.min = null;
        fieldDef.onlyInt = false;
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
  console.log("[047] Leads expandido: pré-cadastro completo (24 campos — responsável, endereço, paciente, clínico, necessidade, comercial).");
}, (app) => {
  const c = app.findCollectionByNameOrId("leads");
  const idsRemover = [
    "text_ld_resp_nome", "text_ld_resp_cpf", "text_ld_resp_parentesco",
    "text_ld_resp_telefone", "text_ld_resp_whatsapp", "text_ld_resp_email",
    "text_ld_end_cep", "text_ld_end_logradouro", "text_ld_end_numero",
    "text_ld_end_complemento", "text_ld_end_referencia",
    "text_ld_pac_nome", "date_ld_pac_nasc", "select_ld_pac_sexo",
    "text_ld_diagnostico", "json_ld_condicoes", "text_ld_obs_clinicas",
    "select_ld_tipo_atend", "date_ld_previsao_inicio", "select_ld_urgencia",
    "text_ld_objetivo",
    "text_ld_quem_indicou", "text_ld_concorrente", "num_ld_valor_pago",
    "text_ld_expectativa",
  ];
  idsRemover.forEach(id => { try { c.fields.removeById(id); } catch (e) {} });
  app.save(c);
});
