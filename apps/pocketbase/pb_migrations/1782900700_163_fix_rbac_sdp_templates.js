/// <reference path="../pb_data/types.d.ts" />
//
// Migration 163 — Fase 6 (Hardening Pre-Go-Live), corrige RBAC de
// `sdp_templates`/`sdp_template_versoes`
//
// CAUSA RAIZ: essas 2 collections foram criadas nas migrations 126/127 (B13)
// com a regra padrao de esqueleto (`@request.auth.id != ''` em list/view/
// create/update/delete) e NUNCA receberam o mesmo tratamento que as
// collections legadas equivalentes (`templates`/`template_versoes`/
// `documentos_gerados`/`doc_historico`) ja receberam nas migrations 039, 059
// e 143. Resultado: qualquer usuario autenticado, de qualquer papel
// (inclusive 'cuidador'), podia listar/ver/criar/editar/excluir QUALQUER
// template SDP e QUALQUER versao do historico diretamente via API do
// PocketBase, contornando por completo o RBAC de UI (roles.js ROUTE_ROLES)
// e a checagem de permissao do nucleo do Registry (que so e aplicada quando
// `papel` e informado pelo chamador - camada de aplicacao, nao de rede).
//
// NAO e uma nova decisao de RBAC - e a MESMA matriz ja decidida e em
// producao para as collections analogas:
//   leitura  = mesma leitura de `documentos_gerados`/`doc_historico` pos-143
//              (admin/coordenacao/rh/financeiro/comercial/enfermagem -
//              alinhado a ROUTE_ROLES['/documentos-central/publicacoes']);
//   escrita  = mesma escrita de `templates`/`template_versoes`
//              (admin/coordenacao/rh - alinhado a ROUTE_ROLES['/document-studio']);
//   exclusao = mesma exclusao de todas as collections documentais (admin apenas).
//
// Nao altera nenhum dado, campo ou indice - apenas as regras de acesso.
migrate((app) => {
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const RH    = "@request.auth.role = 'rh'";
  const COM   = "@request.auth.role = 'comercial'";
  const ENF   = "@request.auth.role = 'enfermagem'";
  const AUTH  = "@request.auth.id != ''";

  const LEITURA = AUTH + " && (" + [ADMIN, COORD, RH, FIN, COM, ENF].join(" || ") + ")";
  const ESCRITA = AUTH + " && (" + [ADMIN, COORD, RH].join(" || ") + ")";
  const EXCLUSAO = AUTH + " && " + ADMIN;

  ["sdp_templates", "sdp_template_versoes"].forEach((nome) => {
    try {
      const col = app.findCollectionByNameOrId(nome);
      col.listRule = LEITURA;
      col.viewRule = LEITURA;
      col.createRule = ESCRITA;
      col.updateRule = ESCRITA;
      col.deleteRule = EXCLUSAO;
      app.save(col);
      console.log("[163] RBAC corrigido: " + nome);
    } catch (e) {
      console.warn("[163] ERRO em '" + nome + "': " + e.message);
    }
  });
}, (app) => {
  var OPEN = "@request.auth.id != ''";
  ["sdp_templates", "sdp_template_versoes"].forEach((nome) => {
    try {
      const col = app.findCollectionByNameOrId(nome);
      col.listRule = col.viewRule = col.createRule = col.updateRule = col.deleteRule = OPEN;
      app.save(col);
    } catch (e) {
      console.warn("[163 rollback] ERRO em '" + nome + "': " + e.message);
    }
  });
  console.log("[163] DOWN: rules revertidas para abertas (estado original das migrations 126/127).");
});
