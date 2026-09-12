// log.mjs — Salutis Launcher: log com REDACAO de segredos e rotacao.
//
// Por que redacao existe aqui (secao 19 do enunciado da frente e achado
// real da auditoria): pelo menos um servico do ecossistema imprime segredo
// no proprio stdout — `apps/agent-runtime/isaRealApiBootstrap.mjs` loga o
// token de API gerado no boot ("Token de API (gerado nesta execucao...)").
// Como o Launcher e quem passa a capturar essa saida em arquivo, ele passa
// a ser responsavel por nao materializar segredo em disco. Toda linha que
// entra em qualquer log do Launcher passa por `redigirLinha` antes de ser
// escrita — inclusive as linhas vindas dos processos filhos.
//
// A redacao e conservadora e por PADRAO (nunca por lista de valores
// conhecidos): o Launcher nunca guarda valores de `.env` em memoria longa
// nem os usa para casar texto — isso so aumentaria a superficie.
import { appendFileSync, existsSync, mkdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { LOGS_DIR } from './config.mjs';

const MAX_LOG_BYTES = 5 * 1024 * 1024;
const MAX_ROTATIONS = 3;

// Cada regra tem um grupo de captura 1 = prefixo preservado; o resto vira
// [REDACTED]. Casos cobertos: `chave=valor`, `chave: valor`, `chave "valor"`,
// Authorization/Bearer, e chaves de API com prefixo conhecido.
const RULES = [
  /\b(sk-ant-[a-z0-9-]*-)[A-Za-z0-9_-]{8,}/giu,
  /\b(bearer\s+)[A-Za-z0-9._~+/-]{8,}=*/giu,
  /\b(authorization\s*[:=]\s*)\S+/giu,
  /\b([A-Za-z0-9_]*(?:password|senha|secret|token|api[_-]?key|apikey|encryption[_-]?key|private[_-]?key|credential)[A-Za-z0-9_]*\s*[:=]\s*)("[^"]*"|'[^']*'|\S+)/giu,
  // Frase em linguagem natural terminando em "<...>: <valor>". Cobre o caso
  // real do runtime da ISA, que imprime "Token de API (gerado nesta
  // execucao, nunca persistido): <uuid>" — a regra anterior nao pega porque
  // ha texto entre a palavra-chave e os dois-pontos.
  /\b((?:token|api[ _-]?key|senha|password|secret|credencial|chave)[^:=\n]{0,80}[:=]\s*)("[^"]*"|'[^']*'|\S+)/giu,
];

// Palavras que aparecem DEPOIS de "password:" em mensagem de erro, nunca
// como segredo ("password: cannot be blank"). Sem esta lista a redacao
// destruia justamente a mensagem que o operador precisa ler no log — e
// nenhuma delas e um segredo plausivel.
const NAO_E_SEGREDO = new Set([
  'cannot', 'can', 'is', 'was', 'must', 'missing', 'required', 'invalid', 'empty', 'blank',
  'null', 'undefined', 'none', 'unset', 'ok', 'true', 'false', 'yes', 'no', 'not', 'nao',
  'deve', 'ausente', 'invalido', 'obrigatorio', 'vazio', 'erro', 'error', 'failed', 'falhou',
]);

/** Redige segredos de UMA linha de texto. Nunca lanca. */
export function redigirLinha(line) {
  let output = String(line);
  for (const rule of RULES) {
    output = output.replace(rule, (match, prefix, valor) => {
      if (valor && NAO_E_SEGREDO.has(String(valor).toLowerCase())) return match;
      return `${prefix}[REDACTED]`;
    });
  }
  return output;
}

export function redigirTexto(text) {
  return String(text)
    .split(/\r?\n/u)
    .map(redigirLinha)
    .join('\n');
}

function ensureLogsDir() {
  if (!existsSync(LOGS_DIR)) mkdirSync(LOGS_DIR, { recursive: true });
}

/** Rotaciona `arquivo` -> `arquivo.1` -> ... -> `arquivo.N` quando passa do
 *  limite. Evita crescimento infinito (secao 12) sem depender de cron. */
export function rotacionarSeNecessario(file) {
  try {
    if (!existsSync(file) || statSync(file).size < MAX_LOG_BYTES) return;
    const oldest = `${file}.${MAX_ROTATIONS}`;
    if (existsSync(oldest)) unlinkSync(oldest);
    for (let index = MAX_ROTATIONS - 1; index >= 1; index -= 1) {
      const from = `${file}.${index}`;
      if (existsSync(from)) renameSync(from, `${file}.${index + 1}`);
    }
    renameSync(file, `${file}.1`);
  } catch {
    // Rotacao e best-effort: nunca pode impedir o servico de logar.
  }
}

/** Escreve linhas ja formatadas (com redacao) num arquivo de log. */
export function escreverLinhas(file, lines) {
  if (!lines.length) return;
  ensureLogsDir();
  rotacionarSeNecessario(file);
  try {
    appendFileSync(file, `${lines.map(redigirLinha).join('\n')}\n`, 'utf8');
  } catch {
    // Disco cheio / arquivo travado: o Launcher nao derruba servico por causa de log.
  }
}

function timestamp() {
  return new Date().toISOString();
}

/**
 * Logger estruturado do proprio Launcher (launcher.log) e de cada servico.
 * `escopo` aparece em toda linha, o que atende a secao 27 (observabilidade):
 * sempre da pra saber QUEM escreveu.
 */
export function criarLogger(file, escopo) {
  const write = (nivel, mensagem, dados) => {
    const extras = dados && Object.keys(dados).length ? ` ${JSON.stringify(dados)}` : '';
    escreverLinhas(file, [`${timestamp()} [${nivel}] [${escopo}] ${mensagem}${extras}`]);
  };
  return {
    file,
    info: (mensagem, dados) => write('INFO', mensagem, dados),
    warn: (mensagem, dados) => write('WARN', mensagem, dados),
    error: (mensagem, dados) => write('ERRO', mensagem, dados),
    /** Saida crua de processo filho — prefixada, redigida e rotacionada. */
    raw: (chunk) => {
      const lines = String(chunk).split(/\r?\n/u).filter((line) => line.length);
      escreverLinhas(file, lines);
    },
  };
}

export function caminhoLogDoServico(logFile) {
  return path.join(LOGS_DIR, path.basename(logFile));
}
