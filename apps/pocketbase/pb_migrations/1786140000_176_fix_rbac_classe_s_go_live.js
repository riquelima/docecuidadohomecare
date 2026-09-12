/// <reference path="../pb_data/types.d.ts" />
//
// Migration 176 — GO-LIVE-READINESS-001, Etapa 1 (Sprint Classe S)
//
// Corrige S-002, S-003, S-004 e SEC-007 do BACKLOG_OFICIAL_CONSOLIDADO
// (2026-08-04) — mesma causa raiz em todos: collections criadas com
// `@request.auth.id != ''` (qualquer autenticado, sem checagem de papel) e
// nunca corrigidas por uma migration posterior, ao contrário de
// `templates`/`documentos_gerados`/`doc_historico`/`template_versoes`
// (migrations 019/039/059) que já usam a matriz de papéis.
//
// Mesmo padrão de correção já validado 2 vezes neste projeto (019, 059):
// substituir a regra aberta por `AUTH && (papéis permitidos)`, mantendo
// leitura mais ampla que escrita, e escrita mais ampla que exclusão.
// Nenhuma migração de dado — apenas regras de acesso.
//
// S-002 — contratos_documento / contratos_documento_versoes:
//   achado mais grave da certificação original ("delete liberado sobre
//   conteúdo HTML de contrato em elaboração"). Leitura: quem participa do
//   ciclo comercial/contratual (admin, comercial, coordenacao, financeiro).
//   Escrita: quem de fato edita o documento (admin, comercial, coordenacao).
//   Exclusão: admin apenas.
//
// S-003 — 6 collections (clientes, contrato_aditivos, visitas_tecnicas,
//   estudos_comerciais_simulacoes, atividades_comerciais, timeline_events):
//   papéis atribuídos por afinidade de domínio já estabelecida em outras
//   collections do mesmo grupo funcional (migration 019) — `clientes` segue
//   o padrão PAC_READ/PAC_WRITE de `pacientes`; `contrato_aditivos` segue o
//   padrão FIN_READ/COM_WRITE de `contratos`; `visitas_tecnicas`,
//   `estudos_comerciais_simulacoes` e `atividades_comerciais` seguem o
//   padrão COM_READ/COM_WRITE de `propostas`; `timeline_events` é
//   cross-cutting (lido por quase todas as áreas, como `atendimentos`), e
//   por registrar auditoria passa a ser IMUTÁVEL após criado — nenhum update
//   é permitido a nenhum papel de aplicação (mesmo princípio de
//   `competencia_snapshots`, ver migration da Fase Financeira), só o
//   superusuário do PocketBase pode corrigir um registro de timeline, o que
//   nunca deveria acontecer em operação normal.
//
// S-004 — componentes_documentais / componentes_documentais_versoes:
//   biblioteca corporativa reutilizável entre Propostas/Contratos/Aditivos/
//   PAD/Evoluções/RH/Financeiro/Administrativo/ISA (ADR-008) — leitura ampla
//   por design (todas as áreas que geram documento), escrita restrita a
//   quem cura a biblioteca (admin, coordenacao), exclusão só admin (mesmo
//   achado do backlog: "incluindo delete em _versoes").
//
// SEC-007 — users.listRule concedia listagem também ao papel `rh`
//   (migration 019, decisão original). O Backlog Oficial (§2.1/§8) reavaliou
//   isso como vazamento potencial de listagem de usuários e definiu como
//   critério de aceite explícito "regra de API de users restrita a admin" —
//   sem nenhuma dependência registrada. Corrigido restringindo a listagem
//   (não a leitura do próprio registro, que continua igual) a admin apenas.

migrate((app) => {
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const RH    = "@request.auth.role = 'rh'";
  const COM   = "@request.auth.role = 'comercial'";
  const ENF   = "@request.auth.role = 'enfermagem'";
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
      console.log("[176] Rules corrigidas: " + colName);
    } catch (e) {
      console.warn("[176] ERRO em '" + colName + "': " + e.message);
    }
  }

  // ── S-002: contratos_documento / _versoes ────────────────────────────────
  var DOC_CONTRATO_READ  = or(ADMIN, COM, COORD, FIN);
  var DOC_CONTRATO_WRITE = or(ADMIN, COM, COORD);
  var DOC_CONTRATO_DEL   = ADMIN;

  applyRules("contratos_documento",          DOC_CONTRATO_READ, DOC_CONTRATO_WRITE, DOC_CONTRATO_DEL);
  applyRules("contratos_documento_versoes",  DOC_CONTRATO_READ, DOC_CONTRATO_WRITE, DOC_CONTRATO_DEL);

  // ── S-003: 6 collections ──────────────────────────────────────────────────
  applyRules("clientes",              or(ADMIN, COORD, FIN, ENF, COM, RH, VIS), or(ADMIN, COORD, COM), or(ADMIN, COORD));
  applyRules("contrato_aditivos",     or(ADMIN, FIN, COORD, COM),               or(ADMIN, COM, COORD), ADMIN);
  applyRules("visitas_tecnicas",      or(ADMIN, COM, COORD, FIN, VIS),          or(ADMIN, COM, COORD), or(ADMIN, COM));
  applyRules("estudos_comerciais_simulacoes", or(ADMIN, COM, COORD, FIN),       or(ADMIN, COM),        or(ADMIN, COM));
  applyRules("atividades_comerciais", or(ADMIN, COM, COORD),                   or(ADMIN, COM, COORD), ADMIN);

  // timeline_events — leitura ampla (cross-cutting), criação por quem gera o
  // evento em qualquer domínio, ATUALIZAÇÃO NUNCA permitida a papel de
  // aplicação (auditoria imutável), exclusão só admin.
  try {
    var tl = app.findCollectionByNameOrId("timeline_events");
    var TL_READ  = authAnd(or(ADMIN, COORD, FIN, ENF, COM, RH, VIS));
    var TL_WRITE = authAnd(or(ADMIN, COORD, FIN, ENF, COM, RH));
    tl.listRule   = TL_READ;
    tl.viewRule   = TL_READ;
    tl.createRule = TL_WRITE;
    // ACHADO (GO-LIVE-READINESS-001, validado por teste real): `updateRule =
    // ADMIN` ("@request.auth.role = 'admin'") NÃO torna a collection
    // imutável — permite que qualquer usuário de aplicação com papel admin
    // dê update, contradizendo o objetivo documentado acima ("só
    // _superusers pode corrigir"). Em PocketBase, `null` é o valor que
    // restringe a ação a superusuários (nenhuma regra de aplicação é
    // avaliada) — string vazia/condição sempre-falsa NÃO tem o mesmo efeito
    // porque ainda seria uma regra avaliada (e uma regra avaliada nunca
    // bloqueia superusuários, mas também abriria a possibilidade de erro se
    // reescrita futuramente). `null` é a forma correta e a única
    // semanticamente equivalente a "apenas superusuário".
    tl.updateRule = null; // imutável de fato — só _superusers, nenhum papel de aplicação
    tl.deleteRule = ADMIN;
    app.save(tl);
    console.log("[176] Rules corrigidas: timeline_events (update restrito a _superusers — auditoria imutável de fato)");
  } catch (e) {
    console.warn("[176] ERRO em 'timeline_events': " + e.message);
  }

  // ── S-004: componentes_documentais / _versoes ────────────────────────────
  var COMPDOC_READ  = or(ADMIN, COORD, FIN, ENF, COM, RH);
  var COMPDOC_WRITE = or(ADMIN, COORD);
  var COMPDOC_DEL   = ADMIN;

  applyRules("componentes_documentais",          COMPDOC_READ, COMPDOC_WRITE, COMPDOC_DEL);
  applyRules("componentes_documentais_versoes",  COMPDOC_READ, COMPDOC_WRITE, COMPDOC_DEL);

  // ── SEC-007: users.listRule — remove 'rh' da listagem ────────────────────
  try {
    var usersCol = app.findCollectionByNameOrId("users");
    usersCol.listRule = authAnd(ADMIN);
    // viewRule (próprio registro/admin/rh) e demais regras permanecem
    // inalteradas — o achado é especificamente sobre LISTAGEM em massa.
    app.save(usersCol);
    console.log("[176] Rules corrigidas: users.listRule restrito a admin (SEC-007)");
  } catch (e) {
    console.warn("[176] ERRO em 'users' (SEC-007): " + e.message);
  }

  console.log("[176] ─── Classe S (RBAC) corrigida ────────────────────────────");
  console.log("[176] S-002, S-003, S-004, SEC-007 — ver GO-LIVE-READINESS-001");
  console.log("[176] ──────────────────────────────────────────────────────────");

}, (app) => {
  var OPEN = "@request.auth.id != ''";
  var collections = [
    "contratos_documento", "contratos_documento_versoes",
    "clientes", "contrato_aditivos", "visitas_tecnicas",
    "estudos_comerciais_simulacoes", "atividades_comerciais", "timeline_events",
    "componentes_documentais", "componentes_documentais_versoes",
  ];
  for (var i = 0; i < collections.length; i++) {
    try {
      var col = app.findCollectionByNameOrId(collections[i]);
      col.listRule = col.viewRule = col.createRule = col.updateRule = col.deleteRule = OPEN;
      app.save(col);
    } catch (e) {
      console.warn("[176] DOWN ERRO em '" + collections[i] + "': " + e.message);
    }
  }
  try {
    var usersCol = app.findCollectionByNameOrId("users");
    usersCol.listRule = "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'rh')";
    app.save(usersCol);
  } catch (e) {
    console.warn("[176] DOWN ERRO em 'users': " + e.message);
  }
  console.log("[176] DOWN: rules revertidas para abertas.");
});
