/**
 * hooks/useObjetivosAtendimento.js
 * SDP-PO-006 Checkpoint 2 — carrega o catálogo de modelos de Objetivo do
 * Atendimento elegíveis (publicados e ativos) para o combo pesquisável do
 * Lead. Mesmo padrão estrutural de `useLeadCatalogos.js` (loading/estado
 * cancelável em unmount), mas SEM fallback estático: ao contrário dos
 * catálogos de Origem/Temperatura/Status, os textos aqui são conteúdo
 * comercial curado e versionado — inventar um fallback estático produziria
 * texto de objetivo não aprovado. Falha ou lista vazia deve aparecer como
 * estado vazio/erro real no combo, nunca como dado substituto.
 *
 * Uso:
 * ```jsx
 * const { modelos, loading, erro, recarregar } = useObjetivosAtendimento();
 * ```
 */
import { useCallback, useEffect, useState } from 'react';
import { listarModelosElegiveis } from '@/services/objetivoAtendimentoService';

export function useObjetivosAtendimento() {
  const [modelos, setModelos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async ({ signalCancelado } = {}) => {
    try {
      setLoading(true);
      setErro(null);
      const lista = await listarModelosElegiveis();
      if (signalCancelado?.()) return;
      setModelos(Array.isArray(lista) ? lista : []);
    } catch (err) {
      if (signalCancelado?.()) return;
      console.warn('[useObjetivosAtendimento] Falha ao carregar modelos de objetivo:', err?.message);
      setModelos([]);
      setErro(err?.message || 'Não foi possível carregar os objetivos do atendimento.');
    } finally {
      if (!signalCancelado?.()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;
    carregar({ signalCancelado: () => cancelado });
    return () => { cancelado = true; };
  }, [carregar]);

  return { modelos, loading, erro, recarregar: carregar };
}
