/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");

  if (!collection.fields.getByName("classificacao_escala")) {
    collection.fields.add(new Field({
      name: "classificacao_escala",
      type: "select",
      required: false,
      values: [
        "Cuidadora Diurna",
        "Cuidadora Noturna",
        "Folguista",
        "Plantonista",
        "Técnico de Enfermagem",
        "Enfermeiro",
        "Fisioterapeuta",
        "Nutricionista",
      ],
      maxSelect: 1,
    }));
    app.save(collection);
  }

  // Backfill apenas dos casos inequívocos (profissão -> classificação 1:1).
  // 'cuidador' não é preenchido automaticamente: o sistema não guarda hoje
  // se a cuidadora é diurna ou noturna, então adivinhar geraria classificação
  // errada. Esses registros ficam para classificação manual.
  const MAPA_BACKFILL = {
    tecnico_enfermagem: "Técnico de Enfermagem",
    enfermeiro: "Enfermeiro",
  };

  let pendentesManual = 0;
  try {
    const registros = app.findRecordsByFilter("cuidadoras", "", "", 1000, 0);
    registros.forEach((r) => {
      const profissao = r.get("profissao");
      if (MAPA_BACKFILL[profissao] && !r.get("classificacao_escala")) {
        r.set("classificacao_escala", MAPA_BACKFILL[profissao]);
        app.save(r);
      } else if (!r.get("classificacao_escala")) {
        pendentesManual++;
      }
    });
    console.log(`classificacao_escala: backfill automático aplicado; ${pendentesManual} profissionais ficaram sem classificação (precisam de ajuste manual, ex: cuidadoras diurno/noturno).`);
  } catch (e) {
    console.log("classificacao_escala backfill: ", e);
  }
}, (app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");
  const field = collection.fields.getByName("classificacao_escala");
  if (field) {
    collection.fields.removeById(field.id);
    app.save(collection);
  }
});
