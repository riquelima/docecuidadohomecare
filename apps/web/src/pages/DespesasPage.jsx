
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
// Família Table (C7), Etapa 2.3 — piloto 2 (2026-07-30): migração
// estrutural para BaseTable/TableLoading/TableEmptyState/TableActions.
// `bare` continua ativo — o wrapper externo permanece manual (não o
// container embutido do BaseTable) porque `TablePagination` vive DENTRO
// dele, abaixo da tabela; adotar o container não-`bare` do BaseTable
// deslocaria a paginação para fora da borda/card, uma mudança visual maior
// que o escopo do hardening (DS-015B). DS-015B (2026-07-31): classes do
// wrapper corrigidas para os tokens oficiais do Card (`rounded-ds-card`/
// `border-ds-card-border`/`bg-ds-card-bg`) e `shadow-sm` removido — resolve
// TAB-04 (sombra) e TAB-05 (raio) sem alterar a estrutura/posição de nada.
import { BaseTable } from '@/components/ui/BaseTable';
import { ClickableRow, TableActions } from '@/components/ui/clickable-row';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { ActionBar, PrimaryActionButton, SecondaryActionButton } from '@/components/ui/action-bar';
import { Button, Select, Tag, mapaDeCategorias, Field, Input } from '@/design-system';
import { Pencil, Trash2, Plus, FilterX, Receipt } from 'lucide-react';
import { TablePagination } from '@/components/ui/TablePagination';
import { SortIcon } from '@/components/ui/sort-icon';
import { toast } from 'sonner';
import { useDespesas } from '@/hooks/useDespesas';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDataTableController } from '@/hooks/useDataTableController';
import DespesaFormModal from '@/components/DespesaFormModal';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import { formatCurrency } from '@/lib/formatters';
import PageLayout from '@/components/PageLayout';
import { TableToolbar } from '@/components/ui/TableToolbar';
// 2026-07-23: mesma correção de DespesaFormModal.jsx — `CATEGORIAS` local
// (7 opções) era uma duplicata desatualizada de `lib/categoriasDespesa.js`
// (17 opções). Fonte única agora.
import { CATEGORIAS_DESPESA } from '@/lib/categoriasDespesa';

// P4: formatCurrency → @/lib/formatters (formatCurrency)
// 22 chaves > 8 degraus da escala categórica: repete cor a cada 8ª (esperado, ver mapaDeCategorias).
const CATEGORIA_DESPESA_TAGS = mapaDeCategorias(Object.keys(CATEGORIAS_DESPESA));

const generateMonths = () => {
  const months = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    months.push({ value: val, label: label.charAt(0).toUpperCase() + label.slice(1) });
  }
  return months;
};

const DespesasPage = () => {
  const { fetchDespesas, deleteDespesa } = useDespesas();

  const [refreshKey, setRefreshKey] = useState(0);

  const monthOptions = useMemo(() => generateMonths(), []);

  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState(monthOptions[0].value);
  const [categoriaFilter, setCategoriaFilter] = useState('todos');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  // Visualizar (somente leitura, 2026-07-12): mesmo padrão de PacientesTable —
  // clicar na linha abre o mesmo FormModal em modo readOnly, sem risco de alterar dados.
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  const [totalValor, setTotalValor] = useState(0);

  // BUG-023 (2026-07-09): debounce isolado no valor de busca — ver
  // hooks/useDebouncedValue. Elimina o atraso artificial que existia no
  // primeiro carregamento da página.
  const debouncedSearch = useDebouncedValue(search, 300);

  // Padrão Oficial de Tabelas (2026-07-12): paginação/ordenação/persistência
  // centralizadas em useDataTableController — ver docs/design-system/anexos/UI_TABLE_PATTERNS.md.
  const fetchFn = useCallback(async ({ page, perPage, sort }) => {
    try {
      const filters = { month: monthFilter, categoria: categoriaFilter, search: debouncedSearch };
      const result = await fetchDespesas(page, filters, sort, perPage);
      setTotalValor(result.dados.reduce((acc, item) => acc + (item.valor || 0), 0));
      return result;
    } catch (error) {
      toast.error('Erro ao carregar despesas.');
      setTotalValor(0);
      return { dados: [], paginacao: { totalPages: 1, totalItems: 0 } };
    }
  }, [monthFilter, categoriaFilter, debouncedSearch, fetchDespesas]);

  const {
    data, loading, page, setPage, perPage, setPerPage, totalPages,
    sortField: sortFieldBase, sortDir, handleSort,
  } = useDataTableController({
    module: 'despesas',
    fetchFn,
    deps: [refreshKey],
  });

  // Filtros são controlados localmente — ao mudar, volta para a página 1
  // (o controller já faz isso sozinho para sort/perPage, que ele possui).
  useEffect(() => {
    setPage(1);
  }, [monthFilter, categoriaFilter, debouncedSearch, setPage]);

  const clearFilters = () => {
    setSearch('');
    setMonthFilter(monthOptions[0].value);
    setCategoriaFilter('todos');
    setPage(1);
  };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  const temFiltrosAtivos = !!search || monthFilter !== monthOptions[0].value || categoriaFilter !== 'todos';

  const triggerRefresh = () => setRefreshKey(prev => prev + 1);

  const confirmDelete = async () => {
    if (!selectedItem) return;
    setDeleteLoading(true);
    try {
      await deleteDespesa(selectedItem.id);
      toast.success('Despesa excluída com sucesso.');
      setDeleteModalOpen(false);
      triggerRefresh();
    } catch (error) {
      toast.error('Erro ao excluir despesa.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const filtrosNode = (
    <TableToolbar columns={6}>
      <Field label="Buscar">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Descrição..." />
      </Field>
      <Field label="Categoria">
        <Select value={categoriaFilter} onChange={setCategoriaFilter} placeholder="Todas">
            <Select.Option value="todos">Todas</Select.Option>
            {Object.entries(CATEGORIAS_DESPESA).map(([key, label]) => (
              <Select.Option key={key} value={key}>{label}</Select.Option>
            ))}
        </Select>
      </Field>
      <Field label="Competência">
        <Select value={monthFilter} onChange={setMonthFilter} placeholder="Selecione o mês">
            {monthOptions.map(m => <Select.Option key={m.value} value={m.value}>{m.label}</Select.Option>)}
        </Select>
      </Field>
    </TableToolbar>
  );

  return (
    <>
      <Helmet>
        <title>Despesas</title>
      </Helmet>

      <PageLayout
        title="Despesas Operacionais"
        icon={Receipt}
        subtitle="Controle os custos administrativos e operacionais da empresa."
        // 2026-07-17 (Fase 1.1 — expansão do Design System homologado)
        // 2026-07-30 (a pedido do usuário — "filtros do menu Financeiro fora
        // do padrão"): "Limpar Filtros" saiu de dentro da grade de filtros
        // (Button solto) e foi para a ActionBar — mesmo padrão já aplicado
        // hoje em Pacientes/Profissionais/PAD/Escalas/Eventos Assistenciais.
        headerActions={(
          <ActionBar
            // DS-021, FASE 1 (2026-08-03): Ação Contextual (Tipo B) — só
            // aparece com filtro ativo (`temFiltrosAtivos`), mesmo padrão
            // já homologado em PendenciasPage.jsx.
            secondary={temFiltrosAtivos ? (
              <SecondaryActionButton icon={FilterX} onClick={clearFilters}>
                Limpar Filtros
              </SecondaryActionButton>
            ) : null}
            primary={
              <PrimaryActionButton icon={Plus} onClick={() => { setSelectedItem(null); setFormModalOpen(true); }}>
                Nova Despesa
              </PrimaryActionButton>
            }
          />
        )}
        filtros={filtrosNode}
      >
        <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
          <div className="overflow-x-auto">
            <BaseTable bare>
              <BaseTable.Header>
                <BaseTable.Row className="bg-muted/50">
                  <BaseTable.Head className="w-10 text-muted-foreground">#</BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('data')}>Data <SortIcon field="data" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('categoria')}>Categoria <SortIcon field="categoria" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('descricao')}>Descrição <SortIcon field="descricao" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('forma_pagamento')}>Forma de Pagamento <SortIcon field="forma_pagamento" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap text-right" onClick={() => handleSort('valor')}>Valor <SortIcon field="valor" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="text-right whitespace-nowrap">Ações</BaseTable.Head>
                </BaseTable.Row>
              </BaseTable.Header>
              <BaseTable.Body>
                {loading ? (
                  <TableLoading rows={5} columns={7} cellClassName="h-5 w-full" />
                ) : data.length === 0 ? (
                  <TableEmptyState
                    colSpan={7}
                    icon={<Receipt />}
                    title="Nenhuma despesa encontrada com os filtros atuais."
                  />
                ) : (
                  data.map((row) => (
                    <ClickableRow
                      key={row.id}
                      record={row}
                      onView={(row) => { setViewItem(row); setViewModalOpen(true); }}
                      className="[&_tr:nth-child(even)]:bg-muted/20 hover:bg-muted/40 transition-colors"
                    >
                      <BaseTable.Cell className="text-xs text-muted-foreground">{(page - 1) * perPage + data.indexOf(row) + 1}</BaseTable.Cell>
                      <BaseTable.Cell className="whitespace-nowrap font-medium">
                        {new Date(row.data).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                      </BaseTable.Cell>
                      <BaseTable.Cell>
                        <Tag category={CATEGORIA_DESPESA_TAGS[row.categoria] ?? 1}>{CATEGORIAS_DESPESA[row.categoria] || row.categoria}</Tag>
                      </BaseTable.Cell>
                      <BaseTable.Cell className="font-medium">{row.descricao}</BaseTable.Cell>
                      <BaseTable.Cell className="text-muted-foreground">{row.forma_pagamento || '-'}</BaseTable.Cell>
                      <BaseTable.Cell className="text-right font-bold text-negative tabular-nums">{formatCurrency(row.valor)}</BaseTable.Cell>
                      <TableActions>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => { setSelectedItem(row); setFormModalOpen(true); }}>
                            <Pencil className="h-4 w-4 text-muted-foreground hover:text-primary" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => { setSelectedItem(row); setDeleteModalOpen(true); }}>
                            <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                          </Button>
                        </div>
                      </TableActions>
                    </ClickableRow>
                  ))
                )}
              </BaseTable.Body>
              {!loading && data.length > 0 && (
                <BaseTable.Footer className="bg-muted/50 font-semibold">
                  <BaseTable.Row>
                    <BaseTable.Cell colSpan={5} className="text-right">Total da Página:</BaseTable.Cell>
                    <BaseTable.Cell className="text-right text-negative tabular-nums">{formatCurrency(totalValor)}</BaseTable.Cell>
                    <BaseTable.Cell></BaseTable.Cell>
                  </BaseTable.Row>
                </BaseTable.Footer>
              )}
            </BaseTable>
          </div>

          <TablePagination page={page} totalPages={totalPages} setPage={setPage} loading={loading} perPage={perPage} setPerPage={setPerPage} />
        </div>
      </PageLayout>

      <DespesaFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        onSuccess={triggerRefresh}
        initialData={selectedItem}
      />

      <DespesaFormModal
        isOpen={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        initialData={viewItem}
        readOnly
      />

      <BaseConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Despesa"
        description="Tem certeza que deseja deletar esta despesa? Esta ação não pode ser desfeita."
        loading={deleteLoading}
      />
    </>
  );
};

export default DespesasPage;
