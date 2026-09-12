/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const col = app.findCollectionByNameOrId("pacientes");

  const addIf = (field) => {
    if (!col.fields.getByName(field.name)) col.fields.add(field);
  };

  // === PLANO ASSISTENCIAL ===
  addIf(new SelectField({ name: "tipo_atendimento", required: false, maxSelect: 1,
    values: ["diurno_todos_dias","noturno_todos_dias","24_horas","seg_sex",
             "fins_semana","12x36_diurno","12x36_noturno","3_dias","4_dias",
             "5_dias","avulsos","personalizado"] }));

  // JSON armazenado como TextField (serializado)
  addIf(new TextField({ name: "escala_personalizada", required: false, min: 0, max: 0 }));

  // === TIPOS DE COBRANÇA ===
  addIf(new SelectField({ name: "tipo_cobranca", required: false, maxSelect: 1,
    values: ["mensal","quinzenal","semanal","diario","por_hora","por_plantao","pacote","personalizada"] }));

  addIf(new NumberField({ name: "valor_quinzenal",       required: false, min: 0 }));
  addIf(new NumberField({ name: "valor_semanal",         required: false, min: 0 }));
  addIf(new NumberField({ name: "valor_hora",            required: false, min: 0 }));
  addIf(new NumberField({ name: "valor_plantao_diurno",  required: false, min: 0 }));
  addIf(new NumberField({ name: "valor_plantao_noturno", required: false, min: 0 }));
  addIf(new NumberField({ name: "valor_plantao_24h",     required: false, min: 0 }));
  addIf(new NumberField({ name: "valor_pacote_total",    required: false, min: 0 }));
  addIf(new DateField({   name: "pacote_data_inicio",    required: false }));
  addIf(new DateField({   name: "pacote_data_fim",       required: false }));
  addIf(new BoolField({   name: "cobranca_auto_pos_plantao", required: false }));
  addIf(new NumberField({ name: "dia_fechamento", required: false, min: 1, max: 31, onlyInt: true }));
  addIf(new TextField({   name: "regra_cobranca_personalizada", required: false }));

  // === DADOS PESSOAIS ===
  addIf(new DateField({ name: "data_nascimento", required: false }));
  addIf(new SelectField({ name: "sexo", required: false, maxSelect: 1,
    values: ["feminino","masculino","outro"] }));
  addIf(new TextField({ name: "diagnostico", required: false }));

  // === RESPONSÁVEL FINANCEIRO ===
  addIf(new TextField({ name: "cpf_responsavel",        required: false }));
  addIf(new TextField({ name: "telefone_responsavel",   required: false }));
  addIf(new TextField({ name: "whatsapp_responsavel",   required: false }));
  addIf(new TextField({ name: "email_responsavel",      required: false }));
  addIf(new TextField({ name: "parentesco_responsavel", required: false }));

  // === CONTRATO ===
  addIf(new TextField({ name: "numero_contrato", required: false }));
  addIf(new SelectField({ name: "status_contrato", required: false, maxSelect: 1,
    values: ["ativo","suspenso","encerrado","renovacao"] }));
  addIf(new DateField({ name: "data_assinatura",  required: false }));
  addIf(new DateField({ name: "inicio_vigencia",  required: false }));
  addIf(new DateField({ name: "fim_vigencia",     required: false }));

  // === EQUIPAMENTOS E HISTÓRICO (TextField JSON serializado) ===
  addIf(new TextField({ name: "equipamentos_locados",  required: false, min: 0, max: 0 }));
  addIf(new TextField({ name: "historico_alteracoes",  required: false, min: 0, max: 0 }));

  return app.save(col);
}, (app) => {
  const col = app.findCollectionByNameOrId("pacientes");
  [
    "tipo_atendimento","escala_personalizada","tipo_cobranca",
    "valor_quinzenal","valor_semanal","valor_hora","valor_plantao_diurno","valor_plantao_noturno","valor_plantao_24h",
    "valor_pacote_total","pacote_data_inicio","pacote_data_fim","cobranca_auto_pos_plantao",
    "dia_fechamento","regra_cobranca_personalizada","data_nascimento","sexo","diagnostico",
    "cpf_responsavel","telefone_responsavel","whatsapp_responsavel","email_responsavel","parentesco_responsavel",
    "numero_contrato","status_contrato","data_assinatura","inicio_vigencia","fim_vigencia",
    "equipamentos_locados","historico_alteracoes"
  ].forEach(f => { try { if (col.fields.getByName(f)) col.fields.removeByName(f); } catch(e) {} });
  return app.save(col);
})
