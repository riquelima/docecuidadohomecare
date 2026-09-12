// aliasLoader.mjs
//
// Node ESM resolve-hook com DOIS papeis, ambos necessarios para importar o
// codigo REAL de apps/web (coverageEngine/escalaEngine) sem duplicar
// nenhuma linha de logica de negocio (docs/ai/RUNTIME-DECISION.md e3):
//
// 1. Replica o alias `@/` -> `apps/web/src` que o Vite ja usa
//    (vite.config.js). `@/lib/pocketbaseClient` tem override explicito
//    para `networkIdentityClient.js` (Missao 017 — antes, ate a Missao
//    016, apontava direto para `pocketbaseClientOverride.js`; ver
//    docs/ai/NETWORK-IDENTITY.md). O dispatcher generico escolhe, em
//    tempo de chamada, qual cliente PocketBase real usar, de acordo com
//    o agente em execucao (`agent-os-core::obterAgenteAtual()`) — sem
//    ele, `@/lib/pocketbaseClient` sempre resolvia para o cliente
//    SINGLETON do IOPS, independente de quem importou o Service/Engine
//    (causa raiz de PD-39, Missao 015/016).
// 2. Vite/esbuild resolvem imports relativos sem extensao E imports de
//    diretorio sem `/index.js` (ex.: `./resolver`, `./coverageEngine`); o
//    resolvedor puro do Node ESM exige ambos explicitos. O hook tenta a
//    resolucao padrao primeiro e, SOMENTE se falhar, tenta de novo com
//    `.js` ou `/index.js` acrescentado - nenhuma reescrita do arquivo
//    original, so tolerancia de resolucao (mesmo papel que o bundler do
//    Vite ja cumpre no navegador).
import { pathToFileURL } from 'node:url';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

const HERE = import.meta.dirname;
const WEB_SRC = path.resolve(HERE, '../../web/src');
// Missao 017 (Network Identity): retargeting de 1 linha —
// `pocketbaseClientOverride.js` -> `networkIdentityClient.js`. Nenhuma
// outra linha deste arquivo muda; o mecanismo de resolucao de `@/` e a
// tolerancia de extensao (papel 2 acima) sao identicos a antes.
const OVERRIDE_FILE = pathToFileURL(path.join(HERE, 'networkIdentityClient.js')).href;

function resolveUnderWebSrc(rel) {
  let abs = path.join(WEB_SRC, rel);
  if (existsSync(abs) && statSync(abs).isDirectory()) {
    return path.join(abs, 'index.js');
  }
  if (!/\.(js|jsx|mjs)$/.test(abs)) {
    return abs + '.js';
  }
  return abs;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@/lib/pocketbaseClient') {
    return { url: OVERRIDE_FILE, shortCircuit: true };
  }
  if (specifier.startsWith('@/')) {
    const abs = resolveUnderWebSrc(specifier.slice(2));
    return { url: pathToFileURL(abs).href, shortCircuit: true };
  }
  try {
    return await nextResolve(specifier, context);
  } catch (err) {
    const isRelative = specifier.startsWith('.') || specifier.startsWith('/');
    if (isRelative && err && err.code === 'ERR_MODULE_NOT_FOUND') {
      return await nextResolve(specifier + '.js', context);
    }
    if (isRelative && err && err.code === 'ERR_UNSUPPORTED_DIR_IMPORT') {
      const withIndex = specifier.endsWith('/') ? specifier + 'index.js' : specifier + '/index.js';
      return await nextResolve(withIndex, context);
    }
    throw err;
  }
}
