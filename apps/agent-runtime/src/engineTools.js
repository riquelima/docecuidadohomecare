// engineTools.js — Missao 007, Etapa 2 (Tool Registry aplicado a IOPS/IESC).
//
// DISCOVERY (feito antes de qualquer alteracao, conforme exigido pelo
// enunciado): as UNICAS chamadas diretas restantes a Services/Engines em
// todo o Agent Runtime eram `ce.buscarDisponiveis`/`ce.calcularRanking`/
// `ce.explicar` (dentro de `iopsAgent.js::avaliarTurno`, reutilizado por
// `iescAgent.js` via injecao) e `precisaCobertura` (parametro injetado em
// `iopsAgent.js::processarItemFila`/`iescAgent.js::analisarPacienteData`).
// Chamadas a `pb.collection(x)` NAO entram aqui - essas ja sao governadas
// pelo Client Guard/Permission Model (Missao 005) e continuam do mesmo
// jeito; este modulo trata exclusivamente da camada de Service/Engine de
// NEGOCIO (coverageEngine/escalaEngine), nunca de acesso a dado.
//
// COMO a migracao foi feita sem tocar em `iopsAgent.js`/`iescAgent.js`
// (nucleo ja testado, GATE 4 da Missao 004): essas duas funcoes SEMPRE
// receberam `ce`/`precisaCobertura` por injecao de dependencia (desenho
// original da Missao 004, preservado nas Missoes 005/006) - nunca um
// import estatico do Engine real. Isso significa que a migracao para o
// Tool Registry e inteiramente uma mudanca de BOOTSTRAP (`index.js`/
// `iescIndex.js`): em vez de passar o modulo do Engine real diretamente
// para `processarItemFila`/`analisarPacienteData`, o bootstrap registra o
// Engine real no Tool Registry UMA vez e passa um WRAPPER com a MESMA
// forma (`{buscarDisponiveis, calcularRanking, explicar}`/uma funcao),
// cujos metodos chamam `chamarTool(agentId, nome, ...)` por baixo. Zero
// linha de `iopsAgent.js`/`iescAgent.js` mudou.
//
// Cada agente (IOPS, IESC) registra sua PROPRIA copia das mesmas 4 tools
// (`${agentId}::buscarDisponiveis` etc.) - chave de registro
// `${agentId}::${nome}` (toolRegistry.js) ja foi desenhada exatamente para
// isso ("a mesma tool pode existir para agentes diferentes apontando para
// funcoes diferentes" - na pratica aqui, a MESMA funcao real, mas o
// registro por agente preserva o isolamento/allowlist por agente e a
// auditoria (`listarToolsDoAgente`) sem que um agente precise do escopo do
// outro.
import { registrarTool, chamarTool, listarToolsDoAgente, executarComoAgente } from 'agent-os-core';
// Missao 017 (Network Identity): `ceViaToolRegistry`/
// `precisaCoberturaViaToolRegistry` sao o segundo dos dois pontos de
// entrada genericos onde o contexto de execucao (Missao 016) e ligado
// ao agente em execucao - o outro e
// `agent-os-core/src/salutisAgentAdapter.js` (ICON, via ISA). Aqui cobre
// IOPS/IESC: `precisaCobertura` (escalaEngine/resolver.js) e o unico dos
// quatro que realmente usa `@/lib/pocketbaseClient` internamente - ver
// docs/ai/EXECUTION-IDENTITY.md. `iopsAgent.js`/`iescAgent.js` nao mudam
// nenhuma linha, mesma garantia da Missao 007.

const NOMES_TOOLS = Object.freeze(['buscarDisponiveis', 'calcularRanking', 'explicar', 'precisaCobertura']);

/**
 * Registra as 4 tools reais (coverageEngine x3 + escalaEngine x1) para UM
 * agente. Idempotente - chamar mais de uma vez (ex.: bootstrap reimportado
 * em teste) nao lanca, so ignora as ja registradas.
 */
export function registrarToolsEngine(agentId, { ce, precisaCobertura }) {
  const jaRegistradas = new Set(listarToolsDoAgente(agentId).map((t) => t.nome));
  // Missao 008 (achado real, GATE 3 do piloto E2E) - `ce` (coverageEngine
  // real, apps/web/src/lib/coverageEngine/index.js) e uma INSTANCIA com
  // estado interno (`this._chamadas`/`this._erros`, incrementados em cada
  // metodo). Extrair `ce.buscarDisponiveis` etc. como referencia solta
  // (sem `.bind`) e seguro SOMENTE enquanto o chamador preserva o `this`
  // original - o que deixou de ser verdade a partir desta tool: `chamarTool`
  // (toolRegistry.js) invoca via `tool.executar(...)`, uma chamada de
  // metodo cujo `this` passa a ser o proprio registro `tool` (congelado por
  // `Object.freeze`), nao mais `ce`. Contra os duplos de teste sinteticos
  // de `engineTools.test.js` (funcoes/objetos simples, sem dependencia de
  // `this`) isso e invisivel - so se manifesta contra o coverageEngine REAL,
  // e foi descoberto executando o piloto ponta a ponta contra um
  // PocketBase real (Missao 008), nunca antes exercitado. Corrigido
  // vinculando (`.bind(ce)`) cada metodo ao instanciar o executor, o que
  // torna o `this` interno imutavel independente de como o chamador
  // futuro invoque a funcao - mesma garantia que `Function.prototype.bind`
  // ja oferece nativamente, sem exigir nenhuma mudanca em `toolRegistry.js`
  // nem em `coverageEngine/index.js` (nucleo real, nao alterado). Ver
  // docs/ai/DECISIONS.md D-035.
  const executores = {
    buscarDisponiveis: ce.buscarDisponiveis.bind(ce),
    calcularRanking: ce.calcularRanking.bind(ce),
    explicar: ce.explicar.bind(ce),
    precisaCobertura,
  };
  for (const nome of NOMES_TOOLS) {
    if (jaRegistradas.has(nome)) continue;
    registrarTool(agentId, nome, executores[nome], {
      modo: 'read',
      descricao: `coverageEngine/escalaEngine real (${nome}) - nunca reimplementado, ver docs/ai/TOOL-GOVERNANCE.md`,
    });
  }
}

/**
 * Devolve um objeto com a MESMA forma de `ce` (coverageEngine) - cada
 * metodo, em vez de chamar o Engine diretamente, chama `chamarTool`
 * (fail-closed: lanca se a tool nao estiver registrada para `agentId`).
 * Passar isto para `avaliarTurno`/`processarItemFila`/`analisarPacienteData`
 * no lugar do `ce` real e a UNICA mudanca necessaria no bootstrap.
 */
export function ceViaToolRegistry(agentId) {
  return Object.freeze({
    buscarDisponiveis: (...args) => executarComoAgente(agentId, () => chamarTool(agentId, 'buscarDisponiveis', ...args)),
    calcularRanking: (...args) => executarComoAgente(agentId, () => chamarTool(agentId, 'calcularRanking', ...args)),
    explicar: (...args) => executarComoAgente(agentId, () => chamarTool(agentId, 'explicar', ...args)),
  });
}

/** Mesma ideia, para `precisaCobertura` (funcao unica, nao um objeto). */
export function precisaCoberturaViaToolRegistry(agentId) {
  return (...args) => executarComoAgente(agentId, () => chamarTool(agentId, 'precisaCobertura', ...args));
}
