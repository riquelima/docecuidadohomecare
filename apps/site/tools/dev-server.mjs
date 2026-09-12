/**
 * apps/site/tools/dev-server.mjs — servidor estático de desenvolvimento.
 * ============================================================================
 * O site institucional é HTML/CSS/JS estático, sem build e sem dependências
 * (ver `apps/site/README.md`, decisão D-01). Para pré-visualizar basta servir
 * a pasta — e servir uma pasta não justifica adicionar um pacote ao monorepo.
 *
 * Este servidor usa só `node:http` e `node:fs`. Ele existe apenas para
 * desenvolvimento e QA local: em produção, os arquivos de `dist/apps/site/`
 * são publicados como estáticos por qualquer host/CDN.
 *
 *     node apps/site/tools/dev-server.mjs [--port 4180] [--dir <caminho>]
 * ==========================================================================*/

import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ_SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const argumento = (nome, padrao) => {
	const i = process.argv.indexOf(`--${nome}`);
	return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : padrao;
};

const PORTA = Number(argumento('port', process.env.PORT || 4180));
const RAIZ = path.resolve(argumento('dir', RAIZ_SITE));

const TIPOS = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.svg': 'image/svg+xml',
	'.ico': 'image/x-icon',
	'.webmanifest': 'application/manifest+json',
	'.txt': 'text/plain; charset=utf-8',
	'.xml': 'application/xml; charset=utf-8',
	'.woff2': 'font/woff2',
};

const servidor = createServer((req, res) => {
	let caminhoUrl;
	try {
		caminhoUrl = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
	} catch {
		res.writeHead(400).end('Requisição inválida');
		return;
	}

	if (caminhoUrl.endsWith('/')) caminhoUrl += 'index.html';

	// Normaliza e confina dentro da raiz — nenhum `..` escapa da pasta servida.
	const alvo = path.join(RAIZ, path.normalize(caminhoUrl).replace(/^(\.\.[/\\])+/, ''));
	if (!alvo.startsWith(RAIZ)) {
		res.writeHead(403).end('Acesso negado');
		return;
	}

	if (!existsSync(alvo) || !statSync(alvo).isFile()) {
		res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 — não encontrado');
		return;
	}

	res.writeHead(200, {
		'Content-Type': TIPOS[path.extname(alvo).toLowerCase()] || 'application/octet-stream',
		'Cache-Control': 'no-store',
	});
	createReadStream(alvo).pipe(res);
});

servidor.listen(PORTA, () => {
	console.log(`[site] servindo ${RAIZ}`);
	console.log(`[site] http://localhost:${PORTA}/`);
});
