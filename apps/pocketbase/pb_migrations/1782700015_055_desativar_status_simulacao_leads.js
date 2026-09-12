/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 055 — Remove o estágio "Simulação" do Pipeline de Leads
// ═══════════════════════════════════════════════════════════════════════════════
//
// Decisão do usuário (2026-07-07): o status `simulacao` do Lead nunca teve
// nenhuma automação/regra vinculada (nada no sistema define ou lê
// `lead.status === 'simulacao'` além da máquina de transições genérica) — as
// simulações de precificação de verdade já vivem em `estudos_comerciais_simulacoes`,
// como registros próprios do Estudo Comercial, independentes do status do Lead.
//
// Mesmo padrão já usado na migration 050: DESATIVAR (`ativo=false`), nunca
// apagar o registro do catálogo — para não quebrar Leads antigos que possam
// ter esse status. Leads atualmente em `simulacao` são migrados para
// `estudo_comercial` (o estágio anterior na Jornada Oficial).
migrate((app) => {
  const COL = "leads_catalogos";

  try {
    const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "simulacao"`);
    r.set("ativo", false);
    app.save(r);
    console.log('[055] Status "simulacao" desativado no catálogo de Leads.');
  } catch (e) {
    console.log('[055] Status "simulacao" não encontrado no catálogo — ok.');
  }

  try {
    const registros = app.findRecordsByFilter("leads", `status = "simulacao"`, "", 10000, 0);
    for (const r of registros) {
      r.set("status", "estudo_comercial");
      app.save(r);
    }
    if (registros.length > 0) {
      console.log(`[055] ${registros.length} lead(s) migrado(s) de "simulacao" → "estudo_comercial".`);
    }
  } catch (e) {
    // Nenhum lead com esse status — ok
  }

}, (app) => {
  // DOWN — reativa o status (não restaura os leads migrados; a migração de
  // dados para frente não é revertida automaticamente, mesmo princípio já
  // usado na migration 050).
  const COL = "leads_catalogos";
  try {
    const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "simulacao"`);
    r.set("ativo", true);
    app.save(r);
  } catch (e) {}
});
