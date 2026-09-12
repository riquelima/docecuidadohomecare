/**
 * apps/site/tools/gerar-favicon.mjs — conjunto de favicons do site institucional.
 * ============================================================================
 * POR QUE ESTE ARQUIVO EXISTE
 * --------------------------
 * O site referenciava como favicon a MESMA `assets/logo-salutis-care-os.png`
 * exibida no cabeçalho: 93x120, não quadrada. O navegador tinha de reduzir uma
 * imagem retangular numa aba de 16px, e o iOS recebia um PNG com alfa — que ele
 * compõe sobre PRETO, apagando o traço azul-marinho da marca.
 *
 * Este script recorta a marca oficial e a rasteriza nos tamanhos que os
 * clientes realmente pedem. O resultado é versionado em `assets/`: o site não
 * depende deste script em runtime nem no build.
 *
 * ── Qual marca ─────────────────────────────────────────────────────────────
 * `apps/web/src/assets/logo-salutis-header.png` (186x240) — a arte oficial e
 * ATUAL do Salutis Care OS: a mesma que a Sidebar do sistema mostra, a mesma
 * que aparece nas 11 capturas de produto publicadas aqui e a mesma de que
 * `assets/logo-salutis-care-os.png` (93x120) é a redução usada no cabeçalho
 * do site. Nenhuma marca nova é desenhada; nada é recolorido ou recomposto.
 *
 * A origem é o arquivo de 186x240 — e não a cópia de 93x120 já em `assets/` —
 * para que o ícone de 180px do iOS venha de uma REDUÇÃO, nunca de um upscale.
 *
 * ── Por que o rasterizador é o Chromium do Playwright ──────────────────────
 * Mesma razão de `preparar-imagens.mjs`: o Playwright já é devDependency da
 * raiz e traz um Chromium capaz de decodificar e encodar PNG por canvas.
 * Nenhum pacote novo foi instalado — `apps/site` continua sem dependências.
 *
 * ── O .ico é montado aqui, à mão ───────────────────────────────────────────
 * O formato é um cabeçalho de 6 bytes + um diretório de 16 bytes por tamanho +
 * os blocos de imagem. Desde o IE11 os blocos podem ser PNG, então o container
 * é só um envelope em volta dos PNGs que o Chromium já produziu.
 *
 * USO
 * ---
 *     node apps/site/tools/gerar-favicon.mjs
 * ============================================================================
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ_SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ_REPO = path.resolve(RAIZ_SITE, '../..');
const ORIGEM = path.join(RAIZ_REPO, 'apps', 'web', 'src', 'assets', 'logo-salutis-header.png');
const DESTINO = path.join(RAIZ_SITE, 'assets');

/**
 * Fundo do ícone do iOS. O apple-touch-icon é composto sobre PRETO quando tem
 * alfa — o traço azul-marinho da marca sumiria. Branco é o mesmo fundo sobre o
 * qual a marca aparece no cabeçalho do site e no chip da Sidebar do sistema.
 */
const FUNDO_IOS = '#ffffff';

/** Tamanhos embutidos no .ico. 16 e 32 cobrem aba e barra de favoritos; 48 é o
 *  que o Windows usa em atalho de área de trabalho e barra de tarefas. */
const TAMANHOS_ICO = [16, 32, 48];

if (!existsSync(ORIGEM)) {
	console.error(`[favicon] ERRO: marca oficial não encontrada: ${ORIGEM}`);
	process.exit(1);
}

let chromium;
try {
	({ chromium } = await import('playwright'));
} catch {
	// O site não declara dependência nenhuma de propósito (README, D-01), e esta
	// tarefa roda sob demanda — não no build. Então o Playwright é pré-requisito
	// do operador, não do pacote.
	console.error('[favicon] ERRO: o Playwright não está disponível.');
	console.error('[favicon] Esta tarefa abre o Chromium para rasterizar, e roda sob demanda —');
	console.error('[favicon] por isso o site não o declara como dependência (ver D-01 no README).');
	console.error('[favicon] Instale sob demanda e rode de novo:');
	console.error('[favicon]     npx --yes playwright install chromium');
	process.exit(1);
}
const navegador = await chromium.launch();
const pagina = await navegador.newPage();
const urlOrigem = `data:image/png;base64,${readFileSync(ORIGEM).toString('base64')}`;

/**
 * Rasteriza a marca num quadrado de `lado` px.
 *
 * @param {number} lado       aresta do PNG de saída
 * @param {number} margem     fração do lado deixada livre em cada borda
 * @param {string|null} fundo cor sólida, ou null para preservar transparência
 */
async function rasterizar(lado, margem, fundo) {
	return pagina.evaluate(
		async ({ url, lado, margem, fundo }) => {
			const img = new Image();
			img.src = url;
			await img.decode();

			// 1. Recorte pela caixa delimitadora do alfa: qualquer margem
			//    transparente embutida no PNG rouba pixels úteis num ícone de
			//    16px. Nenhum pixel visível é descartado — só vazio.
			const medida = document.createElement('canvas');
			medida.width = img.naturalWidth;
			medida.height = img.naturalHeight;
			const mctx = medida.getContext('2d', { willReadFrequently: true });
			mctx.drawImage(img, 0, 0);
			const { data } = mctx.getImageData(0, 0, medida.width, medida.height);
			let x0 = medida.width;
			let y0 = medida.height;
			let x1 = -1;
			let y1 = -1;
			for (let y = 0; y < medida.height; y++) {
				for (let x = 0; x < medida.width; x++) {
					if (data[(y * medida.width + x) * 4 + 3] > 8) {
						if (x < x0) x0 = x;
						if (x > x1) x1 = x;
						if (y < y0) y0 = y;
						if (y > y1) y1 = y;
					}
				}
			}
			if (x1 < 0) throw new Error('marca de origem totalmente transparente');
			const rw = x1 - x0 + 1;
			const rh = y1 - y0 + 1;

			// 2. Redução progressiva pela metade. Um único `drawImage` de 240px
			//    para 16px serrilha o traço fino do "S"; reduzir pela metade
			//    até ficar a menos de 2x do alvo preserva a forma.
			const util = Math.round(lado * (1 - margem * 2));
			const escala = Math.min(util / rw, util / rh);
			const alvoW = Math.max(1, Math.round(rw * escala));
			const alvoH = Math.max(1, Math.round(rh * escala));

			let etapa = document.createElement('canvas');
			etapa.width = rw;
			etapa.height = rh;
			etapa.getContext('2d').drawImage(img, x0, y0, rw, rh, 0, 0, rw, rh);
			while (etapa.width > alvoW * 2 && etapa.height > alvoH * 2) {
				const meio = document.createElement('canvas');
				meio.width = Math.max(alvoW, Math.round(etapa.width / 2));
				meio.height = Math.max(alvoH, Math.round(etapa.height / 2));
				const c = meio.getContext('2d');
				c.imageSmoothingEnabled = true;
				c.imageSmoothingQuality = 'high';
				c.drawImage(etapa, 0, 0, meio.width, meio.height);
				etapa = meio;
			}

			// 3. Composição final, centralizada no quadrado.
			const saida = document.createElement('canvas');
			saida.width = lado;
			saida.height = lado;
			const ctx = saida.getContext('2d');
			if (fundo) {
				ctx.fillStyle = fundo;
				ctx.fillRect(0, 0, lado, lado);
			}
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = 'high';
			ctx.drawImage(etapa, (lado - alvoW) / 2, (lado - alvoH) / 2, alvoW, alvoH);

			// Com fundo sólido a saída volta como pixels crus, para ser gravada
			// como PNG SEM canal alfa (ver `pngOpaco`). Sem fundo, o data URL do
			// próprio canvas já serve — o alfa ali é desejado.
			if (fundo) {
				const px = ctx.getImageData(0, 0, lado, lado).data;
				return { rgba: [...px], recorte: `${rw}x${rh}` };
			}
			const d = saida.toDataURL('image/png');
			return { base64: d.slice(d.indexOf(',') + 1), recorte: `${rw}x${rh}` };
		},
		{ url: urlOrigem, lado, margem, fundo },
	);
}

/**
 * Grava pixels RGBA como PNG de cor verdadeira SEM canal alfa (colorType 2).
 *
 * O canvas só sabe exportar RGBA — mesmo pintado sobre fundo opaco, o arquivo
 * sai com um canal alfa inteiro de 0xFF. Para o apple-touch-icon isso importa:
 * um PNG com alfa sinaliza ao iOS que há transparência a compor, e o que ele
 * compõe por baixo é PRETO. Descartar o canal deixa o arquivo inequivocamente
 * opaco (e ~25% menor). Os pixels visíveis não mudam: o alfa descartado é
 * uniformemente opaco.
 */
function pngOpaco(rgba, lado) {
	const crcTabela = new Int32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		crcTabela[n] = c;
	}
	const crc = (buf) => {
		let c = -1;
		for (const b of buf) c = crcTabela[(c ^ b) & 0xff] ^ (c >>> 8);
		return (c ^ -1) >>> 0;
	};
	const bloco = (tipo, dados) => {
		const t = Buffer.from(tipo, 'ascii');
		const tamanho = Buffer.alloc(4);
		tamanho.writeUInt32BE(dados.length);
		const soma = Buffer.alloc(4);
		soma.writeUInt32BE(crc(Buffer.concat([t, dados])));
		return Buffer.concat([tamanho, t, dados, soma]);
	};

	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(lado, 0);
	ihdr.writeUInt32BE(lado, 4);
	ihdr.writeUInt8(8, 8); // 8 bits por canal
	ihdr.writeUInt8(2, 9); // colorType 2 = RGB, sem alfa
	// compressão/filtro/entrelaçamento: os únicos valores válidos são 0.

	// Uma linha = byte de filtro (0 = nenhum) + RGB de cada pixel.
	const linhas = Buffer.alloc(lado * (1 + lado * 3));
	for (let y = 0; y < lado; y++) {
		let destino = y * (1 + lado * 3) + 1;
		for (let x = 0; x < lado; x++) {
			const origem = (y * lado + x) * 4;
			linhas[destino++] = rgba[origem];
			linhas[destino++] = rgba[origem + 1];
			linhas[destino++] = rgba[origem + 2];
		}
	}

	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		bloco('IHDR', ihdr),
		bloco('IDAT', deflateSync(linhas, { level: 9 })),
		bloco('IEND', Buffer.alloc(0)),
	]);
}

/** Empacota PNGs quadrados num container .ico (ICONDIR + ICONDIRENTRY[] + dados). */
function montarIco(entradas) {
	const cabecalho = Buffer.alloc(6);
	cabecalho.writeUInt16LE(0, 0); // reservado
	cabecalho.writeUInt16LE(1, 2); // 1 = ícone
	cabecalho.writeUInt16LE(entradas.length, 4);

	let deslocamento = 6 + entradas.length * 16;
	const diretorio = [];
	for (const { lado, png } of entradas) {
		const e = Buffer.alloc(16);
		e.writeUInt8(lado >= 256 ? 0 : lado, 0); // largura (0 significa 256)
		e.writeUInt8(lado >= 256 ? 0 : lado, 1); // altura
		e.writeUInt8(0, 2); // paleta: nenhuma
		e.writeUInt8(0, 3); // reservado
		e.writeUInt16LE(1, 4); // planos
		e.writeUInt16LE(32, 6); // bits por pixel
		e.writeUInt32LE(png.length, 8);
		e.writeUInt32LE(deslocamento, 12);
		diretorio.push(e);
		deslocamento += png.length;
	}
	return Buffer.concat([cabecalho, ...diretorio, ...entradas.map((x) => x.png)]);
}

try {
	const png = {};
	// Margem zero nos tamanhos pequenos: a aba do navegador já reserva o ar em
	// volta, e cada pixel gasto com borda é traço que some aos 16px. O ícone do
	// iOS, ao contrário, é um azulejo — precisa de respiro dentro do quadrado.
	for (const lado of [...TAMANHOS_ICO, 180]) {
		const ehIos = lado === 180;
		const { base64, rgba, recorte } = await rasterizar(
			lado,
			ehIos ? 0.14 : 0,
			ehIos ? FUNDO_IOS : null,
		);
		png[lado] = rgba ? pngOpaco(rgba, lado) : Buffer.from(base64, 'base64');
		if (lado === 16) console.log(`[favicon] origem 186x240 → recorte útil ${recorte}`);
	}

	const arquivos = [
		['favicon-16x16.png', png[16]],
		['favicon-32x32.png', png[32]],
		['apple-touch-icon.png', png[180]],
		['favicon.ico', montarIco(TAMANHOS_ICO.map((lado) => ({ lado, png: png[lado] })))],
	];

	for (const [nome, dados] of arquivos) {
		writeFileSync(path.join(DESTINO, nome), dados);
		console.log(`[favicon] ${nome.padEnd(22)} ${(dados.length / 1024).toFixed(1)} KB`);
	}
} finally {
	await navegador.close();
}
