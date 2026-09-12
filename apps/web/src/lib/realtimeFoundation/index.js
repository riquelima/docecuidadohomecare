/**
 * realtimeFoundation/index.js
 *
 * Ponto de entrada público da Realtime Foundation (Fase 4 — Night Shift,
 * 26/08/2026).
 *
 * EXPORTAÇÕES:
 *   realtimeFoundation — singleton (use este em toda a aplicação; a
 *                        classe também é exportada para testes/instâncias
 *                        isoladas).
 *   ESTADOS_CONEXAO    — enum de estados de conexão.
 *   RealtimeFoundation — a classe (para testes com PocketBase mockado).
 *   createSequenceGuard — utilitário de proteção contra eventos/refetches
 *                        fora de ordem (política validada na POC4).
 *
 * USO (a partir da Fase 5 — nenhum motor assina nada ainda nesta fase):
 *
 *   import { realtimeFoundation, createSequenceGuard } from '@/lib/realtimeFoundation';
 *
 *   const guard = createSequenceGuard();
 *   const unsubscribe = realtimeFoundation.subscribe('pagamentos', '*', async () => {
 *     const geracao = guard.next();
 *     const dados = await refetch();               // nunca usa o payload do evento
 *     if (!guard.isCurrent(geracao)) return;        // resposta obsoleta — descarta
 *     aplicarNoEstado(dados);
 *   });
 *   // No unmount/logout: unsubscribe();
 *
 * Em componentes React, prefira o hook `useRealtimeSubscription`
 * (`@/hooks/useRealtimeSubscription.js`), que já encapsula o padrão
 * mount→subscribe / unmount→unsubscribe.
 */

import RealtimeFoundation from './RealtimeFoundation';

export const realtimeFoundation = new RealtimeFoundation();

export { default as RealtimeFoundation } from './RealtimeFoundation';
export { ESTADOS_CONEXAO } from './connectionState';
export { createSequenceGuard } from './sequenceGuard';
