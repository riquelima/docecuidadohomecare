/**
 * useDocumentCenter.js — Hook orquestrador da Central de Documentos
 * (Sprint B1 · B-02, Plano Técnico de Implementação · Document Center)
 *
 * Responsabilidade: estado de paginação, busca, ordenação, filtros e seleção
 * da Central de Documentos — única fonte de estado a ser usada pelos
 * componentes visuais (B-02/B-03/B-04, ainda não implementados nesta
 * Sprint). Nenhuma lógica de apresentação (JSX) vive aqui.
 *
 * Reaproveita o Padrão Oficial de Tabelas do projeto (`useDataTableController`,
 * sprint "Infraestrutura Única de Tabelas", `apps/web/src/hooks/
 * useDataTableController.js`) em vez de reimplementar paginação, busca,
 * ordenação e filtros do zero — mesma infraestrutura já usada por
 * Pacientes/Cuidadoras/Leads/Propostas/Contratos/Modelos e outras telas com
 * tabela. A API retornada por este hook inclui todas as propriedades do
 * controller (`data`, `loading`, `page`, `setPage`, `sortField`,
 * `handleSort`, `search`, `setSearch`, `filters`, `setFilters`, `refetch`,
 * `resetTableState`, ...), acrescidas apenas do estado de seleção — que o
 * controller não cobre.
 *
 * Módulo de preferência: `'documentCenter'` — deliberadamente distinto do
 * módulo `documentos_gerados` já registrado em `tableDefaults.js` (usado
 * pela aba "Documentos Gerados" de `GestaoDocumentosPage`), para não
 * misturar a preferência de tabela salva por usuário entre as duas telas.
 * Como `'documentCenter'` não tem entrada própria em `TABLE_DEFAULTS`, o
 * hook herda o fallback seguro já existente em `getTableDefault`
 * (`{ field: 'created', dir: 'desc' }`) — nenhuma alteração em
 * `tableDefaults.js` foi necessária nem foi feita nesta entrega. Uma
 * entrada dedicada pode ser adicionada no futuro, se um default diferente
 * for desejado — não indispensável agora.
 *
 * Limitação herdada e conhecida (não corrigida aqui — fora de escopo,
 * `useDataTableController.js` é infraestrutura compartilhada já aprovada,
 * não alterada nesta entrega): o controller não expõe estado de erro, e sua
 * `fetchData` interna não captura rejeições de `fetchFn`. Isso significa
 * que um erro de autorização lançado por `documentCenterService`
 * (D-002 — papel sem acesso ao catálogo) hoje se propaga como rejeição não
 * tratada, em vez de um estado de erro consumível pela UI. TODO(B-02 ·
 * componentes visuais): tratar esse caso explicitamente na camada visual
 * (ainda não implementada), ou avaliar futuramente uma extensão do
 * controller compartilhado — não decidido nesta entrega.
 *
 * Fora de escopo desta entrega (artefatos futuros da Sprint B1, não aqui):
 *   - renderização de UI / componentes visuais (B-02/B-03)
 *   - geração de documentos (B-04)
 *   - preview/exportação/impressão (B-03)
 */

import { useCallback, useEffect, useState } from 'react';
import pb from '@/lib/pocketbaseClient';
import { useDataTableController } from '@/hooks/useDataTableController';
import { documentCenterService } from '@/services/documentCenterService';

const MODULO_TABELA = 'documentCenter';

/**
 * Mapeia a string de sort já resolvida pelo `useDataTableController`
 * (ex.: '-created', 'titulo') para as chaves de ordenação suportadas por
 * `documentCenterService.listarDocumentosCentro` (allowlist fixa —
 * 'recentes' | 'antigos' | 'titulo' | 'tituloDesc'). Qualquer combinação
 * não reconhecida cai no default seguro ('recentes') — nenhuma string
 * arbitrária chega ao service.
 *
 * EXTENSÃO (2026-07-24, pós-entrega — pedido explícito do usuário: "incluir
 * classificar nas outras colunas pertinentes"): o TODO acima ("colunas
 * clicáveis/ordenáveis devem se restringir a `titulo`/`created`") foi
 * resolvido — `documentCenterService.js` (`CAMPOS_ORDENACAO_PERMITIDOS`)
 * ganhou entradas para Modelo/Autor/Status/Versão/Atualizado em, e este mapa
 * foi estendido na mesma medida (mesmos nomes literais de campo usados por
 * `handleSort` em `DocumentCenterList.jsx` — `template_nome_snapshot`,
 * `gerado_por`, `status`, `versao`, `updated`). Qualquer campo fora desta
 * lista continua caindo silenciosamente no default ('recentes') — a
 * allowlist nunca foi removida, só ampliada.
 *
 * @param {string} sortString
 * @returns {'recentes'|'antigos'|'titulo'|'tituloDesc'|'modelo'|'modeloDesc'|'autor'|'autorDesc'|'status'|'statusDesc'|'versao'|'versaoDesc'|'atualizado'|'atualizadoAsc'}
 */
function mapearOrdenacao(sortString) {
  switch (sortString) {
    case '-created': return 'recentes';
    case 'created': return 'antigos';
    case 'titulo': return 'titulo';
    case '-titulo': return 'tituloDesc';
    case 'template_nome_snapshot': return 'modelo';
    case '-template_nome_snapshot': return 'modeloDesc';
    case 'gerado_por': return 'autor';
    case '-gerado_por': return 'autorDesc';
    case 'status': return 'status';
    case '-status': return 'statusDesc';
    case 'versao': return 'versao';
    case '-versao': return 'versaoDesc';
    case 'updated': return 'atualizadoAsc';
    case '-updated': return 'atualizado';
    default: return 'recentes';
  }
}

/**
 * @param {Object} [opcoes]
 * @param {Object} [opcoes.filtrosIniciais] - filtros iniciais (pacienteId, profissionalId, contratoId, status, categoria, modelo, autor, tag, periodoInicio, periodoFim) — ver `documentCenterService.montarFiltro`. NÃO inclui `favoritos` — ver `favoritosAtivo` abaixo (CORREÇÃO 2026-07-24), estado próprio e não persistido, não uma chave de `filters`.
 * @returns {Object} estado e ações da Central de Documentos (propriedades de `useDataTableController` + seleção + REDESIGN 2026-07-24: seleção múltipla + total geral + `favoritosAtivo`/`setFavoritosAtivo`, CORREÇÃO 2026-07-24)
 */
export function useDocumentCenter({ filtrosIniciais = {} } = {}) {
  const [selectedId, setSelectedId] = useState(null);

  // REDESIGN Central de Documentos (2026-07-24 — "SELEÇÃO: Melhorar seleção
  // múltipla", pedido explícito do usuário): estado próprio, separado de
  // `selectedId` (que continua sendo a seleção ÚNICA "ativa no Preview").
  // `selectedIds` é o conjunto de documentos marcados para ação em lote
  // (hoje só "Excluir" da toolbar usa).
  //
  // CORREÇÃO (2026-07-24, pós-entrega — pedido explícito do usuário, com
  // decisão confirmada entre 3 opções apresentadas): o modelo original
  // (Gmail/Google Drive — clique na linha abre, checkbox separado marca
  // para lote, os dois INDEPENDENTES) foi trocado por um único clique na
  // linha fazendo as duas coisas — abre no Preview E alterna a marca de
  // lote (ver `DocumentCenterList.jsx`). `selectedId` e `selectedIds`
  // continuam sendo dois estados distintos aqui (nenhuma mudança nesta
  // função) — só a UI que os aciona passou a disparar os dois a partir do
  // mesmo evento de clique, em vez de dois controles separados.
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  const toggleSelectedId = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const clearMultiSelection = useCallback(() => setSelectedIds(new Set()), []);

  // 2026-07-30 (a pedido do usuário — "inserir um campo de selecionar todos
  // os documentos" na lista): aditivo à seleção em lote já existente acima —
  // não reverte a CORREÇÃO de 24/07 (clique na linha continua marcando 1 por
  // 1). Escopo confirmado com o usuário: "selecionar todos" marca só os
  // documentos já carregados na página atual, não uma busca server-side por
  // todos os IDs que batem com o filtro (mais simples, sem nova chamada ao
  // servidor — mesmo espírito do resto da seleção em lote, que também é só
  // local). `ids` vem de `DocumentCenterList.jsx` (os documentos realmente
  // renderizados na página); se TODOS já estão marcados, desmarca essa
  // página; senão, marca essa página inteira — sem mexer em marcações de
  // outras páginas que por acaso já estivessem no Set.
  const toggleSelectAll = useCallback((ids) => {
    setSelectedIds((prev) => {
      const todosMarcados = ids.length > 0 && ids.every((id) => prev.has(id));
      const next = new Set(prev);
      ids.forEach((id) => (todosMarcados ? next.delete(id) : next.add(id)));
      return next;
    });
  }, []);

  // CORREÇÃO (2026-07-24, pós-entrega — reportado pelo usuário com prints:
  // clicar em "Favoritos" filtrava a lista corretamente, mas ao atualizar a
  // página o filtro às vezes continuava aplicado e às vezes não — de forma
  // inconsistente entre um reload e outro).
  //
  // CAUSA RAIZ: `filters.favoritos` vivia dentro do MESMO objeto `filters`
  // gerenciado por `useDataTableController` — que persiste `filters` nas
  // preferências do usuário (`user_preferences`, via `usePreferences()`) e
  // as restaura ao montar. Essa restauração é ASSÍNCRONA (as preferências
  // vêm de uma fonte carregada depois do primeiro render) enquanto o estado
  // inicial (`useState`) é síncrono — dependendo de qual terminar primeiro
  // em cada reload específico, a primeira busca ora saía com o filtro
  // "Favoritos" ainda aplicado (da sessão anterior), ora sem ele — uma
  // condição de corrida, não um bug determinístico, o que explica o
  // comportamento diferente entre dois reloads seguidos e idênticos. Esse
  // mecanismo de persistência é infraestrutura COMPARTILHADA
  // (`useDataTableController.js`, usada por todas as telas com tabela do
  // sistema) — investigar/corrigir a raiz da condição de corrida ali está
  // fora do escopo deste ajuste (exigiria revisão própria, por afetar todas
  // as outras telas) e não foi feito aqui.
  //
  // CORREÇÃO aplicada (local, sem tocar `useDataTableController.js`):
  // "Favoritos" deixou de ser uma chave de `filters` e passou a ser um
  // estado PRÓPRIO deste hook, `favoritosAtivo` — nunca persistido, nunca
  // restaurado de preferência nenhuma. Resultado: sempre começa desligado a
  // cada carregamento da página (comportamento determinístico, sem
  // depender de nenhuma corrida assíncrona), e alternar duas vezes no
  // mesmo carregamento da página sempre funciona (mostrar favoritos →
  // clicar de novo → voltar para todos), que era o comportamento esperado
  // pelo usuário. `documentCenterService.montarFiltro`/`listarDocumentosCentro`
  // não mudaram — o critério `favoritos` continua sendo lido do objeto de
  // filtros passado a eles, só a ORIGEM desse valor (agora composta aqui,
  // não mais vinda do `filters` persistido).
  const [favoritosAtivo, setFavoritosAtivo] = useState(false);

  /**
   * Ponte entre a assinatura genérica de `useDataTableController`
   * ({page, perPage, sort, search, filters}) e a assinatura de
   * `documentCenterService.listarDocumentosCentro` — nenhuma lógica de
   * paginação/filtro é reimplementada aqui, apenas tradução de nomes/forma.
   */
  const fetchFn = useCallback(async ({ page, perPage, sort, search, filters }) => {
    return documentCenterService.listarDocumentosCentro({
      page,
      perPage,
      busca: search,
      // `favoritosAtivo` composto aqui, por cima de `filters` (que nunca
      // mais carrega essa chave) — ver CORREÇÃO acima.
      filtros: { ...filters, favoritos: favoritosAtivo },
      ordenacao: mapearOrdenacao(sort),
      // Papel/id do usuário lidos em tempo de chamada (nunca memoizado entre
      // renders) — mesmo padrão já usado em `geracao-consumidor/index.js`
      // (`pb.authStore.model?.name`), aqui para `role` (escopo por papel,
      // D-002 / ADR-014 D-10, já implementado em `documentCenterService.js`)
      // e, desde o REDESIGN 2026-07-24, `id` — necessário SOMENTE quando o
      // filtro "Favoritos" está ativo (resolve os favoritos do usuário
      // antes da consulta paginada, ver `documentCenterService.js`).
      contextoUsuario: { role: pb.authStore.model?.role, id: pb.authStore.model?.id },
    });
  }, [favoritosAtivo]);

  const controller = useDataTableController({
    module: MODULO_TABELA,
    mode: 'server',
    fetchFn,
    initialFilters: filtrosIniciais,
  });

  // REDESIGN Central de Documentos (2026-07-24 — "CONTADORES: Total de
  // documentos / Documentos filtrados / Favoritos"): "Documentos filtrados"
  // já é `controller.totalItems` (resultado já filtrado/paginado, contagem
  // real do servidor). "Total de documentos" é um número DIFERENTE — o
  // catálogo inteiro, sem nenhum filtro — buscado 1x ao montar (consulta
  // leve, `perPage: 1`, ver `contarTotalDocumentosCentro`) e reconsultado
  // após qualquer exclusão (`recarregarTotalGeral`, chamado pela página
  // depois de `excluirDocumento` ter sucesso). NUNCA recalculado a cada
  // busca/filtro — isso o transformaria em "Documentos filtrados" duplicado.
  const [totalGeral, setTotalGeral] = useState(null);
  const recarregarTotalGeral = useCallback(async () => {
    try {
      const total = await documentCenterService.contarTotalDocumentosCentro({
        contextoUsuario: { role: pb.authStore.model?.role },
      });
      setTotalGeral(total);
    } catch {
      // Falha ao contar o total não deve derrubar a tela — o indicador
      // fica "—" (ver DocumentCenterList.jsx), nunca um total simulado.
      setTotalGeral(null);
    }
  }, []);
  useEffect(() => { recarregarTotalGeral(); }, [recarregarTotalGeral]);

  const clearSelection = useCallback(() => setSelectedId(null), []);

  return {
    ...controller,
    selectedId,
    setSelectedId,
    clearSelection,
    selectedIds,
    toggleSelectedId,
    clearMultiSelection,
    toggleSelectAll,
    totalGeral,
    recarregarTotalGeral,
    favoritosAtivo,
    setFavoritosAtivo,
  };
}

export default useDocumentCenter;
