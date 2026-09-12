/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 050 — Unificação do Pipeline de Leads (Jornada Oficial)
// ═══════════════════════════════════════════════════════════════════════════════
//
// TASK-HML-005: Alinha leads_catalogos (tipo=status) com a Jornada Oficial.
//
// REMOVER: em_atendimento, pre_triagem, qualificado (não existem na Jornada)
// ADICIONAR: simulacao, proposta_rascunho, contrato_rascunho, contrato_vigente
//
// Registros removidos são desativados (ativo=false) em vez de deletados,
// para não quebrar leads existentes que possam ter esses status.
// ═══════════════════════════════════════════════════════════════════════════════

migrate((app) => {
  const COL = "leads_catalogos";

  // ── 1. DESATIVAR status removidos da Jornada Oficial ──────────────────────
  const statusRemover = ['em_atendimento', 'pre_triagem', 'qualificado'];
  for (const codigo of statusRemover) {
    try {
      const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${codigo}"`);
      r.set("ativo", false);
      app.save(r);
      console.log(`[050] Status "${codigo}" desativado.`);
    } catch (e) {
      // Não existe — ok
    }
  }

  // ── 2. ADICIONAR novos status da Jornada Oficial ──────────────────────────
  const novosStatus = [
    { codigo: 'simulacao',         nome: 'Simulação',         ordem: 4,  cor: '#8B5CF6' },
    { codigo: 'proposta_rascunho', nome: 'Proposta Rascunho', ordem: 5,  cor: '#A78BFA' },
    { codigo: 'contrato_rascunho', nome: 'Contrato Rascunho', ordem: 9,  cor: '#F59E0B' },
    { codigo: 'contrato_vigente',  nome: 'Contrato Vigente',  ordem: 10, cor: '#10B981' },
  ];

  // Reordenar existentes para acomodar os novos
  const reordem = {
    'novo_lead':         1,
    'contato_inicial':   2,
    'estudo_comercial':  3,
    'simulacao':         4,
    'proposta_rascunho': 5,
    'proposta_enviada':  6,
    'negociacao':        7,
    'contrato_rascunho': 8,
    'contrato_vigente':  9,
    'ganho':             10,
    'perdido':           11,
    'cancelado':         12,
  };

  // Inserir novos
  const col = app.findCollectionByNameOrId(COL);
  for (const s of novosStatus) {
    try {
      app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${s.codigo}"`);
      // Já existe — só atualizar ordem
      const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${s.codigo}"`);
      r.set("ordem", s.ordem);
      r.set("ativo", true);
      app.save(r);
    } catch (e) {
      // Não existe — criar
      const r = new Record(col);
      r.set("tipo", "status");
      r.set("codigo", s.codigo);
      r.set("nome", s.nome);
      r.set("ordem", s.ordem);
      r.set("cor", s.cor);
      r.set("ativo", true);
      app.save(r);
      console.log(`[050] Status "${s.codigo}" criado.`);
    }
  }

  // Atualizar ordem dos existentes
  for (const [codigo, ordem] of Object.entries(reordem)) {
    try {
      const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${codigo}"`);
      r.set("ordem", ordem);
      app.save(r);
    } catch (e) {
      // Não existe — ok (já foi criado acima ou é dos removidos)
    }
  }

  // ── 3. MIGRAR leads com status obsoletos ──────────────────────────────────
  // Leads em 'em_atendimento', 'pre_triagem', 'qualificado' → 'contato_inicial'
  for (const statusAntigo of statusRemover) {
    try {
      const registros = app.findRecordsByFilter("leads", `status = "${statusAntigo}"`, "", 10000, 0);
      for (const r of registros) {
        r.set("status", "contato_inicial");
        app.save(r);
      }
      if (registros.length > 0) {
        console.log(`[050] ${registros.length} leads migrados de "${statusAntigo}" → "contato_inicial".`);
      }
    } catch (e) {
      // Nenhum lead com esse status — ok
    }
  }

  console.log("[050] ✓ Pipeline de Leads unificado com Jornada Oficial.");

}, (app) => {
  // DOWN — reativar status removidos, remover novos
  const COL = "leads_catalogos";
  const statusReativar = ['em_atendimento', 'pre_triagem', 'qualificado'];
  for (const codigo of statusReativar) {
    try {
      const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${codigo}"`);
      r.set("ativo", true);
      app.save(r);
    } catch (e) {}
  }
  const statusRemover = ['simulacao', 'proposta_rascunho', 'contrato_rascunho', 'contrato_vigente'];
  for (const codigo of statusRemover) {
    try {
      const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${codigo}"`);
      app.delete(r);
    } catch (e) {}
  }
});
