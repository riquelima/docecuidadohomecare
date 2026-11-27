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

test('vercel.json preserva / (index.html = homepage) e envia rotas SPA (/login, /dashboard, etc.) para /app.html', () => {
  const vercel = JSON.parse(readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8'));
  const rewrites = vercel.rewrites || [];

  const spaFallback = rewrites.find((r) => r.destination === '/app.html');
  assert.ok(spaFallback, 'Fallback SPA para /app.html ausente');
  assert.ok(spaFallback.source.endsWith('.+)'), 'Fallback SPA deve usar .+ para nunca capturar a raiz /');
  assert.ok(spaFallback.source.includes('site/'), 'Fallback SPA não deve capturar /site/');
  assert.ok(spaFallback.source.includes('app\\.html'), 'Fallback SPA não deve capturar /app.html');
  assert.ok(spaFallback.source.includes('robots\\.txt'), 'Fallback SPA não deve capturar /robots.txt');
  assert.ok(spaFallback.source.includes('sitemap\\.xml'), 'Fallback SPA não deve capturar /sitemap.xml');

  const appJsx = readFileSync(path.join(RAIZ, 'apps/web/src/App.jsx'), 'utf8');
  assert.equal(
    appJsx.includes("window.location.replace('/')"),
    false,
    'App.jsx não pode recarregar / em loop',
  );
});
