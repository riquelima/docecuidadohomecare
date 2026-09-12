import { useState, useEffect } from 'react';

/**
 * useDebouncedValue — retorna uma versão "atrasada" de um valor: só atualiza
 * depois que ele parar de mudar por `delay` ms. Uso típico: campo de busca,
 * para não disparar uma requisição a cada tecla digitada.
 *
 * BUG-023 (2026-07-09): antes, o debounce era aplicado direto na chamada de
 * fetch (`useEffect(() => setTimeout(fetchX, 300), [fetchX])`), o que também
 * atrasava o primeiro carregamento da página — sem motivo, já que não há
 * nada para "esperar assentar" numa primeira chamada. Isso fazia a tabela
 * ficar em Skeleton até 300ms além do necessário a cada troca de rota,
 * enquanto cards de indicador (sem debounce) já mostravam dados reais —
 * esse assentamento em camadas era percebido como um "véu" passageiro.
 *
 * Com este hook, o debounce fica isolado no valor de busca. O fetch em si
 * nunca é atrasado artificialmente: dispara imediatamente no mount e em
 * qualquer mudança de página/filtro/ordenação — só a busca digitada tem
 * delay, e é exatamente ali que o delay faz sentido.
 *
 * Uso:
 *   const debouncedSearch = useDebouncedValue(search, 300);
 *   // usar debouncedSearch (não search) dentro do useCallback de fetch
 */
export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export default useDebouncedValue;
