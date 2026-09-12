/// <reference path="../pb_data/types.d.ts" />
// Hardening B-10 · H-01 — RBAC de `documentos_logicos` (Document Center, SDP-4)
//
// CAUSA RAIZ (homologação funcional do B-10): a correção do write-path
// (Sprint Técnico 2, hardening desta entrega) faz os dois produtores de
// documentos criarem/atualizarem `documentos_logicos` a cada novo documento
// gerado — via `pb.collection('documentos_logicos').create(...)` e
// `.update(...)`, que respeitam `createRule`/`updateRule` normalmente
// (chamada feita como usuário autenticado comum, nunca como superuser).
//
// `createRule`/`updateRule` de `documentos_logicos` (migration 144) hoje
// autorizam apenas `admin, coordenacao, rh`. Mas o papel `comercial` já é
// autorizado a gerar documentos por DOIS caminhos reais que passam pelo
// mesmo write-path:
//   1. `documentGenerationService.js` → `gerarDocumentoViaSdp`, a partir de
//      `ContratoViewModal`/`PropostaViewModal` — `PAPEIS_AUTORIZADOS_GERACAO
//      = ROUTE_ROLES['/contratos']`, que inclui `comercial` (`roles.js`).
//   2. Workflows automáticos (`workflowExecutor.js` →
//      `gerarDocumentoPropostaWF`/`gerarDocumentoContratoWF`) — chamam
//      `gerarDocumentoViaSdp` diretamente (sem o gate de
//      `documentGenerationService`), rodando sob a sessão do usuário que
//      disparou o workflow — tipicamente `comercial`, dono de
//      Propostas/Contratos.
//
// Sem esta correção, `comercial` recebe 403 ao gerar um documento novo (a
// criação de `documentos_logicos` falha antes mesmo de `documentos_gerados`
// ser criado) — uma regressão real introduzida pela própria correção do
// write-path, não uma decisão de produto nova.
//
// `admin` e `coordenacao` já geram documentos por `/gestao-documentos`
// (Administração → Modelos) — mantidos. `rh` só usa `/gestao-documentos`,
// nunca gera via Proposta/Contrato/SDP — mantido sem alteração (não precisa
// de nada além do que já tinha).
//
// ESCOPO DESTA MIGRATION — MÍNIMO NECESSÁRIO: altera exclusivamente
// `createRule` e `updateRule` de `documentos_logicos`, adicionando
// `comercial`. `listRule`/`viewRule` (já incluem `comercial` desde a
// migration 144) e `deleteRule` (`admin` apenas) NÃO são alterados.
// Nenhuma outra collection, campo, índice ou regra é tocado.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_documentos_logicos");

  const novaRegra = "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'coordenacao' || @request.auth.role = 'rh' || @request.auth.role = 'comercial')";

  if (collection.createRule === novaRegra && collection.updateRule === novaRegra) {
    console.log("[149] createRule/updateRule de documentos_logicos já incluem 'comercial', ignorando.");
    return;
  }

  collection.createRule = novaRegra;
  collection.updateRule = novaRegra;

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[149] Erro ao estender createRule/updateRule de documentos_logicos:", e);
    throw e;
  }
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_documentos_logicos");
  const regraAnterior = "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'coordenacao' || @request.auth.role = 'rh')";
  collection.createRule = regraAnterior;
  collection.updateRule = regraAnterior;
  return app.save(collection);
});
