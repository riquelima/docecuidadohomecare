/**
 * realtimeFoundation/connectionState.js
 *
 * Estados possíveis do ciclo de vida da conexão Realtime. Arquivo leaf
 * (zero imports) — mesma convenção de `domainEvents/logger.js`.
 *
 * DESCONECTADO  — nenhuma subscrição ativa, ou logout/cleanup acabou de rodar.
 * CONECTANDO    — primeira tentativa de conexão desta "sessão" de subscrições
 *                 (ainda não conectou nenhuma vez desde o último cleanup).
 * CONECTADO     — evento `PB_CONNECT` recebido — conexão confirmada pelo servidor.
 * RECONECTANDO  — a conexão caiu (`onDisconnect` com subscrições ainda ativas)
 *                 e o SDK está tentando reconectar sozinho (backoff interno).
 *
 * Fase 4 — Realtime Foundation (Night Shift, 26/08/2026)
 */

export const ESTADOS_CONEXAO = Object.freeze({
  DESCONECTADO: 'desconectado',
  CONECTANDO: 'conectando',
  CONECTADO: 'conectado',
  RECONECTANDO: 'reconectando',
});
