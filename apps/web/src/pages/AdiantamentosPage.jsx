
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
// Família Table (C7), Etapa 2.3 — piloto 3/opcional (2026-07-30): migração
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
import { Button, Select, Badge, Field, Input, ExportButton } from '@/design-system';
import { TableToolbar } from '@/components/ui/TableToolbar';
import { Pencil, Trash2, Plus, FilterX, HandCoins } from 'lucide-react';
import { TablePagination } from '@/components/ui/TablePagination';
import { SortIcon } from '@/components/ui/sort-icon';
import { toast } from 'sonner';
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import { adiantamentos as adiantSvc } from '@/services/financeiroService'; // A0.3: DAL
import { useAdiantamentos } from '@/hooks/useAdiantamentos';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDataTableController } from '@/hooks/useDataTableController';
import { exportAdiantamentosToExcel } from '@/lib/ExcelExportAdiantamentos';
import AdiantamentoFormModal from '@/components/AdiantamentoFormModal';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import AdiantamentoAlertCard from '@/components/AdiantamentoAlertCard';
import { formatCurrency } from '@/lib/formatters';
import PageLayout from '@/components/PageLayout';

// P4: formatCurrency → @/lib/formatters (formatCurrency)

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

const AdiantamentosPage = () => {
  const { fetchAdiantamentos, deleteAdiantamento } = useAdiantamentos();

  const [refreshKey, setRefreshKey] = useState(0);

  const monthOptions = useMemo(() => generateMonths(), []);

  // Filters
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState(monthOptions[0].value);
  const [cuidadoraFilter, setCuidadoraFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');

  const [cuidadoras, setCuidadoras] = useState([]);

  // Modals
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  // Visualizar (somente leitura, 2026-07-12): mesmo padrão de PacientesTable —
  // clicar na linha abre o mesmo FormModal em modo readOnly, sem risco de alterar dados.
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  // Totals
  const [totals, setTotals] = useState({ adiantado: 0, salario: 0, a_receber: 0 });

  const loadOptions = async () => {
    try {
      // A0.3: via service
      const cRes = await cuidadorasSvc.listarAtivas({ sort: 'nome' });
      setCuidadoras(cRes);
    } catch (error) {
      console.error('Error loading cuidadoras:', error);
    }
  };

  // BUG-023 (2026-07-09): debounce isolado no valor de busca — ver
  // hooks/useDebouncedValue. Elimina o atraso artificial que existia no
  // primeiro carregamento da página.
  const debouncedSearch = useDebouncedValue(search, 300);

  // Padrão Oficial de Tabelas (2026-07-12): paginação/ordenação/persistência
  // centralizadas em useDataTableController — ver docs/design-system/anexos/UI_TABLE_PATTERNS.md.
  const fetchFn = useCallback(async ({ page, perPage, sort }) => {
    try {
      const filters = {
        month: monthFilter,
        cuidadoraId: cuidadoraFilter,
        status: statusFilter,
        search: debouncedSearch
      };

      const result = await fetchAdiantamentos(page, filters, sort, perPage);

      const pageTotals = result.dados.reduce((acc, item) => ({
        adiantado: acc.adiantado + (item.valor_adiantamento || 0),
        salario: acc.salario + (item.salario_atendimentos || 0),
        a_receber: acc.a_receber + (item.a_receber || 0)
      }), { adiantado: 0, salario: 0, a_receber: 0 });

      setTotals(pageTotals);
      return result;
    } catch (error) {
      toast.error('Erro ao carregar adiantamentos.');
      setTotals({ adiantado: 0, salario: 0, a_receber: 0 });
      return { dados: [], paginacao: { totalPages: 1, totalItems: 0 } };
    }
  }, [monthFilter, cuidadoraFilter, statusFilter, debouncedSearch, fetchAdiantamentos]);

  const {
    data, loading, page, setPage, perPage, setPerPage, totalPages,
    sortField: sortFieldBase, sortDir, handleSort,
  } = useDataTableController({
    module: 'adiantamentos',
    fetchFn,
    deps: [refreshKey],
  });

  useEffect(() => {
    loadOptions();
  }, []);

  // Filtros são controlados localmente — ao mudar, volta para a página 1
  // (o controller já faz isso sozinho para sort/perPage, que ele possui).
  useEffect(() => {
    setPage(1);
  }, [monthFilter, cuidadoraFilter, statusFilter, debouncedSearch, setPage]);

  // Reconstrói a string de ordenação no formato PocketBase ('-campo'/'campo')
  // só para o handleExport abaixo, que consome uma chamada separada a
  // fetchAdiantamentos (não a tabela paginada, que agora usa o controller).
  const sortString = sortDir === 'desc' ? `-${sortFieldBase}` : sortFieldBase;

  const clearFilters = () => {
    setSearch('');
    setMonthFilter(monthOptions[0].value);
    setCuidadoraFilter('todos');
    setStatusFilter('todos');
    setPage(1);
  };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  const temFiltrosAtivos = !!search || monthFilter !== monthOptions[0].value ||
    cuidadoraFilter !== 'todos' || statusFilter !== 'todos';

  const triggerRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleExport = async () => {
    try {
      const filters = { month: monthFilter, cuidadoraId: cuidadoraFilter, status: statusFilter, search };
      // Fetch up to 500 records for current filters for export
      const result = await fetchAdiantamentos(1, filters, sortString);

      // A0.3: via service
      const fullResult = await adiantSvc.listar(500, {
        filter: result.filter,
        sort: sortString,
        expand: 'cuidadora_id',
      });

      const itemsWithWeek = fullResult.map(item => ({
        ...item,
        semana_str: result.dados.find(ri => ri.id === item.id)?.semana_str || '-' // Approximation or recalculate
      }));

      const selectedMonthLabel = monthOptions.find(m => m.value === monthFilter)?.label || 'dados';
      exportAdiantamentosToExcel(itemsWithWeek, selectedMonthLabel);
      toast.success('Exportação concluída!');
    } catch (error) {
      toast.error('Erro ao exportar dados.');
    }
  };

  const confirmDelete = async () => {
    if (!selectedItem) return;
    setDeleteLoading(true);
    try {
      await deleteAdiantamento(selectedItem.id);
      toast.success('Adiantamento excluído com sucesso.');
      setDeleteModalOpen(false);
      triggerRefresh();
    } catch (error) {
      toast.error('Erro ao excluir adiantamento.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const filtrosNode = (
    <TableToolbar columns={6}>
      <Field label="Status">
        <Select value={statusFilter} onChange={setStatusFilter} placeholder="Todos">
            <Select.Option value="todos">Todos</Select.Option>
            <Select.Option value="com_adiantamento">Com Adiantamento</Select.Option>
            <Select.Option value="sem_adiantamento">Sem Adiantamento</Select.Option>
        </Select>
      </Field>
      <Field label="Buscar">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome da cuidadora..." />
      </Field>
      <Field label="Competência">
        <Select value={monthFilter} onChange={setMonthFilter} placeholder="Selecione o mês">
            {monthOptions.map(m => <Select.Option key={m.value} value={m.value}>{m.label}</Select.Option>)}
        </Select>
      </Field>
      <Field label="Cuidadora">
        <Select value={cuidadoraFilter} onChange={setCuidadoraFilter} placeholder="Todas">
            <Select.Option value="todos">Todas</Select.Option>
            {cuidadoras.map(c => <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>)}
        </Select>
      </Field>
    </TableToolbar>
  );

  return (
    <>
      <Helmet>
        <title>Adiantamentos</title>
      </Helmet>

      <PageLayout
        title="Adiantamentos"
        icon={HandCoins}
        subtitle="Gerencie os adiantamentos pagos às cuidadoras."
        // 2026-07-17 (Fase 1.1 — expansão do Design System homologado)
        // 2026-07-30 (a pedido do usuário — "filtros do menu Financeiro fora
        // do padrão"): "Limpar Filtros" saiu de dentro da grade de filtros
        // (Button solto) e foi para a ActionBar — mesmo padrão já aplicado
        // hoje em Pacientes/Profissionais/PAD/Escalas/Eventos Assistenciais.
        headerActions={(
          <ActionBar
            secondary={[
              // DS-021, FASE 1 (2026-08-03): Ação Contextual (Tipo B) — só
              // aparece com filtro ativo (`temFiltrosAtivos`), mesmo padrão
              // já homologado em PendenciasPage.jsx.
              temFiltrosAtivos && (
                <SecondaryActionButton key="limpar" icon={FilterX} onClick={clearFilters}>
                  Limpar Filtros
                </SecondaryActionButton>
              ),
              /* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (2026-08-01):
                 `handleExport` (`lib/ExcelExportAdiantamentos.js`) sempre
                 gerou .xlsx — rótulo genérico "Exportar" trocado por
                 `<ExportButton type="excel">`. Comentário fora de `{}`:
                 isto é array JS, não filhos JSX (ver mesma nota em
                 EscalaPage.jsx). */
              <ExportButton key="exportar" type="excel" onClick={handleExport} />,
            ]}
            primary={
              <PrimaryActionButton icon={Plus} onClick={() => { setSelectedItem(null); setFormModalOpen(true); }}>
                Lançar Adiantamento
              </PrimaryActionButton>
            }
          />
        )}
        indicadores={<AdiantamentoAlertCard refreshTrigger={refreshKey} />}
        filtros={filtrosNode}
      >
        {/* Table */}
        <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
          <div className="overflow-x-auto">
            <BaseTable bare>
              <BaseTable.Header>
                <BaseTable.Row className="bg-muted/50">
                  <BaseTable.Head className="w-10 text-muted-foreground">#</BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('data')}>Data <SortIcon field="data" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('semana')}>Semana <SortIcon field="semana" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('cuidadora_id')}>Cuidadora <SortIcon field="cuidadora_id" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap text-right" onClick={() => handleSort('valor_adiantamento')}>Valor Adiantamento <SortIcon field="valor_adiantamento" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap text-right" onClick={() => handleSort('salario_atendimentos')}>Salário Atendimentos <SortIcon field="salario_atendimentos" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap text-right" onClick={() => handleSort('a_receber')}>A Receber <SortIcon field="a_receber" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap text-center" onClick={() => handleSort('valor_adiantamento')}>Status <SortIcon field="valor_adiantamento" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="text-right whitespace-nowrap">Ações</BaseTable.Head>
                </BaseTable.Row>
              </BaseTable.Header>
              <BaseTable.Body>
                {loading ? (
                  <TableLoading rows={5} columns={8} cellClassName="h-5 w-full" />
                ) : data.length === 0 ? (
                  <TableEmptyState colSpan={8} title="Nenhum adiantamento encontrado com os filtros atuais." />
                ) : (
                  data.map((row) => {
                    const hasAdiantamento = (row.valor_adiantamento || 0) > 0;

                    return (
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
                        <BaseTable.Cell className="whitespace-nowrap text-muted-foreground text-sm">
                          {row.semana_str}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="font-medium">{row.expand?.cuidadora_id?.nome || '-'}</BaseTable.Cell>
                        <BaseTable.Cell className="text-right font-medium tabular-nums">{formatCurrency(row.valor_adiantamento)}</BaseTable.Cell>
                        <BaseTable.Cell className="text-right text-muted-foreground tabular-nums">{formatCurrency(row.salario_atendimentos)}</BaseTable.Cell>
                        <BaseTable.Cell className={`text-right font-bold tabular-nums ${row.a_receber >= 0 ? 'text-positive' : 'text-negative'}`}>
                          {formatCurrency(row.a_receber)}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="text-center">
                          {hasAdiantamento ? (
                            <Badge tone="attention">Com Adiantamento</Badge>
                          ) : (
                            <Badge tone="neutral">Sem Adiantamento</Badge>
                          )}
                        </BaseTable.Cell>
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
                    );
                  })
                )}
              </BaseTable.Body>
              {!loading && data.length > 0 && (
                <BaseTable.Footer className="bg-muted/50 font-semibold">
                  <BaseTable.Row>
                    <BaseTable.Cell colSpan={4} className="text-right">Totais da Página:</BaseTable.Cell>
                    <BaseTable.Cell className="text-right tabular-nums">{formatCurrency(totals.adiantado)}</BaseTable.Cell>
                    <BaseTable.Cell className="text-right text-muted-foreground tabular-nums">{formatCurrency(totals.salario)}</BaseTable.Cell>
                    <BaseTable.Cell className={`text-right tabular-nums ${totals.a_receber >= 0 ? 'text-positive' : 'text-negative'}`}>
                      {formatCurrency(totals.a_receber)}
                    </BaseTable.Cell>
                    <BaseTable.Cell colSpan={2}></BaseTable.Cell>
                  </BaseTable.Row>
                </BaseTable.Footer>
              )}
            </BaseTable>
          </div>

          <TablePagination page={page} totalPages={totalPages} setPage={setPage} loading={loading} perPage={perPage} setPerPage={setPerPage} />
        </div>
      </PageLayout>

      <AdiantamentoFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        onSuccess={triggerRefresh}
        initialData={selectedItem}
      />

      <AdiantamentoFormModal
        isOpen={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        initialData={viewItem}
        readOnly
      />

      <BaseConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Adiantamento"
        description="Tem certeza que deseja deletar este adiantamento? Esta ação não pode ser desfeita."
        loading={deleteLoading}
      />
    </>
  );
};

export default AdiantamentosPage;
