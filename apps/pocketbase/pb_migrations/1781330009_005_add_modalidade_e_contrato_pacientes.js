/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pacientes");

  // Melhoria 01 - Modalidade de Atendimento
  if (!collection.fields.getByName("modalidade_atendimento")) {
    collection.fields.add(new SelectField({
      name: "modalidade_atendimento",
      required: false,
      maxSelect: 1,
      values: [
        "diurno_diario",
        "noturno_diario",
        "24h_diario",
        "diurno_seg_sex",
        "noturno_seg_sex",
        "24h_seg_sex",
        "fins_de_semana",
        "apenas_sabados",
        "apenas_domingos",
        "personalizado"
      ]
    }));
  }

  // Para modalidade "personalizado": dias da semana selecionados
  if (!collection.fields.getByName("dias_semana_personalizado")) {
    collection.fields.add(new SelectField({
      name: "dias_semana_personalizado",
      required: false,
      maxSelect: 7,
      values: ["seg", "ter", "qua", "qui", "sex", "sab", "dom"]
    }));
  }

  // Para modalidade "personalizado": turno contratado
  if (!collection.fields.getByName("turno_personalizado")) {
    collection.fields.add(new SelectField({
      name: "turno_personalizado",
      required: false,
      maxSelect: 1,
      values: ["diurno", "noturno", "24h"]
    }));
  }

  // Melhoria 09 - Cadastro Contratual do Cliente (campos adicionais)
  if (!collection.fields.getByName("horas_contratadas")) {
    collection.fields.add(new NumberField({ name: "horas_contratadas", required: false, min: 0 }));
  }
  if (!collection.fields.getByName("responsavel_financeiro")) {
    collection.fields.add(new TextField({ name: "responsavel_financeiro", required: false }));
  }
  if (!collection.fields.getByName("dia_faturamento")) {
    collection.fields.add(new NumberField({ name: "dia_faturamento", required: false, min: 1, max: 31, onlyInt: true }));
  }
  if (!collection.fields.getByName("dia_vencimento")) {
    collection.fields.add(new NumberField({ name: "dia_vencimento", required: false, min: 1, max: 31, onlyInt: true }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pacientes");
  [
    "modalidade_atendimento",
    "dias_semana_personalizado",
    "turno_personalizado",
    "horas_contratadas",
    "responsavel_financeiro",
    "dia_faturamento",
    "dia_vencimento"
  ].forEach(f => {
    if (collection.fields.getByName(f)) collection.fields.removeByName(f);
  });
  return app.save(collection);
})
