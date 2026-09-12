import React, { useMemo } from 'react';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { ClickableRow } from '@/components/ui/clickable-row';
import { SortIcon } from '@/components/ui/sort-icon';
import { TablePagination } from '@/components/ui/TablePagination';
import { Badge, Card, Counter, Checkbox } from '@/design-system';
import { FileX2, FileText, Star, CheckCircle2 } from 'lucide-react';
import { formatDateTime } from '@/lib/formatters';
// CORREÇÃO (2026-07-24, pós-entrega): `documentEngineService.js` não existe
// mais (removido na "SDP CUTOVER FINAL — Etapa 3.3", 2026-07-22, antes
// desta sessão) — ver mesma correção/nota em `DocumentCenterFilters.jsx`.
import { ESTADOS_METADATA as WORKFLOW_ESTADOS } from '@/lib/document-workflow/index.js';
import { useDocumentFavoritos } from '@/hooks/useDocumentFavoritos';

// Wave 6 (Fase 1) — mapeamento mecânico cor→tone de ESTADOS_METADATA (9
// estados, `document-workflow/index.js`). Vocabulário próprio, distinto do
// de WORKFLOW_ESTADOS_ANEXO (7 estados) — fusão é Fase 2, pendente
// validação de negócio.
const TOM_ESTADO_DOCUMENTO = {
  muted: 'neutral',
  blue: 'info',
  amber: 'attention',
  emerald: 'positive',
  violet: 'info',
  slate: 'neutral',
  red: 'critical',
};

/**
 * DocumentCenterList — tabela da Central de Documentos
 * (Sprint B1 · B-02, Plano Técnico de Implementação · Document Center)
 *
 * REDESIGN COMPLETO (2026-07-24, a pedido explícito do usuário) — mudanças
 * em relação à versão anterior (congelada em AUD-002/AUD-007):
 *
 *   - LISTA (colunas novas, pedido literal do usuário): ícone, modelo,
 *     versão, autor, favorito, atualizado em — somadas às já existentes
 *     (Título, Status).
 *   - SELEÇÃO MÚLTIPLA: coluna indicadora de marcação em lote — ver
 *     CORREÇÃO abaixo (2026-07-24) para o comportamento atual, e
 *     `useDocumentCenter.js` para o estado.
 *   - CONTADORES: cabeçalho do Card agora mostra Total de documentos /
 *     Documentos filtrados / Favoritos, substituindo o antigo padrão
 *     "X documentos selecionados" (que este componente nunca teve — o
 *     pedido do usuário mirava o padrão geral de telas com seleção em massa
 *     do projeto; aplicado aqui preventivamente, já no formato pedido).
 *   - FAVORITO: estrela clicável por linha (`useDocumentFavoritos`) — antes
 *     inexistente na lista (só existia como botão isolado ao lado do
 *     Preview). Bug de "Favoritar sem funcionamento" já corrigido na
 *     camada de serviço (`documentCenterService.js`) — esta é a superfície
 *     de UI que passa a refletir esse estado corretamente.
 *   - RESPONSIVIDADE (1366×768 → 2560×1440, "nenhum botão poderá sair da
 *     área visível"): colunas secundárias (modelo/versão/autor/atualizado)
 *     usam breakpoints `xl`/`2xl` para some/aparece; a tabela em si fica
 *     dentro de um wrapper `overflow-x-auto` como rede de segurança em
 *     telas mais estreitas — os controles de paginação/ordenação/ação
 *     continuam FORA desse wrapper (footer do Card), nunca rolam para fora
 *     da área visível.
 *
 * CORREÇÃO (2026-07-24, pós-entrega — reportado pelo usuário):
 *   - "Categoria" e "Tamanho" removidas da tabela (pedido explícito —
 *     "suprimir"): a densidade de colunas não justificava o espaço; ambas
 *     continuam disponíveis no Painel de Propriedades
 *     (`DocumentCenterPropertiesPanel.jsx`), que não foi alterado.
 *   - "Páginas" removida da tabela (pedido explícito — a estimativa
 *     `estimarPaginas`, por densidade de caracteres, mostrava o mesmo valor
 *     aproximado para documentos de conteúdo bem diferente, lida pelo
 *     usuário como "não confere"; a heurística em si não está quebrada —
 *     é só uma estimativa grosseira, sempre rotulada com "~" — mas não é
 *     precisa o bastante para uma coluna de tabela escaneada rapidamente).
 *     `estimarPaginas` foi removida deste arquivo (ficava sem nenhum uso).
 *   - "Atualizado em" passou a mostrar data E hora (`formatDateTime`, antes
 *     `formatDate` só com a data) — pedido explícito do usuário.
 *   - Ordenação: deixou de estar restrita a Título/Criado em — Modelo,
 *     Autor, Status, Versão e Atualizado em também são clicáveis agora
 *     (pedido explícito — "incluir classificar nas outras colunas
 *     pertinentes"), via a mesma allowlist server-side já usada por
 *     Título (`documentCenterService.js`/`useDocumentCenter.js`, ver
 *     `CAMPOS_ORDENACAO_PERMITIDOS`/`mapearOrdenacao`) — nenhuma ordenação
 *     em memória, sempre `sort` do PocketBase. "Favorito" continua sem
 *     ordenação própria (não é campo de `documentos_gerados` — ver nota em
 *     `CAMPOS_ORDENACAO_PERMITIDOS`); o filtro "Favoritos" já cobre esse
 *     caso de uso.
 *
 * CORREÇÃO (2026-07-24, pós-entrega — pedido explícito do usuário, com
 * decisão confirmada entre 3 opções apresentadas): o checkbox redondo por
 * linha (seleção em lote, independente do clique que abre o Preview) foi
 * removido — clicar em QUALQUER parte da linha agora faz as duas coisas de
 * uma vez: abre o documento no Preview (`setSelectedId`, como já era) E
 * alterna a marcação em lote (`onToggleSelectedId`, antes só o checkbox
 * fazia isso). A coluna do checkbox virou um indicador (ícone
 * `CheckCircle2`, não clicável por si só — o clique é sempre na linha
 * inteira) que aparece quando `selectedIds.has(doc.id)`. Os dois estados
 * (documento ativo no Preview vs. marcado para lote) continuam
 * INDEPENDENTES depois do primeiro clique: clicar de novo na mesma linha
 * mantém o Preview aberto nela (já era o documento ativo, não muda) mas
 * alterna a marcação em lote para fora — permite desmarcar sem precisar de
 * um controle separado. "Excluir" em lote (toolbar) continua funcionando
 * exatamente como antes, só a forma de marcar/desmarcar mudou.
 *
 * @param {Object[]} documentos
 * @param {boolean} loading
 * @param {number} page
 * @param {number} totalPages
 * @param {number} totalItems       - REDESIGN 2026-07-24 — total já filtrado (server), para o contador "Documentos filtrados"
 * @param {number|null} totalGeral  - REDESIGN 2026-07-24 — total do catálogo sem filtro, para o contador "Total de documentos"
 * @param {number} perPage
 * @param {Function} setPage
 * @param {Function} setPerPage
 * @param {string} sortField
 * @param {'asc'|'desc'} sortDir
 * @param {Function} handleSort
 * @param {string|null} selectedId       - seleção "ativa" (Preview)
 * @param {Function} setSelectedId
 * @param {Set<string>} [selectedIds]    - REDESIGN 2026-07-24 — seleção múltipla (marcada ao clicar na linha; ver CORREÇÃO acima)
 * @param {Function} [onToggleSelectedId]
 * @param {Function} [onToggleSelectAll] - 2026-07-30 — marca/desmarca todos os documentos da PÁGINA ATUAL (ver `useDocumentCenter.js`, `toggleSelectAll`)
 */
export function DocumentCenterList({
  documentos,
  loading,
  page,
  totalPages,
  totalItems,
  totalGeral,
  perPage,
  setPage,
  setPerPage,
  sortField,
  sortDir,
  handleSort,
  selectedId,
  setSelectedId,
  selectedIds,
  onToggleSelectedId,
  onToggleSelectAll,
}) {
  const semResultados = !loading && (documentos?.length ?? 0) === 0;
  const { favoritos, isFavorito, alternarFavorito } = useDocumentFavoritos();
  const qtdFavoritos = favoritos.length;

  const linhas = useMemo(() => (documentos || []).map((doc) => {
    const tags = doc.expand?.documento_logico_id?.tags;
    return { doc, tags: Array.isArray(tags) ? tags : [] };
  }), [documentos]);

  // 2026-07-30 (a pedido do usuário — "campo de selecionar todos os
  // documentos"): escopo confirmado com o usuário — só a página atual (os
  // documentos já em `linhas`, não uma busca por todos os IDs filtrados no
  // servidor). `algunsMarcados` sem `todosMarcados` vira o terceiro estado
  // visual do Checkbox (`indeterminate`) — mesma semântica do "selecionar
  // todos" do Gmail/Drive quando só parte da página está marcada.
  const idsVisiveis = useMemo(() => linhas.map(({ doc }) => doc.id), [linhas]);
  const todosMarcados = idsVisiveis.length > 0 && idsVisiveis.every((id) => selectedIds?.has(id));
  const algunsMarcados = !todosMarcados && idsVisiveis.some((id) => selectedIds?.has(id));

  return (
    <Card>
      {/* REFINAMENTO VISUAL (2026-07-24, pós-entrega — pedido explícito do
          usuário: "dar maior destaque visual aos números... manter discreto
          e consistente com o Design System"): número em `text-sm
          font-semibold` (mesmo padrão já usado em outras telas do sistema
          para valores em destaque — ver `CenarioDetalheSection.jsx`), rótulo
          curto em `text-[11px] text-muted-foreground` ao lado, em vez do
          texto único corrido de antes ("total de documentos"/"documentos
          filtrados"). `py-3` → `py-2.5` — redução vertical pedida
          explicitamente (item "ESPAÇAMENTOS"), sem mudar a estrutura. */}
      <Card.Header>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="flex items-baseline gap-1">
              <span className="text-sm font-semibold text-foreground tabular-nums">{totalGeral ?? '—'}</span>
              <span className="text-[11px] text-muted-foreground">documentos</span>
            </span>
            <span className="flex items-baseline gap-1">
              <span className="text-sm font-semibold text-foreground tabular-nums">{totalItems ?? 0}</span>
              <span className="text-[11px] text-muted-foreground">filtrados</span>
            </span>
            <span className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-current text-amber-500" />
              <span className="text-sm font-semibold text-foreground tabular-nums">{qtdFavoritos}</span>
              <span className="text-[11px] text-muted-foreground">favoritos</span>
            </span>
          </div>
          {selectedIds && selectedIds.size > 0 && (
            <Counter value={selectedIds.size} tone="neutral" />
          )}
        </div>
      </Card.Header>

      <Card.Body>
        {/* Wave 4 (DS-019) — BaseTable substitui Table/TableHeader/TableBody/
            TableRow/TableHead/TableCell. `bare` mantido: a tabela já vive
            dentro de um `Card` do DS (mesmo padrão de PendenciasPage.jsx,
            DS-017) — o wrapper próprio, não-`bare`, de BaseTable duplicaria
            borda/raio/fundo por cima do Card. O `<div overflow-x-auto>`
            manual (rede de segurança de rolagem horizontal, comentário
            original acima) foi preservado como estava.
            NOTA (registrada no relatório, não implementada): a coluna de
            seleção usa `Checkbox`/`CheckCircle2` manuais, não
            `TableSelectionCell`/`TableSelectionHeaderCell` — decisão
            deliberada, não lacuna. Ver CORREÇÃO 2026-07-24 acima: o checkbox
            por linha foi removido a pedido explícito do usuário porque
            competia com o clique-na-linha (abre Preview + marca ao mesmo
            tempo); adotar `TableSelectionCell` reintroduziria exatamente o
            checkbox clicável por linha que foi removido, uma mudança de
            comportamento fora do escopo desta wave (só migração estrutural). */}
        <div className="overflow-x-auto">
          <BaseTable bare>
            <BaseTable.Header>
              <BaseTable.Row>
                <BaseTable.Head className="w-8">
                  {idsVisiveis.length > 0 && (
                    <Checkbox
                      checked={todosMarcados ? true : algunsMarcados ? 'indeterminate' : false}
                      onCheckedChange={() => onToggleSelectAll?.(idsVisiveis)}
                      aria-label="Selecionar todos os documentos desta página"
                    />
                  )}
                </BaseTable.Head>
                <BaseTable.Head className="w-8"></BaseTable.Head>
                <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('titulo')}>
                  Título <SortIcon field="titulo" sortField={sortField} sortDir={sortDir} />
                </BaseTable.Head>
                <BaseTable.Head className="hidden 2xl:table-cell cursor-pointer select-none" onClick={() => handleSort('template_nome_snapshot')}>
                  Modelo <SortIcon field="template_nome_snapshot" sortField={sortField} sortDir={sortDir} />
                </BaseTable.Head>
                <BaseTable.Head className="hidden 2xl:table-cell cursor-pointer select-none" onClick={() => handleSort('versao')}>
                  Versão <SortIcon field="versao" sortField={sortField} sortDir={sortDir} />
                </BaseTable.Head>
                <BaseTable.Head className="hidden xl:table-cell cursor-pointer select-none" onClick={() => handleSort('gerado_por')}>
                  Autor <SortIcon field="gerado_por" sortField={sortField} sortDir={sortDir} />
                </BaseTable.Head>
                <BaseTable.Head className="hidden md:table-cell cursor-pointer select-none" onClick={() => handleSort('status')}>
                  Status <SortIcon field="status" sortField={sortField} sortDir={sortDir} />
                </BaseTable.Head>
                <BaseTable.Head className="hidden lg:table-cell cursor-pointer select-none" onClick={() => handleSort('updated')}>
                  Atualizado em <SortIcon field="updated" sortField={sortField} sortDir={sortDir} />
                </BaseTable.Head>
                <BaseTable.Head className="w-8">Favorito</BaseTable.Head>
              </BaseTable.Row>
            </BaseTable.Header>
            <BaseTable.Body>
              {loading && <TableLoading rows={5} columns={9} cellClassName="h-4 w-full max-w-[120px]" />}

              {!loading && linhas.map(({ doc, tags }) => {
                const estadoInfo = WORKFLOW_ESTADOS[doc.status];
                const favoritado = isFavorito(doc.documento_logico_id);
                const marcadoParaLote = selectedIds?.has(doc.id) || false;
                return (
                  <ClickableRow
                    key={doc.id}
                    record={doc}
                    // 2026-07-30 (a pedido do usuário — "cursor de seta em vez
                    // da mãozinha nesta lista"): causa raiz é `ClickableRow`
                    // (`components/ui/clickable-row.jsx`) só aplicar
                    // `cursor-pointer` quando recebe `onView` — esta era a
                    // ÚNICA lista do sistema usando `onClick` cru em vez de
                    // `onView` (as outras ~9 listas que usam `ClickableRow`
                    // já usam `onView`). Troca de prop, mesmo comportamento
                    // (`onView` já recebe o `record` como argumento, então
                    // `doc` nem precisa mais vir do closure) — ganha o cursor
                    // "de graça" via a lógica já existente do componente
                    // compartilhado, sem editar `clickable-row.jsx` (usado por
                    // ~9 outras páginas) nem inventar CSS novo aqui.
                    onView={(d) => {
                      setSelectedId(d.id);
                      onToggleSelectedId?.(d.id);
                    }}
                    aria-selected={marcadoParaLote}
                    data-state={selectedId === doc.id ? 'selected' : undefined}
                  >
                    <BaseTable.Cell>
                      {marcadoParaLote && (
                        <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                      )}
                    </BaseTable.Cell>
                    <BaseTable.Cell>
                      <FileText className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    </BaseTable.Cell>
                    <BaseTable.Cell className="font-medium">
                      <div className="min-w-0">
                        <p className="truncate max-w-[280px]">{doc.titulo}</p>
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {tags.slice(0, 3).map((tag) => (
                              <Badge key={tag} tone="neutral">{tag}</Badge>
                            ))}
                            {tags.length > 3 && <span className="text-[10px] text-muted-foreground">+{tags.length - 3}</span>}
                          </div>
                        )}
                      </div>
                    </BaseTable.Cell>
                    <BaseTable.Cell className="hidden 2xl:table-cell text-muted-foreground truncate max-w-[160px]">{doc.template_nome_snapshot || '—'}</BaseTable.Cell>
                    <BaseTable.Cell className="hidden 2xl:table-cell text-muted-foreground">v{doc.versao ?? 1}</BaseTable.Cell>
                    <BaseTable.Cell className="hidden xl:table-cell text-muted-foreground truncate max-w-[140px]">{doc.gerado_por || '—'}</BaseTable.Cell>
                    <BaseTable.Cell className="hidden md:table-cell">
                      {estadoInfo ? (
                        <Badge tone={TOM_ESTADO_DOCUMENTO[estadoInfo.cor] || 'neutral'}>{estadoInfo.label}</Badge>
                      ) : (doc.status || '—')}
                    </BaseTable.Cell>
                    <BaseTable.Cell className="hidden lg:table-cell text-muted-foreground whitespace-nowrap">{formatDateTime(doc.updated)}</BaseTable.Cell>
                    <BaseTable.Cell onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => doc.documento_logico_id && alternarFavorito(doc.documento_logico_id)}
                        disabled={!doc.documento_logico_id}
                        aria-label={favoritado ? 'Desfavoritar' : 'Favoritar'}
                        className="p-1 rounded hover:bg-muted disabled:opacity-30"
                      >
                        <Star className={`h-4 w-4 ${favoritado ? 'fill-current text-amber-500' : 'text-muted-foreground'}`} />
                      </button>
                    </BaseTable.Cell>
                  </ClickableRow>
                );
              })}
            </BaseTable.Body>
          </BaseTable>
        </div>

        {semResultados && (
          <TableEmptyState
            as="block"
            icon={<FileX2 />}
            title="Nenhum documento encontrado"
            description="Ajuste a busca/filtros ou aguarde novos documentos serem gerados."
          />
        )}

        <TablePagination
          page={page}
          totalPages={totalPages}
          setPage={setPage}
          perPage={perPage}
          setPerPage={setPerPage}
          loading={loading}
        />
      </Card.Body>
    </Card>
  );
}

export default DocumentCenterList;
