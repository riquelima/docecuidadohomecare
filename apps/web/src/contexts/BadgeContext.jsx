import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

/**
 * BadgeContext — arquitetura de contadores por módulo.
 *
 * Como usar:
 *
 * 1. Para PUBLICAR um contador (dentro de uma página/hook):
 *    ```js
 *    import { useBadgeRegistrar } from '@/contexts/BadgeContext';
 *    useBadgeRegistrar('/alertas', alertasNaoLidos);
 *    ```
 *
 * 2. Para LER um contador (no Sidebar via useBadgeContext):
 *    ```js
 *    const { counts } = useBadgeContext();
 *    const total = counts['/alertas'] ?? 0;
 *    ```
 *
 * O contexto tem um valor padrão seguro — funciona sem BadgeProvider,
 * retornando counts vazio e register como no-op.
 */

const BadgeContext = createContext({
  counts: {},
  register: () => {},
});

export const BadgeProvider = ({ children }) => {
  const [counts, setCounts] = useState({});

  const register = useCallback((path, count) => {
    setCounts(prev => {
      const next = typeof count === 'number' ? Math.max(0, count) : 0;
      // Evita re-render se o valor não mudou
      if (prev[path] === next) return prev;
      return { ...prev, [path]: next };
    });
  }, []);

  return (
    <BadgeContext.Provider value={{ counts, register }}>
      {children}
    </BadgeContext.Provider>
  );
};

/** Contexto completo — usado pelo Sidebar para ler todos os counts */
export const useBadgeContext = () => useContext(BadgeContext);

/**
 * Hook para módulos publicarem seu contador de badge.
 *
 * @param {string} path - Rota do módulo (ex: '/alertas')
 * @param {number} count - Quantidade a exibir (0 = sem badge)
 *
 * Exemplo de uso em AlertasPage.jsx:
 * ```js
 * const alertasPendentes = alertas.filter(a => !a.resolvido).length;
 * useBadgeRegistrar('/alertas', alertasPendentes);
 * ```
 */
export const useBadgeRegistrar = (path, count) => {
  const { register } = useBadgeContext();
  useEffect(() => {
    if (path) register(path, count ?? 0);
  }, [path, count, register]);
};

export default BadgeContext;
