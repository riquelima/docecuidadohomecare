/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 209 — Reconciliação do Pipeline Comercial (8 estados oficiais)
// ═══════════════════════════════════════════════════════════════════════════════
//
// PROGRAMA DE IMPLEMENTAÇÃO ADR-CRM-004 (2026-08-16) — Fase 3/4/5 do plano de
// migração descrito em `docs/crm/adrs/ADR-CRM-004-Separacao-Pipeline-
// Comercial-e-Workflow-Operacional.md`, autorizado após o encerramento da
// investigação em `ADR-CRM-004_ENCERRAMENTO_OFICIAL.md`.
//
// Esta migration reconcilia `leads_catalogos` (tipo=status) de volta aos 8
// estados oficiais do Lead (`PIPELINE_COMERCIAL.md` v2.0.0 / `leadEngine.
// STATUS_LEAD`), desativando (nunca deletando — mesmo padrão das migrations
// 050/055/092) dois grupos de códigos que nunca deveriam ter sido estados do
// Lead:
//
// GRUPO A — "estados emprestados" de Proposta/Contrato (migration 050):
//   proposta_rascunho, contrato_rascunho, contrato_vigente
//   (achado original da ADR-CRM-004; a origem do vazamento — o step
//   'avancar_lead_proposta' em GERAR_PROPOSTA_RASCUNHO e os hops de
//   `caminhoParaGanho` — já foi corrigida em workflowExecutor.js/
//   workflowDefinitions.js e leadEngine/index.js nesta mesma sessão de
//   implementação.)
//
// GRUPO B — códigos órfãos da "Jornada Comercial Guiada de 16 etapas"
// (migration 092, aprovada pelo usuário em 2026-07-11): visita_agendada,
// visita_realizada, avaliacao_tecnica, proposta_aceita, contrato_enviado,
// contrato_assinado, paciente_ativo, inicio_atendimento.
//   `ADR-CRM-004_ENCERRAMENTO_OFICIAL.md` §3/§4 já determinou: "Jornada
//   Comercial Guiada de 16 etapas mantida como conceito de produto aprovado,
//   mas reclassificada como camada de leitura/apresentação, nunca fonte de
//   escrita de estado" — e "das 16 etapas, apenas 2 são genuinamente estados
//   do Lead". Nenhum destes 8 códigos jamais teve um consumidor de escrita
//   em `leads.status` (confirmado por leitura direta de todo o
//   workflowExecutor.js) nem uma camada de leitura própria (a "Timeline
//   Consolidada" da ADR-CRM-004 ainda não foi implementada — fica registrada
//   como pendência real, não inventada nem implementada aqui, para não
//   ampliar o escopo desta correção). Desativados por segurança/consistência
//   do catálogo, preservando o conceito de produto para uma futura camada de
//   leitura, sem nunca voltarem a ser graváveis em `leads.status`.
//
// Resultado: exatamente os 8 códigos oficiais (novo_lead, contato_inicial,
// estudo_comercial, proposta_enviada, negociacao, ganho, perdido, cancelado)
// permanecem ativos em `leads_catalogos` (tipo=status) — o mesmo conjunto que
// `leadEngine.STATUS_LEAD` agora usa.
//
// Leads existentes: migrados para o estado oficial mais próximo e mais
// conservador (nunca "pula à frente" do que está de fato confirmado),
// seguindo o mesmo princípio das migrations 050/055. Ambiente de
// desenvolvimento pode não ter nenhum lead nesses status — implementado como
// se fosse produção, mesmo assim.
// ═══════════════════════════════════════════════════════════════════════════════

migrate((app) => {
  const COL = 'leads_catalogos';

  const desativarGrupoA = ['proposta_rascunho', 'contrato_rascunho', 'contrato_vigente'];
  const desativarGrupoB = [
    'visita_agendada', 'visita_realizada', 'avaliacao_tecnica', 'proposta_aceita',
    'contrato_enviado', 'contrato_assinado', 'paciente_ativo', 'inicio_atendimento',
  ];

  for (const codigo of [...desativarGrupoA, ...desativarGrupoB]) {
    try {
      const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${codigo}"`);
      r.set('ativo', false);
      app.save(r);
      console.log(`[209] Status "${codigo}" desativado (não é mais estado do Lead).`);
    } catch (e) {
      // Não existe nesta base — ok
    }
  }

  // ── Migrar leads existentes fora dos 8 estados oficiais ───────────────────
  // Mapeamento conservador: nunca assume progresso além do que já é
  // confirmado por um agregado real (Proposta/Contrato) ter avançado.
  const mapeamentoLeads = {
    // Grupo A — estados emprestados
    proposta_rascunho: 'estudo_comercial',   // Proposta ainda em rascunho -> Lead volta ao último estado próprio confirmado
    contrato_rascunho: 'negociacao',         // Proposta já aceita (existe Contrato) -> Lead está em negociação/aceite
    contrato_vigente:  'ganho',              // Contrato já Vigente -> regra DEC-006/ADR-D034: Lead = ganho
    // Grupo B — códigos órfãos da Jornada Guiada (defensivo; nenhum
    // consumidor de escrita conhecido grava estes valores hoje)
    visita_agendada:    'estudo_comercial',
    visita_realizada:   'estudo_comercial',
    avaliacao_tecnica:  'estudo_comercial',
    proposta_aceita:    'negociacao',
    contrato_enviado:   'negociacao',
    contrato_assinado:  'negociacao',
    paciente_ativo:     'ganho',
    inicio_atendimento: 'ganho',
  };

  let totalMigrados = 0;
  for (const [statusAntigo, statusNovo] of Object.entries(mapeamentoLeads)) {
    try {
      const registros = app.findRecordsByFilter('leads', `status = "${statusAntigo}"`, '', 10000, 0);
      for (const r of registros) {
        r.set('status', statusNovo);
        app.save(r);
      }
      if (registros.length > 0) {
        console.log(`[209] ${registros.length} leads migrados de "${statusAntigo}" -> "${statusNovo}".`);
        totalMigrados += registros.length;
      }
    } catch (e) {
      // Nenhum lead com esse status — ok
    }
  }

  console.log(`[209] ✓ Pipeline Comercial reconciliado com os 8 estados oficiais (${totalMigrados} leads migrados).`);
}, (app) => {
  // DOWN — reativar os códigos do catálogo. Reversão de registros individuais
  // de `leads.status` já migrados NÃO é revertida (mesmo padrão da migration
  // 050: a reversão do catálogo não tenta reconstruir o dado histórico
  // exato de cada lead, apenas restaura a lista de códigos disponível).
  const COL = 'leads_catalogos';
  const reativar = [
    'proposta_rascunho', 'contrato_rascunho', 'contrato_vigente',
    'visita_agendada', 'visita_realizada', 'avaliacao_tecnica', 'proposta_aceita',
    'contrato_enviado', 'contrato_assinado', 'paciente_ativo', 'inicio_atendimento',
  ];
  for (const codigo of reativar) {
    try {
      const r = app.findFirstRecordByFilter(COL, `tipo = "status" && codigo = "${codigo}"`);
      r.set('ativo', true);
      app.save(r);
    } catch (e) {}
  }
});
