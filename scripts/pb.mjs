#!/usr/bin/env node
/**
 * Consulta ao Supabase (banco oficial do Salutis Care OS) pela linha de comando.
 * Credenciais vêm do .env na raiz (fora do git).
 *
 * Uso:
 *   node scripts/pb.mjs health
 *   node scripts/pb.mjs collections
 *   node scripts/pb.mjs count clientes pacientes contratos
 *   node scripts/pb.mjs records contratos --per-page 20
 *   node scripts/pb.mjs get contratos abc123
 */

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_SCHEMA_META } from '../apps/web/src/lib/supabaseSchemaMeta.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

function carregarEnv() {
  const caminho = join(RAIZ, '.env');
  if (!existsSync(caminho)) return {};
  const env = {};
  for (const linha of readFileSync(caminho, 'utf8').split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return env;
}

const env = { ...carregarEnv(), ...process.env };
const SUPABASE_URL = env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = env.SUPABASE_SECRET_KEY;

function parsearArgs(argv) {
  const flags = {};
  const pos = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (!argv[i].startsWith('--')) { pos.push(argv[i]); continue; }
    const chave = argv[i].slice(2);
    const proximo = argv[i + 1];
    if (proximo === undefined || proximo.startsWith('--')) flags[chave] = true;
    else { flags[chave] = proximo; i += 1; }
  }
  return { flags, pos };
}

const { flags, pos } = parsearArgs(process.argv.slice(2));
const comando = pos[0];

function morrer(mensagem) {
  console.error(`erro: ${mensagem}`);
  process.exit(1);
}

function getClient() {
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    morrer('SUPABASE_URL e SUPABASE_SECRET_KEY não definidos no .env da raiz.');
  }
  return createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function tabela(linhas, colunas) {
  if (!linhas.length) return '(nenhum registro)';
  const cols = colunas || [...new Set(linhas.flatMap((l) => Object.keys(l)))];
  const texto = (v) => (v === null || v === undefined || v === '' ? '-' : String(v));
  const larguras = cols.map((c) => Math.max(c.length, ...linhas.map((l) => texto(l[c]).length)));
  const linha = (celulas) => celulas.map((c, i) => texto(c).padEnd(larguras[i])).join('  ');
  return [linha(cols), larguras.map((w) => '-'.repeat(w)).join('  '), ...linhas.map((l) => linha(cols.map((c) => l[c])))].join('\n');
}

function imprimir(dados, colunas) {
  if (flags.json) console.log(JSON.stringify(dados, null, 2));
  else if (Array.isArray(dados)) console.log(tabela(dados, colunas));
  else console.log(dados);
}

const comandos = {
  async health() {
    const sb = getClient();
    const { error } = await sb.from('system_settings').select('id').limit(1);
    if (error) return console.log(`${SUPABASE_URL} → ERRO (${error.message})`);
    console.log(`${SUPABASE_URL} → HTTP 200 (Supabase OK)`);
  },

  async collections() {
    const lista = Object.entries(SUPABASE_SCHEMA_META).map(([nome, meta]) => ({
      nome,
      tipo: meta.type,
      relacoes: Object.keys(meta.relations || {}).length,
      arquivos: Object.keys(meta.files || {}).length,
    }));
    imprimir(lista, ['nome', 'tipo', 'relacoes', 'arquivos']);
  },

  async count() {
    const nomes = pos.slice(1);
    if (!nomes.length) morrer('informe ao menos uma tabela: pb.mjs count <t1> [t2...]');
    const sb = getClient();
    const linhas = [];
    for (const nome of nomes) {
      const { count, error } = await sb.from(nome).select('id', { count: 'exact', head: true });
      linhas.push({ collection: nome, total: error ? `ERRO: ${error.message}` : count });
    }
    imprimir(linhas, ['collection', 'total']);
  },

  async records() {
    const nome = pos[1] || morrer('informe a tabela: pb.mjs records <nome>');
    const sb = getClient();
    const cols = flags.fields ? String(flags.fields) : '*';
    const limit = Number(flags['per-page'] || 50);
    const { data, count, error } = await sb.from(nome).select(cols, { count: 'exact' }).limit(limit);
    if (error) morrer(error.message);
    if (flags.json) return console.log(JSON.stringify({ totalItems: count, items: data }, null, 2));
    console.error(`${count} registro(s), exibindo ${data.length}`);
    console.log(tabela(data, flags.fields ? String(flags.fields).split(',') : null));
  },

  async get() {
    const nome = pos[1] || morrer('uso: pb.mjs get <table> <id>');
    const id = pos[2] || morrer('uso: pb.mjs get <table> <id>');
    const sb = getClient();
    const { data, error } = await sb.from(nome).select('*').eq('id', id).single();
    if (error) morrer(error.message);
    console.log(JSON.stringify(data, null, 2));
  },
};

if (!comando || comando === 'help' || !comandos[comando]) {
  process.exit(comando && comando !== 'help' ? 1 : 0);
}

await comandos[comando]();
