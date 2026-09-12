/// <reference path="../pb_data/types.d.ts" />
//
// Migration 143 — Sprint Técnico 1 · B-11 (Document Center, SDP-4)
//
// CAUSA RAIZ / MOTIVO: `roles.js` já documenta explicitamente (comentário
// acima de `ROUTE_ROLES`): "alterar esta tabela deve ser acompanhado de
// alteração equivalente nas API rules do PocketBase (migration 019) para
// manter consistência." Nesta mesma entrega, `ROUTE_ROLES['/documentos-
// central']` (+ '/todos' + '/publicacoes') passou a incluir 'comercial' e
// 'enfermagem' (B-11). Sem esta migration, esses dois perfis veriam a rota
// e o item de menu, mas TODA chamada real à API (listagem/visualização de
// `documentos_gerados` e `doc_historico`, usadas por
// `documentCenterService.listarDocumentosCentro`/`listarHistoricoDocumento`)
// continuaria sendo rejeitada pelo PocketBase — `documentos_gerados` e
// `doc_historico` têm hoje a regra de LEITURA restrita a
// admin/coordenacao/rh/financeiro (migrations 039 e 059,
// `DOC_READ = or(ADMIN, COORD, RH, FIN)`), sem 'comercial'/'enfermagem'.
// Isso não é uma nova decisão de RBAC — é a mesma decisão já tomada em
// `ROUTE_ROLES` (frontend), completada no único outro lugar onde o mesmo
// controle de acesso é de fato aplicado (API rules do PocketBase).
//
// ESCOPO ESTRITO — só LEITURA (listRule/viewRule):
//   `documentos_gerados` e `doc_historico` (as 2 collections que o Document
//   Center realmente consulta — ver `documentosService.js`).
// NÃO altera createRule/updateRule/deleteRule (permanecem
// admin/coordenacao/rh, exatamente como hoje) — B-11 e a Central de
// Documentos não introduzem nenhuma ação de escrita/exclusão pela UI
// (ADR-014 D-08, "sem exclusão pela UI"; nenhuma tela de criação/edição
// existe para `documentos_gerados` na Central de Documentos).
// NÃO altera `templates`/`template_versoes` — collections da tela de
// Modelos/Document Studio, fora do escopo de B-11 (ROUTE_ROLES de
// '/document-studio'/'/gestao-documentos' não foram alteradas nesta
// entrega e continuam admin/coordenacao/rh apenas).
migrate((app) => {
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const RH    = "@request.auth.role = 'rh'";
  const COM   = "@request.auth.role = 'comercial'";
  const ENF   = "@request.auth.role = 'enfermagem'";
  const AUTH  = "@request.auth.id != ''";

  const DOC_READ_COM_COM_ENF = "(" + [ADMIN, COORD, RH, FIN, COM, ENF].join(" || ") + ")";
  const novaLeitura = AUTH + " && " + DOC_READ_COM_COM_ENF;

  ["documentos_gerados", "doc_historico"].forEach((nome) => {
    try {
      const col = app.findCollectionByNameOrId(nome);
      col.listRule = novaLeitura;
      col.viewRule = novaLeitura;
      // createRule/updateRule/deleteRule intencionalmente NÃO tocados.
      app.save(col);
      console.log(`[143] Leitura estendida a comercial/enfermagem: ${nome}`);
    } catch (e) {
      console.warn(`[143] ERRO em '${nome}': ${e.message}`);
    }
  });
}, (app) => {
  // Rollback: restaura a regra de leitura anterior (admin/coordenacao/rh/
  // financeiro, sem comercial/enfermagem) — mesma DOC_READ das migrations
  // 039/059. Não mexe em createRule/updateRule/deleteRule (nunca alterados
  // por esta migration).
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const RH    = "@request.auth.role = 'rh'";
  const AUTH  = "@request.auth.id != ''";
  const DOC_READ = "(" + [ADMIN, COORD, RH, FIN].join(" || ") + ")";
  const leituraAnterior = AUTH + " && " + DOC_READ;

  ["documentos_gerados", "doc_historico"].forEach((nome) => {
    try {
      const col = app.findCollectionByNameOrId(nome);
      col.listRule = leituraAnterior;
      col.viewRule = leituraAnterior;
      app.save(col);
    } catch (e) {
      console.warn(`[143 rollback] ERRO em '${nome}': ${e.message}`);
    }
  });
});
