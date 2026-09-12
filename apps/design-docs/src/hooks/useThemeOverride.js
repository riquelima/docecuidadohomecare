import { useCallback, useEffect, useState } from 'react';

/**
 * useThemeOverride — sobrescrita de token para a demonstração do Tema Global
 * ============================================================================
 * DS v1.0.0 · ADR-DS-002.
 *
 * **Não reutiliza o Configuration Engine do ERP.** Esta é uma implementação
 * própria da doc app, de propósito: a demonstração precisa mostrar o
 * MECANISMO — escrever custom property no elemento raiz e ver os componentes
 * repintarem — sem arrastar a cadeia de preferências, cache e persistência do
 * produto para dentro da documentação.
 *
 * O mecanismo é o mesmo que `applyThemeToDom()` usa em produção:
 * `documentElement.style.setProperty()`. Remover a propriedade devolve a
 * identidade congelada — que é exatamente como "Restaurar Tema Oficial"
 * funciona no ERP.
 */
export function useThemeOverride() {
  const [overrides, setOverrides] = useState({});

  useEffect(() => {
    const raiz = document.documentElement;
    Object.entries(overrides).forEach(([token, valor]) => {
      if (valor) raiz.style.setProperty(token, valor);
      else raiz.style.removeProperty(token);
    });
  }, [overrides]);

  // Ao sair da página, a identidade congelada volta — a demonstração não
  // pode vazar para o resto da documentação.
  useEffect(
    () => () => {
      const raiz = document.documentElement;
      Object.keys(overrides).forEach((token) => raiz.style.removeProperty(token));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const definir = useCallback((token, valor) => {
    setOverrides((atual) => ({ ...atual, [token]: valor }));
  }, []);

  const restaurar = useCallback(() => {
    const raiz = document.documentElement;
    setOverrides((atual) => {
      Object.keys(atual).forEach((token) => raiz.style.removeProperty(token));
      return {};
    });
  }, []);

  return { overrides, definir, restaurar };
}
