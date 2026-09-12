import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getTableDefault } from '@/lib/tableDefaults';

/**
 * useDataTableController — Padrão Oficial de Tabelas do Salutis Care OS
 * (sprint "Infraestrutura Única de Tabelas", 2026-07-12).
 *
 * Controlador único de estado de tabela: paginação, ordenação, busca,
 * filtros e persistência por usuário. Substitui a implementação manual
 * (sortField/sortDir/page/perPage/handleSort) que antes era copiada e
 * colada em cada página. A API pública (o que o hook retorna) é IDÊNTICA
 * nos dois modos abaixo — a página que o consome nunca precisa saber qual
 * modo está em uso para renderizar `SortIcon`/`TablePagination`/`ClickableRow`.
 *
 * ## Modo `server` (default)
 * Para tabelas com paginação real no backend (PocketBase `getList`). O
 * controller chama `fetchFn({page, perPage, sort, search, filters})` a
 * cada mudança de estado; a página só precisa saber montar o filtro
 * PocketBase a partir de `search`/`filters` (normalmente um wrapper fino
 * sobre `service.listarPaginado`).
 *
 * ## Modo `client`
 * Para telas onde a Lista (tabela) e outra visão (ex.: Kanban) DEVEM
 * compartilhar exatamente a mesma fonte de dados em memória — regra já
 * documentada em LeadsPage/ContratosPage/PropostasPage ("Kanban e Lista
 * compartilham EXATAMENTE a mesma fonte de dados, buscada uma única vez").
 * Nesse modo o controller NUNCA busca dados sozinho: recebe `sourceData`
 * (o array já carregado pela página, o mesmo que alimenta o Kanban) e
 * aplica busca/filtro/ordenação/paginação em memória sobre ele, sem criar
 * uma segunda fonte de verdade. A arquitetura fica pronta para uma futura
 * migração completa desses módulos para `server` (Lista + Kanban juntos),
 * mas essa migração está fora deste escopo.
 *
 * FLUXO (sempre nesta ordem, nos dois modos):
 *   dados → pesquisa → filtros → ordenação → paginação
 *
 * PERSISTÊNCIA: reaproveita a infraestrutura já existente de preferências
 * (PreferencesContext → configurationEngine → user_preferences), sob o
 * caminho `modules.<module>.tabela`. Nenhuma infraestrutura nova de
 * persistência foi criada.
 *
 * @param {object} config
 * @param {string} config.module Namespace do módulo — ver `lib/tableDefaults.js`.
 * @param {'server'|'client'} [config.mode='server']
 * @param {Function} [config.fetchFn] (modo server) ver descrição acima.
 * @param {any[]} [config.sourceData] (modo client) array já carregado pela página.
 * @param {boolean} [config.sourceLoading=false] (modo client) loading do fetch feito pela página.
 * @param {(item:any, ctx:{search:string, filters:object}) => boolean} [config.filterFn]
 *   (modo client) aplica busca/filtros item a item — lógica de negócio fica na página.
 * @param {(item:any, field:string) => any} [config.getSortValue]
 *   (modo client) extrai o valor comparável de um campo (default: `item[field]`).
 * @param {Function} [config.onRefetch] (modo client) chamado quando algo pede `refetch()` —
 *   normalmente o `load()` que a página já usa para recarregar `sourceData`.
 * @param {object} [config.initialFilters]
 * @param {number} [config.initialPerPage=20]
 * @param {number} [config.searchDebounceMs=300]
 * @param {any[]} [config.deps=[]] Dependências extras que re-disparam o fetch (modo server).
 */
export function useDataTableController({
  module,
  mode = 'server',
  fetchFn,
  sourceData,
  sourceLoading = false,
  filterFn,
  getSortValue,
  onRefetch,
  initialFilters = {},
  initialPerPage = 20,
  searchDebounceMs = 300,
  deps = [],
}) {
  const { preferences, updatePreference, loading: prefsLoading } = usePreferences();
  const saved = preferences?.modules?.[module]?.tabela;
  const def = getTableDefault(module);

  const [sortField, setSortField] = useState(saved?.sortField ?? def.field);
  const [sortDir, setSortDir] = useState(saved?.sortDir ?? def.dir);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(saved?.perPage ?? initialPerPage);
  const [search, setSearch] = useState(saved?.search ?? '');
  const [filters, setFilters] = useState({ ...initialFilters, ...(saved?.filters ?? {}) });

  // Estado de dados — só usado no modo `server`; no modo `client` os dados
  // vêm de `sourceData` (derivados via useMemo mais abaixo).
  const [serverData, setServerData] = useState([]);
  const [serverLoading, setServerLoading] = useState(mode === 'server');
  const [serverTotalPages, setServerTotalPages] = useState(1);
  const [serverTotalItems, setServerTotalItems] = useState(0);

  const debouncedSearch = useDebouncedValue(search, searchDebounceMs);
  const hydrated = useRef(false);
  const filtersKey = JSON.stringify(filters);

  // Hidrata 1x a partir da preferência salva, assim que ela terminar de
  // carregar (evita sobrescrever o default com um objeto vazio/loading e
  // evita sobrescrever o que o usuário já esteja digitando nesta sessão).
  useEffect(() => {
    if (prefsLoading || hydrated.current) return;
    hydrated.current = true;
    if (saved?.sortField) setSortField(saved.sortField);
    if (saved?.sortDir) setSortDir(saved.sortDir);
    if (saved?.perPage) setPerPage(saved.perPage);
    if (saved?.search) setSearch(saved.search);
    if (saved?.filters) setFilters((f) => ({ ...f, ...saved.filters }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefsLoading]);

  // Desempate alfabético (2026-07-13): quando o módulo declara `secondary`
  // em tableDefaults.js, ele é anexado como segundo critério de ordenação
  // no PocketBase, sempre ASC, para que linhas empatadas na coluna principal
  // (ex.: mesma Categoria) apareçam em ordem alfabética, e não na ordem
  // arbitrária de retorno do banco. Ignorado quando não há `secondary` ou
  // quando já é o próprio campo ordenado (evita "categoria,categoria").
  const secondaryField = def?.secondary;
  const sortString = (sortDir === 'desc' ? `-${sortField}` : sortField)
    + (secondaryField && secondaryField !== sortField ? `,${secondaryField}` : '');

  // ── Modo server: busca no backend a cada mudança de estado ────────────────
  // TEMPORÁRIO — INVESTIGAÇÃO (2026-07-13): mesma instrumentação de
  // pbClient.js#paginado, ver comentário lá. Ativar/desativar com
  // localStorage.setItem/removeItem('debug_tabelas','1'). FIM TEMPORÁRIO
  // (bloco de log abaixo, remover junto com o de pbClient.js e o de
  // GestaoDocumentosPage.jsx quando a causa raiz for confirmada).
  const fetchData = useCallback(async () => {
    if (mode !== 'server') return;
    const DEBUG = typeof window !== 'undefined' && window.localStorage?.getItem('debug_tabelas') === '1';
    if (DEBUG) {
      console.group(`[DEBUG_TABELAS] useDataTableController("${module}") fetchData`);
      console.log('estado do controller → ' + JSON.stringify({
        page, perPage, sortString, search: debouncedSearch, filters,
        savedNaPreferencia: saved,
      }));
    }
    setServerLoading(true);
    try {
      const result = await fetchFn({ page, perPage, sort: sortString, search: debouncedSearch, filters });
      if (DEBUG) console.log('resultado de fetchFn → ' + JSON.stringify({ dadosLength: result?.dados?.length, paginacao: result?.paginacao }));
      setServerData(result?.dados ?? []);
      setServerTotalPages(result?.paginacao?.totalPages ?? 1);
      setServerTotalItems(result?.paginacao?.totalItems ?? (result?.dados?.length ?? 0));
    } finally {
      setServerLoading(false);
      if (DEBUG) console.groupEnd();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, fetchFn, page, perPage, sortString, debouncedSearch, filtersKey, ...deps]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Modo client: busca/filtra/ordena/pagina em memória sobre sourceData ──
  // Nunca busca dados sozinho — sourceData é a MESMA fonte usada por outras
  // visões (ex.: Kanban), preservando a regra de fonte única já documentada
  // nessas páginas.
  const clientResult = useMemo(() => {
    if (mode !== 'client') return null;
    let arr = sourceData || [];
    if (filterFn) {
      arr = arr.filter((item) => filterFn(item, { search: debouncedSearch, filters }));
    }
    arr = [...arr].sort((a, b) => {
      const va = getSortValue ? getSortValue(a, sortField) : a?.[sortField];
      const vb = getSortValue ? getSortValue(b, sortField) : b?.[sortField];
      let cmp;
      if (typeof va === 'number' && typeof vb === 'number') cmp = va - vb;
      else cmp = String(va ?? '').localeCompare(String(vb ?? ''), 'pt-BR');
      const primary = sortDir === 'asc' ? cmp : -cmp;
      // Desempate alfabético (2026-07-13): mesma regra do modo `server` —
      // ver comentário acima de `sortString`. Aqui aplicado em memória,
      // sempre ASC independente de `sortDir`, e só quando a comparação
      // principal empatou (cmp === 0).
      if (primary !== 0 || !secondaryField || secondaryField === sortField) return primary;
      const sa = getSortValue ? getSortValue(a, secondaryField) : a?.[secondaryField];
      const sb = getSortValue ? getSortValue(b, secondaryField) : b?.[secondaryField];
      if (typeof sa === 'number' && typeof sb === 'number') return sa - sb;
      return String(sa ?? '').localeCompare(String(sb ?? ''), 'pt-BR');
    });
    const totalItems = arr.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    const start = (page - 1) * perPage;
    return { pageData: arr.slice(start, start + perPage), totalItems, totalPages };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, sourceData, filterFn, debouncedSearch, filtersKey, getSortValue, sortField, sortDir, secondaryField, page, perPage]);

  // Qualquer mudança em ordenação/busca/filtros/perPage volta para a
  // página 1 — nunca mantém uma página que pode não existir mais no novo
  // resultado. A ordenação e os filtros em si, porém, NUNCA são resetados.
  useEffect(() => {
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortString, debouncedSearch, filtersKey, perPage]);

  // Persiste a preferência do usuário (debounced pela própria busca, para
  // não gravar a cada tecla). Só começa a persistir depois da hidratação
  // inicial, para não sobrescrever a preferência salva com o estado
  // default antes dela ter sido lida. Idêntico nos dois modos.
  useEffect(() => {
    if (!hydrated.current) return;
    updatePreference(`modules.${module}.tabela`, {
      sortField, sortDir, perPage, search: debouncedSearch, filters,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [module, sortField, sortDir, perPage, debouncedSearch, filtersKey]);

  /** Ciclo padrão de ordenação: campo novo → asc; mesmo campo → alterna asc/desc. */
  const handleSort = useCallback((field) => {
    setSortField((prevField) => {
      setSortDir((prevDir) => (prevField === field ? (prevDir === 'asc' ? 'desc' : 'asc') : 'asc'));
      return field;
    });
  }, []);

  /** Reseta ordenação, busca e filtros para o default do módulo (não mexe em perPage). */
  const resetTableState = useCallback(() => {
    setSortField(def.field);
    setSortDir(def.dir);
    setSearch('');
    setFilters(initialFilters);
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def.field, def.dir]);

  const refetch = mode === 'client' ? (onRefetch ?? (() => {})) : fetchData;

  return {
    // dados
    data: mode === 'client' ? (clientResult?.pageData ?? []) : serverData,
    loading: mode === 'client' ? sourceLoading : serverLoading,
    totalPages: mode === 'client' ? (clientResult?.totalPages ?? 1) : serverTotalPages,
    totalItems: mode === 'client' ? (clientResult?.totalItems ?? 0) : serverTotalItems,
    // paginação
    page, setPage, perPage, setPerPage,
    // ordenação
    sortField, sortDir, handleSort,
    // busca
    search, setSearch,
    // filtros
    filters, setFilters,
    // utilitários
    refetch,
    resetTableState,
  };
}

export default useDataTableController;
