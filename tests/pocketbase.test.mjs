/**
 * pocketbase.test.mjs — o que so a instancia viva pode provar.
 *
 * Cobre a camada load-bearing do backend: autenticacao, integridade do banco,
 * CRUD, e os hooks de servidor que carregam regra de negocio. Sao poucos
 * testes de proposito — cada um cobre um caminho que, se quebrar, o produto
 * para de funcionar de verdade.
 *
 * Se o PocketBase nao estiver no ar, os testes sao PULADOS e o motivo aparece
 * na saida. Pular em silencio seria pior que falhar: um verde vazio nao prova
 * nada. `npm run validar` sobe o ambiente antes, e e la que a suite conta.
 *
 * Nada aqui deixa residuo: tudo que e criado e apagado, e a contagem da
 * colecao tem que voltar ao valor de antes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PB = process.env.PB_URL || 'http://127.0.0.1:8091';

function env() {
  try {
    return Object.fromEntries(
      readFileSync(path.join(RAIZ, '.env'), 'utf8').trim().split('\n')
        .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
        .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }),
    );
  } catch { return {}; }
}

async function vivo() {
  try {
    const r = await fetch(`${PB}/api/health`, { signal: AbortSignal.timeout(3000) });
    return r.ok;
  } catch { return false; }
}

const NO_AR = await vivo();
const pular = NO_AR ? false : `PocketBase nao responde em ${PB} — suba com "npm run salutis:start"`;

let token = null;
async function autenticar() {
  if (token) return token;
  const e = env();
  const r = await fetch(`${PB}/api/collections/_superusers/auth-with-password`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity: e.PB_ADMIN_EMAIL, password: e.PB_ADMIN_PASSWORD }),
  });
  assert.ok(r.ok, `autenticacao de superusuario falhou: HTTP ${r.status}`);
  token = (await r.json()).token;
  return token;
}
const cab = async () => ({ Authorization: await autenticar(), 'Content-Type': 'application/json' });
const contar = async (col, H) =>
  (await (await fetch(`${PB}/api/collections/${col}/records?perPage=1&fields=id`, { headers: H })).json()).totalItems;

// ── Autenticacao ────────────────────────────────────────────────────────────

test('superusuario autentica e recebe token', { skip: pular }, async () => {
  const t = await autenticar();
  assert.ok(typeof t === 'string' && t.length > 20, 'token ausente ou curto demais');
});

// ── Integridade do banco ────────────────────────────────────────────────────

test('todas as colecoes respondem a leitura', { skip: pular }, async () => {
  const H = await cab();
  const cj = await (await fetch(`${PB}/api/collections?perPage=500`, { headers: H })).json();
  const nomes = cj.items.filter((c) => c.type !== 'view').map((c) => c.name);

  // Anti-vacuidade: um banco com duas colecoes passaria neste teste sem provar
  // nada sobre o banco que a migracao trouxe.
  assert.ok(nomes.length > 50, `so ${nomes.length} colecoes — o banco migrado tem dezenas`);

  const ilegiveis = [];
  for (const n of nomes) {
    const r = await fetch(`${PB}/api/collections/${encodeURIComponent(n)}/records?perPage=1&fields=id`, { headers: H });
    if (!r.ok) ilegiveis.push(`${n} (HTTP ${r.status})`);
  }
  assert.deepEqual(ilegiveis, [], 'colecao(oes) ilegivel(is)');
});

// ── CRUD ────────────────────────────────────────────────────────────────────

test('CRUD completo e sem residuo', { skip: pular }, async () => {
  const H = await cab();
  const COL = 'telemetry_events';
  const marca = 'SUITE-AUTOMATIZADA';
  const antes = await contar(COL, H);

  const cr = await fetch(`${PB}/api/collections/${COL}/records`, {
    method: 'POST', headers: H, body: JSON.stringify({ event_name: marca, module: marca }) });
  assert.ok(cr.ok, `CREATE falhou: HTTP ${cr.status}`);
  const rec = await cr.json();

  const le = await fetch(`${PB}/api/collections/${COL}/records/${rec.id}`, { headers: H });
  assert.ok(le.ok, 'READ falhou');
  assert.equal((await le.json()).event_name, marca, 'READ devolveu outro conteudo');

  const up = await fetch(`${PB}/api/collections/${COL}/records/${rec.id}`, {
    method: 'PATCH', headers: H, body: JSON.stringify({ module: `${marca}-ATUALIZADO` }) });
  assert.ok(up.ok, 'UPDATE falhou');
  assert.equal((await up.json()).module, `${marca}-ATUALIZADO`, 'UPDATE nao persistiu');

  assert.equal(await contar(COL, H), antes + 1, 'contagem nao subiu durante o teste');

  const del = await fetch(`${PB}/api/collections/${COL}/records/${rec.id}`, { method: 'DELETE', headers: H });
  assert.ok(del.ok, 'DELETE falhou');
  assert.equal(await contar(COL, H), antes, 'o teste deixou residuo na colecao');
});

// ── Hooks de servidor ───────────────────────────────────────────────────────

test('o hook de paciente gera codigo e o torna imutavel', { skip: pular }, async () => {
  const H = await cab();
  const antes = await contar('pacientes', H);
  let id = null;

  try {
    const cr = await fetch(`${PB}/api/collections/pacientes/records`, {
      method: 'POST', headers: H, body: JSON.stringify({ nome: 'SUITE AUTOMATIZADA', status: 'ativo' }) });
    assert.ok(cr.ok, `CREATE de paciente falhou: HTTP ${cr.status}`);
    const p = await cr.json();
    id = p.id;

    // Se `codigo` volta preenchido, o hook rodou no servidor. Sem isso, o que
    // esta sendo testado e so o SQLite respondendo.
    assert.ok(p.codigo, 'o hook nao gerou `codigo` — logica de servidor inativa');

    const mut = await fetch(`${PB}/api/collections/pacientes/records/${id}`, {
      method: 'PATCH', headers: H, body: JSON.stringify({ codigo: 'XXXX-0000' }) });
    const depois = mut.ok ? await mut.json() : null;
    assert.ok(!mut.ok || depois.codigo !== 'XXXX-0000', 'o hook aceitou alterar `codigo`');
  } finally {
    if (id) await fetch(`${PB}/api/collections/pacientes/records/${id}`, { method: 'DELETE', headers: H });
  }

  assert.equal(await contar('pacientes', H), antes, 'o teste deixou paciente para tras');
});

test('a validacao de captcha falha FECHADA', { skip: pular }, async () => {
  // O endpoint valida o token contra o Cloudflare. Um token inventado tem que
  // ser recusado — um guarda que aceita qualquer coisa nao e um guarda.
  const r = await fetch(`${PB}/api/captcha/validate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: 'token-invalido-da-suite-automatizada' }),
  });
  const corpo = await r.json().catch(() => ({}));
  assert.ok(!r.ok || corpo.valid !== true, 'o endpoint aprovou um token invalido');
});
