/// <reference path="../pb_data/types.d.ts" />
//
// Migration 059 — Sprint 11 (Gestão Documental / DMS), corrige RBAC de
// `doc_historico` e `template_versoes`
//
// Problema (DECISOES_PENDENTES.md item 2, parte já autorizada nesta sprint
// via decisão do usuário sobre a arquitetura do DMS): essas 2 collections
// foram criadas na migration 020/021 com rule aberta
// (`@request.auth.id != ''`) e nunca corrigidas pela 039 — diferente de
// `templates`/`documentos_gerados`, que já usam a matriz DOC_READ/WRITE/DEL.
// Qualquer usuário autenticado (incluindo 'cuidador'/'visualizacao') podia
// ler/editar/excluir o histórico de auditoria documental e as versões de
// template — inconsistente com o resto do módulo documental, e um problema
// de rastreabilidade para o DMS que está sendo construído nesta sprint.
//
// Mesma matriz DOC_READ/DOC_WRITE/DOC_DEL já usada em `templates` e
// `documentos_gerados` (migration 039). Não altera nenhum dado, só as regras
// de acesso — nenhum outro achado de `DECISOES_PENDENTES.md` item 2 (clientes,
// estudos_comerciais_simulacoes, atividades_comerciais, timeline_events) foi
// tocado aqui; continuam pendentes de decisão separada.

migrate((app) => {
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const RH    = "@request.auth.role = 'rh'";

  function or() {
    return "(" + Array.prototype.slice.call(arguments).join(" || ") + ")";
  }
  function authAnd(expr) {
    return AUTH + " && " + expr;
  }

  function applyRules(colName, listView, cu, del) {
    try {
      const col = app.findCollectionByNameOrId(colName);
      col.listRule   = authAnd(listView);
      col.viewRule   = authAnd(listView);
      col.createRule = authAnd(cu);
      col.updateRule = authAnd(cu);
      col.deleteRule = authAnd(del);
      app.save(col);
      console.log("[059] Rules corrigidas: " + colName);
    } catch (e) {
      console.warn("[059] ERRO em '" + colName + "': " + e.message);
    }
  }

  var DOC_READ  = or(ADMIN, COORD, RH, FIN);
  var DOC_WRITE = or(ADMIN, COORD, RH);
  var DOC_DEL   = ADMIN;

  applyRules("doc_historico",     DOC_READ, DOC_WRITE, DOC_DEL);
  applyRules("template_versoes",  DOC_READ, DOC_WRITE, DOC_DEL);

  console.log("[059] ─── Rules corrigidas (Sprint 11 / DMS) ──────────────────");
  console.log("[059] doc_historico + template_versoes alinhadas à matriz DOC_*");
  console.log("[059] ─────────────────────────────────────────────────────────");

}, (app) => {
  var OPEN = "@request.auth.id != ''";
  var collections = ["doc_historico", "template_versoes"];
  for (var i = 0; i < collections.length; i++) {
    try {
      var col = app.findCollectionByNameOrId(collections[i]);
      col.listRule = col.viewRule = col.createRule = col.updateRule = col.deleteRule = OPEN;
      app.save(col);
    } catch (e) {
      console.warn("[059] DOWN ERRO em '" + collections[i] + "': " + e.message);
    }
  }
  console.log("[059] DOWN: rules revertidas para abertas.");
});
