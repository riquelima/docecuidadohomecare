// pocketbaseClientOverride.js
//
// Substitui, SOMENTE dentro do processo do Agent Runtime, o modulo real
// `apps/web/src/lib/pocketbaseClient.js` (que usa `import.meta.env.VITE_*`,
// especifico do Vite/navegador e inutilizavel em Node puro).
//
// Ate a Missao 016, o loader de alias (`aliasLoader.mjs`) mapeava
// `@/lib/pocketbaseClient` diretamente para ESTE arquivo. Desde a Missao
// 017 (Network Identity), o alias aponta para `networkIdentityClient.js`
// (o dispatcher generico por agente) — e ESTE arquivo passou a ser
// tambem o CLIENTE PROPRIO do IOPS (o unico agente cujo cliente sempre
// existiu aqui, desde a Missao 004), registrado explicitamente em
// `networkIdentityRegistry.js` pelo bootstrap do IOPS (`index.js`).
// Nenhuma linha do engine (`escalaEngine/resolver.js`) e alterada, so o
// binding de IO e reapontado — mesma garantia da Missao 004/016.
//
// Autenticacao e EXPLICITA via `ensureAuthenticated()`, chamada uma vez no
// bootstrap (`index.js`) - deliberadamente NAO e top-level await, para que
// testes que soh exercitam funcoes puras do engine (ex.: `ce.calcularRanking`
// com candidatos sinteticos) nao precisem de um PocketBase real de pe.
//
// MISSAO 017 — VALIDACAO DE CREDENCIAL ADIADA (achado novo desta missao,
// necessario para o dispatcher generico funcionar sem quebrar nenhum
// outro agente): antes desta missao, o top-level deste arquivo chamava
// `loadEnv()` (que exige `AGENT_IOPS_TECH_EMAIL`/`AGENT_IOPS_TECH_PASSWORD`
// alem de `POCKETBASE_URL`) IMEDIATAMENTE ao importar o modulo. Isso era
// seguro enquanto o UNICO importador possivel deste arquivo era o proprio
// IOPS. Com `networkIdentityClient.js` importando este arquivo para obter
// o cliente PADRAO/legado (fallback quando nao ha contexto de execucao
// ativo — ver comentario desse arquivo), QUALQUER processo de agente
// (ex.: ICON, IESC) que carregue o grafo de modulos do alias passaria a
// exigir as credenciais do IOPS presentes so para IMPORTAR, mesmo sem
// nunca autenticar como o IOPS de verdade — uma exigencia nova e
// incorreta. Por isso a construcao do cliente cru (`pb`) agora exige
// SOMENTE `POCKETBASE_URL` (o mesmo endpoint para todos os agentes, nao e
// uma credencial de identidade) — a validacao completa das credenciais do
// IOPS (email/senha) e adiada para dentro de `ensureAuthenticated()`,
// executada so no primeiro uso REAL. ZERO mudanca de comportamento para o
// IOPS: seu bootstrap (`index.js::main()`) continua chamando
// `loadEnv()` explicitamente ANTES de `ensureAuthenticated()` — o
// fail-fast (throw se faltar qualquer uma das 3 variaveis) acontece
// exatamente no mesmo ponto e na mesma ordem de antes desta missao.
import PocketBase from 'pocketbase';
import { loadEnv } from './env.js';

function exigirPocketbaseUrl(source = process.env) {
  const url = source.POCKETBASE_URL;
  if (!url) {
    throw new Error(
      '[agent-runtime] Variavel de ambiente obrigatoria ausente: POCKETBASE_URL. ' +
      'Ver apps/agent-runtime/.env.example.'
    );
  }
  return url;
}

const pb = new PocketBase(exigirPocketbaseUrl());
pb.autoCancellation(false);

let authPromise = null;

export async function ensureAuthenticated() {
  if (pb.authStore.isValid) return pb.authStore;
  if (!authPromise) {
    // Validacao completa (incluindo AGENT_IOPS_TECH_EMAIL/PASSWORD) so
    // acontece aqui, no primeiro uso real — nunca no top-level do modulo
    // (ver comentario da Missao 017 acima).
    const env = loadEnv();
    authPromise = pb.collection('agentes_tecnicos')
      .authWithPassword(env.techEmail, env.techPassword)
      .catch((err) => { authPromise = null; throw err; });
  }
  return authPromise;
}

export default pb;
export { pb };

// criarClienteAgente — Missao 006. Generalizacao ADITIVA (o singleton `pb`/
// `ensureAuthenticated` acima, usado pelo IOPS, e preservado sem nenhuma
// alteracao) para qualquer agente com sua propria conta tecnica — usado
// por `iescIndex.js`. Mesmo padrao de autenticacao explicita (nao
// top-level await) do cliente do IOPS.
import { loadEnvPara } from './env.js';

export function criarClienteAgente({ techEmailVar, techPasswordVar }) {
  const env = loadEnvPara({ techEmailVar, techPasswordVar });
  const pbAgente = new PocketBase(env.pocketbaseUrl);
  pbAgente.autoCancellation(false);

  let authPromise = null;
  async function ensureAuthenticatedAgente() {
    if (pbAgente.authStore.isValid) return pbAgente.authStore;
    if (!authPromise) {
      authPromise = pbAgente.collection('agentes_tecnicos')
        .authWithPassword(env.techEmail, env.techPassword)
        .catch((err) => { authPromise = null; throw err; });
    }
    return authPromise;
  }

  // Missao 007: `env` tambem e devolvido (aditivo - chamadores existentes
  // que so desestruturam `{ pb, ensureAuthenticated }` nao sao afetados)
  // para que o bootstrap do agente (ex.: `iescIndex.js`) nao precise
  // chamar `loadEnvPara` uma segunda vez so para ler `pollIntervalMs`/
  // `maxAttempts`.
  return { pb: pbAgente, ensureAuthenticated: ensureAuthenticatedAgente, env };
}
