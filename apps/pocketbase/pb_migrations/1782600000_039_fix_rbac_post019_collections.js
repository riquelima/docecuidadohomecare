/// <reference path="../pb_data/types.d.ts" />
//
// Migration 039 — Corrigir API Rules nas collections criadas após a 019
//
// Problema: as migrations 020, 024, 025, 036, 037 e 038 criaram collections
// com rules abertas (@request.auth.id != '') porque foram escritas antes de
// existir a matriz RBAC da 019. Qualquer usuário autenticado — incluindo
// perfis 'cuidador' e 'visualizacao' — podia criar, editar e deletar
// catálogos, documentos, leads e follow-ups.
//
// Matriz aplicada:
//
//  CATÁLOGOS DO MOTOR DE ESCALAS
//    (turnos, tipos_atendimento, tipos_escala, regras_escala)
//    Leitura: todos os autenticados (necessário para geração de escala)
//    Escrita: admin, coordenacao
//    Exclusão: admin
//
//  CATÁLOGOS DE ESTADO OPERACIONAL
//    (estados_paciente, estados_contrato, estados_plano_assistencial,
//     estados_escala, estados_atendimento)
//    Leitura: todos os autenticados
//    Escrita: admin, coordenacao
//    Exclusão: admin
//
//  DOCUMENTOS (templates, documentos_gerados)
//    Leitura: admin, coordenacao, rh, financeiro
//    Escrita: admin, coordenacao, rh
//    Exclusão: admin
//
//  CRM — LEADS (leads, lead_followups)
//    Leitura: admin, comercial, coordenacao, financeiro, visualizacao
//    Escrita: admin, comercial, coordenacao
//    Exclusão: admin, comercial
//
//  CRM — CATÁLOGOS (leads_catalogos)
//    Leitura: todos os autenticados
//    Escrita: admin, coordenacao
//    Exclusão: admin
//

migrate((app) => {
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const RH    = "@request.auth.role = 'rh'";
  const COM   = "@request.auth.role = 'comercial'";
  const VIS   = "@request.auth.role = 'visualizacao'";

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
      console.log("[039] Rules corrigidas: " + colName);
    } catch (e) {
      console.warn("[039] ERRO em '" + colName + "': " + e.message);
    }
  }

  // ── Catálogos do Motor de Escalas ─────────────────────────────────────────
  // Leitura ampla (qualquer autenticado precisa ler para gerar escala)
  // Escrita restrita a admin e coordenacao
  var CAT_READ  = or(ADMIN, COORD, FIN, RH, COM, VIS);
  var CAT_WRITE = or(ADMIN, COORD);
  var CAT_DEL   = ADMIN;

  applyRules("turnos",              CAT_READ, CAT_WRITE, CAT_DEL);
  applyRules("tipos_atendimento",   CAT_READ, CAT_WRITE, CAT_DEL);
  applyRules("tipos_escala",        CAT_READ, CAT_WRITE, CAT_DEL);
  applyRules("regras_escala",       CAT_READ, CAT_WRITE, CAT_DEL);

  // ── Catálogos de Estado Operacional ──────────────────────────────────────
  applyRules("estados_paciente",             CAT_READ, CAT_WRITE, CAT_DEL);
  applyRules("estados_contrato",             CAT_READ, CAT_WRITE, CAT_DEL);
  applyRules("estados_plano_assistencial",   CAT_READ, CAT_WRITE, CAT_DEL);
  applyRules("estados_escala",               CAT_READ, CAT_WRITE, CAT_DEL);
  applyRules("estados_atendimento",          CAT_READ, CAT_WRITE, CAT_DEL);

  // ── Documentos ────────────────────────────────────────────────────────────
  // Templates e documentos gerados: acesso restrito — dados sensíveis
  var DOC_READ  = or(ADMIN, COORD, RH, FIN);
  var DOC_WRITE = or(ADMIN, COORD, RH);
  var DOC_DEL   = ADMIN;

  applyRules("templates",          DOC_READ, DOC_WRITE, DOC_DEL);
  applyRules("documentos_gerados", DOC_READ, DOC_WRITE, DOC_DEL);

  // ── CRM — Leads e Follow-ups ─────────────────────────────────────────────
  // Alinhado com ROUTE_ROLES['/leads'] em roles.js:
  //   admin, coordenacao, comercial, financeiro, visualizacao
  var LEAD_READ  = or(ADMIN, COM, COORD, FIN, VIS);
  var LEAD_WRITE = or(ADMIN, COM, COORD);
  var LEAD_DEL   = or(ADMIN, COM);

  applyRules("leads",         LEAD_READ, LEAD_WRITE, LEAD_DEL);
  applyRules("lead_followups",LEAD_READ, LEAD_WRITE, LEAD_DEL);

  // ── CRM — Catálogos de Lead ───────────────────────────────────────────────
  applyRules("leads_catalogos", CAT_READ, CAT_WRITE, CAT_DEL);

  // Também corrige estudos_comerciais se existir (migration 035)
  // — criado com rules abertas, mesmo padrão comercial
  applyRules("estudos_comerciais", LEAD_READ, LEAD_WRITE, LEAD_DEL);

  console.log("[039] ─── Rules corrigidas ──────────────────────────────────");
  console.log("[039] Catálogos Motor Escalas: 4 collections");
  console.log("[039] Catálogos Estado Operacional: 5 collections");
  console.log("[039] Documentos: 2 collections");
  console.log("[039] CRM Leads: 3 collections");
  console.log("[039] CRM Estudos: 1 collection");
  console.log("[039] Total: 15 collections protegidas");
  console.log("[039] ────────────────────────────────────────────────────────");

}, (app) => {
  // DOWN: reverte para aberto (estado anterior à 039)
  var OPEN = "@request.auth.id != ''";
  var collections = [
    "turnos", "tipos_atendimento", "tipos_escala", "regras_escala",
    "estados_paciente", "estados_contrato", "estados_plano_assistencial",
    "estados_escala", "estados_atendimento",
    "templates", "documentos_gerados",
    "leads", "lead_followups", "leads_catalogos", "estudos_comerciais",
  ];
  for (var i = 0; i < collections.length; i++) {
    try {
      var col = app.findCollectionByNameOrId(collections[i]);
      col.listRule = col.viewRule = col.createRule = col.updateRule = col.deleteRule = OPEN;
      app.save(col);
    } catch (e) {
      console.warn("[039] DOWN ERRO em '" + collections[i] + "': " + e.message);
    }
  }
  console.log("[039] DOWN: rules revertidas para abertas.");
});
