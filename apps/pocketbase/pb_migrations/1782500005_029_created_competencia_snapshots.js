/// <reference path="../pb_data/types.d.ts" />
// TASK-FIN-023 — Snapshot imutável e versionado da Competência.
//
// Nova collection (não reaproveita nem altera `competencias`): um Snapshot é
// uma fotografia congelada de UMA apuração (competenciaApuracaoService), e
// pode existir mais de um por Competência ao longo do tempo (uma reabertura
// futura gera uma nova versão, nunca sobrescreve a anterior) — armazenar isso
// como campos únicos em `competencias` impediria o versionamento e a
// imutabilidade exigidos.
//
// Imutabilidade é reforçada em duas camadas:
//   1. Aplicação: `competenciaSnapshotService.js` nunca chama `.update()`
//      nesta collection — só `.create()`.
//   2. Banco: `updateRule = null` — nenhum papel, nem admin, pode atualizar um
//      snapshot já gravado via API. Único caminho de correção é gerar uma
//      nova versão.
//
// Versionamento reforçado por índice único `(competencia_id, versao)` — o
// banco rejeita fisicamente duas versões iguais para a mesma Competência.
migrate((app) => {
  const competencias = app.findCollectionByNameOrId("pbc_competencias");

  const AUTH = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const READ  = "(" + ADMIN + " || " + FIN + " || " + COORD + ")";
  const WRITE = "(" + ADMIN + " || " + FIN + ")";

  const collection = new Collection({
    "name": "competencia_snapshots",
    "type": "base",
    "system": false,
    "id": "pbc_competencia_snapshots",
    "listRule": AUTH + " && " + READ,
    "viewRule": AUTH + " && " + READ,
    "createRule": AUTH + " && " + WRITE,
    // Imutável: nenhum papel pode atualizar um snapshot já gravado — apenas
    // criar uma nova versão. Correção de dado errado = nova versão, nunca
    // edição da anterior.
    "updateRule": null,
    // Exclusão restrita a admin — caminho excepcional de limpeza (ex.: teste
    // gerado por engano), nunca parte do fluxo normal de operação.
    "deleteRule": AUTH + " && " + ADMIN,
    "indexes": [
      "CREATE INDEX `idx_cs_competencia` ON `competencia_snapshots` (`competencia_id`)",
      "CREATE UNIQUE INDEX `idx_cs_competencia_versao` ON `competencia_snapshots` (`competencia_id`, `versao`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_cs_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "rel_cs_competencia", "name": "competencia_id", "type": "relation", "required": true, "presentable": true, "system": false, "cascadeDelete": false, "collectionId": competencias.id, "maxSelect": 1, "minSelect": 1, "displayFields": [] },
      { "hidden": false, "id": "select_cs_tipo", "name": "tipo", "type": "select", "required": true, "presentable": false, "system": false, "maxSelect": 1, "values": ["faturamento", "pagamento"] },
      { "hidden": false, "id": "number_cs_versao", "name": "versao", "type": "number", "required": true, "presentable": true, "system": false, "min": 1, "max": null, "onlyInt": true },
      { "hidden": false, "id": "date_cs_periodo_ini", "name": "periodo_inicio", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_cs_periodo_fim", "name": "periodo_fim", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "text_cs_status_momento", "name": "status_competencia_no_momento", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cs_gerado_por", "name": "gerado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cs_origem", "name": "origem", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_cs_dados", "name": "dados", "type": "json", "required": true, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "text_cs_hash", "name": "hash", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_cs_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_cs_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("competencia_snapshots já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_competencia_snapshots")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
