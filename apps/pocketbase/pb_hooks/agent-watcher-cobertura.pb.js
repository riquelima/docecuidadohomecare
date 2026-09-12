/// <reference path="../pb_data/types.d.ts" />
//
// agent-watcher-cobertura.pb.js
// ============================================================================
// Missao 004 (Agent Runtime / IOPS Shadow) - GATE 1 (produtor da fila).
//
// ATENCAO - MESMA RESTRICAO DE ESCOPO DO JSVM documentada em
// `alerta-escala.pb.js` (BUG-006, achado real de producao): os callbacks de
// `onRecordAfter*Success` rodam numa VM isolada que NAO enxerga o escopo de
// topo deste arquivo - qualquer const/function declarada fora do handler e
// `undefined` dentro dele. TUDO que o handler usa esta declarado DENTRO do
// handler, mesmo com duplicacao entre os dois blocos (create/update).
//
// Ambos os handlers sao registrados com o 2o argumento "atendimentos" -
// disparam SOMENTE para esta collection, nunca para o resto do sistema.
//
// DESENHO DELIBERADAMENTE SIMPLES (docs/ai/RUNTIME-DECISION.md,
// docs/ai/AGENT-OS-ARCHITECTURE.md e5): este hook NAO decide se ha lacuna de
// cobertura - isso exigiria reimplementar `precisaCobertura`/`coverageEngine`
// dentro do JSVM, duplicando regra de negocio (proibido pela missao). O hook
// so enfileira TODA mutacao de `atendimentos`; quem decide se ha lacuna real
// e quem produz a recomendacao e o Agent Runtime (Node, fora do JSVM),
// reusando os motores reais sem reescrita.
//
// Idempotencia na origem: `event_id = atendimentoId + ":" + updated` (o
// timestamp de atualizacao do proprio registro). Uma segunda entrega do
// MESMO evento gera o MESMO event_id, que colide no indice unico de
// `agent_fila_analise` (migration 219) - o erro e capturado e ignorado.
//
// Fail-safe: qualquer erro aqui e apenas logado - este hook NUNCA impede a
// escrita real do atendimento (e.next() sempre chamado).
// ============================================================================

onRecordAfterCreateSuccess((e) => {
  try {
    const record = e.record;
    const updated = record.get("updated");
    const updatedStr = updated && updated.string ? updated.string() : String(updated || "");
    const eventId = record.id + ":" + updatedStr;

    const fila = $app.findCollectionByNameOrId("agent_fila_analise");
    const item = new Record(fila);
    item.set("event_id", eventId);
    item.set("correlation_id", "hook:" + record.id + ":" + Date.now());
    item.set("actor_id", "hook:agent-watcher-cobertura");
    item.set("tipo", "cobertura_atendimento");
    item.set("payload", { atendimentoId: record.id });
    item.set("status", "pending");
    item.set("attempt_count", 0);
    $app.save(item);
    console.log("[agent-watcher-cobertura] enfileirado (create) atendimento=" + record.id);
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    if (msg.indexOf("must be unique") === -1 && msg.indexOf("UNIQUE") === -1) {
      console.error("[agent-watcher-cobertura] erro ao enfileirar (create): " + msg);
    }
  }
  e.next();
}, "atendimentos");

onRecordAfterUpdateSuccess((e) => {
  try {
    const record = e.record;
    const updated = record.get("updated");
    const updatedStr = updated && updated.string ? updated.string() : String(updated || "");
    const eventId = record.id + ":" + updatedStr;

    const fila = $app.findCollectionByNameOrId("agent_fila_analise");
    const item = new Record(fila);
    item.set("event_id", eventId);
    item.set("correlation_id", "hook:" + record.id + ":" + Date.now());
    item.set("actor_id", "hook:agent-watcher-cobertura");
    item.set("tipo", "cobertura_atendimento");
    item.set("payload", { atendimentoId: record.id });
    item.set("status", "pending");
    item.set("attempt_count", 0);
    $app.save(item);
    console.log("[agent-watcher-cobertura] enfileirado (update) atendimento=" + record.id);
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    if (msg.indexOf("must be unique") === -1 && msg.indexOf("UNIQUE") === -1) {
      console.error("[agent-watcher-cobertura] erro ao enfileirar (update): " + msg);
    }
  }
  e.next();
}, "atendimentos");
