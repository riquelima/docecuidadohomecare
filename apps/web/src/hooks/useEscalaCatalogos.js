/**
 * hooks/useEscalaCatalogos.js
 *
 * Hook React que carrega os catálogos do Motor de Escalas em paralelo.
 * Usa o cache do EscalaEngine — na prática, 1 request por sessão para cada
 * catálogo, com fallback automático para o catálogo estático oficial.
 *
 * Uso:
 * ```jsx
 * const { tiposAtendimento, turnos, tiposEscala, loading } = useEscalaCatalogos();
 * // tiposAtendimento = [{ id, codigo, nome, ativo, ordem, ... }, ...]
 * ```
 *
 * Sprint M1 — Motor de Escalas Configurável
 */

import { useState, useEffect } from 'react';
import {
  listarTiposAtendimento,
  listarTurnos,
  listarTiposEscala,
} from '@/services/escalaEngineService';
import { TIPOS_ATENDIMENTO as TIPOS_CATALOGO_ESTATICO } from '@/lib/modalidadeAtendimento';

// ── Fallback: converte o catálogo estático oficial em array de registros mínimos ─
function tiposAtendimentoEstatico() {
  return Object.entries(TIPOS_CATALOGO_ESTATICO).map(([codigo, nome], i) => ({
    id:     `estatico_${codigo}`,
    codigo,
    nome,
    ativo:  true,
    ordem:  i + 1,
    cor:    null,
    icone:  null,
    fonte:  'catalogo_estatico',
  }));
}

export function useEscalaCatalogos({ carregarTurnos = false, carregarEscalas = false } = {}) {
  const [tiposAtendimento, setTiposAtendimento] = useState([]);
  const [turnos,           setTurnos]           = useState([]);
  const [tiposEscala,      setTiposEscala]      = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [erro,             setErro]             = useState(null);

  useEffect(() => {
    let cancelado = false;

    async function carregar() {
      try {
        setLoading(true);
        setErro(null);

        const promises = [listarTiposAtendimento()];
        if (carregarTurnos)  promises.push(listarTurnos());
        if (carregarEscalas) promises.push(listarTiposEscala());

        const resultados = await Promise.all(promises);
        if (cancelado) return;

        const ta = resultados[0];
        setTiposAtendimento(
          ta && ta.length > 0
            ? ta.sort((a, b) => (a.ordem ?? 99) - (b.ordem ?? 99))
            : tiposAtendimentoEstatico()
        );

        if (carregarTurnos && resultados[1]) {
          setTurnos(resultados[1].sort((a, b) => (a.ordem ?? 99) - (b.ordem ?? 99)));
        }
        if (carregarEscalas) {
          const idx = carregarTurnos ? 2 : 1;
          if (resultados[idx]) setTiposEscala(resultados[idx].sort((a, b) => (a.ordem ?? 99) - (b.ordem ?? 99)));
        }

      } catch (err) {
        if (cancelado) return;
        console.warn('[useEscalaCatalogos] Falha ao carregar catálogos, usando catálogo estático:', err?.message);
        setErro(err?.message || 'Erro ao carregar catálogos');
        setTiposAtendimento(tiposAtendimentoEstatico());
      } finally {
        if (!cancelado) setLoading(false);
      }
    }

    carregar();
    return () => { cancelado = true; };
  }, [carregarTurnos, carregarEscalas]);

  return { tiposAtendimento, turnos, tiposEscala, loading, erro };
}
