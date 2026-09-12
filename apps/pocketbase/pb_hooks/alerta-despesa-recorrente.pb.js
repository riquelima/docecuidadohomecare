/// <reference path="../pb_data/types.d.ts" />

onRecordAfterCreateSuccess((e) => {
  try {
    const despesa = e.record;
    if (!despesa.get("recorrente")) { e.next(); return; }

    const col = $app.findCollectionByNameOrId("alertas");
    const alerta = new Record(col);
    alerta.set("tipo", "despesa_recorrente");
    alerta.set("descricao", "Despesa recorrente cadastrada: " + despesa.get("descricao"));
    alerta.set("status", "ativo");
    $app.save(alerta);
  } catch(err) {
    console.error("[alerta-despesa-recorrente] Erro ao criar alerta para despesa id=" + e.record.id + ":", err.message);
  }
  e.next();
}, "despesas");
