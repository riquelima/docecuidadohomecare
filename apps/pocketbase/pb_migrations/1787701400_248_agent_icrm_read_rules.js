/// <reference path="../pb_data/types.d.ts" />
//
// Missao 033 (Agent Access Preflight, D-214). Concede acesso de LEITURA
// (list+view) a `agentes_tecnicos` (via `@request.auth.is_agente_icrm =
// true`) nas 5 collections do escopo do ICRM (`icrmScope.js/ICRM_ESCOPO`):
// leads, lead_followups, estudos_comerciais, propostas, timeline_events.
// NUNCA create/update/delete em nenhuma delas nesta etapa (decisao
// explicita — "Todas read-only nesta etapa") — diferente do padrao usado
// para IOPS/IESC (migrations 221/225), que tambem ganharam createRule em
// timeline_events para auditoria propria; ICRM nao escreve nada.
//
// Padrao de alteracao SEGURO (identico a migration 221/225): em vez de
// reescrever a regra existente, LE a rule atual em tempo de execucao e
// envolve como `(regra_atual) || (regra_do_agente)` - nenhuma regra
// humana ou de outro agente existente e removida ou reordenada.
// Idempotente: se a regra ja contiver o marcador do agente, nao duplica.
migrate((app) => {
  const AGENT_MARK = "@request.auth.is_agente_icrm = true";

  function addAgentRead(colName) {
    try {
      const col = app.findCollectionByNameOrId(colName);
      ["listRule", "viewRule"].forEach((ruleField) => {
        const atual = col[ruleField];
        if (atual && atual.indexOf(AGENT_MARK) !== -1) return; // ja aplicado
        if (atual === null || atual === undefined || atual === "") {
          col[ruleField] = atual === null ? AGENT_MARK : "(" + atual + ") || (" + AGENT_MARK + ")";
        } else {
          col[ruleField] = "(" + atual + ") || (" + AGENT_MARK + ")";
        }
      });
      app.save(col);
      console.log("[248] Leitura de agente adicionada: " + colName);
    } catch (e) {
      console.warn("[248] ERRO em '" + colName + "': " + e.message);
    }
  }

  [
    "leads",
    "lead_followups",
    "estudos_comerciais",
    "propostas",
    "timeline_events",
  ].forEach(addAgentRead);
}, (app) => {
  const AGENT_MARK = "@request.auth.is_agente_icrm = true";

  function stripAgent(ruleStr) {
    if (!ruleStr) return ruleStr;
    let r = ruleStr.split(" || (" + AGENT_MARK + ")").join("");
    if (r === AGENT_MARK) r = null;
    const m = r && r.match(/^\((.*)\)$/);
    return m ? m[1] : r;
  }

  [
    "leads", "lead_followups", "estudos_comerciais", "propostas", "timeline_events",
  ].forEach((colName) => {
    try {
      const col = app.findCollectionByNameOrId(colName);
      col.listRule = stripAgent(col.listRule);
      col.viewRule = stripAgent(col.viewRule);
      app.save(col);
    } catch (e) { console.warn("[248:down] ERRO em '" + colName + "': " + e.message); }
  });
});
