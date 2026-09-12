#!/usr/bin/env node
/**
 * Consulta ao PocketBase pela linha de comando.
 *
 * Existe para substituir os one-liners de PowerShell que autenticavam e
 * consultavam a API em linha. Aqueles comandos carregavam a senha do
 * superusuário em texto puro e, por serem longos e sempre ligeiramente
 * diferentes, pediam autorização a cada variação. Uma chamada `node
 * scripts/pb.mjs ...` é simples, verificável e reutilizável.
 *
 * Credenciais vêm do .env na raiz (fora do git). Veja .env.example.
 *
 * Uso:
 *   node scripts/pb.mjs health
 *   node scripts/pb.mjs collections
 *   node scripts/pb.mjs collection users
 *   node scripts/pb.mjs count clientes pacientes contratos
 *   node scripts/pb.mjs records contratos --filter "status='vigente'" --per-page 20
 *   node scripts/pb.mjs records contratos --fields numero,status,cliente_id
 *   node scripts/pb.mjs get contratos abc123
 *   node scripts/pb.mjs crons
 *   node scripts/pb.mjs raw "/api/collections/contratos/records?perPage=1"
 *
 * Opções globais:
 *   --url http://127.0.0.1:8099   consulta outra instância (padrão: PB_URL ou 8091)
 *   --json                        imprime JSON cru em vez de tabela
 */

import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Lê o .env da raiz sem depender de pacote externo. */
function carregarEnv() {
  const caminho = join(RAIZ, '.env')
  if (!existsSync(caminho)) return {}
  const env = {}
  for (const linha of readFileSync(caminho, 'utf8').split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
    if (!m) continue
    env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
  }
  return env
}

const env = { ...carregarEnv(), ...process.env }

/** Separa flags (--chave valor) dos argumentos posicionais. */
function parsearArgs(argv) {
  const flags = {}
  const pos = []
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) {
      pos.push(argv[i])
      continue
    }
    const chave = argv[i].slice(2)
    const proximo = argv[i + 1]
    if (proximo === undefined || proximo.startsWith('--')) {
      flags[chave] = true
    } else {
      flags[chave] = proximo
      i++
    }
  }
  return { flags, pos }
}

const { flags, pos } = parsearArgs(process.argv.slice(2))
const comando = pos[0]

const BASE = (flags.url || env.PB_URL || 'http://127.0.0.1:8091').replace(/\/$/, '')
const EMAIL = env.PB_ADMIN_EMAIL
const SENHA = env.PB_ADMIN_PASSWORD

function morrer(mensagem) {
  console.error(`erro: ${mensagem}`)
  process.exit(1)
}

let tokenCache = null

async function autenticar() {
  if (tokenCache) return tokenCache
  if (!EMAIL || !SENHA) {
    morrer(
      'PB_ADMIN_EMAIL e PB_ADMIN_PASSWORD não definidos.\n' +
        `       Crie o .env na raiz a partir do .env.example (${join(RAIZ, '.env.example')}).`
    )
  }
  const r = await fetch(`${BASE}/api/collections/_superusers/auth-with-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity: EMAIL, password: SENHA }),
  })
  if (!r.ok) morrer(`autenticação falhou (HTTP ${r.status}) em ${BASE}`)
  tokenCache = (await r.json()).token
  return tokenCache
}

async function api(caminho) {
  const token = await autenticar()
  const r = await fetch(`${BASE}${caminho}`, { headers: { Authorization: token } })
  if (!r.ok) morrer(`GET ${caminho} → HTTP ${r.status}`)
  return r.json()
}

/** Tabela alinhada a partir de uma lista de objetos. */
function tabela(linhas, colunas) {
  if (!linhas.length) return '(nenhum registro)'
  const cols = colunas || [...new Set(linhas.flatMap((l) => Object.keys(l)))]
  const texto = (v) => (v === null || v === undefined || v === '' ? '-' : String(v))
  const larguras = cols.map((c) =>
    Math.max(c.length, ...linhas.map((l) => texto(l[c]).length))
  )
  const linha = (celulas) =>
    celulas.map((c, i) => texto(c).padEnd(larguras[i])).join('  ')
  return [
    linha(cols),
    larguras.map((w) => '-'.repeat(w)).join('  '),
    ...linhas.map((l) => linha(cols.map((c) => l[c]))),
  ].join('\n')
}

function imprimir(dados, colunas) {
  if (flags.json) {
    console.log(JSON.stringify(dados, null, 2))
  } else if (Array.isArray(dados)) {
    console.log(tabela(dados, colunas))
  } else {
    console.log(dados)
  }
}

const comandos = {
  async health() {
    const r = await fetch(`${BASE}/api/health`).catch(() => null)
    if (!r) return console.log(`${BASE} → inacessível`)
    console.log(`${BASE} → HTTP ${r.status}`)
  },

  async collections() {
    const d = await api('/api/collections?perPage=200')
    imprimir(
      d.items.map((c) => ({ nome: c.name, tipo: c.type, campos: c.fields?.length ?? 0 })),
      ['nome', 'tipo', 'campos']
    )
  },

  async collection() {
    const nome = pos[1] || morrer('informe a collection: pb.mjs collection <nome>')
    const c = await api(`/api/collections/${nome}`)
    if (flags.json) return console.log(JSON.stringify(c, null, 2))
    console.log(`=== regras efetivas de ${nome} ===`)
    for (const regra of ['listRule', 'viewRule', 'createRule', 'updateRule', 'deleteRule']) {
      console.log(`  ${regra.padEnd(11)}: ${c[regra] ?? '(bloqueado — só superusuário)'}`)
    }
    console.log(`\n=== campos ===`)
    console.log(
      tabela(
        (c.fields || []).map((f) => ({
          nome: f.name,
          tipo: f.type,
          obrigatorio: f.required ? 'sim' : '-',
          oculto: f.hidden ? 'sim' : '-',
          valores: Array.isArray(f.values) ? f.values.join(',') : '',
        })),
        ['nome', 'tipo', 'obrigatorio', 'oculto', 'valores']
      )
    )
  },

  async count() {
    const nomes = pos.slice(1)
    if (!nomes.length) morrer('informe ao menos uma collection: pb.mjs count <c1> [c2...]')
    const linhas = []
    for (const nome of nomes) {
      const d = await api(`/api/collections/${nome}/records?perPage=1`)
      linhas.push({ collection: nome, total: d.totalItems })
    }
    imprimir(linhas, ['collection', 'total'])
  },

  async records() {
    const nome = pos[1] || morrer('informe a collection: pb.mjs records <nome>')
    const q = new URLSearchParams({ perPage: String(flags['per-page'] || 50) })
    if (flags.filter) q.set('filter', flags.filter)
    if (flags.sort) q.set('sort', flags.sort)
    if (flags.expand) q.set('expand', flags.expand)
    const d = await api(`/api/collections/${nome}/records?${q}`)
    if (flags.json) return console.log(JSON.stringify(d, null, 2))
    console.error(`${d.totalItems} registro(s), exibindo ${d.items.length}`)
    const cols = flags.fields ? String(flags.fields).split(',') : null
    console.log(tabela(d.items, cols))
  },

  async get() {
    const nome = pos[1] || morrer('uso: pb.mjs get <collection> <id>')
    const id = pos[2] || morrer('uso: pb.mjs get <collection> <id>')
    console.log(JSON.stringify(await api(`/api/collections/${nome}/records/${id}`), null, 2))
  },

  async crons() {
    imprimir(await api('/api/crons'))
  },

  async raw() {
    const caminho = pos[1] || morrer('uso: pb.mjs raw "/api/..."')
    console.log(JSON.stringify(await api(caminho), null, 2))
  },
}

if (!comando || comando === 'help' || !comandos[comando]) {
  if (comando && comando !== 'help') console.error(`comando desconhecido: ${comando}\n`)
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0].slice(3))
  process.exit(comando && comando !== 'help' ? 1 : 0)
}

await comandos[comando]()
