/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-003 — Jornada Comercial Guiada, Bloco 1 (Fundação de dados).
//
// Alinha `leads_catalogos` (tipo=status) com a Jornada Comercial Oficial de
// 16 etapas aprovada pelo usuário em 2026-07-11 (Lead → Primeiro Contato →
// Visita Técnica Agendada → Visita Técnica Realizada → Avaliação Técnica →
// Proposta em Elaboração → Proposta Gerada → Proposta Enviada → Negociação →
// Proposta Aceita → Contrato em Elaboração → Contrato Gerado → Contrato
// Enviado → Contrato Assinado → Paciente Ativo → Início do Atendimento).
//
// Mesmo padrão da migration 050 (unificação anterior): nenhum código é
// removido/deletado, só desativado se um dia deixar de fazer parte da
// Jornada; aqui só ADICIONA os 8 códigos que faltam e reordena o funil
// inteiro. "estudo_comercial"/"simulacao"/"proposta_rascunho" são mantidos
// (representam sub-etapas internas do Estudo/Proposta, não conflitam com os
// novos códigos de Visita/Avaliação/Aceite/Contrato/Paciente).
migrate((app) => {
  const COL = "leads_catalogos";

  const novosStatus = [
    { codigo: 'visita_agendada',     nome: 'Visita Técnica Agendada',   cor: '#38BDF8' },
    { codigo: 'visita_realizada',    nome: 'Visita Técnica Realizada',  cor: '#0EA5E9' },
    { codigo: 'avaliacao_tecnica',   nome: 'Avaliação Técnica',         cor: '#818CF8' },
    { codigo: 'proposta_aceita',     nome: 'Proposta Aceita',           cor: '#4ADE80' },
    { codigo: 'contrato_enviado',    nome: 'Contrato Enviado',          cor: '#FBBF24' },
    { codigo: 'contrato_assinado',   nome: 'Contrato Assinado',         cor: '#22C55E' },
    { codigo: 'paciente_ativo',      nome: 'Paciente Ativo',            cor: '#16A34A' },
    { codigo: 'inicio_atendimento',  nome: 'Início do Atendimento',     cor: '#15803D' },
  ];

  // Ordem final do funil completo (jornada de 16 etapas + estágios internos
  // já existentes de Estudo/Proposta/Contrato que continuam válidos).
  const ordemFinal = {
    'novo_lead':          1,
    'contato_inicial':    2,
    'visita_agendada':    3,
    'visita_realizada':   4,
    'estudo_comercial':   5,
    'avaliacao_tecnica':  6,
    'simulacao':          7,
    'proposta_rascunho':  8,
    'proposta_enviada':   9,
    'negociacao':         10,
    'proposta_aceita':    11,
    'contrato_rascunho':  12,
    'contrato_enviado':   13,
    'contrato_assinado':  14,
    'contrato_vigente':   15,
    'paciente_ativo':     16,
    'inicio_atendimento': 17,
    'ganho':              18,
    'perdido':            19,
    'cancelado':          20,
  };

  const col = app.findCollectionByNameOrId(COL);

  novosStatus.forEach(s => {
    try {
      app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${s.codigo}"`);
      console.log(`[092] Status "${s.codigo}" já existe, ignorando.`);
    } catch (e) {
      const r = new Record(col);
      r.set("tipo", "status");
      r.set("codigo", s.codigo);
      r.set("nome", s.nome);
      r.set("ordem", ordemFinal[s.codigo]);
      r.set("cor", s.cor);
      r.set("ativo", true);
      app.save(r);
      console.log(`[092] Status "${s.codigo}" criado.`);
    }
  });

  Object.entries(ordemFinal).forEach(([codigo, ordem]) => {
    try {
      const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${codigo}"`);
      r.set("ordem", ordem);
      app.save(r);
    } catch (e) {
      // código não existe nesta base (ex.: já desativado antes) — ok
    }
  });

  console.log("[092] ✓ Catálogo de status do Lead alinhado com a Jornada Comercial de 16 etapas.");
}, (app) => {
  const COL = "leads_catalogos";
  const statusRemover = [
    'visita_agendada', 'visita_realizada', 'avaliacao_tecnica', 'proposta_aceita',
    'contrato_enviado', 'contrato_assinado', 'paciente_ativo', 'inicio_atendimento',
  ];
  statusRemover.forEach(codigo => {
    try {
      const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${codigo}"`);
      app.delete(r);
    } catch (e) {}
  });
});
