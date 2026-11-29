import path from 'node:path';
import react from '@vitejs/plugin-react';
import { createLogger, defineConfig, loadEnv } from 'vite';

import { existsSync, readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'));
const allDeps = Object.keys(pkg.dependencies || {});

// O desafio de segurança do login tem um provedor "dummy" que aprova sempre —
// necessário em desenvolvimento, desastroso em produção. Nada no código impede
// que um build de produção saia com ele ligado, então a barreira fica aqui: com
// `SALUTIS_AMBIENTE=producao`, o build FALHA se o Turnstile real não estiver
// configurado, em vez de gerar um artefato que aceita qualquer um.
//
// Só a site key (pública) é lida aqui. A secret nunca entra no bundle — ela é
// usada apenas pelo backend, no hook `captcha-validate.pb.js`.
function exigirCaptchaRealEmProducao() {
	if (process.env.SALUTIS_AMBIENTE !== 'producao') return;

	const env = { ...loadEnv('production', process.cwd(), ['VITE_', 'TURNSTILE_SITE_KEY', 'CAPTCHA_PROVIDER']), ...process.env };
	const provedor = env.CAPTCHA_PROVIDER || 'turnstile';
	const siteKey = (env.TURNSTILE_SITE_KEY || env.VITE_TURNSTILE_SITE_KEY || '').trim();
	const problemas = [];
	if (provedor !== 'turnstile') problemas.push(`CAPTCHA_PROVIDER="${provedor}" (esperado "turnstile")`);
	if (!siteKey) problemas.push('TURNSTILE_SITE_KEY (ou VITE_TURNSTILE_SITE_KEY) vazia');

	if (problemas.length) {
		throw new Error(
			'Build de produção bloqueado: o desafio de segurança não está configurado com o Cloudflare Turnstile real.'
			+ `\n  Problemas: ${problemas.join('; ')}.`
			+ '\n  Ver apps/web/.env.example.',
		);
	}
}
exigirCaptchaRealEmProducao();

const isTestEnvironment = process.env.VITE_APP_ENV === 'test';

// O runtime local de teste não carrega CAPTCHA, fontes ou qualquer recurso
// remoto. Fora do modo test, o HTML/CSS permanece byte-a-byte equivalente.
const testEnvironmentIsolationPlugin = {
	name: 'salutis:test-environment-isolation',
	enforce: 'pre',
	transformIndexHtml(html) {
		if (!isTestEnvironment) return html;
		return html.replace(/\s*<script src="https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js\?render=explicit" async defer><\/script>/u, '');
	},
	transform(code, id) {
		if (!isTestEnvironment || !id.replaceAll('\\', '/').endsWith('/src/index.css')) return null;
		return code.replace(/@import url\('https:\/\/fonts\.googleapis\.com\/[^']+'\);/u, '');
	},
};



// Serve a homepage institucional (`public/home.html`) exatamente em `/` tanto
// em desenvolvimento (`vite`) quanto em `vite preview`, espelhando o rewrite
// de produção em `vercel.json`. Todas as demais rotas (`/login`, `/dashboard`,
// `/leads`, `/pacientes`, etc.) continuam caindo no SPA React (`index.html`).
const salutisHomepagePlugin = {
	name: 'salutis:homepage-root',
	configureServer(server) {
		const homePath = path.resolve(__dirname, 'public/home.html');
		server.middlewares.use((req, res, next) => {
			const method = req.method || 'GET';
			if (method !== 'GET' && method !== 'HEAD') return next();
			const pathname = (req.url || '').split('?')[0];
			if (pathname !== '/' || !existsSync(homePath)) return next();
			res.statusCode = 200;
			res.setHeader('Content-Type', 'text/html; charset=utf-8');
			if (method === 'HEAD') {
				res.end();
				return;
			}
			res.end(readFileSync(homePath, 'utf-8'));
		});
	},
	configurePreviewServer(server) {
		const outDir = path.resolve(__dirname, '../../dist/apps/web');
		const appPath = path.join(outDir, 'app.html');
		server.middlewares.use((req, res, next) => {
			const method = req.method || 'GET';
			if (method !== 'GET' && method !== 'HEAD') return next();
			const pathname = (req.url || '').split('?')[0];
			if (pathname === '/' || pathname === '/index.html') return next();
			const staticCandidate = path.join(outDir, pathname.replace(/^\/+/, ''));
			if (existsSync(staticCandidate) || !existsSync(appPath)) return next();
			res.statusCode = 200;
			res.setHeader('Content-Type', 'text/html; charset=utf-8');
			if (method === 'HEAD') {
				res.end();
				return;
			}
			res.end(readFileSync(appPath, 'utf-8'));
		});
	},
};

const logger = createLogger()
const loggerError = logger.error

logger.error = (msg, options) => {
	if (options?.error?.toString().includes('CssSyntaxError: [postcss]')) {
		return;
	}

	loggerError(msg, options);
}

// Pacotes que não têm entry point raiz ("." specifier) e não podem ser
// pré-bundlados pelo Vite — devem ficar em exclude.
const OPTIMIZE_EXCLUDE = ['@tiptap/pm'];

export default defineConfig({
	envPrefix: ['VITE_', 'TURNSTILE_SITE_KEY', 'CAPTCHA_PROVIDER'],
	optimizeDeps: {
		include: allDeps.filter(dep => !OPTIMIZE_EXCLUDE.includes(dep)),
		exclude: OPTIMIZE_EXCLUDE,
	},
	customLogger: logger,
	plugins: [
		salutisHomepagePlugin,
		testEnvironmentIsolationPlugin,
		react(),
	],
	server: {
		port: 3001,
		cors: true,
		headers: {
			'Cross-Origin-Embedder-Policy': 'credentialless',
		},
		fs: {
			strict: true,
			allow: [
				path.resolve(__dirname),
				path.join(path.resolve(__dirname, '../..'), 'node_modules'),
			],
		},
	},
	resolve: {
		extensions: ['.jsx', '.js', '.tsx', '.ts', '.json',],
		alias: {
			'@': path.resolve(__dirname, './src'),
		},
	},
	build: {
		rollupOptions: {
			output: {
				// SPRINT-PERF-001 (02/08/2026) + SPRINT-PERF-002 (02/08/2026):
				// histórico da estratégia de `manualChunks` — ver por que ela foi
				// REESCRITA (não só ajustada) na Sprint 2.
				//
				// Sprint 1 criou 8 grupos (`vendor-react`, `vendor-radix`,
				// `vendor-editor`, `vendor-charts`, `vendor-motion`, `vendor-pdf`,
				// `vendor-office`, e um `vendor` genérico pra tudo que sobrasse).
				// O build real (rodado pelo usuário após a Sprint 1) reportou um
				// "circular chunk": vendor → vendor-react → vendor. Causa raiz:
				// várias bibliotecas pequenas que dependem de React internamente
				// (`react-hook-form`, `react-day-picker`, `embla-carousel-react`,
				// `cmdk`, `vaul`, `sonner`, `lucide-react` etc.) caíam no balde
				// genérico `vendor` só por não bater em nenhum `if` anterior — e
				// como TODAS elas importam de `react`/`react-dom` (que vivia em
				// `vendor-react`), o Rollup via `vendor` importando de
				// `vendor-react` E `vendor-react` (via `react-dom`→`scheduler`
				// etc.) acabava com uma aresta de volta pro pacote genérico em
				// algum caminho transitivo — os dois chunks passavam a depender
				// um do outro.
				//
				// FIX (Sprint 2): eliminar o balde genérico "pega tudo que
				// depende de React" como categoria própria — qualquer pacote que
				// só existe para ser consumido por componentes React (formulários,
				// date picker, carrossel, paineis redimensionáveis, toasts,
				// ícones, o Command Palette do cmdk, o Drawer do vaul) entra no
				// MESMO chunk que o próprio React (`vendor-core`) ou no mesmo
				// chunk que o Radix (`vendor-radix`, pra cmdk/vaul, que usam
				// padrões/primitivas no estilo Radix). Resultado: a dependência só
				// tem UM sentido possível — tudo aponta pra `vendor-core`, nada
				// aponta de volta — o que torna um ciclo estruturalmente
				// impossível, não apenas "improvável". `vendor-utils` e
				// `vendor-network` (Etapa 4 do pedido) só entram pacotes SEM
				// nenhuma dependência de React (date-fns, zod, clsx,
				// class-variance-authority, tailwind-merge, pocketbase) — outra
				// camada estritamente "folha", sem aresta de volta possível.
				//
				// `vendor-office` (Sprint 1) virou `vendor-excel` + `vendor-word`
				// (Etapa 5 do pedido): xlsx (Excel) e docx+jszip (Word) atendem
				// telas diferentes — juntá-los fazia quem só precisa de um baixar
				// os dois. `vendor-pdf` continua unido (jspdf+html2canvas: toda
				// exportação em PDF do projeto usa os dois juntos — html2canvas
				// rasteriza o DOM, jspdf monta o PDF a partir do resultado).
				//
				// Cada `id.includes(...)` só tem efeito se aquele pacote realmente
				// estiver no grafo de dependências final — nenhum chunk vazio é
				// forçado a existir.
				manualChunks(id) {
					if (!id.includes('node_modules')) return undefined;

					// Camada-base: React em si + dependências internas dele +
					// qualquer biblioteca pequena que só é consumida DENTRO de
					// componentes React e não tem nenhuma outra biblioteca do
					// projeto dependendo DELA (evita aresta de volta).
					if (
						// ANCORADO em `/node_modules/`: sem isso, `/react/` casa
						// tambem com `node_modules/@tiptap/react/` e `/react-dom/`
						// com `node_modules/@floating-ui/react-dom/`. Pacotes de
						// OUTRAS camadas eram absorvidos por esta, e a camada-base
						// passava a importar delas — exatamente a "aresta de volta"
						// que esta divisao existe para evitar.
						//
						// Consequencia real (bundle de producao nao inicializava):
						// `@tiptap/react` caia aqui, criando vendor-core ->
						// vendor-editor. Com vendor-editor -> vendor (rope-sequence)
						// e vendor -> vendor-core, fechava-se um ciclo. Entrando
						// pelo `vendor`, o `vendor-editor` era avaliado enquanto o
						// `vendor` ainda estava em avaliacao, e
						// `prosemirror-history` lia `RopeSequence` indefinido no
						// topo do modulo: "Cannot read properties of undefined
						// (reading 'empty')", com #root vazio.
						id.includes('/node_modules/react/') ||
						id.includes('/node_modules/react-dom/') ||
						id.includes('/react-router') ||
						id.includes('/react-helmet-async/') ||
						id.includes('/scheduler/') ||
						id.includes('/react-is/') ||
						id.includes('/prop-types/') ||
						id.includes('/use-sync-external-store/') ||
						id.includes('/react-hook-form/') ||
						id.includes('/@hookform/') ||
						id.includes('/react-day-picker/') ||
						id.includes('/react-resizable-panels/') ||
						id.includes('/embla-carousel') ||
						id.includes('/input-otp/') ||
						id.includes('/sonner/') ||
						id.includes('/lucide-react/') ||
						// As três folhas CommonJS que `react-helmet-async` importa.
						// Ficam DENTRO desta camada de propósito: elas não têm
						// dependência nenhuma, mas por serem CommonJS o Rollup lhes
						// injeta o helper de interoperabilidade — que mora aqui,
						// junto do resto do CJS (react, react-dom, scheduler,
						// prop-types, react-is). Colocá-las em qualquer OUTRO chunk
						// cria a aresta de volta `<chunk> -> vendor-core` e, com a
						// ida `vendor-core -> <chunk>`, um ciclo entre chunks.
						// Verificado experimentalmente: no chunk de fallback e em
						// `vendor-utils` o ciclo aparece; aqui, não.
						//
						// `/node_modules/invariant/` é ancorado de propósito:
						// `tiny-invariant` é outro pacote e não entra aqui.
						id.includes('/node_modules/invariant/') ||
						id.includes('/node_modules/react-fast-compare/') ||
						id.includes('/node_modules/shallowequal/')
					) {
						return 'vendor-core';
					}
					// Radix + as duas bibliotecas de UI construídas no mesmo
					// estilo/primitivas do Radix (cmdk = Command Palette, vaul =
					// Drawer) — mantidas juntas de propósito: se alguma delas
					// importar um pacote `@radix-ui/*` por baixo dos panos, a
					// aresta fica DENTRO do mesmo chunk, não entre chunks.
					if (id.includes('@radix-ui') || id.includes('/cmdk/') || id.includes('/vaul/')) {
						return 'vendor-radix';
					}
					if (id.includes('@tiptap') || id.includes('prosemirror')) {
						return 'vendor-editor';
					}
					if (id.includes('/recharts/') || id.includes('/d3-')) {
						return 'vendor-charts';
					}
					if (id.includes('/framer-motion/')) {
						return 'vendor-motion';
					}
					if (id.includes('/jspdf/') || id.includes('/html2canvas/')) {
						return 'vendor-pdf';
					}
					// Office — dividido em dois (Sprint 2): Excel e Word atendem
					// telas diferentes, não faz sentido baixar os dois juntos.
					if (id.includes('/xlsx/')) {
						return 'vendor-excel';
					}
					if (id.includes('/docx/') || id.includes('/jszip/')) {
						return 'vendor-word';
					}
					// Camada de rede — só o cliente PocketBase, sem nenhuma
					// dependência de React.
					if (id.includes('/pocketbase/')) {
						return 'vendor-network';
					}
					// Utilitários puros — zero dependência de React; qualquer
					// chunk acima pode importar DESTE (aresta permitida), mas
					// nada aqui importa de volta pra um chunk com React.
					if (
						id.includes('/date-fns/') ||
						id.includes('/zod/') ||
						id.includes('/clsx/') ||
						id.includes('/class-variance-authority/') ||
						id.includes('/tailwind-merge/')
					) {
						return 'vendor-utils';
					}
					// Fallback — não deve mais receber nada de peso relevante
					// depois da reclassificação acima; mantido só por segurança
					// (nunca deixar um pacote sem chunk definido).
					return 'vendor';
				},
			},
		}
	}
});
