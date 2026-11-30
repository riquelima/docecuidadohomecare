/**
 * rodar.mjs — sobe o front para o E2E, roda a suite e derruba tudo.
 *
 *   E2E_EMAIL=... E2E_SENHA=... npm run test:e2e
 *
 * Por que o runner existe: o Cloudflare Turnstile recusa navegador
 * automatizado, entao o front precisa rodar com CAPTCHER_PROVIDER=dummy.
 * Como o Launcher aplica o `.env` do servico POR CIMA do ambiente do
 * processo, trocar o `.env` do developer e o unico jeito de o Launcher
 * servir com dummy. Este runner nao mexe no `.env`: ele sobe o proprio
 * Vite numa porta propria, com a variavel no ambiente.
 *
 * `CAPTCHA_PROVIDER` no ambiente vence o arquivo `.env` do Vite, porque
 * o loadEnv do Vite le o process.env depois do arquivo.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFileSync } from 'node:fs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB = path.join(RAIZ, 'apps', 'web');
const PORTA = Number(process.env.E2E_PORTA ?? 3011);
const BASE = `http://127.0.0.1:${PORTA}`;

const semCredenciais = !process.env.E2E_EMAIL || !process.env.E2E_SENHA;
if (semCredenciais) {
  console.log('Defina E2E_EMAIL e E2E_SENHA no ambiente para rodar o E2E.');
  process.exit(1);
}

const esperarServidor = async (prazoMs) => {
  const fim = Date.now() + prazoMs;
  while (Date.now() < fim) {
    try {
      const r = await fetch(`${BASE}/login`, { signal: AbortSignal.timeout(4000) });
      if (r.ok) return true;
    } catch {
      // ainda subindo
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
};

console.log(`subindo o front em ${BASE} com CAPTCHA_PROVIDER=dummy...`);
const vite = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vite', '--host', '127.0.0.1', '--port', String(PORTA), '--strictPort'],
  {
    cwd: WEB,
    env: { ...process.env, CAPTCHA_PROVIDER: 'dummy' },
    stdio: ['ignore', 'ignore', 'pipe'],
  },
);
let erroDoVite = '';
vite.stderr.on('data', (d) => {
  erroDoVite += String(d);
});

const encerrar = () => {
  if (!vite.killed) vite.kill('SIGTERM');
};
process.on('exit', encerrar);
process.on('SIGINT', () => {
  encerrar();
  process.exit(130);
});

if (!(await esperarServidor(120000))) {
  console.log('o front nao subiu a tempo.');
  console.log(erroDoVite.slice(-1500));
  encerrar();
  process.exit(1);
}
console.log('front no ar.');

const suite = spawn(
  process.execPath,
  [
    '--test',
    '--test-concurrency=1',
    '--test-timeout=240000',
    '--test-reporter=spec',
    'tests-e2e/**/*.test.mjs',
  ],
  {
    cwd: RAIZ,
    env: { ...process.env, E2E_BASE_URL: BASE },
    stdio: 'inherit',
  },
);

suite.on('exit', (codigo) => {
  encerrar();
  process.exit(codigo ?? 1);
});
