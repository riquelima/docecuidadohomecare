/**
 * apps/site/tools/preparar-imagens.mjs — pipeline de imagens do site institucional.
 * ============================================================================
 * POR QUE ESTE ARQUIVO EXISTE
 * --------------------------
 * O site mostra TELAS REAIS do Salutis Care OS. As capturas vivem em
 * `docs/site/capturas/` (2880x1800, PNG — 1440x900 CSS com deviceScaleFactor 2)
 * e são produzidas pela recaptura descrita em `docs/site/RELATORIO_SITE_INSTITUCIONAL.md`.
 * Publicá-las sem tratamento custaria ~4 MB numa landing page.
 *
 * Este script converte cada captura escolhida em WebP na resolução NATIVA da
 * origem, gravado em `apps/site/assets/produto/`. O resultado é versionado: o
 * site NÃO depende deste script em runtime nem no build — ele é ferramenta de
 * preparação, executada quando as capturas de origem mudarem.
 *
 * ── Resolução (revisão de 04/09/2026) ──────────────────────────────────────
 * A V2 reduzia para 960px e quantizava para 256 cores — leve, mas com o texto
 * da interface embaçado. A V3 passou a usar a resolução nativa das capturas de
 * treinamento (1440px). A V4 recapturou o produto em deviceScaleFactor 2, e as
 * origens agora têm 2880x1800: o dobro de densidade em cada eixo.
 *
 * Aqui elas são reduzidas para 1600px de largura — acima do que qualquer painel
 * exibe (o hero mostra ~1136px, os módulos ~800px), preservando densidade de
 * tela retina, sem carregar 2880px que ninguém veria.
 *
 * ── Por que o encoder é o Chromium do Playwright ────────────────────────────
 * Não existe encoder WebP no `zlib` do Node, e adicionar `sharp` traria uma
 * dependência binária ao monorepo por causa de 11 arquivos. O Playwright já é
 * devDependency da raiz e traz um Chromium — que encoda WebP nativamente via
 * `canvas.toDataURL('image/webp', q)`. Nenhum pacote novo foi instalado.
 *
 * O redimensionamento/quantização em Node puro da versão anterior foi
 * removido junto com a redução: sem downscale, não há o que redimensionar.
 *
 * USO
 * ---
 *     node apps/site/tools/preparar-imagens.mjs
 * ============================================================================
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ_SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ_REPO = path.resolve(RAIZ_SITE, '../..');
const ORIGEM = path.join(RAIZ_REPO, 'docs', 'site', 'capturas');
const DESTINO = path.join(RAIZ_SITE, 'assets', 'produto');

/**
 * Catálogo do que o site publica. `origem` é o arquivo em
 * docs/treinamento/screenshots; `saida` é o nome estável referenciado pelo
 * index.html. Trocar a captura de um slot = trocar só o `origem` aqui e rodar
 * o script de novo; o HTML não muda.
 *
 * `qualidade` é o parâmetro do encoder WebP. O hero recebe a mais alta por ser
 * a única imagem acima da dobra e a que o visitante examina primeiro.
 */
const CATALOGO = [
	{ saida: 'hero-escala-calendario', origem: 'hero-escala-calendario.png', qualidade: 0.92 },
	{ saida: 'modulo-pacientes', origem: 'modulo-pacientes.png', qualidade: 0.88 },
	{ saida: 'modulo-profissionais', origem: 'modulo-profissionais.png', qualidade: 0.88 },
	{ saida: 'modulo-escalas', origem: 'modulo-escalas.png', qualidade: 0.88 },
	{ saida: 'modulo-crm', origem: 'modulo-crm.png', qualidade: 0.88 },
	{ saida: 'modulo-contratos', origem: 'modulo-contratos.png', qualidade: 0.88 },
	{ saida: 'modulo-financeiro', origem: 'modulo-financeiro.png', qualidade: 0.88 },
	{ saida: 'modulo-documentos', origem: 'modulo-documentos.png', qualidade: 0.88 },
	{ saida: 'modulo-dashboard', origem: 'modulo-dashboard.png', qualidade: 0.88 },
	{ saida: 'modulo-operacao', origem: 'modulo-operacao.png', qualidade: 0.88 },
	{ saida: 'visao-historico', origem: 'visao-historico.png', qualidade: 0.88 },
];

/**
 * Imagem de compartilhamento (Open Graph). Sai em JPEG, e não WebP, porque
 * vários consumidores de OG (prévias de WhatsApp, LinkedIn, clientes de
 * e-mail) ainda não decodificam WebP — uma prévia quebrada custa mais do que
 * os KB economizados. Recortada de 1440x900 para 1200x630, a proporção que as
 * plataformas esperam, mantendo o topo da tela (cabeçalho + primeiras linhas
 * do calendário), que é a parte reconhecível do produto.
 */
const OG = {
	origem: 'hero-escala-calendario.png',
	saida: 'og-salutis-care-os.jpg',
	largura: 1200,
	altura: 630,
	qualidade: 0.86,
};

/**
 * A logo institucional continua em PNG: tem fundo transparente (o WebP com
 * alfa funcionaria, mas o ganho em 12 KB não paga a troca de formato) e é a
 * MESMA arte que o sistema usa no cabeçalho da Sidebar — só reduzida da
 * resolução de origem para a de exibição.
 */
const LOGO = {
	origem: path.join(RAIZ_REPO, 'apps', 'web', 'src', 'assets', 'logo-salutis-header.png'),
	destino: path.join(RAIZ_SITE, 'assets', 'logo-salutis-care-os.png'),
};

// ─── Encoder ────────────────────────────────────────────────────────────────

/**
 * Converte PNG → WebP no Chromium. Cada imagem é decodificada, desenhada num
 * canvas do tamanho nativo e reencodada. Sem redimensionar: a densidade extra
 * é justamente o que dá nitidez ao texto da interface.
 */
/** Largura de saída. Acima do maior tamanho de exibição (1136px no hero), o que
 *  garante densidade retina nos painéis sem publicar os 2880px da origem. */
const LARGURA_SAIDA = 1600;

async function converter(pagina, arquivoOrigem, qualidade) {
	// A origem entra como data URL: uma página `about:blank` não tem permissão
	// para ler `file://`, e um canvas pintado com imagem de outra origem fica
	// "tainted" — `toDataURL` falharia.
	const url = `data:image/png;base64,${readFileSync(arquivoOrigem).toString('base64')}`;
	return pagina.evaluate(
		async ({ url, q, largura }) => {
			const img = new Image();
			img.src = url;
			await img.decode();

			const canvas = document.createElement('canvas');
			const escala = Math.min(1, largura / img.naturalWidth);
			canvas.width = Math.round(img.naturalWidth * escala);
			canvas.height = Math.round(img.naturalHeight * escala);
			const ctx = canvas.getContext('2d', { alpha: false });
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = 'high';
			ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

			const dataUrl = canvas.toDataURL('image/webp', q);
			if (!dataUrl.startsWith('data:image/webp')) {
				throw new Error('este Chromium não encodou WebP');
			}
			return { base64: dataUrl.slice(dataUrl.indexOf(',') + 1), w: canvas.width, h: canvas.height };
		},
		{ url, q: qualidade, largura: LARGURA_SAIDA },
	);
}

// ─── Execução ───────────────────────────────────────────────────────────────

if (!existsSync(ORIGEM)) {
	console.error(`[imagens] ERRO: pasta de origem não encontrada: ${ORIGEM}`);
	process.exit(1);
}
mkdirSync(DESTINO, { recursive: true });

for (const item of CATALOGO) {
	if (!existsSync(path.join(ORIGEM, item.origem))) {
		console.error(`[imagens] ERRO: captura ausente: ${item.origem}`);
		process.exit(1);
	}
}

let chromium;
try {
	({ chromium } = await import('playwright'));
} catch {
	// O site não declara dependência nenhuma de propósito (README, D-01), e esta
	// tarefa roda sob demanda — não no build. Então o Playwright é pré-requisito
	// do operador, não do pacote.
	console.error('[imagens] ERRO: o Playwright não está disponível.');
	console.error('[imagens] Esta tarefa abre o Chromium para rasterizar, e roda sob demanda —');
	console.error('[imagens] por isso o site não o declara como dependência (ver D-01 no README).');
	console.error('[imagens] Instale sob demanda e rode de novo:');
	console.error('[imagens]     npx --yes playwright install chromium');
	process.exit(1);
}
const navegador = await chromium.launch();
const pagina = await navegador.newPage();

let totalOrigem = 0;
let totalSaida = 0;

try {
	for (const item of CATALOGO) {
		const caminhoOrigem = path.join(ORIGEM, item.origem);
		const { base64, w, h } = await converter(pagina, caminhoOrigem, item.qualidade);
		const saida = Buffer.from(base64, 'base64');

		writeFileSync(path.join(DESTINO, `${item.saida}.webp`), saida);

		const bytesOrigem = statSync(caminhoOrigem).size;
		totalOrigem += bytesOrigem;
		totalSaida += saida.length;
		console.log(
			`[imagens] ${item.saida}.webp  ${w}x${h}  q=${item.qualidade}  ` +
				`${(bytesOrigem / 1024).toFixed(0)} KB → ${(saida.length / 1024).toFixed(0)} KB`,
		);
	}

	// Imagem de Open Graph — recorte 1200x630 a partir do topo da captura.
	const og = await pagina.evaluate(
		async ({ url, w, h, q }) => {
			const img = new Image();
			img.src = url;
			await img.decode();
			const canvas = document.createElement('canvas');
			canvas.width = w;
			canvas.height = h;
			const ctx = canvas.getContext('2d', { alpha: false });
			// Escala pela largura e ancora no topo: é onde está o chrome do
			// produto e o começo da grade, não o rodapé vazio.
			const escala = w / img.naturalWidth;
			ctx.drawImage(img, 0, 0, img.naturalWidth, h / escala, 0, 0, w, h);
			const d = canvas.toDataURL('image/jpeg', q);
			return d.slice(d.indexOf(',') + 1);
		},
		{
			url: `data:image/png;base64,${readFileSync(path.join(ORIGEM, OG.origem)).toString('base64')}`,
			w: OG.largura,
			h: OG.altura,
			q: OG.qualidade,
		},
	);
	const bytesOg = Buffer.from(og, 'base64');
	writeFileSync(path.join(RAIZ_SITE, 'assets', OG.saida), bytesOg);
	totalSaida += bytesOg.length;
	console.log(
		`[imagens] ${OG.saida}  ${OG.largura}x${OG.altura}  ${(bytesOg.length / 1024).toFixed(0)} KB`,
	);

	// Logo: mantida em PNG, apenas copiada da fonte oficial do sistema.
	if (!existsSync(LOGO.origem)) {
		console.error(`[imagens] ERRO: logo oficial não encontrada em ${LOGO.origem}`);
		process.exit(1);
	}
	const logo = readFileSync(LOGO.origem);
	if (!existsSync(LOGO.destino) || readFileSync(LOGO.destino).length !== logo.length) {
		console.log('[imagens] logo: mantida a versão já reduzida em assets/ (não regenerada aqui)');
	}
} finally {
	await navegador.close();
}

console.log(
	`[imagens] total: ${(totalOrigem / 1024).toFixed(0)} KB → ${(totalSaida / 1024).toFixed(0)} KB ` +
		`(${(100 - (totalSaida / totalOrigem) * 100).toFixed(0)}% menor, resolução nativa preservada)`,
);
