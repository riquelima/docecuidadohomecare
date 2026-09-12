/// <reference path="../pb_data/types.d.ts" />

onRecordAfterCreateSuccess((e) => {
  try {
    if (e.record.get("status") !== "pendente") { e.next(); return; }

    // GL-002-R1 (GL002-ALT-002) — um campo `date` NÃO preenchido no PocketBase
    // retorna um DateTime "zero", que é um OBJETO TRUTHY (não string vazia): o
    // guard antigo `!dataVencimento` NÃO o capturava, então TODO recebimento
    // gerado sem vencimento (o caso do fluxo de Competência) nascia disparando
    // um alerta falso de "Recebimento vencido". Correção: normaliza para a
    // string canônica e trata data ausente/zero/inválida como "sem vencimento"
    // → NÃO alerta (não há vencimento a comparar). Só um vencimento REAL e
    // JÁ PASSADO gera alerta.
    const dvRaw = e.record.get("data_vencimento");
    let dvStr = "";
    try {
      dvStr = dvRaw && typeof dvRaw.string === "function" ? dvRaw.string() : (dvRaw ? String(dvRaw) : "");
    } catch (e2) {
      dvStr = "";
    }
    dvStr = (dvStr || "").trim();
    if (!dvStr || dvStr.indexOf("0001-01-01") === 0) { e.next(); return; }

    const venc = new Date(dvStr);
    const hoje = new Date();
    if (isNaN(venc.getTime()) || venc >= hoje) { e.next(); return; }

    const pacienteId = e.record.get("paciente_id");
    const mes = e.record.get("mes");
    const saldoReceber = e.record.get("saldo_receber") || e.record.get("valor_faturado") || 0;

    let nomePaciente = "Paciente";
    try {
      const paciente = $app.findRecordById("pacientes", pacienteId);
      if (paciente) nomePaciente = paciente.get("nome");
    } catch(e) {
      console.error("[alerta-recebimento-vencido] Erro ao buscar paciente id=" + pacienteId + ":", e.message);
    }

    const descricao = nomePaciente + " - Recebimento vencido de R$ " + saldoReceber + " referente a " + mes;

    const alerta = new Record($app.findCollectionByNameOrId("alertas"));
    alerta.set("tipo", "recebimento_cliente");
    alerta.set("descricao", descricao);
    alerta.set("status", "ativo");
    $app.save(alerta);
  } catch(err) {
    console.error("[alerta-recebimento-vencido] Erro ao criar alerta para recebimento id=" + e.record.id + ":", err.message);
  }
  e.next();
}, "recebimentos_clientes");
