/// <reference path="../pb_data/types.d.ts" />
//
// Migration 019 — RBAC: Roles e API Rules
//
// BUG-009: Ausência de RBAC — todas as collections abertas para qualquer
//          usuário autenticado. Qualquer pessoa logada podia ler, criar,
//          editar e deletar qualquer dado do sistema.
//
// TECH-005: Expansão de roles — 3 roles genéricos (admin/gerencial/operacional)
//           substituídos por 8 perfis funcionais especializados:
//           admin, financeiro, coordenacao, enfermagem, comercial, rh,
//           cuidador, visualizacao.
//
// Mapeamento de roles antigas → novas:
//   admin       → admin       (sem alteração)
//   gerencial   → coordenacao
//   operacional → coordenacao
//   financeiro  → coordenacao (precaução — já migrado para gerencial na 016,
//                              mas cobre edge cases)
//
// Matriz RBAC implementada — resumo por grupo:
//
//  GRUPO CONFIG (config_faturamento, config_pagamento, centros_custo)
//    Todas as operações: admin only
//
//  GRUPO FINANCEIRO (adiantamentos, pagamentos_cuidadoras,
//    recebimentos_clientes, historico_pagamentos, despesas,
//    reajustes_contratos, competencias, contratos)
//    Leitura:  admin, financeiro, coordenacao
//    Escrita:  admin, financeiro
//    Exclusão: admin
//
//  GRUPO OPERACIONAL (atendimentos, escalas_padrao,
//    alertas, pendencias_operacionais)
//    Leitura:  admin, coordenacao, financeiro, enfermagem, comercial, rh, visualizacao
//    Escrita:  admin, coordenacao
//    Exclusão: admin, coordenacao
//
//  GRUPO PACIENTES/CUIDADORAS (pacientes, cuidadoras,
//    profissional_clientes)
//    Leitura:  admin, coordenacao, financeiro, enfermagem, comercial, rh, visualizacao
//    Escrita:  admin, coordenacao, rh (+ comercial para pacientes)
//    Exclusão: admin, coordenacao
//
//  GRUPO COMERCIAL (propostas, proposta_itens)
//    Leitura:  admin, comercial, coordenacao, financeiro, visualizacao
//    Escrita:  admin, comercial, coordenacao
//    Exclusão: admin, comercial
//
//  GRUPO ASSISTENCIAL (planos_assistenciais, plano_itens,
//    eventos_assistenciais, agenda_eventos_assistenciais)
//    Leitura:  admin, enfermagem, coordenacao, financeiro, visualizacao
//    Escrita:  admin, enfermagem, coordenacao
//    Exclusão: admin, enfermagem
//
//  GRUPO RH/DOCS (documentos_cuidadoras)
//    Leitura:  admin, rh, coordenacao, visualizacao
//    Escrita:  admin, rh, coordenacao
//    Exclusão: admin
//
//  USERS (coleção especial)
//    Listagem: admin, rh
//    Leitura:  próprio registro ou admin ou rh
//    Criação:  admin apenas (impede auto-registro)
//    Edição:   próprio registro ou admin
//    Exclusão: admin apenas
//

migrate((app) => {
  // ── Helpers de regras ────────────────────────────────────────────────────
  const AUTH = "@request.auth.id != ''";

  // Predicados de role individuais
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const RH    = "@request.auth.role = 'rh'";
  const COM   = "@request.auth.role = 'comercial'";
  const ENF   = "@request.auth.role = 'enfermagem'";
  const VIS   = "@request.auth.role = 'visualizacao'";

  // União de predicados
  function or() {
    return "(" + Array.prototype.slice.call(arguments).join(" || ") + ")";
  }
  // Interseção (auth + perfis)
  function authAnd(roleExpr) {
    return AUTH + " && " + roleExpr;
  }

  // Aplicar regras a uma coleção
  function applyRules(colName, listView, cu, del) {
    try {
      const col = app.findCollectionByNameOrId(colName);
      col.listRule   = authAnd(listView);
      col.viewRule   = authAnd(listView);
      col.createRule = authAnd(cu);
      col.updateRule = authAnd(cu);
      col.deleteRule = authAnd(del);
      app.save(col);
      console.log("[019] Rules aplicadas: " + colName);
    } catch (e) {
      console.warn("[019] ERRO ao aplicar rules em '" + colName + "': " + e.message);
    }
  }

  // ── PARTE 1: Expandir roles da coleção users ─────────────────────────────
  try {
    const usersCol = app.findCollectionByNameOrId("users");
    const roleField = usersCol.fields.getByName("role");
    if (roleField) {
      roleField.values = [
        "admin",
        "financeiro",
        "coordenacao",
        "enfermagem",
        "comercial",
        "rh",
        "cuidador",
        "visualizacao"
      ];
      // required = false: usuário sem role é tratado como 'visualizacao'
      // pelo frontend (AuthContext.jsx) — não permitir que a ausência
      // de role conceda privilégios elevados.
      roleField.required = false;
    }
    app.save(usersCol);
    console.log("[019] Campo role expandido para 8 perfis.");
  } catch (e) {
    console.warn("[019] ERRO ao expandir roles: " + e.message);
  }

  // ── PARTE 2: Migrar roles antigas para as novas ───────────────────────────
  // gerencial, operacional e financeiro → coordenacao
  // (financeiro é coberto por precaução; deveria já ter sido migrado para
  //  gerencial pela migration 1781600001_fix_role_gerencial.js)
  const MAP_ROLES_ANTIGAS = {
    "gerencial":   "coordenacao",
    "operacional": "coordenacao",
    "financeiro":  "coordenacao"
  };
  const estatsMigracao = { total: 0, migrados: 0, erros: 0 };

  try {
    const users = app.findRecordsByFilter(
      "users",
      "role = 'gerencial' || role = 'operacional' || role = 'financeiro'",
      "",
      9999,
      0
    );
    for (var i = 0; i < users.length; i++) {
      var u = users[i];
      estatsMigracao.total++;
      var roleAntigo = u.getString("role");
      var roleNovo   = MAP_ROLES_ANTIGAS[roleAntigo];
      if (roleNovo) {
        u.set("role", roleNovo);
        try {
          app.save(u);
          estatsMigracao.migrados++;
          console.log("[019] Usuario '" + u.getString("email") + "': " + roleAntigo + " → " + roleNovo);
        } catch (e) {
          estatsMigracao.erros++;
          console.warn("[019] ERRO ao migrar role de '" + u.getString("email") + "': " + e.message);
        }
      }
    }
    console.log("[019] Migração de roles: " + estatsMigracao.migrados + "/" + estatsMigracao.total + " usuários migrados.");
  } catch (e) {
    console.warn("[019] ERRO na migração de roles de usuários: " + e.message);
  }

  // ── PARTE 3: API Rules — Users (coleção especial) ────────────────────────
  try {
    var usersCol2 = app.findCollectionByNameOrId("users");

    // Listagem: apenas admin e rh podem ver a lista de usuários
    usersCol2.listRule   = authAnd(or(ADMIN, RH));

    // Leitura: próprio registro, admin ou rh
    usersCol2.viewRule   = "id = @request.auth.id || " + ADMIN + " || " + RH;

    // Criação: SOMENTE admin pode criar usuários
    // Corrige a vulnerabilidade: antes era @request.auth.id != ''
    // (qualquer autenticado podia criar usuários)
    usersCol2.createRule = ADMIN;

    // Edição: próprio registro ou admin
    usersCol2.updateRule = "id = @request.auth.id || " + ADMIN;

    // Exclusão: apenas admin
    usersCol2.deleteRule = ADMIN;

    app.save(usersCol2);
    console.log("[019] Rules aplicadas: users");
  } catch (e) {
    console.warn("[019] ERRO ao aplicar rules em 'users': " + e.message);
  }

  // ── PARTE 4: API Rules — Collections de negócio ──────────────────────────

  // GRUPO CONFIG (apenas admin)
  var CONFIG_READ  = ADMIN;
  var CONFIG_WRITE = ADMIN;
  var CONFIG_DEL   = ADMIN;

  applyRules("config_faturamento",  CONFIG_READ, CONFIG_WRITE, CONFIG_DEL);
  applyRules("config_pagamento",    CONFIG_READ, CONFIG_WRITE, CONFIG_DEL);
  applyRules("centros_custo",       CONFIG_READ, CONFIG_WRITE, CONFIG_DEL);

  // GRUPO FINANCEIRO
  var FIN_READ  = or(ADMIN, FIN, COORD);        // admin, financeiro, coordenacao
  var FIN_WRITE = or(ADMIN, FIN);                // admin, financeiro
  var FIN_DEL   = ADMIN;                         // apenas admin pode excluir financeiro

  applyRules("adiantamentos",           FIN_READ, FIN_WRITE, FIN_DEL);
  applyRules("pagamentos_cuidadoras",   FIN_READ, FIN_WRITE, FIN_DEL);
  applyRules("recebimentos_clientes",   FIN_READ, FIN_WRITE, FIN_DEL);
  applyRules("historico_pagamentos",    FIN_READ, FIN_WRITE, FIN_DEL);
  applyRules("despesas",                FIN_READ, FIN_WRITE, FIN_DEL);
  applyRules("reajustes_contratos",     FIN_READ, FIN_WRITE, FIN_DEL);
  applyRules("competencias",            FIN_READ, FIN_WRITE, FIN_DEL);
  applyRules("contratos",               FIN_READ, FIN_WRITE, FIN_DEL);

  // GRUPO OPERACIONAL
  // Leitura ampla: quase todos precisam ver escalas e atendimentos
  var OP_READ  = or(ADMIN, COORD, FIN, ENF, COM, RH, VIS);
  var OP_WRITE = or(ADMIN, COORD);               // coordenacao gerencia operação
  var OP_DEL   = or(ADMIN, COORD);

  applyRules("atendimentos",              OP_READ, OP_WRITE, OP_DEL);
  applyRules("escalas_padrao",            OP_READ, OP_WRITE, OP_DEL);
  applyRules("alertas",                   OP_READ, OP_WRITE, OP_DEL);
  applyRules("pendencias_operacionais",   OP_READ, OP_WRITE, OP_DEL);

  // GRUPO PACIENTES / CUIDADORAS / PROFISSIONAIS
  // Leitura: todas as áreas funcionais precisam ver pacientes
  var PAC_READ       = or(ADMIN, COORD, FIN, ENF, COM, RH, VIS);
  // Escrita pacientes: coordenacao + comercial (comercial cria a partir de propostas)
  var PAC_WRITE      = or(ADMIN, COORD, COM);
  // Escrita cuidadoras/profissionais: coordenacao + rh
  var CUID_WRITE     = or(ADMIN, COORD, RH);
  var PAC_DEL        = or(ADMIN, COORD);

  applyRules("pacientes",               PAC_READ,  PAC_WRITE,  PAC_DEL);
  applyRules("cuidadoras",              PAC_READ,  CUID_WRITE, PAC_DEL);
  applyRules("profissional_clientes",   PAC_READ,  CUID_WRITE, PAC_DEL);

  // GRUPO COMERCIAL (propostas)
  var COM_READ  = or(ADMIN, COM, COORD, FIN, VIS);
  var COM_WRITE = or(ADMIN, COM, COORD);
  var COM_DEL   = or(ADMIN, COM);

  applyRules("propostas",       COM_READ, COM_WRITE, COM_DEL);
  applyRules("proposta_itens",  COM_READ, COM_WRITE, COM_DEL);

  // GRUPO ASSISTENCIAL / ENFERMAGEM
  var ASS_READ  = or(ADMIN, ENF, COORD, FIN, VIS);
  var ASS_WRITE = or(ADMIN, ENF, COORD);
  var ASS_DEL   = or(ADMIN, ENF);

  applyRules("planos_assistenciais",              ASS_READ, ASS_WRITE, ASS_DEL);
  applyRules("plano_itens",                       ASS_READ, ASS_WRITE, ASS_DEL);
  applyRules("eventos_assistenciais",             ASS_READ, ASS_WRITE, ASS_DEL);
  applyRules("agenda_eventos_assistenciais",      ASS_READ, ASS_WRITE, ASS_DEL);

  // GRUPO RH / DOCUMENTOS
  var RH_READ  = or(ADMIN, RH, COORD, VIS);
  var RH_WRITE = or(ADMIN, RH, COORD);
  var RH_DEL   = ADMIN;

  applyRules("documentos_cuidadoras", RH_READ, RH_WRITE, RH_DEL);

  // ── Relatório ─────────────────────────────────────────────────────────────
  console.log("[019] ─── RBAC implementado ────────────────────────────────────");
  console.log("[019] 8 perfis: admin, financeiro, coordenacao, enfermagem,");
  console.log("[019]           comercial, rh, cuidador, visualizacao");
  console.log("[019] 25 coleções protegidas + users");
  console.log("[019] Criar usuário: somente admin");
  console.log("[019] Padrão de menor privilégio: visualizacao (definido no frontend)");
  console.log("[019] ──────────────────────────────────────────────────────────");

}, (app) => {
  // ── DOWN: reverte rules para o estado anterior (aberto para autenticados) ─
  // Não reverte a migração de dados dos roles de usuários (muito arriscado).
  // Restaurar roles antigos requer backup ou intervenção manual.
  console.warn("[019] DOWN: revertendo API rules para @request.auth.id != ''");
  console.warn("[019] ATENÇÃO: roles de usuários NÃO são revertidos automaticamente.");

  var OPEN = "@request.auth.id != ''";

  var collections = [
    "pacientes", "cuidadoras", "alertas", "atendimentos", "adiantamentos",
    "pagamentos_cuidadoras", "recebimentos_clientes", "historico_pagamentos",
    "despesas", "documentos_cuidadoras", "reajustes_contratos", "escalas_padrao",
    "profissional_clientes", "centros_custo", "contratos", "competencias",
    "config_faturamento", "config_pagamento", "propostas", "proposta_itens",
    "planos_assistenciais", "plano_itens", "pendencias_operacionais",
    "eventos_assistenciais", "agenda_eventos_assistenciais"
  ];

  for (var i = 0; i < collections.length; i++) {
    try {
      var col = app.findCollectionByNameOrId(collections[i]);
      col.listRule   = OPEN;
      col.viewRule   = OPEN;
      col.createRule = OPEN;
      col.updateRule = OPEN;
      col.deleteRule = OPEN;
      app.save(col);
    } catch (e) {
      console.warn("[019] DOWN ERRO em '" + collections[i] + "': " + e.message);
    }
  }

  // Reverte roles do campo users para os valores originais
  try {
    var usersCol = app.findCollectionByNameOrId("users");
    var roleField = usersCol.fields.getByName("role");
    if (roleField) {
      roleField.values = ["admin", "gerencial", "operacional"];
    }
    // Reverte rules de users
    usersCol.listRule   = OPEN;
    usersCol.viewRule   = OPEN;
    usersCol.createRule = OPEN;
    usersCol.updateRule = "id = @request.auth.id || @request.auth.role = 'admin'";
    usersCol.deleteRule = "@request.auth.role = 'admin'";
    app.save(usersCol);
  } catch (e) {
    console.warn("[019] DOWN ERRO em 'users': " + e.message);
  }
});
