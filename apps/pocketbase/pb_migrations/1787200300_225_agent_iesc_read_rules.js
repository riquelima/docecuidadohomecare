/// <reference path="../pb_data/types.d.ts" />
//
// Missao 006 - GATE 2/3 (least privilege, leitura minima). Concede acesso
// de LEITURA (list+view) a `agentes_tecnicos` (via
// `@request.auth.is_agente_iesc = true`) nas mesmas 8 collections que o
// IOPS ja le (migration 221) - IESC precisa do mesmo conjunto porque, ao
// identificar uma lacuna parcial, ele REUTILIZA diretamente
// `carregarContexto`/`avaliarTurno` de `iopsAgent.js` (docs/ai/
// IESC-IOPS-INTEGRATION.md) - e acesso de CRIACAO em `timeline_events`.
// NUNCA update/delete em nenhuma delas, e NUNCA acesso a
// `agent_fila_analise`/`agent_decisoes_cobertura` (exclusivas do IOPS -
// omitidas deliberadamente desta lista).
//
// Mesmo padrao seguro de OR nao-destrutivo da migration 221: le a rule
// atual em tempo de execucao e envolve como `(regra_atual) || (regra_do_
// agente)` - nenhuma regra humana ou de outro agente existente e removida.
migrate((app) => {
  const AGENT_MARK = "@request.auth.is_agente_iesc = true";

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
      console.log("[225] Leitura de agente adicionada: " + colName);
    } catch (e) {
      console.warn("[225] ERRO em '" + colName + "': " + e.message);
    }
  }

  [
    "atendimentos",
    "pacientes",
    "cuidadoras",
    "profissional_clientes",
    "turnos",
    "tipos_atendimento",
    "tipos_escala",
    "regras_escala",
  ].forEach(addAgentRead);

  try {
    const tl = app.findCollectionByNameOrId("timeline_events");
    if (!tl.createRule || tl.createRule.indexOf(AGENT_MARK) === -1) {
      tl.createRule = "(" + (tl.createRule || "") + ") || (" + AGENT_MARK + ")";
      app.save(tl);
      console.log("[225] Criacao de agente adicionada: timeline_events");
    }
  } catch (e) {
    console.warn("[225] ERRO em 'timeline_events': " + e.message);
  }
}, (app) => {
  const AGENT_MARK = "@request.auth.is_agente_iesc = true";

  function stripAgent(ruleStr) {
    if (!ruleStr) return ruleStr;
    let r = ruleStr.split(" || (" + AGENT_MARK + ")").join("");
    if (r === AGENT_MARK) r = null;
    const m = r && r.match(/^\((.*)\)$/);
    return m ? m[1] : r;
  }

  [
    "atendimentos", "pacientes", "cuidadoras", "profissional_clientes",
    "turnos", "tipos_atendimento", "tipos_escala", "regras_escala",
  ].forEach((colName) => {
    try {
      const col = app.findCollectionByNameOrId(colName);
      col.listRule = stripAgent(col.listRule);
      col.viewRule = stripAgent(col.viewRule);
      app.save(col);
    } catch (e) { console.warn("[225:down] ERRO em '" + colName + "': " + e.message); }
  });

  try {
    const tl = app.findCollectionByNameOrId("timeline_events");
    tl.createRule = stripAgent(tl.createRule);
    app.save(tl);
  } catch (e) { console.warn("[225:down] ERRO em 'timeline_events': " + e.message); }
});
