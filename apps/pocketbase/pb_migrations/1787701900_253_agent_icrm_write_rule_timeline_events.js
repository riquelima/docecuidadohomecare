/// <reference path="../pb_data/types.d.ts" />
//
// Missao 043 (Write Integrity + Timeline Consistency). O primeiro rollback real
// do Gate 5 (Missao 042) revelou HTTP 400 em `timelineService.js::registrarEvento`
// ao tentar gravar o historico complementar da escrita do ICRM em `leads`. Causa
// raiz confirmada por leitura de migrations + reproduzida empiricamente num
// PocketBase 0.38.0 isolado: `timeline_events.createRule` (migration
// `1786140000_176_fix_rbac_classe_s_go_live.js`) exige `role` de aplicacao
// (admin/coordenacao/financeiro/enfermagem/comercial/rh) — a conta tecnica do
// ICRM nunca tem esse campo. A migration `1787701400_248_agent_icrm_read_rules.js`
// documentou, na epoca, a decisao deliberada de NAO estender `createRule` para o
// ICRM ("ICRM nao escreve nada") — diferente do padrao ja real para IOPS/IESC
// (`1787100400_221_agent_iops_read_rules.js`, `1787200300_225_agent_iesc_read_rules.js`),
// que ganharam `createRule` propria em `timeline_events` para auditoria do
// proprio agente. Esta migration fecha esse gap para o ICRM, e SOMENTE para
// CREATE (nunca list/view/update/delete) — ver docs/ai/DECISIONS.md §122 e
// docs/ai/ISA-GOVERNED-WRITE.md para o diagnostico completo.
//
// PADRAO DE ALTERACAO SEGURO (identico as migrations 221/225/248/252): le a rule
// atual em tempo de execucao e envolve como `(regra_atual) || (regra_do_agente)`
// — nenhuma regra humana existente e removida ou reordenada. Idempotente: se a
// regra ja contiver o marcador do agente, nao duplica.
//
// Nenhuma sintaxe nova: reusa exatamente o mecanismo ja em producao (221/225).
migrate((app) => {
  const AGENT_MARK = "@request.auth.is_agente_icrm = true";
  try {
    const tl = app.findCollectionByNameOrId("timeline_events");
    const atual = tl.createRule;
    if (atual && atual.indexOf(AGENT_MARK) !== -1) {
      console.log("[253] timeline_events.createRule ja contem a clausula do agente ICRM — idempotente, nada a fazer.");
      return;
    }
    tl.createRule = "(" + (atual || "") + ") || (" + AGENT_MARK + ")";
    app.save(tl);
    console.log("[253] timeline_events.createRule estendida para o agente ICRM (auditoria/historico complementar da propria escrita).");
  } catch (e) {
    console.warn("[253] ERRO em 'timeline_events': " + e.message);
  }
}, (app) => {
  const AGENT_MARK = "@request.auth.is_agente_icrm = true";

  function stripAgentCreateClause(ruleStr) {
    if (!ruleStr) return ruleStr;
    // Remove exatamente o padrao " || (<AGENT_MARK>)" adicionado por esta
    // migration, preservando a regra humana original entre parenteses (mesmo
    // padrao de reversao das migrations 221/225/248/252).
    const suffix = " || (" + AGENT_MARK + ")";
    const idx = ruleStr.indexOf(suffix);
    if (idx === -1) return ruleStr;
    let r = ruleStr.slice(0, idx);
    const m = r.match(/^\((.*)\)$/);
    return m ? m[1] : r;
  }

  try {
    const tl = app.findCollectionByNameOrId("timeline_events");
    tl.createRule = stripAgentCreateClause(tl.createRule);
    app.save(tl);
  } catch (e) { console.warn("[253:down] ERRO em 'timeline_events': " + e.message); }
});
