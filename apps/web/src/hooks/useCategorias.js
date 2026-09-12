/**
 * useCategorias.js — Hook para categorias_documento
 * Sprint Document Studio
 */
import { useState, useEffect, useCallback } from 'react';
import * as categoriasService from '@/services/categoriasService';

export function useCategorias({ apenasAtivas = true } = {}) {
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = apenasAtivas
        ? await categoriasService.listarAtivas()
        : await categoriasService.listarTodas();
      setCategorias(data);
    } catch (e) {
      console.error('[useCategorias]', e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [apenasAtivas]);

  useEffect(() => { carregar(); }, [carregar]);

  // Mapa slug → categoria para lookup rápido
  const porSlug = categorias.reduce((acc, c) => { acc[c.slug] = c; return acc; }, {});
  const porId   = categorias.reduce((acc, c) => { acc[c.id]   = c; return acc; }, {});

  return { categorias, loading, error, recarregar: carregar, porSlug, porId };
}
