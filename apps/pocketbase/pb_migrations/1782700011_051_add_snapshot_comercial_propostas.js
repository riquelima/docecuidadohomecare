/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 051 — Snapshot Comercial da Proposta (TASK-HML-006, Etapa 5)
// ═══════════════════════════════════════════════════════════════════════════════
//
// CONTEXTO: a Proposta Rascunho nascia sem nenhum dado do Cliente/Responsável/
// Paciente/Endereço — a collection `propostas` nunca teve campos para isso
// (só existe `cliente`/`paciente` como texto livre, ver auditoria de schema).
//
// DECISÃO (aprovada pelo usuário, opção híbrida): não adicionar dezenas de
// colunas individuais nem deixar tudo solto — `propostas` continua com os
// campos operacionais/indexáveis que já tinha (status, valores, datas, IDs de
// relacionamento); um ÚNICO campo JSON novo (`snapshot_comercial`) guarda a
// fotografia completa de Cliente/Responsável Financeiro/Paciente/Endereço/
// Comercial no momento em que a Proposta nasce — mesmo padrão já usado em
// `documentos_gerados.dados_snapshot` (ver mig 020), nunca antes reaproveitado
// aqui. Depois de criada, a Proposta NÃO deve mais depender de alterações
// futuras no Lead/EC — o snapshot é a fonte de leitura da UI a partir de agora.
//
// Aditivo — não remove/altera nenhum campo existente.
// ═══════════════════════════════════════════════════════════════════════════════
migrate((app) => {
  const c = app.findCollectionByNameOrId("propostas");

  if (!c.fields.getByName("snapshot_comercial")) {
    c.fields.add(new Field({
      "id": "json_pr_snapshot_com",
      "name": "snapshot_comercial",
      "type": "json",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "maxSize": 2000000,
    }));
    app.save(c);
    console.log("[051] Propostas: campo snapshot_comercial (json) adicionado.");
  } else {
    console.log("[051] Propostas: snapshot_comercial já existe — idempotente.");
  }
}, (app) => {
  const c = app.findCollectionByNameOrId("propostas");
  try { c.fields.removeById("json_pr_snapshot_com"); } catch (e) {}
  app.save(c);
});
