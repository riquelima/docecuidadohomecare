/// <reference path="../pb_data/types.d.ts" />
//
// Migration 254 — SDP-PO-014A §3 (autorizado pelo PO, 31/08/2026).
//
// GAP FECHADO: `comercial` já tinha acesso total ao módulo Comercial
// (`permissions.js`, MODULES.COMERCIAL: FULL) e já era o papel autorizado a
// GERAR os modelos de Proposta no Wizard/PropostaViewModal — mas nunca
// esteve em `createRule` de `documentos_gerados`/`doc_historico`
// (confirmado direto no banco antes desta migration: createRule =
// admin||coordenacao||rh, gap já registrado — sem corrigir — pela própria
// migration 251, ver comentário dela). Na prática, `comercial` gerava o
// documento em memória e a persistência falhava, ou dependia de outra
// identidade para persistir — o SDP-PO-014A §3 pediu a investigação e o
// desenho mínimo desse fechamento; este é o commit de aplicação, após
// aprovação explícita do PO.
//
// REGRA APROVADA (texto literal da aprovação do PO): `comercial` só pode
// CRIAR quando o documento é de Proposta (`categoria_documento = 'proposta'`)
// E não está vinculado a um Profissional (`profissional_id = ''`, segunda
// trava OBRIGATÓRIA — nunca uma condição isolada). Nenhuma outra collection,
// nenhuma outra regra (list/view/update/delete) e nenhum outro papel são
// tocados aqui.
//
// Por que a segunda trava é necessária mesmo com `categoria_documento`
// presente: `categoria_documento` é um snapshot de string gravado
// deliberadamente por cada pipeline no momento da emissão (`emissao.js`/
// `geracao-consumidor/index.js`), não uma FK — nada no schema impede um
// payload forjado com `categoria_documento: 'proposta'` e
// `profissional_id` preenchido. A trava dupla é o que fecha essa lacuna:
// mesmo que `categoria_documento` seja adulterado, um documento
// genuinamente vinculado a uma Profissional continua bloqueado para
// `comercial`.
//
// `doc_historico` não tem `categoria_documento`/`profissional_id` própria
// — mesmo mecanismo já usado pela migration 251 (dot-notation nativa de
// regras do PocketBase sobre a relation `documento_id`, obrigatória):
// `documento_id.categoria_documento` / `documento_id.profissional_id`.
//
// ESCOPO desta migration — SOMENTE:
//   documentos_gerados.createRule
//   doc_historico.createRule
// Explicitamente NÃO tocados (verificado por leitura antes de escrever):
//   listRule, viewRule, updateRule, deleteRule de nenhuma das duas
//   collections; qualquer regra de Profissional, Paciente, Financeiro,
//   Contrato, Proposta (leitura), documentos_logicos, telemetry_events ou
//   qualquer outra collection.

migrate((app) => {
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const RH    = "@request.auth.role = 'rh'";
  const COM   = "@request.auth.role = 'comercial'";

  function or() {
    return "(" + Array.prototype.slice.call(arguments).join(" || ") + ")";
  }
  function authAnd(expr) {
    return AUTH + " && " + expr;
  }

  const BASE = or(ADMIN, COORD, RH);

  // ── 1) documentos_gerados.createRule ────────────────────────────────
  const colGerados = app.findCollectionByNameOrId('documentos_gerados');
  // NOTA (achado desta migration): a ponte JS do PocketBase expõe
  // `collection.createRule` como um handle sobre o campo Go subjacente, não
  // como uma cópia imutável — um `const x = colGerados.createRule` capturado
  // ANTES da reatribuição abaixo, se só for desreferenciado (ex.: `+` de
  // string) DEPOIS dela, reflete o valor NOVO, não o antigo. Por isso a
  // captura é forçada com `String(...)` aqui, no mesmo instante da leitura —
  // é o que garante um snapshot de verdade do valor anterior.
  const antesGerados = String(colGerados.createRule);
  const comercialProposta = "(" + COM + " && categoria_documento = 'proposta' && profissional_id = '')";
  colGerados.createRule = authAnd(or(BASE, comercialProposta));
  // listRule/viewRule/updateRule/deleteRule: NÃO reatribuídos — permanecem
  // exatamente como carregados do registro atual.
  app.save(colGerados);

  // ── 2) doc_historico.createRule ─────────────────────────────────────
  const colHistorico = app.findCollectionByNameOrId('doc_historico');
  const antesHistorico = String(colHistorico.createRule);
  const comercialPropostaHistorico = "(" + COM
    + " && documento_id.categoria_documento = 'proposta' && documento_id.profissional_id = '')";
  colHistorico.createRule = authAnd(or(BASE, comercialPropostaHistorico));
  app.save(colHistorico);

  console.log('[254] ─── SDP-PO-014A §3 — RBAC comercial (Proposta) ───────────────────────');
  console.log('[254] documentos_gerados.createRule');
  console.log('[254]   ANTES: ' + antesGerados);
  console.log('[254]   DEPOIS: ' + colGerados.createRule);
  console.log('[254] doc_historico.createRule');
  console.log('[254]   ANTES: ' + antesHistorico);
  console.log('[254]   DEPOIS: ' + colHistorico.createRule);
  console.log('[254] Nenhuma outra rule destas duas collections foi tocada.');
  console.log('[254] Nenhuma outra collection foi tocada.');
  console.log('[254] ──────────────────────────────────────────────────────────────────────');

}, (app) => {
  // DOWN: restaura o createRule exato de antes desta migration (estado
  // confirmado no banco real, idêntico ao resultado da migration 251).
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const RH    = "@request.auth.role = 'rh'";

  const CREATE_RULE_ANTERIOR = AUTH + " && (" + ADMIN + " || " + COORD + " || " + RH + ")";

  try {
    const colGerados = app.findCollectionByNameOrId('documentos_gerados');
    colGerados.createRule = CREATE_RULE_ANTERIOR;
    app.save(colGerados);
  } catch (e) {
    console.warn('[254] DOWN ERRO em documentos_gerados: ' + e.message);
  }

  try {
    const colHistorico = app.findCollectionByNameOrId('doc_historico');
    colHistorico.createRule = CREATE_RULE_ANTERIOR;
    app.save(colHistorico);
  } catch (e) {
    console.warn('[254] DOWN ERRO em doc_historico: ' + e.message);
  }

  console.log('[254] DOWN: createRule de documentos_gerados/doc_historico revertidos para admin||coordenacao||rh.');
});
