// agentExecutionContext.js — Missao 016 (Agent Identity Foundation),
// secao 3 (AGENT SCOPES) / secao 5 (IDENTITY PROPAGATION).
//
// DISCOVERY (achado central desta missao, ver docs/ai/AGENT-SCOPES.md):
// existem TRES nocoes de identidade distintas neste sistema, e ate a
// Missao 015 elas nunca foram nomeadas separadamente:
//
//   1. AGENT IDENTITY   — quem o agente E (Agent Registry: id/nome/
//      camada/dominio/autonomia/ativo/actorId). Ja generico e correto
//      desde a Missao 005.
//   2. DOMAIN AUTHORIZATION — o que aquela identidade pode ver/fazer
//      DENTRO de um dominio de negocio (ex.: `iconAuthorization.js`::
//      `autorizarAcessoContrato` — quem pode ler QUAL contrato). E
//      deliberadamente especifico de cada dominio, nunca generico.
//   3. NETWORK IDENTITY — qual conexao PocketBase realmente autenticada
//      executa a chamada de rede quando um Service compartilhado (ex.:
//      `contratosService.js`) e chamado por um agente que nao e o dono
//      historico daquele modulo de importacao. Hoje (PD-39, Missao 015)
//      isto SEMPRE resolve para a conta tecnica do IOPS, porque
//      `aliasLoader.mjs` mapeia `@/lib/pocketbaseClient` para o cliente
//      SINGLETON de `pocketbaseClientOverride.js` — independente de quem
//      importou o Service.
//
// Este modulo cria a PRIMITIVA (AsyncLocalStorage) que uma futura
// resolucao do problema #3 precisaria — mas NAO a conecta a
// `pocketbaseClientOverride.js`/`aliasLoader.mjs` nesta missao. Conectar
// exigiria alterar o unico arquivo de rede ja usado em producao pelo
// IOPS Shadow, o que violaria a garantia explicita do enunciado ("nao
// modificar comportamento funcional de IOPS Shadow" / "zero side
// effects"). Ela fica pronta, testada e documentada como fundacao para
// uma missao futura dedicada (PD nova, ver docs/ai/DECISIONS.md) — nao
// presumida como "resolvendo" PD-39 (fato != recomendacao).
//
// Uso pretendido (futuro, fora desta missao):
//   await executarComoAgente('ICON', async () => {
//     // dentro daqui, obterAgenteAtual() === 'ICON' — mesmo que o codigo
//     // chamado seja um Service compartilhado que nao recebe agentId
//     // explicitamente.
//   });
import { AsyncLocalStorage } from 'node:async_hooks';

const armazenamento = new AsyncLocalStorage();

/**
 * Executa `fn` dentro de um contexto assincrono marcado com `agentId`.
 * Chamadas aninhadas (um agente dentro da execucao de outro) empilham
 * corretamente — `obterAgenteAtual()` sempre reflete o contexto mais
 * interno ativo no momento da chamada, e o contexto anterior e restaurado
 * automaticamente ao sair (comportamento nativo de AsyncLocalStorage.run).
 * Chamadas concorrentes (`Promise.all`) permanecem isoladas entre si —
 * cada uma ve somente o proprio `agentId`, nunca o de outra execucao
 * concorrente.
 */
export function executarComoAgente(agentId, fn) {
  if (!agentId) {
    throw new Error('agentExecutionContext.executarComoAgente: agentId obrigatorio');
  }
  if (typeof fn !== 'function') {
    throw new Error('agentExecutionContext.executarComoAgente: fn deve ser uma funcao');
  }
  return armazenamento.run({ agentId }, fn);
}

/**
 * Retorna o agentId do contexto de execucao atual, ou `null` se nenhuma
 * chamada estiver em andamento dentro de `executarComoAgente` (estado
 * padrao — nunca lanca, nunca inventa um agente).
 */
export function obterAgenteAtual() {
  const ctx = armazenamento.getStore();
  return ctx ? ctx.agentId : null;
}
