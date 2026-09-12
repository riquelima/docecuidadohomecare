// ipc.mjs — Salutis Launcher: canal de controle entre CLI/bandeja e o
// supervisor.
//
// DECISAO: named pipe local (`\\.\pipe\salutis-launcher-<hash da raiz>`),
// nao porta TCP. Motivos: (a) nao ocupa nem expoe nenhuma porta de rede —
// o Launcher nao acrescenta superficie de rede ao ambiente; (b) o nome
// deriva da raiz, entao dois checkouts do repositorio nunca comandam o
// supervisor um do outro.
//
// Um named pipe no Windows e, por padrao, acessivel a outros processos
// locais. Por isso toda requisicao carrega um token compartilhado, gravado
// em `.salutis-launcher/control.token` (arquivo local, permissao restrita,
// nunca versionado e nunca logado). Sem token valido o supervisor recusa.
import net from 'node:net';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { controlPipeName } from './config.mjs';
import { caminhoRuntime, garantirRuntimeDir } from './state.mjs';

const TOKEN_FILE = () => caminhoRuntime('control.token');

export function obterOuCriarToken() {
  garantirRuntimeDir();
  const file = TOKEN_FILE();
  if (existsSync(file)) {
    const atual = readFileSync(file, 'utf8').trim();
    if (atual.length >= 32) return atual;
  }
  const token = randomBytes(24).toString('base64url');
  writeFileSync(file, `${token}\n`, { encoding: 'utf8', mode: 0o600 });
  try {
    chmodSync(file, 0o600);
  } catch {
    // Windows ignora chmod; a protecao real vem do perfil do usuario.
  }
  return token;
}

export function lerToken() {
  const file = TOKEN_FILE();
  if (!existsSync(file)) return null;
  const token = readFileSync(file, 'utf8').trim();
  return token.length >= 32 ? token : null;
}

function tokenConfere(recebido, esperado) {
  if (typeof recebido !== 'string' || typeof esperado !== 'string') return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Servidor de controle. `handler(comando)` devolve o objeto de resposta. */
export function criarServidorControle({ token, handler, onError }) {
  const server = net.createServer((socket) => {
    socket.setEncoding('utf8');
    let buffer = '';
    const responder = (payload) => {
      try {
        socket.end(`${JSON.stringify(payload)}\n`);
      } catch {
        socket.destroy();
      }
    };
    socket.on('error', () => socket.destroy());
    socket.on('data', (chunk) => {
      buffer += chunk;
      if (buffer.length > 64 * 1024) {
        responder({ ok: false, erro: 'requisicao grande demais' });
        return;
      }
      const quebra = buffer.indexOf('\n');
      if (quebra === -1) return;
      const linha = buffer.slice(0, quebra);
      buffer = '';
      let requisicao;
      try {
        requisicao = JSON.parse(linha);
      } catch {
        responder({ ok: false, erro: 'json invalido' });
        return;
      }
      if (!tokenConfere(requisicao?.token, token)) {
        responder({ ok: false, erro: 'token de controle invalido' });
        return;
      }
      Promise.resolve()
        .then(() => handler({ comando: requisicao.comando, args: requisicao.args ?? {} }))
        .then((resultado) => responder({ ok: true, resultado }))
        .catch((error) => responder({ ok: false, erro: error.message, codigo: error.code ?? null }));
    });
  });
  server.on('error', (error) => onError?.(error));
  return {
    server,
    escutar: () => new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(controlPipeName(), () => resolve(controlPipeName()));
    }),
    fechar: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

/**
 * Envia um comando ao supervisor. Resolve `null` quando nao ha supervisor
 * escutando — o chamador decide o que fazer (a CLI cai para o modo direto).
 */
export function enviarComando(comando, args = {}, { timeoutMs = 120000 } = {}) {
  const token = lerToken();
  if (!token) return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const socket = net.connect(controlPipeName());
    let buffer = '';
    let resolvido = false;
    const encerrar = (fn, valor) => {
      if (resolvido) return;
      resolvido = true;
      socket.destroy();
      fn(valor);
    };
    const timer = setTimeout(() => encerrar(reject, new Error('supervisor nao respondeu no tempo esperado')), timeoutMs);
    timer.unref?.();
    socket.setEncoding('utf8');
    socket.on('connect', () => socket.write(`${JSON.stringify({ token, comando, args })}\n`));
    socket.on('data', (chunk) => {
      buffer += chunk;
      const quebra = buffer.indexOf('\n');
      if (quebra === -1) return;
      clearTimeout(timer);
      try {
        encerrar(resolve, JSON.parse(buffer.slice(0, quebra)));
      } catch (error) {
        encerrar(reject, error);
      }
    });
    socket.on('error', () => {
      clearTimeout(timer);
      encerrar(resolve, null); // supervisor ausente
    });
    socket.on('close', () => {
      clearTimeout(timer);
      encerrar(resolve, null);
    });
  });
}

export async function supervisorAtivo() {
  const resposta = await enviarComando('ping', {}, { timeoutMs: 3000 }).catch(() => null);
  return Boolean(resposta?.ok);
}
