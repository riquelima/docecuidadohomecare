/**
 * apps/site/tools/build.mjs — build do site institucional.
 * ============================================================================
 * O site é estático e não precisa de transpilação, bundling ou pré-processador
 * (ver `apps/site/README.md`, decisão D-01). O "build" é, portanto, uma
 * publicação: copiar os arquivos publicáveis para `dist/apps/site/`.
 *
 * REGRA DO ARTEFATO — mesma disciplina de `apps/web/tools/build.mjs`:
 * exit code nunca é aceito como prova de build. Ao final, este script verifica
 * NO DISCO que a saída existe, que `index.html` não está vazio, que todos os
 * ativos referenciados pelo HTML foram copiados, e que tudo foi escrito NESTA
 * execução. Qualquer falha encerra com exit 1 e mensagem explícita.
 *
 *     node apps/site/tools/build.mjs
 * ==========================================================================*/

import {
	cpSync,
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ_SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR_REL = process.env.SITE_OUT_DIR || '../../dist/apps/site';
const OUT_DIR = path.resolve(RAIZ_SITE, OUT_DIR_REL);

/** O que é publicado. Tudo o que não está aqui (tools/, tests/, README) fica fora. */
const PUBLICAVEL = ['index.html', 'assets', 'robots.txt', 'sitemap.xml'];

const log = (msg) => console.log(`[build:site] ${msg}`);
const abortar = (msg) => {
	console.error(`[build:site] ERRO: ${msg}`);
	process.exit(1);
};

// ─── Etapa 1: limpar a saída anterior ───────────────────────────────────────
if (existsSync(OUT_DIR)) {
	rmSync(OUT_DIR, { recursive: true, force: true });
	log(`saída anterior removida: ${OUT_DIR}`);
}
mkdirSync(OUT_DIR, { recursive: true });

// ─── Etapa 2: copiar ────────────────────────────────────────────────────────
for (const item of PUBLICAVEL) {
	const origem = path.join(RAIZ_SITE, item);
	if (!existsSync(origem)) abortar(`arquivo publicável ausente na origem: ${item}`);
	cpSync(origem, path.join(OUT_DIR, item), { recursive: true });
	log(`copiado: ${item}`);
}

// ─── Etapa 3: verificar o artefato no disco ─────────────────────────────────
const indexPublicado = path.join(OUT_DIR, 'index.html');
if (!existsSync(indexPublicado)) abortar('index.html não existe na saída');

if (statSync(indexPublicado).size === 0) abortar('index.html publicado está vazio');

const html = readFileSync(indexPublicado, 'utf8');

// Prova de que a saída é DESTA execução: o diretório inteiro foi apagado na
// Etapa 1, então o arquivo só pode ter sido escrito agora — e seu conteúdo tem
// de bater byte a byte com a origem. (mtime não serve como prova aqui: `cpSync`
// pode propagar o timestamp do arquivo de origem.)
if (html !== readFileSync(path.join(RAIZ_SITE, 'index.html'), 'utf8')) {
	abortar('index.html publicado difere da origem (cópia incompleta ou corrompida)');
}

// Todo href/src relativo do HTML tem de existir na saída. Isso pega o modo de
// falha mais provável deste site: renomear/mover um ativo e esquecer o HTML.
const referencias = new Set();
for (const m of html.matchAll(/(?:href|src)="(?!https?:|mailto:|#|\/\/)([^"]+)"/g)) {
	referencias.add(m[1].split(/[?#]/)[0]);
}

const faltando = [...referencias].filter((ref) => !existsSync(path.join(OUT_DIR, ref)));
if (faltando.length > 0) {
	abortar(`ativos referenciados pelo HTML e ausentes na saída:\n  - ${faltando.join('\n  - ')}`);
}
log(`${referencias.size} ativo(s) referenciado(s) pelo HTML verificado(s) na saída`);

const medirPasta = (dir) =>
	readdirSync(dir, { withFileTypes: true }).reduce((total, entrada) => {
		const alvo = path.join(dir, entrada.name);
		return total + (entrada.isDirectory() ? medirPasta(alvo) : statSync(alvo).size);
	}, 0);

const totalKb = (medirPasta(OUT_DIR) / 1024).toFixed(0);
log(`OK — ${totalKb} KB em ${OUT_DIR}`);
