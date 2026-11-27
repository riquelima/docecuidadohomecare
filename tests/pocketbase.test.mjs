/**
 * pocketbase.test.mjs — suite de integracao contra o banco oficial Supabase.
 *
 * Cobre autenticacao real, leitura de todas as 94 tabelas, CRUD completo sem
 * residuo, trigger de codigo operacional imutavel em pacientes e falha fechada
 * da Edge Function captcha-validate.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_SCHEMA_META } from '../apps/web/src/lib/supabaseSchemaMeta.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function env() {
  try {
    return Object.fromEntries(
      readFileSync(path.join(RAIZ, '.env'), 'utf8').trim().split('\n')
        .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
        .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }),
    );
  } catch { return {}; }
}

const E = { ...env(), ...process.env };
const SUPABASE_URL = E.SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = E.SUPABASE_PUBLISHABLE_KEY;
const SUPABASE_SECRET_KEY = E.SUPABASE_SECRET_KEY;

const NO_AR = Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY);
const pular = NO_AR ? false : 'SUPABASE_URL / SUPABASE_SECRET_KEY nao definidos em .env';

const sbAdmin = NO_AR
  ? createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { autoRefreshToken: false, persistSession: false } })
  : null;

const contar = async (col) => {
  const { count, error } = await sbAdmin.from(col).select('id', { count: 'exact', head: true });
  assert.ok(!error, `Erro ao contar ${col}: ${error?.message}`);
  return count;
};

test('usuario admin autentica no Supabase Auth e recebe token', { skip: pular }, async () => {
  assert.ok(SUPABASE_PUBLISHABLE_KEY && E.SUPABASE_ADMIN_EMAIL && E.SUPABASE_ADMIN_PASSWORD, 'Credenciais admin ausentes no .env');
  const sbAnon = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await sbAnon.auth.signInWithPassword({
    email: E.SUPABASE_ADMIN_EMAIL,
    password: E.SUPABASE_ADMIN_PASSWORD,
  });
  assert.ok(!error && data?.session?.access_token, `Login Supabase falhou: ${error?.message}`);
});

test('todas as tabelas migradas respondem a leitura no Supabase', { skip: pular }, async () => {
  const nomes = Object.keys(SUPABASE_SCHEMA_META);
  assert.ok(nomes.length > 50, `so ${nomes.length} tabelas no schema`);

  const ilegiveis = [];
  for (const n of nomes) {
    const { error } = await sbAdmin.from(n).select('id').limit(1);
    if (error) ilegiveis.push(`${n} (${error.message})`);
  }
  assert.deepEqual(ilegiveis, [], 'tabela(s) ilegivel(is)');
});

test('CRUD completo e sem residuo no Supabase', { skip: pular }, async () => {
  const COL = 'telemetry_events';
  const marca = 'SUITE-AUTOMATIZADA';
  const antes = await contar(COL);

  const { data: rec, error: cErr } = await sbAdmin
    .from(COL)
    .insert({ event_name: marca, module: marca })
    .select('*')
    .single();
  assert.ok(!cErr && rec?.id, `CREATE falhou: ${cErr?.message}`);

  const { data: lido, error: rErr } = await sbAdmin.from(COL).select('*').eq('id', rec.id).single();
  assert.ok(!rErr && lido.event_name === marca, 'READ falhou');

  const { data: up, error: uErr } = await sbAdmin
    .from(COL)
    .update({ module: `${marca}-ATUALIZADO` })
    .eq('id', rec.id)
    .select('*')
    .single();
  assert.ok(!uErr && up.module === `${marca}-ATUALIZADO`, 'UPDATE nao persistiu');

  assert.equal(await contar(COL), antes + 1, 'contagem nao subiu durante o teste');

  const { error: dErr } = await sbAdmin.from(COL).delete().eq('id', rec.id);
  assert.ok(!dErr, `DELETE falhou: ${dErr?.message}`);
  assert.equal(await contar(COL), antes, 'o teste deixou residuo na tabela');
});

test('trigger de paciente gera codigo e o torna imutavel no PostgreSQL', { skip: pular }, async () => {
  const antes = await contar('pacientes');
  let id = null;

  try {
    const { data: p, error: cErr } = await sbAdmin
      .from('pacientes')
      .insert({ nome: 'SUITE AUTOMATIZADA', status: 'ativo' })
      .select('*')
      .single();
    assert.ok(!cErr && p?.id, `CREATE de paciente falhou: ${cErr?.message}`);
    id = p.id;
    assert.ok(/^PAC-\d{5}$/.test(p.codigo), `trigger nao gerou codigo PAC-xxxxx (recebido: ${p.codigo})`);

    const { error: mutErr } = await sbAdmin
      .from('pacientes')
      .update({ codigo: 'XXXX-0000' })
      .eq('id', id);
    assert.ok(mutErr, 'trigger aceitou alterar pacientes.codigo');
  } finally {
    if (id) await sbAdmin.from('pacientes').delete().eq('id', id);
  }

  assert.equal(await contar('pacientes'), antes, 'o teste deixou paciente para tras');
});

test('a validacao de captcha na Edge Function falha FECHADA', { skip: pular }, async () => {
  const r = await fetch(`${SUPABASE_URL}/functions/v1/captcha-validate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ token: 'token-invalido-da-suite-automatizada' }),
  });
  const corpo = await r.json().catch(() => ({}));
  assert.ok(!r.ok || corpo.valid !== true, 'Edge Function aprovou um token invalido');
});
