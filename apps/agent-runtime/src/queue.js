// queue.js - consumo de uma fila de trabalho por POLLING.
//
// DESVIO DE DESENHO DOCUMENTADO (docs/ai/IOPS-IMPLEMENTATION.md
// "Desvios do desenho da Missao 003"): `RUNTIME-DECISION.md` recomendava
// assinatura Realtime (mesmo mecanismo que `CoberturaView.jsx` ja usa).
// Esta implementacao inicial usa polling simples por ser mais facil de
// testar/operar e reduzir risco nesta primeira entrega - a fila e pequena
// (fila de trabalho, nao um feed de eventos de alto volume) e o atraso de
// deteccao (intervalo de poll, default 5s) e aceitavel para um piloto
// shadow (nao ha SLA de tempo real). Trocar para assinatura Realtime no
// futuro NAO exige mudar `iopsAgent.js`/`iescAgent.js` - so este arquivo.
//
// GATE 1 (retry): itens com status='pending' e attempt_count < maxAttempts
// sao reprocessados; ao exceder maxAttempts, o item vai para 'error'
// (terminal - nunca mais retry automatico, exige revisao humana).
//
// GENERALIZACAO ADITIVA (Missao 007, Etapa 6): todas as funcoes abaixo
// aceitam um `filaCollection` opcional (default 'agent_fila_analise' -
// COMPORTAMENTO IDENTICO ao da Missao 004/005, nenhuma chamada existente
// do IOPS precisa mudar) para que o IESC (`agent_gatilho_iesc`, migration
// 227) possa reusar o MESMO mecanismo de polling/retry/GATE 1 sem duplicar
// nenhuma linha - ver docs/ai/TOOL-GOVERNANCE.md para o
// racional geral de generalizacao aditiva ja usado em `env.js`/
// `pocketbaseClientOverride.js` (Missao 006, D-025).
const FILA_DEFAULT = 'agent_fila_analise';

export async function buscarProximoPendente(pb, filaCollection = FILA_DEFAULT) {
  try {
    return await pb.collection(filaCollection).getFirstListItem(
      'status = "pending"',
      { sort: '+created', $autoCancel: false }
    );
  } catch (err) {
    if (err && err.status === 404) return null; // fila vazia
    throw err;
  }
}

export async function marcarProcessando(pb, item, filaCollection = FILA_DEFAULT) {
  return pb.collection(filaCollection).update(item.id, { status: 'processing' });
}

export async function marcarSucesso(pb, item, filaCollection = FILA_DEFAULT) {
  return pb.collection(filaCollection).update(item.id, {
    status: 'done',
    processed_at: new Date().toISOString(),
  });
}

export async function marcarFalha(pb, item, error, maxAttempts, filaCollection = FILA_DEFAULT) {
  const attempts = (item.attempt_count || 0) + 1;
  const terminal = attempts >= maxAttempts;
  return pb.collection(filaCollection).update(item.id, {
    status: terminal ? 'error' : 'pending',
    attempt_count: attempts,
    error: String(error && error.message ? error.message : error).slice(0, 2000),
    processed_at: terminal ? new Date().toISOString() : '',
  });
}

/**
 * Loop de polling. `onItem(item)` deve retornar sem lancar em sucesso.
 * `isAtivo()` e checado a cada iteracao - GATE de rollback: quando o
 * agente e desativado (`agentes_tecnicos.ativo=false`), as leituras param
 * de funcionar por rule (`is_agente_iops`/`is_agente_iesc`) e este loop
 * passa a falhar tudo como erro de auth - `isAtivo()` permite parar o loop
 * de forma limpa ANTES disso, sem esperar a fila falhar.
 */
export async function iniciarLoop({ pb, onItem, isAtivo, pollIntervalMs, signal, filaCollection = FILA_DEFAULT }) {
  while (!signal?.aborted) {
    let ativo = true;
    try { ativo = await isAtivo(); } catch { ativo = false; }
    if (!ativo) {
      await sleep(pollIntervalMs, signal);
      continue;
    }
    const item = await buscarProximoPendente(pb, filaCollection).catch(() => null);
    if (!item) {
      await sleep(pollIntervalMs, signal);
      continue;
    }
    await onItem(item);
  }
}

function sleep(ms, signal) {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener?.('abort', () => { clearTimeout(t); resolve(); }, { once: true });
  });
}
