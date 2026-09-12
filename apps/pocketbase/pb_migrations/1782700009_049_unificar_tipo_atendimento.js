/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 049 — Unificação do catálogo de Tipo de Atendimento
// ═══════════════════════════════════════════════════════════════════════════════
//
// CONTEXTO:
//   Existem 4 vocabulários diferentes para o mesmo conceito (tipo de atendimento):
//     - Pacientes (mig 014): 12 valores oficiais (= catálogo tipos_atendimento mig 024)
//     - Leads (mig 047): 8 valores incompatíveis
//     - EC (mig 045): 7 valores incompatíveis (campo "tipo_atendimento_desejado")
//     - Propostas (mig 007): 7 valores incompatíveis
//
// DECISÃO:
//   A Fonte Oficial Única é o catálogo de 12 valores (Pacientes/tipos_atendimento):
//     diurno_todos_dias, noturno_todos_dias, 24_horas, seg_sex, fins_semana,
//     12x36_diurno, 12x36_noturno, 3_dias, 4_dias, 5_dias, avulsos, personalizado
//
// AÇÕES:
//   1. Sanear dados existentes em Leads, EC e Propostas (converter valores antigos)
//   2. Alterar enum do select em todas as collections para os 12 valores oficiais
//   3. Renomear EC.tipo_atendimento_desejado → EC.tipo_atendimento (consistência)
//
// IDEMPOTENTE: sim — verifica estado antes de alterar.
// ═══════════════════════════════════════════════════════════════════════════════

migrate((app) => {
  const VALORES_OFICIAIS = [
    "diurno_todos_dias", "noturno_todos_dias", "24_horas", "seg_sex",
    "fins_semana", "12x36_diurno", "12x36_noturno", "3_dias", "4_dias",
    "5_dias", "avulsos", "personalizado"
  ];

  // ── Mapeamento de valores legados → oficial ─────────────────────────────────
  const MAPA_LEADS = {
    "6h":               "personalizado",
    "8h":               "personalizado",
    "12h_diurno":       "12x36_diurno",
    "12h_noturno":      "12x36_noturno",
    "24h":              "24_horas",
    "segunda_a_sexta":  "seg_sex",
    "final_de_semana":  "fins_semana",
    "personalizado":    "personalizado",
  };

  const MAPA_EC = {
    "12h":              "12x36_diurno",
    "24h":              "24_horas",
    "diurno":           "diurno_todos_dias",
    "noturno":          "noturno_todos_dias",
    "seg_sex":          "seg_sex",
    "finais_semana":    "fins_semana",
    "personalizado":    "personalizado",
    // Valores legados que podem existir em dados antigos
    "tipo_diurno":      "diurno_todos_dias",
    "tipo_noturno":     "noturno_todos_dias",
    "tipo_24h":         "24_horas",
  };

  const MAPA_PROPOSTAS = {
    "12h_diurno":       "12x36_diurno",
    "12h_noturno":      "12x36_noturno",
    "24h":              "24_horas",
    "fim_de_semana":    "fins_semana",
    "cobertura":        "avulsos",
    "avulso":           "avulsos",
    "personalizado":    "personalizado",
  };

  // ── Helper: sanear registros de uma collection ──────────────────────────────
  function sanearRegistros(colName, fieldName, mapa) {
    let atualizados = 0;
    try {
      const registros = app.findRecordsByFilter(colName, `${fieldName} != ''`, "", 10000, 0);
      for (const r of registros) {
        const valorAtual = r.getString(fieldName);
        if (!valorAtual) continue;
        // Se já é um valor oficial, pula
        if (VALORES_OFICIAIS.includes(valorAtual)) continue;
        // Converte via mapa
        const novoValor = mapa[valorAtual] || null;
        if (novoValor && novoValor !== valorAtual) {
          r.set(fieldName, novoValor);
          app.save(r);
          atualizados++;
        } else if (!novoValor) {
          // Valor desconhecido → limpar (null)
          r.set(fieldName, "");
          app.save(r);
          atualizados++;
        }
      }
    } catch (e) {
      console.warn(`[049] Saneamento ${colName}.${fieldName}: ${e.message}`);
    }
    if (atualizados > 0) {
      console.log(`[049] ${colName}.${fieldName}: ${atualizados} registros saneados.`);
    }
  }

  // ── 1. SANEAR DADOS ─────────────────────────────────────────────────────────
  sanearRegistros("leads", "tipo_atendimento", MAPA_LEADS);
  sanearRegistros("estudos_comerciais", "tipo_atendimento_desejado", MAPA_EC);
  sanearRegistros("propostas", "tipo_atendimento", MAPA_PROPOSTAS);

  // ── 2. ALTERAR ENUM DO SELECT — LEADS ───────────────────────────────────────
  try {
    const leads = app.findCollectionByNameOrId("leads");
    const fieldLeads = leads.fields.getByName("tipo_atendimento");
    if (fieldLeads) {
      leads.fields.removeById(fieldLeads.id);
    }
    leads.fields.add(new Field({
      "id": "select_ld_tipo_atend",
      "name": "tipo_atendimento",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "maxSelect": 1,
      "values": VALORES_OFICIAIS
    }));
    app.save(leads);
    console.log("[049] Leads: enum tipo_atendimento atualizado para 12 valores oficiais.");
  } catch (e) {
    console.error("[049] Falha ao atualizar enum de Leads:", e.message);
  }

  // ── 3. ALTERAR ENUM DO SELECT — EC (renomear para tipo_atendimento) ─────────
  try {
    const ec = app.findCollectionByNameOrId("estudos_comerciais");
    const fieldEC = ec.fields.getByName("tipo_atendimento_desejado");
    if (fieldEC) {
      ec.fields.removeById(fieldEC.id);
    }
    // Verifica se já existe campo tipo_atendimento (idempotência)
    const existente = ec.fields.getByName("tipo_atendimento");
    if (!existente) {
      ec.fields.add(new Field({
        "id": "select_ec_tipo_atend",
        "name": "tipo_atendimento",
        "type": "select",
        "required": false,
        "presentable": false,
        "system": false,
        "hidden": false,
        "maxSelect": 1,
        "values": VALORES_OFICIAIS
      }));
    }
    app.save(ec);
    console.log("[049] EC: tipo_atendimento_desejado → tipo_atendimento (12 valores oficiais).");
  } catch (e) {
    console.error("[049] Falha ao atualizar enum de EC:", e.message);
  }

  // ── 4. ALTERAR ENUM DO SELECT — PROPOSTAS ───────────────────────────────────
  try {
    const propostas = app.findCollectionByNameOrId("propostas");
    const fieldPr = propostas.fields.getByName("tipo_atendimento");
    if (fieldPr) {
      propostas.fields.removeById(fieldPr.id);
    }
    propostas.fields.add(new Field({
      "id": "select_pr_tipoatend",
      "name": "tipo_atendimento",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "maxSelect": 1,
      "values": VALORES_OFICIAIS
    }));
    app.save(propostas);
    console.log("[049] Propostas: enum tipo_atendimento atualizado para 12 valores oficiais.");
  } catch (e) {
    console.error("[049] Falha ao atualizar enum de Propostas:", e.message);
  }

  console.log("[049] ✓ Unificação de tipo_atendimento concluída.");

}, (app) => {
  // DOWN — restaura enums anteriores (best-effort, sem rollback de dados)
  console.log("[049-DOWN] Rollback de enums não restaura dados saneados.");

  try {
    const leads = app.findCollectionByNameOrId("leads");
    const f = leads.fields.getByName("tipo_atendimento");
    if (f) leads.fields.removeById(f.id);
    leads.fields.add(new Field({
      "id": "select_ld_tipo_atend", "name": "tipo_atendimento", "type": "select",
      "required": false, "maxSelect": 1,
      "values": ["6h", "8h", "12h_diurno", "12h_noturno", "24h", "segunda_a_sexta", "final_de_semana", "personalizado"]
    }));
    app.save(leads);
  } catch (e) {}

  try {
    const ec = app.findCollectionByNameOrId("estudos_comerciais");
    const f = ec.fields.getByName("tipo_atendimento");
    if (f) ec.fields.removeById(f.id);
    ec.fields.add(new Field({
      "id": "select_ec_tipo_atend", "name": "tipo_atendimento_desejado", "type": "select",
      "required": false, "maxSelect": 1,
      "values": ["12h", "24h", "diurno", "noturno", "seg_sex", "finais_semana", "personalizado"]
    }));
    app.save(ec);
  } catch (e) {}

  try {
    const propostas = app.findCollectionByNameOrId("propostas");
    const f = propostas.fields.getByName("tipo_atendimento");
    if (f) propostas.fields.removeById(f.id);
    propostas.fields.add(new Field({
      "id": "select_pr_tipoatend", "name": "tipo_atendimento", "type": "select",
      "required": false, "maxSelect": 1,
      "values": ["12h_diurno", "12h_noturno", "24h", "fim_de_semana", "cobertura", "avulso", "personalizado"]
    }));
    app.save(propostas);
  } catch (e) {}
});
