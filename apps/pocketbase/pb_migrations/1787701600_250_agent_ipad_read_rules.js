/// <reference path="../pb_data/types.d.ts" />
//
// Missao 033 (Agent Access Preflight, D-214). Concede acesso de LEITURA
// (list+view) a `agentes_tecnicos` (via `@request.auth.is_agente_ipad =
// true`) nas 2 collections do escopo do IPAD (`ipadScope.js/IPAD_ESCOPO`):
// pacientes, documento_vinculos. NUNCA create/update/delete nesta etapa —
// mesmo padrao de `1787701400_248_agent_icrm_read_rules.js` (ver aquele
// arquivo para o contexto completo).
//
// Nota sobre `documento_vinculos`: a regra humana atual e composta
// (`entidade_colecao != 'cuidadoras' && ...` para alguns papeis) — o wrap
// `(regra_atual) || (AGENT_MARK)` preserva essa composicao inteira e
// intocada, apenas soma a permissao do agente por fora.
migrate((app) => {
  const AGENT_MARK = "@request.auth.is_agente_ipad = true";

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
      console.log("[250] Leitura de agente adicionada: " + colName);
    } catch (e) {
      console.warn("[250] ERRO em '" + colName + "': " + e.message);
    }
  }

  ["pacientes", "documento_vinculos"].forEach(addAgentRead);
}, (app) => {
  const AGENT_MARK = "@request.auth.is_agente_ipad = true";

  function stripAgent(ruleStr) {
    if (!ruleStr) return ruleStr;
    let r = ruleStr.split(" || (" + AGENT_MARK + ")").join("");
    if (r === AGENT_MARK) r = null;
    const m = r && r.match(/^\((.*)\)$/);
    return m ? m[1] : r;
  }

  ["pacientes", "documento_vinculos"].forEach((colName) => {
    try {
      const col = app.findCollectionByNameOrId(colName);
      col.listRule = stripAgent(col.listRule);
      col.viewRule = stripAgent(col.viewRule);
      app.save(col);
    } catch (e) { console.warn("[250:down] ERRO em '" + colName + "': " + e.message); }
  });
});
