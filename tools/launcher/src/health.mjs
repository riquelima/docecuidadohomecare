// health.mjs — Salutis Launcher: verificacao de saude por servico.
//
// Secao 10 do enunciado: "processo criado" NAO e "servico saudavel". Cada
// servico declara no registry como quer ser verificado:
//   http    — GET numa URL loopback; saudavel = 2xx/3xx (ou expectStatus).
//   tcp     — a porta aceita conexao.
//   process — o PID ainda existe (ultimo recurso, so para servicos que nao
//             expoem nada; e explicitamente o check mais fraco).
import net from 'node:net';
import { processoVivo } from './proc.mjs';

async function checarHttp(check, timeoutMs) {
  const inicio = Date.now();
  try {
    const resposta = await fetch(check.url, {
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'manual',
      headers: { 'user-agent': 'salutis-launcher/1' },
    });
    const esperado = Number.isFinite(check.expectStatus) ? check.expectStatus : null;
    const ok = esperado !== null ? resposta.status === esperado : resposta.status >= 200 && resposta.status < 400;
    return {
      ok,
      latencyMs: Date.now() - inicio,
      detalhe: ok ? `HTTP ${resposta.status}` : `HTTP ${resposta.status} (esperado ${esperado ?? '2xx/3xx'})`,
    };
  } catch (error) {
    return { ok: false, latencyMs: Date.now() - inicio, detalhe: `sem resposta (${error.name === 'TimeoutError' ? 'timeout' : error.message})` };
  }
}

function checarTcp(port, host, timeoutMs) {
  const inicio = Date.now();
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const finalizar = (ok, detalhe) => {
      socket.destroy();
      resolve({ ok, latencyMs: Date.now() - inicio, detalhe });
    };
    socket.setTimeout(timeoutMs, () => finalizar(false, 'timeout de conexao'));
    socket.once('connect', () => finalizar(true, `porta ${port} aceitando conexao`));
    socket.once('error', (error) => finalizar(false, error.message));
  });
}

/**
 * Executa o health check declarado do servico.
 * @returns {Promise<{ok: boolean, latencyMs: number, detalhe: string}>}
 */
export async function verificarSaude(service, { pid = null } = {}) {
  const check = service.healthCheck ?? { type: 'process' };
  const timeoutMs = service.healthTimeoutMs ?? 4000;
  if (check.type === 'http') return checarHttp(check, timeoutMs);
  if (check.type === 'tcp') return checarTcp(check.port ?? service.port, check.host ?? '127.0.0.1', timeoutMs);
  const vivo = processoVivo(pid);
  return { ok: vivo, latencyMs: 0, detalhe: vivo ? `processo ${pid} ativo` : 'processo ausente' };
}
