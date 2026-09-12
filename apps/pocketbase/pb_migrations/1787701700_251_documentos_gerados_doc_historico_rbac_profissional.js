/// <reference path="../pb_data/types.d.ts" />
//
// Migration 251 — RBAC de leitura para documentos gerados vinculados a
// Profissional (FASE 1 — origem Profissional do Gerador de Documentos,
// SDP-PO-013, 2026-08-31).
//
// Contexto: a Fase 1 implementa no Wizard (`GerarDocumentoWizard.jsx`) a
// geração dos 8 modelos de RH/disciplinar vinculados a uma Profissional
// (Declaração de Função, Termo de Confidencialidade, Termo LGPD,
// Advertência, Contrato do Prestador, Suspensão de Prestador, Comunicação
// ao Profissional, Avaliação do Profissional). O item SEGURANÇA do comando
// do PO exige explicitamente: "documentos vinculados a Profissional devem
// respeitar a MESMA restrição de acesso já definida na consolidação do
// módulo Anexos" — e "nunca ampliar o acesso de Financeiro/Comercial/
// Enfermagem só porque o Wizard agora lista profissionais".
//
// Estado atual (confirmado direto no banco real antes desta migration):
// `documentos_gerados` e `doc_historico` têm HOJE leitura uniforme
// (admin/coordenacao/rh/financeiro/comercial/enfermagem, sem distinção por
// linha) — ou seja, um documento gerado sobre uma cuidadora (Advertência,
// Avaliação etc.) seria hoje legível por Financeiro/Comercial/Enfermagem,
// o que a Fase 1 NÃO deve introduzir. `createRule`/`updateRule` já são
// admin/coordenacao/rh (sem financeiro/comercial/enfermagem) — não são
// tocados aqui (gap pré-existente de `comercial` não estar em createRule
// apesar de autorizado a gerar Contrato/Proposta no app: fora do escopo
// desta entrega, ver relatório da Fase 1). `deleteRule` (admin) também não
// é tocado.
//
// Solução: RBAC em nível de registro, EXATAMENTE o mesmo padrão já usado
// pela consolidação de Anexos (migration 166, `documentos_arquivos`/
// `documento_vinculos`, restrição por `profissional_id`/`entidade_colecao
// = 'cuidadoras'`) — nunca uma regra nova inventada:
//   - `documentos_gerados` já tem o campo `profissional_id` (usado desde a
//     migration 020) — restrição direta por esse campo.
//   - `doc_historico` não tem `profissional_id` próprio, mas tem
//     `documento_id` (relation, `required`, para `documentos_gerados`) —
//     restrição via dot-notation `documento_id.profissional_id`, recurso
//     nativo de regras de acesso do PocketBase (mesmo mecanismo de
//     travessia de relação já usado em outras regras do sistema).
//
// Compatibilidade: 100% preservada para todo o resto do sistema —
// documentos de Contrato/Proposta/Em branco (profissional_id = '') e todo
// o histórico deles continuam com a MESMA leitura ampla de hoje para
// financeiro/comercial/enfermagem; só o subconjunto vinculado a uma
// Profissional passa a exigir admin/coordenacao/rh. Nenhum campo novo é
// criado; nenhuma linha existente é migrada (regra de acesso, não dado).

migrate((app) => {
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const RH    = "@request.auth.role = 'rh'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const ENF   = "@request.auth.role = 'enfermagem'";
  const COM   = "@request.auth.role = 'comercial'";

  function or() {
    return "(" + Array.prototype.slice.call(arguments).join(" || ") + ")";
  }
  function authAnd(expr) {
    return AUTH + " && " + expr;
  }

  // Sempre pode ler (mesmo público restrito de documentos_cuidadoras/Anexos
  // vinculado a cuidadora, migration 166).
  const BASE_AMPLA = or(ADMIN, COORD, RH);
  // Só pode ler fora do vínculo com Profissional (mesmo público adicional
  // que documentos_gerados/doc_historico já têm hoje para tudo o mais).
  const LEITURA_CONDICIONAL = or(FIN, COM, ENF);

  // ── 1) documentos_gerados ────────────────────────────────────────────
  const colGerados = app.findCollectionByNameOrId('documentos_gerados');
  colGerados.listRule = authAnd(or(BASE_AMPLA, "(profissional_id = '' && " + LEITURA_CONDICIONAL + ")"));
  colGerados.viewRule = colGerados.listRule;
  // createRule / updateRule / deleteRule inalterados nesta migration.
  app.save(colGerados);

  // ── 2) doc_historico — restrição via relação documento_id.profissional_id ──
  const colHistorico = app.findCollectionByNameOrId('doc_historico');
  colHistorico.listRule = authAnd(or(BASE_AMPLA, "(documento_id.profissional_id = '' && " + LEITURA_CONDICIONAL + ")"));
  colHistorico.viewRule = colHistorico.listRule;
  app.save(colHistorico);

  console.log('[251] ─── RBAC Profissional — documentos_gerados/doc_historico (FASE 1) ───');
  console.log('[251] listRule/viewRule: financeiro/comercial/enfermagem excluídos quando');
  console.log('[251] profissional_id != \'\' (ou documento_id.profissional_id != \'\' em');
  console.log('[251] doc_historico) — mesma restrição já aplicada a Anexos (migration 166).');
  console.log('[251] createRule/updateRule/deleteRule inalterados em ambas as collections.');
  console.log('[251] ──────────────────────────────────────────────────────────────────────');

}, (app) => {
  // DOWN: restaura a leitura ampla uniforme anterior (estado confirmado no
  // banco real antes desta migration).
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const RH    = "@request.auth.role = 'rh'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const ENF   = "@request.auth.role = 'enfermagem'";
  const COM   = "@request.auth.role = 'comercial'";

  function or() {
    return "(" + Array.prototype.slice.call(arguments).join(" || ") + ")";
  }
  const LEITURA_AMPLA_ANTERIOR = AUTH + " && " + or(ADMIN, COORD, RH, FIN, COM, ENF);

  try {
    const colGerados = app.findCollectionByNameOrId('documentos_gerados');
    colGerados.listRule = LEITURA_AMPLA_ANTERIOR;
    colGerados.viewRule = LEITURA_AMPLA_ANTERIOR;
    app.save(colGerados);
  } catch (e) {
    console.warn('[251] DOWN ERRO em documentos_gerados: ' + e.message);
  }

  try {
    const colHistorico = app.findCollectionByNameOrId('doc_historico');
    colHistorico.listRule = LEITURA_AMPLA_ANTERIOR;
    colHistorico.viewRule = LEITURA_AMPLA_ANTERIOR;
    app.save(colHistorico);
  } catch (e) {
    console.warn('[251] DOWN ERRO em doc_historico: ' + e.message);
  }

  console.log('[251] DOWN: listRule/viewRule de documentos_gerados/doc_historico revertidos.');
});
