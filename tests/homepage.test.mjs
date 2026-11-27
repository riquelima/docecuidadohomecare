import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(RAIZ, 'apps/web/public');

test('homepage institucional existe em public/home.html com ativos em /site/ e links para /login', () => {
  const homePath = path.join(PUB, 'home.html');
  assert.equal(existsSync(homePath), true, 'apps/web/public/home.html ausente');

  const html = readFileSync(homePath, 'utf8');
  assert.ok(html.includes('href="/site/site.css'), 'CSS da homepage deve apontar para /site/site.css');
  assert.ok(html.includes('src="/site/site.js'), 'JS da homepage deve apontar para /site/site.js');
  assert.ok(html.includes('src="/site/produto/hero-escala-calendario.webp"'), 'Hero da homepage deve apontar para /site/produto/');
  assert.ok(html.includes('href="/login"'), 'Homepage deve oferecer acesso direto para /login');
  assert.equal(/(?:src|href)="assets\//.test(html), false, 'Nenhuma referência relativa a assets/ deve sobrar em home.html');

  const obrigatorios = [
    'robots.txt',
    'sitemap.xml',
    'site/site.css',
    'site/site.js',
    'site/logo-salutis-care-os.png',
    'site/og-salutis-care-os.jpg',
    'site/produto/hero-escala-calendario.webp',
  ];
  for (const rel of obrigatorios) {
    assert.equal(existsSync(path.join(PUB, rel)), true, `Ativo obrigatório ausente: public/${rel}`);
  }
});

test('vercel.json serve /home.html na raiz e /index.html nas rotas do sistema (/login, /dashboard, etc.)', () => {
  const vercel = JSON.parse(readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8'));
  const rewrites = vercel.rewrites || [];

  assert.equal(rewrites[0]?.source, '/', 'Primeiro rewrite deve mapear /');
  assert.equal(rewrites[0]?.destination, '/home.html', 'Raiz / deve entregar /home.html');

  const spaFallback = rewrites.find((r) => r.destination === '/index.html');
  assert.ok(spaFallback, 'Fallback SPA para /index.html ausente');
  assert.ok(spaFallback.source.includes('site/'), 'Fallback SPA não deve capturar /site/');
  assert.ok(spaFallback.source.includes('home\\.html'), 'Fallback SPA não deve capturar /home.html');
  assert.ok(spaFallback.source.includes('robots\\.txt'), 'Fallback SPA não deve capturar /robots.txt');
  assert.ok(spaFallback.source.includes('sitemap\\.xml'), 'Fallback SPA não deve capturar /sitemap.xml');
});
