// networkIdentityClient.js — Missao 017 (Network Identity + IWA Factory
// Migration), secao 2 (ARQUITETURA) e secao 7 (CLIENT GUARD).
//
// DISCOVERY (secao 1 do enunciado, causa raiz confirmada por leitura
// direta): antes desta missao, `aliasLoader.mjs` mapeava o especificador
// `@/lib/pocketbaseClient` SEMPRE para o cliente SINGLETON de
// `pocketbaseClientOverride.js` (autenticado como a conta tecnica do
// IOPS) — independente de qual agente estivesse executando o codigo que
// fez o import. Isso afeta qualquer Service/Engine que importa
// `pb` diretamente em vez de recebe-lo por injecao:
// `apps/web/src/lib/escalaEngine/resolver.js` (usado pelo IOPS E pelo
// IESC, via `engineTools.js::precisaCoberturaViaToolRegistry`) e
// `apps/web/src/services/contratosService.js`/`contratoDocumentoService.js`
// (usados pelo ICON, via `salutisAgentAdapter.js`). Era exatamente isto
// que `AGENT-SCOPES.md` (Missao 016) chamou de NETWORK IDENTITY
// compartilhada e deixou como PD-39/risco residual.
//
// ARQUITETURA (secao 2 do enunciado): ISA -> Agent Identity -> Network
// Identity -> PocketBase Client -> Service/Engine. Este modulo exporta um
// PROXY (`pbDinamico`) com a MESMA forma de um cliente PocketBase real —
// cada acesso a propriedade/metodo e interceptado, EM TEMPO DE CHAMADA
// (nunca em tempo de import), e redirecionado para o cliente do agente
// que estiver executando naquele momento
// (`agent-os-core::obterAgenteAtual()`, Missao 016 — AsyncLocalStorage,
// alimentado pelos dois pontos de entrada genericos desta missao:
// `salutisAgentAdapter.js::executarAcaoDeAgente` e
// `engineTools.js::ceViaToolRegistry`/`precisaCoberturaViaToolRegistry`).
// Nenhum cliente novo e construido aqui (enunciado, secao 2: "Nao
// duplicar cliente PocketBase desnecessariamente") — o Proxy so ESCOLHE,
// a cada chamada, qual cliente ja existente usar
// (`networkIdentityRegistry.js`).
//
// REGRA DE SEGURANCA — DEFESA EM PROFUNDIDADE (enunciado, secao 7:
// "qualquer inconsistencia deve resultar em DENY"):
//   - SEM contexto de execucao ativo (`obterAgenteAtual() === null`) ->
//     usa o cliente padrao legado (`pocketbaseClientOverride.js::pb`),
//     preservando EXATAMENTE o comportamento anterior a esta missao para
//     qualquer codigo que ainda nao foi envolvido em
//     `executarComoAgente(...)`. Isto e o que garante "zero side effects"
//     para o IOPS Shadow ja em producao: o proprio bootstrap do IOPS
//     passa a registrar seu cliente sob o agentId 'IOPS' (index.js), e
//     seu unico ponto de chamada de engine ja passa a rodar dentro do
//     contexto 'IOPS' — que resolve para O MESMO objeto `pb` de sempre,
//     entao nao ha NENHUMA diferenca observavel de rede para o IOPS.
//   - COM contexto de execucao ativo, mas SEM cliente de rede registrado
//     para aquele agentId -> DENY (`NetworkIdentityError`). Nunca "cai"
//     silenciosamente para o cliente de outro agente — isto e
//     precisamente o cross-agent access que esta missao existe para
//     impedir (testado em `test/networkIdentityClient.test.js`: "agente
//     em execucao sem cliente proprio nunca usa o cliente de outro
//     agente").
import { obterAgenteAtual } from 'agent-os-core';
import { obterClienteDeRede } from './networkIdentityRegistry.js';
import { pb as pbPadrao, ensureAuthenticated as ensureAuthenticatedPadrao } from './pocketbaseClientOverride.js';

export class NetworkIdentityError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NetworkIdentityError';
  }
}

/**
 * Resolve QUAL cliente real (`{agentId, pb, ensureAuthenticated}`) deve
 * atender a chamada atual. Exportado para reuso interno e para testes
 * diretos (sem precisar acessar o Proxy).
 */
export function resolverClienteAtual() {
  const agentId = obterAgenteAtual();
  if (!agentId) {
    // Nenhum contexto de execucao ativo — comportamento legado
    // preservado (ver comentario de topo).
    return { agentId: null, pb: pbPadrao, ensureAuthenticated: ensureAuthenticatedPadrao };
  }
  const registrado = obterClienteDeRede(agentId);
  if (!registrado) {
    throw new NetworkIdentityError(
      `networkIdentityClient: agente '${agentId}' esta em execucao mas nao possui cliente de rede proprio ` +
      'registrado - acesso negado (nunca usa a identidade de outro agente por default). ' +
      'Ver networkIdentityRegistry.registrarClienteDeRede.'
    );
  }
  return registrado;
}

function alvoPb() {
  return resolverClienteAtual().pb;
}

const pbDinamico = new Proxy({}, {
  get(_target, prop, _receiver) {
    const alvo = alvoPb();
    const valor = Reflect.get(alvo, prop, alvo);
    return typeof valor === 'function' ? valor.bind(alvo) : valor;
  },
  set(_target, prop, valor) {
    const alvo = alvoPb();
    alvo[prop] = valor;
    return true;
  },
  has(_target, prop) {
    return prop in alvoPb();
  },
});

/**
 * Mesma assinatura de `pocketbaseClientOverride.js::ensureAuthenticated`,
 * mas despachada para o cliente do agente em execucao (ou o padrao
 * legado, sem contexto).
 */
export async function ensureAuthenticated() {
  const { ensureAuthenticated: ensureAuthenticadoDoAgente } = resolverClienteAtual();
  return ensureAuthenticadoDoAgente();
}

export default pbDinamico;
export { pbDinamico as pb };
