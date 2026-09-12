/// <reference path="../pb_data/types.d.ts" />

onRecordAfterCreateSuccess((e) => {
  try {
    const cuidadoraId = e.record.get("cuidadora_id");
    const valor = e.record.get("valor_adiantamento") || 0;
    const data = e.record.get("data");

    let nomeCuidadora = "Cuidadora";
    try {
      const cuidadora = $app.findRecordById("cuidadoras", cuidadoraId);
      if (cuidadora) nomeCuidadora = cuidadora.get("nome");
    } catch(e) {
      console.error("[alerta-adiantamento-lancado] Erro ao buscar cuidadora id=" + cuidadoraId + ":", e.message);
    }

    const descricao = nomeCuidadora + " - Adiantamento de R$ " + valor + " lançado em " + data;

    const alerta = new Record($app.findCollectionByNameOrId("alertas"));
    alerta.set("tipo", "adiantamento");
    alerta.set("descricao", descricao);
    alerta.set("status", "ativo");
    $app.save(alerta);
  } catch(err) {
    console.error("[alerta-adiantamento-lancado] Erro ao criar alerta para adiantamento id=" + e.record.id + ":", err.message);
  }
  e.next();
}, "adiantamentos");
