/**
 * B13 · Fase 3 — Loader ESM de uso único para os scripts de carga de
 * migração (executados fora do Vite/Vitest via `node`). Mesmo padrão de
 * `documentos-sdp/contrato/__fixtures__/alias-loader.mjs` (B11) — reproduz
 * EXATAMENTE a mesma resolução do alias `@` → `apps/web/src` que o
 * Vite/Vitest já fazem (`apps/web/vite.config.js`), sem lógica nova.
 *
 * Não faz parte da esteira de testes nem do código de produção.
 */
import { pathToFileURL } from 'node:url';
import { resolve as resolvePath, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
// scripts/sdp-publisher -> apps/web -> apps/web/src
const SRC_ROOT = resolvePath(AQUI, '../../src');

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const rest = specifier.slice(2);
    const alvo = resolvePath(SRC_ROOT, rest);
    const arquivo = rest.endsWith('.js') ? alvo : resolvePath(alvo, 'index.js');
    return nextResolve(pathToFileURL(arquivo).href, context);
  }
  return nextResolve(specifier, context);
}
