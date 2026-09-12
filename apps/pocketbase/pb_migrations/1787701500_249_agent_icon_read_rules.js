/// <reference path="../pb_data/types.d.ts" />
//
// Missao 033 (Agent Access Preflight, D-214). Concede acesso de LEITURA
// (list+view) a `agentes_tecnicos` (via `@request.auth.is_agente_icon =
// true`) nas 6 collections do escopo do ICON (`iconScope.js/ICON_ESCOPO`):
// contratos, contrato_aditivos, reajustes_contratos, planos_assistenciais,
// contratos_documento, contratos_documento_versoes. NUNCA create/update/
// delete nesta etapa — mesmo padrao de `1787701400_248_agent_icrm_read_
// rules.js` (ver aquele arquivo para o contexto completo).
migrate((app) => {
  const AGENT_MARK = "@request.auth.is_agente_icon = true";

  function addAgentRead(colName) {
    try {
      const col = app.findCollectionByNameOrId(colName);
      ["listRule", "viewRule"].forEach((ruleField) => {
        const atual = col[ruleField];
        if (atual && atual.indexOf(AGENT_MARK) !== -1) return;
        if (atual === null || atual === undefined || atual === "") {
          col[ruleField] = atual === null ? AGENT_MARK : "(" + atual + ") || (" + AGENT_MARK + ")";
        } else {
          col[ruleField] = "(" + atual + ") || (" + AGENT_MARK + ")";
        }
      });
      app.save(col);
      console.log("[249] Leitura de agente adicionada: " + colName);
    } catch (e) {
      console.warn("[249] ERRO em '" + colName + "': " + e.message);
    }
  }

  [
    "contratos",
    "contrato_aditivos",
    "reajustes_contratos",
    "planos_assistenciais",
    "contratos_documento",
    "contratos_documento_versoes",
  ].forEach(addAgentRead);
}, (app) => {
  const AGENT_MARK = "@request.auth.is_agente_icon = true";

  function stripAgent(ruleStr) {
    if (!ruleStr) return ruleStr;
    let r = ruleStr.split(" || (" + AGENT_MARK + ")").join("");
    if (r === AGENT_MARK) r = null;
    const m = r && r.match(/^\((.*)\)$/);
    return m ? m[1] : r;
  }

  [
    "contratos", "contrato_aditivos", "reajustes_contratos",
    "planos_assistenciais", "contratos_documento", "contratos_documento_versoes",
  ].forEach((colName) => {
    try {
      const col = app.findCollectionByNameOrId(colName);
      col.listRule = stripAgent(col.listRule);
      col.viewRule = stripAgent(col.viewRule);
      app.save(col);
    } catch (e) { console.warn("[249:down] ERRO em '" + colName + "': " + e.message); }
  });
});
