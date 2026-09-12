/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration: 023 — Performance Indexes
 * Sprint P1 — Performance Foundation
 *
 * Cria índices nas coleções de alto volume para eliminar table scans
 * nas queries mais frequentes do sistema.
 *
 * CRITÉRIOS DE SELEÇÃO:
 *   Índice criado quando: campo aparece em filter/sort em queries frequentes
 *   de coleções com projeção de >10.000 registros ao longo do tempo.
 *
 * COLEÇÕES ALVO:
 *   atendimentos    — ~365 k registros/ano em escala máxima (1.000 pac × 30 dias × 12 meses)
 *   recebimentos_clientes — 1 registro/mês/paciente (cresce ~12 k/ano em escala máxima)
 *   pagamentos_cuidadoras — 1 registro/mês/cuidadora (~6 k/ano em escala máxima)
 *   alertas         — volume variável; filtrado por status em todo acesso
 *   adiantamentos   — filtrado por cuidadora + data
 *   despesas        — filtrado por data
 *   documentos_gerados — filtrado por paciente + status
 *
 * NOTA: PocketBase gerencia os índices do SQLite internamente via AddIndex.
 *   Cada AddIndex é idempotente — o PocketBase ignora se o índice já existe.
 */

migrate((app) => {

  // ── atendimentos ─────────────────────────────────────────────────────────
  // Queries críticas:
  //   data >= X && data <= Y            → campo mais filtrado (mês atual, 6 meses, etc.)
  //   paciente_id = X && data >= Y      → relatório por paciente
  //   cuidadora_diurno_id = X && data   → cálculo de pagamento / relatório por cuidadora
  //   cuidadora_noturno_id = X && data  → idem
  //   origem = ""                       → health check
  //   paciente_id = ""                  → health check

  try {
    const col = app.findCollectionByNameOrId("atendimentos");

    // Índice simples em data — a consulta mais frequente de todo o sistema
    col.addIndex("idx_atend_data", false, ["data"], "");

    // Índice composto (paciente_id, data) — relatório por paciente + mês
    col.addIndex("idx_atend_pac_data", false, ["paciente_id", "data"], "");

    // Índice composto (cuidadora_diurno_id, data) — cálculo de pagamento/consolidação
    col.addIndex("idx_atend_cui_diurno_data", false, ["cuidadora_diurno_id", "data"], "");

    // Índice composto (cuidadora_noturno_id, data) — idem para turno noturno
    col.addIndex("idx_atend_cui_noturno_data", false, ["cuidadora_noturno_id", "data"], "");

    app.save(col);
    console.log("[023-indexes] atendimentos: 4 índices criados.");
  } catch (e) {
    console.error("[023-indexes] atendimentos:", e.message);
    throw e;
  }

  // ── recebimentos_clientes ─────────────────────────────────────────────────
  // Queries críticas:
  //   mes = X                     → consolidação mensal / fluxo de caixa
  //   status != "recebido"        → métricas do dashboard (saldo a receber)
  //   paciente_id = X && mes = Y  → verificação de duplicata

  try {
    const col = app.findCollectionByNameOrId("recebimentos_clientes");
    col.addIndex("idx_receb_mes",         false, ["mes"],         "");
    col.addIndex("idx_receb_status",      false, ["status"],      "");
    col.addIndex("idx_receb_pac_mes",     false, ["paciente_id", "mes"], "");
    app.save(col);
    console.log("[023-indexes] recebimentos_clientes: 3 índices criados.");
  } catch (e) {
    console.error("[023-indexes] recebimentos_clientes:", e.message);
    throw e;
  }

  // ── pagamentos_cuidadoras ─────────────────────────────────────────────────
  // Queries críticas:
  //   mes = X                       → consolidação mensal
  //   status != "pago"              → métricas do dashboard (saldo a pagar)
  //   cuidadora_id = X && mes = Y   → verificação de duplicata / consolidação

  try {
    const col = app.findCollectionByNameOrId("pagamentos_cuidadoras");
    col.addIndex("idx_pag_mes",        false, ["mes"],             "");
    col.addIndex("idx_pag_status",     false, ["status"],          "");
    col.addIndex("idx_pag_cui_mes",    false, ["cuidadora_id", "mes"], "");
    app.save(col);
    console.log("[023-indexes] pagamentos_cuidadoras: 3 índices criados.");
  } catch (e) {
    console.error("[023-indexes] pagamentos_cuidadoras:", e.message);
    throw e;
  }

  // ── alertas ───────────────────────────────────────────────────────────────
  // Queries críticas:
  //   status = "ativo"              → dashboard + sidebar badge
  //   status = "ativo" && tipo = X  → contagem por tipo

  try {
    const col = app.findCollectionByNameOrId("alertas");
    col.addIndex("idx_alertas_status",      false, ["status"],          "");
    col.addIndex("idx_alertas_status_tipo", false, ["status", "tipo"],  "");
    app.save(col);
    console.log("[023-indexes] alertas: 2 índices criados.");
  } catch (e) {
    console.error("[023-indexes] alertas:", e.message);
    throw e;
  }

  // ── adiantamentos ─────────────────────────────────────────────────────────
  // Queries críticas:
  //   cuidadora_id = X && data >= Y → cálculo de adiantamento por período
  //   data >= X && data <= Y        → fluxo de caixa mensal

  try {
    const col = app.findCollectionByNameOrId("adiantamentos");
    col.addIndex("idx_adiant_data",      false, ["data"],                  "");
    col.addIndex("idx_adiant_cui_data",  false, ["cuidadora_id", "data"],  "");
    app.save(col);
    console.log("[023-indexes] adiantamentos: 2 índices criados.");
  } catch (e) {
    console.error("[023-indexes] adiantamentos:", e.message);
    throw e;
  }

  // ── despesas ──────────────────────────────────────────────────────────────
  // Queries críticas:
  //   data >= X && data <= Y   → fluxo de caixa / relatório mensal
  //   categoria = X            → filtro de categoria

  try {
    const col = app.findCollectionByNameOrId("despesas");
    col.addIndex("idx_despesas_data",      false, ["data"],               "");
    col.addIndex("idx_despesas_categoria", false, ["categoria"],          "");
    app.save(col);
    console.log("[023-indexes] despesas: 2 índices criados.");
  } catch (e) {
    console.error("[023-indexes] despesas:", e.message);
    throw e;
  }

  // ── documentos_gerados ────────────────────────────────────────────────────
  // Queries críticas:
  //   paciente_id = X          → listagem de documentos do paciente
  //   status = X               → workflow de documentos

  try {
    const col = app.findCollectionByNameOrId("documentos_gerados");
    col.addIndex("idx_docger_paciente", false, ["paciente_id"],          "");
    col.addIndex("idx_docger_status",   false, ["status"],               "");
    col.addIndex("idx_docger_pac_sta",  false, ["paciente_id", "status"],"");
    app.save(col);
    console.log("[023-indexes] documentos_gerados: 3 índices criados.");
  } catch (e) {
    console.error("[023-indexes] documentos_gerados:", e.message);
    throw e;
  }

  // ── historico_pagamentos ──────────────────────────────────────────────────
  // Queries críticas:
  //   pagamento_id = X   → histórico de um pagamento específico

  try {
    const col = app.findCollectionByNameOrId("historico_pagamentos");
    col.addIndex("idx_histpag_pagamento", false, ["pagamento_id"], "");
    app.save(col);
    console.log("[023-indexes] historico_pagamentos: 1 índice criado.");
  } catch (e) {
    // Não crítico — pode não existir em todas as instâncias
    console.warn("[023-indexes] historico_pagamentos (aviso):", e.message);
  }

  console.log("[023-indexes] Migration concluída com sucesso.");

}, (app) => {
  // Rollback — remover todos os índices criados por esta migration
  const removals = [
    ["atendimentos",          ["idx_atend_data", "idx_atend_pac_data", "idx_atend_cui_diurno_data", "idx_atend_cui_noturno_data"]],
    ["recebimentos_clientes", ["idx_receb_mes", "idx_receb_status", "idx_receb_pac_mes"]],
    ["pagamentos_cuidadoras", ["idx_pag_mes", "idx_pag_status", "idx_pag_cui_mes"]],
    ["alertas",               ["idx_alertas_status", "idx_alertas_status_tipo"]],
    ["adiantamentos",         ["idx_adiant_data", "idx_adiant_cui_data"]],
    ["despesas",              ["idx_despesas_data", "idx_despesas_categoria"]],
    ["documentos_gerados",    ["idx_docger_paciente", "idx_docger_status", "idx_docger_pac_sta"]],
    ["historico_pagamentos",  ["idx_histpag_pagamento"]],
  ];

  for (const [colName, indexes] of removals) {
    try {
      const col = app.findCollectionByNameOrId(colName);
      for (const idxName of indexes) {
        col.removeIndex(idxName);
      }
      app.save(col);
    } catch (e) {
      console.warn(`[023-indexes] Rollback aviso (${colName}):`, e.message);
    }
  }
  console.log("[023-indexes] Rollback concluído.");
});
