/**
 * hooks/useRealtimeSubscription.js
 *
 * FASE 4 — REALTIME FOUNDATION (Night Shift, 26/08/2026).
 *
 * Hook de ciclo de vida por COMPONENTE (não por app inteiro) para a
 * Realtime Foundation — mesmo idioma já usado em
 * `useSmartHeaderData.js:99-111` (assina dentro de `useEffect`, devolve
 * função de cleanup que desinscreve): mount → subscribe; unmount →
 * unsubscribe. Troca de `collectionName`/`topic` reassina automaticamente.
 *
 * Não conecta nenhum domínio (Financeiro/Escalas/Alertas/...) — isso é
 * Fase 5. Este hook é infraestrutura genérica reutilizável por qualquer
 * consumidor futuro.
 *
 * @example
 *   useRealtimeSubscription('pagamentos', '*', (payload) => {
 *     // payload = { action: 'create'|'update'|'delete', record: {...} }
 *     // Nunca usar payload.record como novo estado direto — só como
 *     // GATILHO de invalidação/refetch (ver sequenceGuard.js).
 *     invalidarERefazerBusca();
 *   });
 */
import { useEffect, useRef } from 'react';
import { realtimeFoundation } from '@/lib/realtimeFoundation';

/**
 * @param {string|null|undefined} collectionName — null/undefined desativa
 *   a assinatura (não assina, não desassina nada — útil para gating por
 *   feature flag/role sem se preocupar em não chamar o hook).
 * @param {string} topic
 * @param {(payload: {action:string, record:object}) => void} handler
 * @param {import('pocketbase').SendOptions} [options]
 */
export function useRealtimeSubscription(collectionName, topic, handler, options) {
  // Ref para sempre chamar a versão mais recente do handler sem precisar
  // reassinar a cada render (o `useEffect` só reage a mudança real de
  // collectionName/topic/options) — mesmo idioma de "callback ref"
  // padrão em hooks deste repositório.
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  const optionsKey = options ? JSON.stringify(options) : '';

  useEffect(() => {
    if (!collectionName || !topic) return undefined;

    const unsubscribe = realtimeFoundation.subscribe(
      collectionName,
      topic,
      (payload) => handlerRef.current?.(payload),
      options
    );

    return () => {
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionName, topic, optionsKey]);
}
