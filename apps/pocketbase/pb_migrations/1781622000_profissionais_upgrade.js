/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");

  // ── 1. Novos campos ──────────────────────────────────────────────────────
  const newFields = [
    { name: "tipo_conselho", type: "select", values: ["COREN", "CRM", "CREFITO", "CRN"], maxSelect: 1 },
    { name: "especialidade", type: "text" },
    { name: "disponibilidade", type: "select", values: ["disponivel", "parcial", "indisponivel"], maxSelect: 1 },
    { name: "valor_hora", type: "number" },
    { name: "valor_plantao", type: "number" },
  ];

  newFields.forEach(f => {
    if (!collection.fields.getByName(f.name)) {
      collection.fields.add(new Field({
        name: f.name,
        type: f.type,
        required: false,
        values: f.values || undefined,
        maxSelect: f.maxSelect || undefined,
      }));
    }
  });

  // ── 2. Expandir valores de status (mantém ativo/inativo, adiciona 3 novos) ──
  const statusField = collection.fields.getByName("status");
  if (statusField) {
    statusField.values = ["ativo", "inativo", "bloqueado", "ferias", "afastado"];
  }

  // ── 3. Padronizar tipo_contrato (remove "Autônoma", adiciona Cooperado/Freelancer) ──
  const contratoField = collection.fields.getByName("tipo_contrato");
  if (contratoField) {
    contratoField.values = ["CLT", "Autônomo", "PJ", "Cooperado", "Freelancer"];
  }

  app.save(collection);

  // ── 4. Migrar dados existentes ───────────────────────────────────────────
  const records = app.findRecordsByFilter("cuidadoras", "", "", 500, 0);
  records.forEach(r => {
    let changed = false;

    // Profissão default para "cuidador" se vazio
    if (!r.get("profissao")) {
      r.set("profissao", "cuidador");
      changed = true;
    }

    // Tipo de conselho derivado da profissão, se ainda não setado
    const profissao = r.get("profissao");
    const conselhoMap = {
      auxiliar_enfermagem: "COREN",
      tecnico_enfermagem: "COREN",
      enfermeiro: "COREN",
      medico: "CRM",
      fisioterapeuta: "CREFITO",
      nutricionista: "CRN",
    };
    if (!r.get("tipo_conselho") && conselhoMap[profissao]) {
      r.set("tipo_conselho", conselhoMap[profissao]);
      changed = true;
    }

    // Corrige "Autônoma" -> "Autônomo"
    if (r.get("tipo_contrato") === "Autônoma") {
      r.set("tipo_contrato", "Autônomo");
      changed = true;
    }

    // Migra valor_diario -> valor_plantao (preserva o valor, mesma lógica de cálculo)
    const valorDiario = r.get("valor_diario");
    if (valorDiario && !r.get("valor_plantao")) {
      r.set("valor_plantao", valorDiario);
      changed = true;
    }

    // Disponibilidade default
    if (!r.get("disponibilidade")) {
      r.set("disponibilidade", "disponivel");
      changed = true;
    }

    if (changed) app.save(r);
  });

}, (app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");

  ["tipo_conselho", "especialidade", "disponibilidade", "valor_hora", "valor_plantao"].forEach(name => {
    const field = collection.fields.getByName(name);
    if (field) collection.fields.removeById(field.id);
  });

  const statusField = collection.fields.getByName("status");
  if (statusField) statusField.values = ["ativo", "inativo"];

  const contratoField = collection.fields.getByName("tipo_contrato");
  if (contratoField) contratoField.values = ["CLT", "PJ", "Autônoma"];

  return app.save(collection);
});
