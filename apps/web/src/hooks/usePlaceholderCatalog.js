/**
 * usePlaceholderCatalog.js — Hook para placeholder_catalog
 * Sprint Document Studio
 */
import { useState, useEffect, useCallback } from 'react';
import * as placeholderCatalogService from '@/services/placeholderCatalogService';

export function usePlaceholderCatalog({ categoriaSlug = null } = {}) {
  const [placeholders, setPlaceholders] = useState([]);
  const [namespaces,   setNamespaces]   = useState([]);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filtros = {};
      if (categoriaSlug) filtros.categoria = categoriaSlug;
      const data = await placeholderCatalogService.listarAtivos(filtros);
      setPlaceholders(data);

      // Extrair namespaces únicos
      const ns = [...new Set(data.map(p => p.namespace))].sort();
      setNamespaces(ns);
    } catch (e) {
      console.error('[usePlaceholderCatalog]', e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [categoriaSlug]);

  useEffect(() => { carregar(); }, [carregar]);

  // Agrupado por namespace — útil para renderizar o painel
  const porNamespace = placeholders.reduce((acc, ph) => {
    const ns = ph.namespace || 'OUTROS';
    if (!acc[ns]) acc[ns] = [];
    acc[ns].push(ph);
    return acc;
  }, {});

  return { placeholders, namespaces, porNamespace, loading, error, recarregar: carregar };
}
