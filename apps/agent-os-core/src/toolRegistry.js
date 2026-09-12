// toolRegistry.js — Missao 005 (Agent OS Foundation).
//
// Gateway de "tools": uma tool e SEMPRE uma referencia a uma funcao ja
// existente (Service/Engine real) — nunca uma reimplementacao. Mesma regra
// ja registrada em `docs/ai/ARCHITECTURE-IRMA-ISA.md` §4 ("um tool de
// agente e, na pratica, uma funcao de Service ja existente exposta atraves
// de um gateway") e `AGENT-TOPOLOGY.md` §6 (tabela de tools por agente).
//
// Este registro so formaliza a ALLOWLIST (quem pode chamar o que, em qual
// modo) — nao decide autonomia (isso e `policyLayer.js`) e nao guarda
// estado de negocio algum.
//
// Fail-closed: `chamarTool` lanca se a tool nao estiver registrada para
// aquele agente exato — nunca ha fallback implicito para uma funcao
// "parecida" ou global.
//
// Missao 016 (Agent Identity Foundation, secao 5 — IDENTITY PROPAGATION):
// adicionado o metadado OPCIONAL `recebeIdentidade` (default `false`).
// Isto e PURAMENTE aditivo — nenhuma chamada existente de `registrarTool`
// (IOPS/IESC: `engineTools.js`) passa esse campo, entao para elas o valor
// e `false`/undefined, exatamente como se o campo nao existisse. Uma tool
// so declara `recebeIdentidade: true` quando sua assinatura ja aceita
// `{ identidade, ... }` como primeiro argumento (ex.: as 5 tools do ICON,
// `iconAgent.js`) — o consumidor desse metadado (`isaOrchestration.js`)
// usa isso para preencher `identidade` automaticamente quando o chamador
// da ISA nao a passou explicitamente em `argsPorAgente`, eliminando a
// necessidade de repassar manualmente algo que a propria ISA ja resolveu
// na etapa IDENTITY (isaCore.js).
//
// Missao 020 (Intent -> Tool Routing + ISA Orchestration, secao 2 — TOOL
// CAPABILITY MODEL): adicionados os metadados OPCIONAIS `intent`, `entity`
// e `operation` (todos `null` por padrao). Tambem PURAMENTE aditivo —
// nenhuma chamada existente de `registrarTool` (IOPS/IESC via
// `engineTools.js`) declara esses campos, entao para elas os tres
// continuam `null`, exatamente como antes desta missao. Esses metadados
// formalizam "o que esta tool faz" em termos que `isaToolSelection.js`
// consegue casar deterministicamente contra a intencao/entidade
// detectadas na mensagem (`isaIntent.js`/`isaEntity.js`), SEM que este
// modulo (o Tool Registry) precise saber NADA sobre como essa selecao
// acontece — o Registry continua sendo apenas o catalogo/allowlist, nunca
// o mecanismo de decisao. `toolId` nao e um campo novo armazenado — e
// sempre `${agentId}::${nome}` (a mesma chave interna do Map), exposto
// como leitura em `obterTool`/`listarToolsDoAgente` para consumidores que
// precisem de um identificador estavel e unico da tool (ex.: auditoria de
// candidatas ambiguas).
const tools = new Map(); // chave: `${agentId}::${nome}`

function chave(agentId, nome) {
  return `${agentId}::${nome}`;
}

/**
 * Registra uma tool para um agente. `executar` deve ser a funcao de
 * Service real (nunca um Engine direto — mesma regra de camada ja em vigor
 * para UI). `modo` e apenas metadado descritivo ('read'|'write') para
 * observabilidade/auditoria — a checagem de permissao real acontece no
 * `clientGuard.js`/`permissionModel.js` quando a tool acessa dado via
 * PocketBase. `recebeIdentidade` (Missao 016) e `intent`/`entity`/
 * `operation` (Missao 020) sao metadados descritivos adicionais, todos
 * opcionais — ver comentario de topo do arquivo.
 *
 * @param {object} [opts]
 * @param {string} [opts.modo='read']
 * @param {string} [opts.descricao='']
 * @param {boolean} [opts.recebeIdentidade=false]
 * @param {string|null} [opts.intent=null] - um valor de `isaIntent.js::INTENCOES`
 *   (ex.: 'CONSULTAR'). `null` quando a tool nao declara Tool Capability
 *   Model (comportamento legado, IOPS/IESC).
 * @param {string|null} [opts.entity=null] - um codigo de entidade de
 *   negocio (ex.: 'LEAD', 'CONTRATO', 'PACIENTE') definido pelo proprio
 *   agente de dominio — o Tool Registry nao valida nem conhece a lista de
 *   entidades possiveis, apenas guarda o valor.
 * @param {string|null} [opts.operation=null] - refina `entity` quando mais
 *   de uma tool do mesmo agente compartilha a mesma entidade (ex.:
 *   'CONSULTAR' vs 'LOCALIZAR' vs 'STATUS' para a entidade 'LEAD').
 * @param {string|null} [opts.nivelAcao=null] - Missao 045 (ISA Conversational
 *   Write Enablement, Frente E — GOVERNANCE/RISCO): um valor de
 *   `agentRegistry.js::NIVEIS_AUTONOMIA` ('LOW'|'MEDIUM'|'HIGH'|'CRITICAL'),
 *   OPCIONAL, que declara o risco da PROPRIA capability/tool — nunca
 *   validado aqui (o Tool Registry continua sem saber NADA sobre policy,
 *   mesma disciplina de `intent`/`entity`/`operation` acima). `null` (o
 *   padrao — comportamento IDENTICO para toda tool pre-existente) significa
 *   "esta tool nao declara risco proprio, o chamador decide" — exatamente
 *   como era ANTES desta missao para 100% das tools. Quando uma tool
 *   declara um valor aqui, esse valor passa a ser a fonte de verdade do
 *   `nivelAcao` usado por `executarAcaoDeAgente` para AQUELA tool
 *   especifica — nunca a mensagem do usuario, nunca uma alegacao de NLU,
 *   nunca o chamador (fecha a lacuna registrada em DECISIONS.md/
 *   ISA-RISK-MODEL.md: risco deve ser propriedade da ACAO/capability, nao
 *   do texto de quem pede). Respeitado pelos DOIS caminhos reais de
 *   invocacao de tool da ISA: `isaOrchestration.js::invocarAgentes`
 *   (DIRECT_TOOL, desde a Missao 045 Frente E) e
 *   `isaWorkflowEngine.js::executarInstanciaStep` (WORKFLOW, inclusive
 *   filhos de fan-out — desde ISA-055 Frente S; ate entao esse segundo
 *   caminho hardcodava `nivelAcao:'LOW'` para todo step, ignorando este
 *   metadado por completo).
 */
export function registrarTool(agentId, nome, executar, {
  modo = 'read', descricao = '', recebeIdentidade = false,
  intent = null, entity = null, operation = null, nivelAcao = null,
} = {}) {
  if (typeof executar !== 'function') {
    throw new Error(`toolRegistry.registrarTool: 'executar' deve ser uma funcao ('${agentId}::${nome}')`);
  }
  const k = chave(agentId, nome);
  if (tools.has(k)) {
    throw new Error(`toolRegistry.registrarTool: tool '${nome}' ja registrada para '${agentId}'`);
  }
  tools.set(k, Object.freeze({
    agentId, nome, toolId: k, modo, descricao,
    recebeIdentidade: Boolean(recebeIdentidade),
    intent: intent || null,
    entity: entity || null,
    operation: operation || null,
    nivelAcao: nivelAcao || null,
    executar,
  }));
}

export async function chamarTool(agentId, nome, ...args) {
  const tool = tools.get(chave(agentId, nome));
  if (!tool) {
    throw new Error(`toolRegistry.chamarTool: tool '${nome}' nao registrada para o agente '${agentId}' — nenhuma chamada implicita permitida`);
  }
  return tool.executar(...args);
}

export function listarToolsDoAgente(agentId) {
  return Array.from(tools.values()).filter((t) => t.agentId === agentId);
}

/**
 * Retorna o registro completo (com metadados, incluindo `recebeIdentidade`
 * e, desde a Missao 020, `intent`/`entity`/`operation`/`toolId`) de UMA
 * tool especifica, ou `null` se nao registrada. Missao 016 — usado por
 * `isaOrchestration.js` para decidir se deve preencher `identidade`
 * automaticamente antes de chamar a tool escolhida; Missao 020 — usado
 * por `isaToolSelection.js` para decidir QUAL tool escolher.
 */
export function obterTool(agentId, nome) {
  return tools.get(chave(agentId, nome)) || null;
}

/** Uso exclusivo de teste — limpa todas as tools registradas. */
export function _resetParaTeste() {
  tools.clear();
}
