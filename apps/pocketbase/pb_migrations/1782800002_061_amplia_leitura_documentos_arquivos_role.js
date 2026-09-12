/// <reference path="../pb_data/types.d.ts" />
//
// Migration 061 — Sprint 11 (Módulo Modelos, Fase 3), amplia leitura de
// `documentos_arquivos`/`documento_vinculos` para enfermagem/comercial/visualizacao
//
// Contexto (DECISOES_PENDENTES.md item 24): a rota /pacientes libera acesso
// para admin/coordenacao/financeiro/enfermagem/comercial/rh/visualizacao, mas
// a collection documentos_arquivos (migration 060) só permitia leitura para
// admin/coordenacao/rh/financeiro — usuários de enfermagem/comercial/
// visualizacao viam a aba "Documentos" na ficha do paciente mas recebiam 403
// ao tentar carregar os anexos.
//
// Decisão do usuário (2026-07-09): NÃO esconder a aba. Ampliar o RBAC seguindo
// o princípio do menor privilégio — enfermagem/comercial/visualizacao ganham
// APENAS leitura (list/view). Upload/edição/exclusão/versionamento/mudança de
// status continuam restritos a admin/coordenacao/rh (createRule/updateRule
// inalterados desta migration). deleteRule continua só admin.
//
// A UI (PacienteAnexosSection.jsx / AnexoViewer.jsx / GestaoDocumentosPage.jsx)
// foi ajustada no mesmo commit para esconder somente os BOTÕES de escrita
// (Anexar / Nova Versão / transição de status) para quem não tem permissão de
// escrita — nunca a aba inteira.

migrate((app) => {
  const AUTH   = "@request.auth.id != ''";
  const ADMIN  = "@request.auth.role = 'admin'";
  const COORD  = "@request.auth.role = 'coordenacao'";
  const FIN    = "@request.auth.role = 'financeiro'";
  const RH     = "@request.auth.role = 'rh'";
  const ENF    = "@request.auth.role = 'enfermagem'";
  const COM    = "@request.auth.role = 'comercial'";
  const VIS    = "@request.auth.role = 'visualizacao'";

  function or() {
    return "(" + Array.prototype.slice.call(arguments).join(" || ") + ")";
  }
  function authAnd(expr) {
    return AUTH + " && " + expr;
  }

  // Leitura ampliada: matriz DOC_READ original + enfermagem/comercial/visualizacao
  var DOC_READ_AMPLIADO = or(ADMIN, COORD, RH, FIN, ENF, COM, VIS);

  function ampliarLeitura(colName) {
    try {
      const col = app.findCollectionByNameOrId(colName);
      col.listRule = authAnd(DOC_READ_AMPLIADO);
      col.viewRule = authAnd(DOC_READ_AMPLIADO);
      // createRule / updateRule / deleteRule NÃO são tocados — permanecem
      // exatamente como a migration 060 definiu (admin/coordenacao/rh escreve,
      // admin exclui).
      app.save(col);
      console.log("[061] Leitura ampliada: " + colName);
    } catch (e) {
      console.warn("[061] ERRO em '" + colName + "': " + e.message);
    }
  }

  ampliarLeitura("documentos_arquivos");
  ampliarLeitura("documento_vinculos");

  console.log("[061] ─── RBAC ajustado (Sprint 11 — Fase 3, item 24) ──────────");
  console.log("[061] documentos_arquivos + documento_vinculos: leitura agora");
  console.log("[061] inclui enfermagem/comercial/visualizacao (só leitura).");
  console.log("[061] Escrita/exclusão inalteradas (admin/coordenacao/rh/admin).");
  console.log("[061] ─────────────────────────────────────────────────────────");

}, (app) => {
  // DOWN: reverte a leitura para a matriz original da migration 060
  // (admin/coordenacao/rh/financeiro), sem tocar em escrita/exclusão.
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const RH    = "@request.auth.role = 'rh'";

  function or() {
    return "(" + Array.prototype.slice.call(arguments).join(" || ") + ")";
  }
  var DOC_READ_ORIGINAL = "@request.auth.id != '' && (" +
    ADMIN + " || " + COORD + " || " + RH + " || " + FIN + ")";

  var collections = ["documentos_arquivos", "documento_vinculos"];
  for (var i = 0; i < collections.length; i++) {
    try {
      var col = app.findCollectionByNameOrId(collections[i]);
      col.listRule = DOC_READ_ORIGINAL;
      col.viewRule = DOC_READ_ORIGINAL;
      app.save(col);
    } catch (e) {
      console.warn("[061] DOWN ERRO em '" + collections[i] + "': " + e.message);
    }
  }
  console.log("[061] DOWN: leitura revertida para admin/coordenacao/rh/financeiro.");
});
