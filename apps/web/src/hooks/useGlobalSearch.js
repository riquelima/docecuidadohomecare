/**
 * useGlobalSearch.js — controlador da Busca Global (Ctrl+K), Fase 1 + 1.1.
 *
 * Único ponto de estado da feature: abre/fecha o Smart Header no modo busca,
 * gerencia o termo digitado (com debounce via `useDebouncedValue`, hook já
 * existente neste projeto — nenhum debounce novo foi inventado), chama o
 * `GlobalSearchEngine` e expõe a navegação por teclado (↑↓/Tab/Enter/Esc)
 * pedida na especificação.
 *
 * Usado por `components/Header.jsx` (único dono do estado — passado como
 * props para `HeaderGlobalSearchTrigger`, `GlobalSearchBar` e
 * `GlobalSearchResultsPanel`, que são 100% controlados/burros).
 *
 * Cancelamento de requisições desatualizadas: cada chamada ao Engine carrega
 * um token (`requestIdRef`); se o usuário digitar de novo antes da resposta
 * anterior voltar, o resultado antigo é descartado ao chegar (nunca
 * "pisca" um resultado velho por cima do termo novo).
 *
 * Fase 1.1 (refinamento/homologação) — adições, sem alterar a API pública
 * do `GlobalSearchEngine` (`runGlobalSearch`/`clearGlobalSearchCache`
 * continuam exatamente como estavam):
 *   - "Estado inicial" (Ctrl+K sem query): monta `groups` localmente a
 *     partir de Favoritos (`searchFavorites.js`) + Recentes
 *     (`searchHistory.js`) + Comandos Rápidos (`CommandsProvider.listAll`)
 *     — nunca chama o Engine para isso (não é uma "busca", é uma vitrine).
 *   - Favoritar/desfavoritar (`toggleFavorite`) — qualquer item de
 *     resultado (página/comando/registro) pode ser fixado.
 *   - Histórico — todo item selecionado é registrado via
 *     `addRecentSearch` antes de navegar.
 *   - Preload dos Providers logo que a Busca Global é montada (mesmo
 *     timing de "após login" — `Header.jsx` só existe depois do login).
 *   - Estado de erro dedicado (`error`) — distinto de "sem resultados".
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { runGlobalSearch } from '@/lib/globalSearch/GlobalSearchEngine';
import { registerDefaultSearchProviders, preloadSearchProviders } from '@/lib/globalSearch/providers';
import CommandsProvider from '@/lib/globalSearch/providers/CommandsProvider';
import { getFavorites, isFavorite, toggleFavorite as toggleFavoriteEntry } from '@/lib/globalSearch/searchFavorites';
import { getRecentSearches, addRecentSearch } from '@/lib/globalSearch/searchHistory';

const DEBOUNCE_MS = 300;

/** Achata os grupos em uma lista única, preservando limites de grupo — usado pela navegação por teclado (↑↓ atravessa tudo, Tab pula para o próximo grupo). */
function flattenGroups(groups) {
  const flat = [];
  groups.forEach((group, groupIndex) => {
    group.items.forEach((item, itemIndex) => {
      flat.push({ item, groupIndex, itemIndex });
    });
  });
  return flat;
}

/**
 * Fase 1.1 — "Estado inicial": Favoritos, Recentes e Comandos Rápidos.
 * Nunca chama o Engine (não é uma busca por termo) — lê direto das 3
 * fontes locais. "Atalhos" (a 4ª seção pedida) é estático e não navegável,
 * por isso é responsabilidade só do componente de apresentação
 * (`GlobalSearchResultsPanel.jsx`), não deste hook.
 */
function buildEmptyStateGroups(role) {
  const groups = [];

  const favoritos = getFavorites();
  if (favoritos.length) {
    groups.push({ id: 'favoritos', label: 'Favoritos', icon: 'Star', items: favoritos });
  }

  // PREMIUM DO PAINEL, 5ª rodada (2026-08-04) — pedido do usuário: inverter
  // as colunas do estado inicial ("comandos rápidos à esquerda, recentes à
  // direita"). O painel renderiza estes grupos em CSS multi-coluna
  // (`columns-1 sm:columns-2`, `GlobalSearchResultsPanel.jsx`), que preenche
  // as colunas NA ORDEM em que os grupos chegam aqui — por isso a ordem de
  // `groups.push(...)` é o que decide qual grupo cai na coluna esquerda
  // (1º) e qual cai na direita (2º). "Comandos Rápidos" passou a ser
  // empurrado ANTES de "Recentes" (ordem só entre esses dois — Favoritos
  // continua primeiro de todos, quando existir).
  const comandos = CommandsProvider.listAll(role);
  if (comandos.length) {
    groups.push({ id: 'comandos-rapidos', label: 'Comandos Rápidos', icon: 'Zap', items: comandos });
  }

  const recentes = getRecentSearches();
  if (recentes.length) {
    groups.push({ id: 'recentes', label: 'Recentes', icon: 'History', items: recentes.slice(0, 8) });
  }

  return groups;
}

export function useGlobalSearch() {
  const navigate = useNavigate();
  const { role } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [activeFlatIndex, setActiveFlatIndex] = useState(0);
  // Fase 1.1 — incrementado a cada toggleFavorite(); só existe pra forçar
  // o "estado inicial" (que lê getFavorites() por valor, não por
  // referência reativa) a recalcular enquanto o usuário favorita/
  // desfavorita algo com o campo de busca vazio.
  const [favoritesTick, setFavoritesTick] = useState(0);

  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const requestIdRef = useRef(0);

  const debouncedQuery = useDebouncedValue(query, DEBOUNCE_MS);
  const flatItems = useMemo(() => flattenGroups(groups), [groups]);
  // Fase 1.1 — "sem flicker": a decisão entre "estado inicial" e "busca" usa
  // o valor IMEDIATO de `query` (não o debounced) — limpar o campo (ou
  // fechar/reabrir a busca rapidamente, que passa por `close()` → `setQuery('')`)
  // deve mostrar Favoritos/Recentes/Comandos NA HORA, sem esperar os 300ms
  // do debounce assentarem. O texto usado na chamada ao Engine em si
  // continua vindo de `debouncedQuery` (é só ISSO que é debounced — ver
  // efeito abaixo).
  const trimmedQuery = query.trim();
  const hasQuery = trimmedQuery.length > 0;
  const debouncedTrimmed = debouncedQuery.trim();

  // Registra os Providers (Fase 1 + 1.1) uma única vez (idempotente — ver
  // providers/index.js) e aquece os caches em segundo plano ("preload dos
  // providers após login" — Header.jsx só monta depois do login, então
  // este é o ponto mais cedo possível sem tocar em AuthContext.js).
  useEffect(() => {
    registerDefaultSearchProviders();
    preloadSearchProviders(role);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- preload é best-effort, não precisa re-rodar a cada render por `role` mudar de referência
  }, []);

  // Dispara a busca sempre que o termo (já com debounce) muda, só enquanto
  // aberto — fechar a busca não deve continuar gastando rede em segundo plano.
  useEffect(() => {
    if (!isOpen) return undefined;

    if (!hasQuery) {
      // Fase 1.1 — estado inicial (sem query): Favoritos/Recentes/Comandos,
      // montado localmente, sem chamar o Engine. Baseado no `query` IMEDIATO
      // (ver comentário acima) — nunca fica preso mostrando um resultado de
      // busca velho enquanto o debounce ainda não assentou em ''.
      setGroups(buildEmptyStateGroups(role));
      setLoading(false);
      setError(false);
      setActiveFlatIndex(0);
      return undefined;
    }

    if (!debouncedTrimmed) {
      // Há texto digitado (`hasQuery` true), mas o debounce ainda não
      // assentou nele (ex.: 1ª tecla, ainda dentro da janela de 300ms) —
      // não chama o Engine ainda; o efeito roda de novo quando
      // `debouncedQuery` alcançar o valor atual.
      return undefined;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError(false);

    let cancelled = false;
    runGlobalSearch(debouncedTrimmed, { role })
      .then((result) => {
        // Descarta resposta obsoleta — o usuário já digitou algo mais novo
        // (requisição desatualizada, requisito de performance).
        if (cancelled || requestIdRef.current !== requestId) return;
        setGroups(result.groups);
        setActiveFlatIndex(0);
      })
      .catch(() => {
        if (cancelled || requestIdRef.current !== requestId) return;
        // GlobalSearchEngine já tolera falha de Provider individual
        // (Promise.allSettled) — chegar aqui é um erro inesperado (ex.:
        // bug de runtime). Estado de erro dedicado, distinto de "sem
        // resultados" (requisito Fase 1.1: "Adicionar: Skeleton, Sem
        // resultados, Erro").
        setGroups([]);
        setError(true);
      })
      .finally(() => {
        if (cancelled || requestIdRef.current !== requestId) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hasQuery, debouncedTrimmed, isOpen, role, favoritesTick]);

  const open = useCallback(() => {
    setIsOpen(true);
    // Foco automático + seleção do texto existente (requisito Ctrl+K) —
    // agendado após o próximo paint, o campo já está montado nesse ponto
    // (SmartHeader → GlobalSearchBar troca de lugar no mesmo tick de estado).
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setQuery('');
    setGroups([]);
    setError(false);
    setActiveFlatIndex(0);
  }, []);

  const toggle = useCallback(() => {
    if (isOpen) close();
    else open();
  }, [isOpen, close, open]);

  const selectItem = useCallback((item) => {
    if (!item?.route) return;
    // Fase 1.1 — Histórico: todo item efetivamente aberto pela busca vira
    // "recente" (best-effort, nunca bloqueia a navegação).
    addRecentSearch(item);
    close();
    navigate(item.route);
  }, [close, navigate]);

  // Fase 1.1 — Favoritos: alterna o estado de favorito de um item (página,
  // comando ou registro — mesmo shape de resultado de qualquer Provider).
  // Não fecha a busca nem navega — o usuário continua na mesma tela.
  const toggleFavoriteItem = useCallback((item) => {
    toggleFavoriteEntry(item);
    setFavoritesTick((tick) => tick + 1);
  }, []);

  const isFavoriteItem = useCallback((item) => isFavorite(item), []);

  // Atalho global Ctrl+K/Cmd+K e evento dc_open_global_search (drawer mobile).
  useEffect(() => {
    const onKeyDown = (event) => {
      const isTogglePressed = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
      if (isTogglePressed) {
        event.preventDefault();
        if (isOpen) close();
        else open();
        return;
      }
      if (event.key === 'Escape' && isOpen) {
        close();
      }
    };
    const onOpenEvent = () => open();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('dc_open_global_search', onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('dc_open_global_search', onOpenEvent);
    };
  }, [isOpen, open, close]);

  // Clique fora fecha a busca e restaura o Smart Header.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onMouseDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        close();
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [isOpen, close]);

  // Navegação por teclado dentro do campo: ↑↓ (percorre todos os
  // resultados), Tab (pula para o primeiro item do próximo grupo), Enter
  // (abre o resultado ativo).
  const handleInputKeyDown = useCallback((event) => {
    if (!flatItems.length) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveFlatIndex((current) => (current + 1) % flatItems.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveFlatIndex((current) => (current - 1 + flatItems.length) % flatItems.length);
      return;
    }
    if (event.key === 'Tab' && !event.shiftKey) {
      const currentGroupIndex = flatItems[activeFlatIndex]?.groupIndex ?? 0;
      const nextGroupFirstIndex = flatItems.findIndex((entry) => entry.groupIndex > currentGroupIndex);
      if (nextGroupFirstIndex !== -1) {
        event.preventDefault();
        setActiveFlatIndex(nextGroupFirstIndex);
      }
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const active = flatItems[activeFlatIndex];
      if (active) selectItem(active.item);
    }
  }, [flatItems, activeFlatIndex, selectItem]);

  return {
    isOpen,
    query,
    setQuery,
    groups,
    loading,
    error,
    activeFlatIndex,
    setActiveFlatIndex,
    flatItems,
    inputRef,
    containerRef,
    open,
    close,
    toggle,
    selectItem,
    handleInputKeyDown,
    // Fase 1.1
    toggleFavoriteItem,
    isFavoriteItem,
  };
}

export default useGlobalSearch;
