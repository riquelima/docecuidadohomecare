/// <reference path="../pb_data/types.d.ts" />

onRecordAfterCreateSuccess((e) => {
  try {
    const faturamento = e.record.get("faturamento") || 0;
    const lucro = e.record.get("lucro") || 0;

    if (faturamento <= 0) { e.next(); return; }

    const margem = lucro / faturamento;

    if (margem >= 0.20) { e.next(); return; }

    const pacienteId = e.record.get("paciente_id");
    const data = e.record.get("data");
    const percentualMargem = Math.round(margem * 100);

    let nomePaciente = "Paciente";
    try {
      const paciente = $app.findRecordById("pacientes", pacienteId);
      if (paciente) nomePaciente = paciente.get("nome");
    } catch(e) {
      console.error("[alerta-margem-baixa] Erro ao buscar paciente id=" + pacienteId + ":", e.message);
    }

    const descricao = "Margem baixa de " + percentualMargem + "% em " + data + " - Paciente: " + nomePaciente;

    const alerta = new Record($app.findCollectionByNameOrId("alertas"));
    alerta.set("tipo", "margem_baixa");
    alerta.set("descricao", descricao);
    alerta.set("status", "ativo");
    $app.save(alerta);
  } catch(err) {
    console.error("[alerta-margem-baixa] Erro ao criar alerta para atendimento id=" + e.record.id + ":", err.message);
  }
  e.next();
}, "atendimentos");
