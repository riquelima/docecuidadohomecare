// networkIdentityRegistry.js — Missao 017 (Network Identity + IWA Factory
// Migration), secao 2 (ARQUITETURA) e secao 4 (IDENTITY CONTEXT).
//
// Registro em memoria de QUAL cliente PocketBase (rede) pertence a QUAL
// agente. Deliberadamente vive em `agent-runtime` (nao em
// `agent-os-core`): PocketBase e especifico da Salutis; o pacote de
// governanca generico (`agent-os-core`) permanece agnostico de
// infraestrutura de rede — mesmo racional ja registrado em
// `AGENT-SCOPES.md` (Missao 016) para nao misturar NETWORK IDENTITY
// dentro do pacote generico de Agent Identity/Domain Authorization.
//
// Cada agente que ja possui seu proprio cliente (`pb` + `ensureAuthenticated`)
// — construido EXATAMENTE do jeito que ja era feito antes desta missao
// (`pocketbaseClientOverride.js::pb` para o IOPS; `criarClienteAgente(...)`
// para IESC/ICON) — registra esse MESMO objeto aqui, uma unica vez, no
// proprio bootstrap (`index.js`/`iescIndex.js`/`iconIndex.js`). Este
// modulo NUNCA cria um cliente novo — so guarda a referencia (enunciado,
// secao 2: "Nao duplicar cliente PocketBase desnecessariamente").
//
// Quem LE este registro e `networkIdentityClient.js` (o dispatcher
// generico) — nenhuma tool, Service ou Engine importa este modulo
// diretamente, o que preserva a garantia de que "uma tool nunca altera a
// identidade de execucao" (enunciado, secao 4): a UNICA forma de um
// cliente entrar aqui e o bootstrap do proprio agente chamar
// `registrarClienteDeRede` explicitamente, uma vez, na inicializacao.
const clientesPorAgente = new Map();

/**
 * Registra o cliente de rede (pb + ensureAuthenticated) de UM agente.
 * Chamar de novo para o MESMO agentId substitui a entrada anterior — util
 * em testes/hot-reload; seguro em producao porque so o bootstrap
 * (codigo confiavel, nunca uma tool) chama esta funcao.
 *
 * @param {string} agentId
 * @param {{pb: object, ensureAuthenticated: Function}} cliente
 */
export function registrarClienteDeRede(agentId, { pb, ensureAuthenticated } = {}) {
  if (!agentId) {
    throw new Error('networkIdentityRegistry.registrarClienteDeRede: agentId obrigatorio');
  }
  if (!pb || typeof pb !== 'object') {
    throw new Error(`networkIdentityRegistry.registrarClienteDeRede: 'pb' invalido para '${agentId}'`);
  }
  if (typeof ensureAuthenticated !== 'function') {
    throw new Error(`networkIdentityRegistry.registrarClienteDeRede: 'ensureAuthenticated' deve ser uma funcao ('${agentId}')`);
  }
  clientesPorAgente.set(agentId, Object.freeze({ agentId, pb, ensureAuthenticated }));
}

/**
 * Retorna `{agentId, pb, ensureAuthenticated}` do agente informado, ou
 * `null` se nenhum cliente de rede foi registrado para ele. NUNCA lanca —
 * quem decide o que fazer com `null` (fallback legado vs. DENY) e o
 * chamador (`networkIdentityClient.js`).
 */
export function obterClienteDeRede(agentId) {
  return clientesPorAgente.get(agentId) || null;
}

/** Lista os agentIds com cliente de rede registrado (auditoria/testes). */
export function listarClientesDeRede() {
  return Array.from(clientesPorAgente.keys());
}

/** Uso exclusivo de teste — limpa todos os clientes registrados. */
export function _resetClientesParaTeste() {
  clientesPorAgente.clear();
}
