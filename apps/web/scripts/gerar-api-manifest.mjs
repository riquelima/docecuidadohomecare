/**
 * gerar-api-manifest.mjs — Escreve `design-system/api.manifest.json`
 * ============================================================================
 * DS v1.0.0 · Fase 5.1 · CT-DS-03.
 *
 *   npm run ds:api --prefix apps/web
 *
 * Roda em `node` puro, sem runner e sem dependência nova: os nomes exportados
 * são lidos do fonte dos barrels e as props, dos `.d.ts`. CT-DS-03 regenera o
 * mesmo manifesto em ambiente de teste — onde o Vitest resolve `.jsx` — e
 * confere contra os exports REAIS em runtime e contra este arquivo. Se o
 * arquivo versionado estiver desatualizado, o build fica vermelho.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { extrairExports, gerarManifesto } from './gerarManifesto.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const DS = resolve(AQUI, '../src/design-system');
const DESTINO = resolve(DS, 'api.manifest.json');

const ler = (arquivo) => readFileSync(resolve(DS, arquivo), 'utf8');

// O próprio manifesto não conta como export da API — ele é o retrato dela.
const publicos = extrairExports(ler('index.js')).filter((nome) => nome !== 'DS_API_MANIFEST');
const internos = extrairExports(ler('internal.js'));

const manifesto = gerarManifesto(publicos, internos);
writeFileSync(DESTINO, `${JSON.stringify(manifesto, null, 2)}\n`, 'utf8');

const totalProps = manifesto.familias.reduce(
  (soma, f) => soma + f.componentes.reduce((s, c) => s + c.props.length, 0),
  0,
);

console.log('api.manifest.json escrito.');
console.log(`  ${manifesto.exports.publicos.length} exports públicos`);
console.log(`  ${manifesto.exports.internos.length} exports internos`);
console.log(`  ${manifesto.familias.length} famílias · ${totalProps} props declaradas`);
