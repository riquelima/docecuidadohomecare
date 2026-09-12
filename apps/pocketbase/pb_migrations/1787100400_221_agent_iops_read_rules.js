/// <reference path="../pb_data/types.d.ts" />
//
// Missao 004 - GATE 2/3 (least privilege, leitura minima). Concede acesso
// de LEITURA (list+view) a `agentes_tecnicos` (via
// `@request.auth.is_agente_iops = true`) nas 8 collections que o
// `coverageEngine`/`escalaEngine` reais precisam ler para o piloto IOPS
// (docs/ai/IOPS-IMPLEMENTATION.md), e acesso de CRIACAO em
// `timeline_events` (auditoria complementar) - NUNCA update/delete em
// nenhuma delas.
//
// Padrao de alteracao SEGURO: em vez de reescrever a regra existente (que
// poderia divergir do estado real e quebrar acesso humano ja concedido),
// LE a rule atual em tempo de execucao da migration e envolve como
// `(regra_atual) || (regra_do_agente)` - nenhuma regra humana existente e
// removida ou reordenada. Idempotente: se a regra ja contiver o marcador
// do agente, nao duplica.
migrate((app) => {
  const AGENT_MARK = "@request.auth.is_agente_iops = true";

  function addAgentRead(colName) {
    try {
      const col = app.findCollectionByNameOrId(colName);
      ["listRule", "viewRule"].forEach((ruleField) => {
        const atual = col[ruleField];
        if (atual && atual.indexOf(AGENT_MARK) !== -1) return; // ja aplicado
        if (atual === null || atual === undefined || atual === "") {
          // regra vazia/null humana ja permite tudo/ninguem por semantica
          // propria do PocketBase - null=so superuser, ""=publico. Em
          // ambos os casos, adicionar OR explicito preserva o
          // comportamento humano e soma a permissao do agente sem
          // reinterpretar o valor original.
          col[ruleField] = atual === null ? AGENT_MARK : "(" + atual + ") || (" + AGENT_MARK + ")";
        } else {
          col[ruleField] = "(" + atual + ") || (" + AGENT_MARK + ")";
        }
      });
      app.save(col);
      console.log("[221] Leitura de agente adicionada: " + colName);
    } catch (e) {
      console.warn("[221] ERRO em '" + colName + "': " + e.message);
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

  // timeline_events: soma permissao de CRIACAO (auditoria complementar do
  // agente) a regra ja existente (migration 176) - list/view/update/delete
  // NAO sao tocados (o agente nao precisa ler nem jamais deve alterar
  // timeline_events, so escrever seu proprio registro de auditoria).
  try {
    const tl = app.findCollectionByNameOrId("timeline_events");
    if (!tl.createRule || tl.createRule.indexOf(AGENT_MARK) === -1) {
      tl.createRule = "(" + (tl.createRule || "") + ") || (" + AGENT_MARK + ")";
      app.save(tl);
      console.log("[221] Criacao de agente adicionada: timeline_events");
    }
  } catch (e) {
    console.warn("[221] ERRO em 'timeline_events': " + e.message);
  }
}, (app) => {
  const AGENT_MARK = "@request.auth.is_agente_iops = true";

  function stripAgent(ruleStr) {
    if (!ruleStr) return ruleStr;
    // remove o padrao " || (marca)" ou a marca isolada, deixando a regra
    // humana original intacta.
    let r = ruleStr.split(" || (" + AGENT_MARK + ")").join("");
    if (r === AGENT_MARK) r = null;
    // remove parenteses externos redundantes deixados pelo wrap, se sobrarem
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
    } catch (e) { console.warn("[221:down] ERRO em '" + colName + "': " + e.message); }
  });

  try {
    const tl = app.findCollectionByNameOrId("timeline_events");
    tl.createRule = stripAgent(tl.createRule);
    app.save(tl);
  } catch (e) { console.warn("[221:down] ERRO em 'timeline_events': " + e.message); }
});
