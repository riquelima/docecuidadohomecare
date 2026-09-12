#!/usr/bin/env node
/**
 * validar.mjs — PORTÃO CENTRAL DE VALIDAÇÃO.
 * ============================================================================
 * A REGRA QUE ESTE ARQUIVO EXISTE PARA IMPOR
 * ------------------------------------------
 * Nenhum portão aqui é aprovado por mensagem na saída. Todos são aprovados por
 * **código de saída**. Ferramenta que imprime "ok" e sai com 1 reprova; o
 * contrário também.
 *
 * DOIS NÍVEIS
 * -----------
 *   --rapido   (pre-commit)  segurança, alvo de poucos segundos;
 *   --completo (push/CI)     tudo: segurança, lint e build.
 *
 * O nível rápido NÃO é um subconjunto arbitrário: ele contém exatamente o que
 * detecta dano IRREVERSÍVEL por publicação — segredo na árvore e segredo dentro
 * de arquivo compactado. Um lint quebrado se conserta no commit seguinte; uma
 * credencial publicada, não.
 *
 * CONTRATO DE SAÍDA
 * -----------------
 *   0      todos os portões passaram
 *   != 0   pelo menos um falhou
 *
 * Nenhum passo é envolvido em `|| true`, nenhum erro vira aviso, e nenhuma
 * saída é escondida: quando um portão falha, a saída dele é impressa.
 * ============================================================================
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { readFileSync, statSync } from 'node:fs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, '../..');

const args = process.argv.slice(2);
const MODO = args.includes('--rapido') ? 'rapido' : 'completo';
/** Só o que está em stage — usado pelo hook de pre-commit. */
const SO_STAGED = args.includes('--staged');

const ESC = String.fromCharCode(27);
const cor = process.stdout.isTTY && !process.env.NO_COLOR;
const vermelho = (s) => (cor ? `${ESC}[31m${s}${ESC}[0m` : s);
const verde = (s) => (cor ? `${ESC}[32m${s}${ESC}[0m` : s);
const cinza = (s) => (cor ? `${ESC}[90m${s}${ESC}[0m` : s);
const SEM_ANSI = new RegExp(ESC + '\\[[0-9;]*m', 'g');

const resultados = [];

function registrar(nome, ok, ms, detalhe) {
  resultados.push({ nome, ok, ms, detalhe });
  const marca = ok ? verde('PASS') : vermelho('FALHA');
  const tempo = cinza(`${(ms / 1000).toFixed(1)}s`);
  process.stdout.write(`  ${marca}  ${nome.padEnd(34)} ${tempo}${detalhe ? '  ' + cinza(detalhe) : ''}\n`);
}

// ── Portões em processo (rápidos, sem subprocesso) ──────────────────────────

async function portaoSegredos() {
  const t0 = Date.now();
  const mod = await import(pathToFileURL(join(RAIZ, 'tools/seguranca/varredorDeSegredos.mjs')).href);

  let apenas;
  if (SO_STAGED) {
    const r = spawnSync('git', ['-C', RAIZ, 'diff', '--cached', '--name-only', '--diff-filter=ACMR'],
      { encoding: 'utf-8' });
    apenas = String(r.stdout || '').split('\n').map((s) => s.trim()).filter(Boolean);
    if (apenas.length === 0) {
      registrar('segredos (nada em stage)', true, Date.now() - t0, 'pulado');
      return true;
    }
  }

  const r = mod.varrer(RAIZ, apenas ? { apenas } : undefined);
  const problemas = [];

  if (r.dotenvReais.length) {
    problemas.push(`${r.dotenvReais.length} arquivo(s) .env REAL versionado(s):\n    ` +
      r.dotenvReais.join('\n    '));
  }
  if (r.arquivosCompactados.length) {
    problemas.push(`${r.arquivosCompactados.length} arquivo(s) compactado(s) versionado(s):\n    ` +
      r.arquivosCompactados.join('\n    '));
  }
  if (r.credenciaisEmbutidas.length) {
    problemas.push(
      `${r.credenciaisEmbutidas.length} credencial(is) embutida(s) — o VALOR nunca é impresso:\n    ` +
      r.credenciaisEmbutidas
        .map((c) => `${c.arquivo}:${c.linha}  forma=${c.forma}  ${c.comprimento} caracteres`)
        .join('\n    ') +
      '\n\n    Se o valor comprovadamente não é um segredo, declare na própria linha:\n' +
      '      // NAO-E-SEGREDO: <por que este valor não é um segredo>',
    );
  }

  // Anti-vacuidade: se o git não respondeu nada, a varredura não provou nada.
  if (!apenas && r.totalVarrido < 100) {
    problemas.push(`varredura vácua: só ${r.totalVarrido} arquivos vistos — git respondeu?`);
  }

  const ok = problemas.length === 0;
  const detalhe = `${r.totalVarrido} arquivos, ${r.isencoesDeclaradas.length} isenção(ões) declarada(s)`;
  registrar('segredos na árvore', ok, Date.now() - t0, detalhe);
  if (!ok) process.stdout.write('\n  ' + vermelho(problemas.join('\n\n  ')) + '\n\n');
  return ok;
}

async function portaoArquivosCompactados() {
  const t0 = Date.now();
  const mod = await import(
    pathToFileURL(join(RAIZ, 'tools/seguranca/inspetorDeArquivoCompactado.mjs')).href
  );
  const varredor = await import(
    pathToFileURL(join(RAIZ, 'tools/seguranca/varredorDeSegredos.mjs')).href
  );

  // Inspeciona o CONTEÚDO de todo archive presente na árvore versionada. Hoje
  // são zero; a guarda existe para o dia em que alguém adicionar um. Um `.env`
  // dentro de um `.tar.gz` é invisível para qualquer varredura por caminho.
  const versionados = varredor.arquivosVersionados(RAIZ).filter(varredor.ehArquivoCompactado);
  const achados = [];
  for (const rel of versionados) {
    const abs = join(RAIZ, rel);
    let bytes;
    try {
      if (statSync(abs).size > 200 * 1024 * 1024) {
        achados.push(`${rel}: grande demais para inspecionar com segurança`);
        continue;
      }
      bytes = readFileSync(abs);
    } catch (e) {
      achados.push(`${rel}: não foi possível ler (${e.code ?? 'erro'})`);
      continue;
    }
    // { entrada, classes, sha256 } — o VALOR nunca vem no achado, só o hash.
    const achadosDoArquivo = await mod.inspecionarArquivoCompactado(rel, bytes);
    for (const e of achadosDoArquivo) {
      achados.push(`${rel} → ${e.entrada}: ${(e.classes ?? []).join('+')} (sha256 ${String(e.sha256).slice(0, 12)})`);
    }
  }

  const ok = achados.length === 0;
  registrar('conteúdo de arquivo compactado', ok, Date.now() - t0,
    `${versionados.length} archive(s) versionado(s)`);
  if (!ok) process.stdout.write('\n  ' + vermelho(achados.join('\n  ')) + '\n\n');
  return ok;
}

// ── Portões por subprocesso ─────────────────────────────────────────────────

/** Roda um comando e aprova SÓ por código de saída. */
function portaoComando(passo) {
  const t0 = Date.now();
  const r = spawnSync(passo.cmd, passo.args, {
    cwd: RAIZ,
    encoding: 'utf-8',
    shell: true,
    maxBuffer: 1 << 28,
    env: { ...process.env, FORCE_COLOR: '0' },
  });
  const bruta = String(r.stdout || '') + '\n' + String(r.stderr || '');
  // Tira os códigos ANSI antes de mostrar: há ferramenta que colore a saída
  // mesmo com FORCE_COLOR=0, e escape no meio do texto atrapalha a leitura do
  // relatório — e qualquer conferência textual que venha a existir aqui.
  const saida = bruta.replace(SEM_ANSI, '');

  const ok = r.status === 0;
  registrar(passo.nome, ok, Date.now() - t0, `exit=${r.status}`);
  if (!ok) {
    process.stdout.write('\n' + vermelho(`──── saída de ${passo.nome} ────`) + '\n');
    process.stdout.write(saida.slice(-12000) + '\n');
  }
  return ok;
}

const PORTOES_COMPLETO = [
  // A suite vem antes de lint e build de proposito: e o portao que fala do
  // COMPORTAMENTO do sistema, e e o mais barato dos tres. Os testes de
  // integracao PULAM quando o PocketBase nao esta no ar, e dizem por que —
  // um verde vazio nao prova nada.
  { nome: 'testes', cmd: 'npm', args: ['test'] },
  { nome: 'lint', cmd: 'npm', args: ['run', 'lint'] },
  { nome: 'lint — design-docs', cmd: 'npm', args: ['run', 'lint', '--prefix', 'apps/design-docs'] },
  { nome: 'build', cmd: 'npm', args: ['run', 'build'] },
  { nome: 'build — design-docs', cmd: 'npm', args: ['run', 'build', '--prefix', 'apps/design-docs'] },
];

// ── Execução ────────────────────────────────────────────────────────────────

const inicio = Date.now();
process.stdout.write(`\nPortão de validação — modo ${MODO}${SO_STAGED ? ' (só staged)' : ''}\n\n`);

let tudoOk = true;

// A ordem importa: o que protege contra dano irreversível vem primeiro, e o
// mais barato antes do mais caro.
tudoOk = (await portaoSegredos()) && tudoOk;
tudoOk = (await portaoArquivosCompactados()) && tudoOk;

if (MODO === 'completo') {
  for (const passo of PORTOES_COMPLETO) {
    // Continua mesmo depois de falhar: um relatório com TODOS os portões vale
    // mais do que parar no primeiro. O código de saída não perdoa.
    tudoOk = portaoComando(passo) && tudoOk;
  }
}

const total = ((Date.now() - inicio) / 1000).toFixed(1);
const falhas = resultados.filter((r) => !r.ok);

process.stdout.write('\n');
if (tudoOk) {
  process.stdout.write(verde(`  TUDO PASSOU — ${resultados.length} portões em ${total}s\n\n`));
  process.exit(0);
}
process.stdout.write(
  vermelho(`  ${falhas.length} de ${resultados.length} portões FALHARAM em ${total}s: `) +
  falhas.map((f) => f.nome).join(', ') + '\n\n',
);
process.exit(1);
