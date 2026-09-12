/**
 * realtimeFoundation/logger.js
 *
 * Logger centralizado da Realtime Foundation. ZERO imports — leaf node,
 * mesma convenção de `domainEvents/logger.js`.
 *
 * REGRA DE SEGURANÇA (Fase 4, diretiva #12 — Observabilidade):
 *   NUNCA logar o conteúdo de `record` (payload de dados vindo do
 *   PocketBase). Este sistema é um ERP de Home Care — registros de
 *   `pacientes`, `contratos`, `atendimentos` etc. podem conter dados
 *   pessoais/sensíveis. Este logger só emite METADADOS de operação:
 *   nome da collection, tópico, ação (create/update/delete) e o `id` do
 *   registro (identificador, não dado clínico/pessoal) — nunca os campos
 *   do registro em si. Nenhuma função abaixo aceita ou imprime `record`.
 *
 * Nenhum console.* deve existir fora deste arquivo no módulo realtimeFoundation.
 *
 * Fase 4 — Realtime Foundation (Night Shift, 26/08/2026)
 */

const PREFIX = '[RealtimeFoundation]';
const _ts = () => new Date().toISOString();

export function logConectado() {
  console.info(`${PREFIX} | CONNECTED | ${_ts()}`);
}

export function logDesconectado() {
  console.info(`${PREFIX} | DISCONNECTED | ${_ts()}`);
}

export function logReconectando() {
  console.info(`${PREFIX} | RECONNECTING | ${_ts()}`);
}

export function logSubscribe(collectionName, topic, totalHandlers) {
  console.info(`${PREFIX} | SUBSCRIBE | collection=${collectionName} | topic=${topic} | handlers=${totalHandlers} | ${_ts()}`);
}

export function logUnsubscribe(collectionName, topic, totalHandlers) {
  console.info(`${PREFIX} | UNSUBSCRIBE | collection=${collectionName} | topic=${topic} | handlers=${totalHandlers} | ${_ts()}`);
}

export function logEventoRecebido(collectionName, topic, acao, registroId) {
  console.info(`${PREFIX} | EVENT_RECEIVED | collection=${collectionName} | topic=${topic} | action=${acao ?? 'desconhecida'} | recordId=${registroId ?? '-'} | ${_ts()}`);
}

export function logEventoRejeitado(chave) {
  console.info(`${PREFIX} | EVENT_REJECTED | chave=${chave} | motivo=sem_handlers_registrados | ${_ts()}`);
}

export function logErroHandler(collectionName, topic, err) {
  console.error(`${PREFIX} | HANDLER_ERROR | collection=${collectionName} | topic=${topic} | erro=${err?.message || String(err)} | ${_ts()}`);
}

export function logCleanup(totalCleanups) {
  console.info(`${PREFIX} | CLEANUP | totalCleanupsNestaInstancia=${totalCleanups} | ${_ts()}`);
}

export function logAviso(mensagem, contexto = {}) {
  console.warn(`${PREFIX} | AVISO | ${mensagem} | ${JSON.stringify(contexto)} | ${_ts()}`);
}

export function logInfo(mensagem, contexto = {}) {
  console.info(`${PREFIX} | INFO | ${mensagem} | ${JSON.stringify(contexto)} | ${_ts()}`);
}
