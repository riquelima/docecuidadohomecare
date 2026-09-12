
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
// Família Table (C7), Etapa 2.3 — piloto 1 (2026-07-30): migração
// estrutural para BaseTable/TableLoading/TableEmptyState/TableActions.
// DS-015B (2026-07-31, hardening): wrapper manual próprio removido — o
// container (borda/raio/overflow-x-auto) agora vem inteiramente do
// BaseTable (não-`bare`), com os tokens oficiais do Card
// (`rounded-ds-card`/`border-ds-card-border`/`bg-ds-card-bg`). Fecha o gap
// de `overflow-x-auto` ausente já registrado (TAB-16) e alinha o raio ao
// token oficial (TAB-05) — mudança puramente visual/estrutural, nenhum
// comportamento funcional foi alterado.
import { BaseTable } from '@/components/ui/BaseTable';
import { ClickableRow, TableActions } from '@/components/ui/clickable-row';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { Badge, Button } from '@/design-system';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Pencil, Trash2, Info, CalendarCog, TrendingUp, AlertTriangle } from 'lucide-react';
import { TablePagination } from '@/components/ui/TablePagination';
import { SortIcon } from '@/components/ui/sort-icon';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDataTableController } from '@/hooks/useDataTableController';
import BaseConfirmDialog from './BaseConfirmDialog';
import PacienteFormModal from './PacienteFormModal';
import EscalaPadraoModal from './EscalaPadraoModal';
import { uiFeedbackService } from '@/lib/uiFeedbackService';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { formatCurrency } from '@/lib/formatters';

// Fase B — docs/architecture/JORNADA_PACIENTE.md: "Ver Indicadores" e o
// clique na linha convergem para o Workspace do Paciente (/pacientes/:id,
// ADR-D035), que absorve o que antes era o PacienteDetalheModal e a
// visualização somente-leitura. Editar/Escala Padrão continuam como
// modais rápidos (CRUD/configuração), conforme diretriz do usuário.

// P4: formatCurrency → @/lib/formatters (formatCurrency)

/**
 * PacientesTable — os filtros (busca/status/tipo de cobrança/cidade/tipo de
 * atendimento) agora são controlados pela PacientesPage (slot `filtros` do
 * PageLayout, sprint "Padronização Global de Filtros/Tabelas", 2026-07-09) e
 * chegam aqui via props. A tabela mantém a paginação/ordenação e a busca em
 * si (services), sem duplicar estado de filtro.
 */
const PacientesTable = ({ refreshTrigger, search = '', statusFilter = 'todos', tipoCobrancaFilter = 'todos', cidadeFilter = '', tipoAtendimentoFilter = 'todos' }) => {
  const navigate = useNavigate();
  // Modals state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedPaciente, setSelectedPaciente] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [escalaModalOpen, setEscalaModalOpen] = useState(false);
  const [escalaPaciente, setEscalaPaciente] = useState(null);

  // BUG-023 (2026-07-09): debounce isolado nos valores de texto livre
  // (busca e cidade), não mais no fetch em si — ver hooks/useDebouncedValue.
  // Elimina o atraso artificial que existia no primeiro carregamento.
  const debouncedSearch = useDebouncedValue(search, 300);
  const debouncedCidade = useDebouncedValue(cidadeFilter, 300);

  // Padrão Oficial de Tabelas (2026-07-12): paginação/ordenação/persistência
  // centralizadas em useDataTableController — ver docs/design-system/anexos/UI_TABLE_PATTERNS.md.
  // Busca e filtros aqui continuam vindo de fora (props controladas pela
  // PacientesPage, slot `filtros` do PageLayout), então o controller só
  // orquestra sort + paginação; o reset de página ao mudar filtro externo
  // é feito abaixo, explicitamente.
  const fetchFn = useCallback(async ({ page, perPage, sort }) => {
    try {
      let filterStr = [];
      if (debouncedSearch) filterStr.push(`nome ~ "${debouncedSearch}"`);
      if (statusFilter !== 'todos') filterStr.push(`status = "${statusFilter}"`);
      if (tipoCobrancaFilter !== 'todos') filterStr.push(`tipo_cobranca = "${tipoCobrancaFilter}"`);
      if (debouncedCidade) filterStr.push(`cidade ~ "${debouncedCidade}"`);
      if (tipoAtendimentoFilter !== 'todos') filterStr.push(`tipo_atendimento = "${tipoAtendimentoFilter}"`);

      // A0.3: via service — retorna { dados, paginacao }
      return await pacientesSvc.listarPaginado(page, perPage, {
        filter: filterStr.join(' && '),
        sort,
      });
    } catch (error) {
      console.error('Error fetching pacientes:', error);
      uiFeedbackService.erroDeExcecao(error, 'Falha ao carregar lista de pacientes.');
      return { dados: [], paginacao: { totalPages: 1, totalItems: 0 } };
    }
  }, [debouncedSearch, statusFilter, tipoCobrancaFilter, debouncedCidade, tipoAtendimentoFilter]);

  const {
    data, loading, page, setPage, perPage, setPerPage, totalPages,
    sortField: sortBaseField, sortDir, handleSort, refetch: fetchPacientes,
  } = useDataTableController({
    module: 'pacientes',
    fetchFn,
    deps: [refreshTrigger],
  });

  // Filtros/busca são controlados pela página (props) — ao mudar, volta
  // para a página 1. O controller já faz isso sozinho para sort/perPage,
  // que ele possui; estes aqui são externos a ele.
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, tipoCobrancaFilter, cidadeFilter, tipoAtendimentoFilter, setPage]);

  const handleEdit = (paciente) => {
    setSelectedPaciente(paciente);
    setEditModalOpen(true);
  };

  const handleView = (paciente) => {
    navigate(`/pacientes/${paciente.id}`, { state: { from: { label: 'Pacientes', path: '/pacientes' } } });
  };

  const [inativarModalOpen, setInativarModalOpen] = useState(false);

  const handleDeleteClick = (paciente) => {
    setSelectedPaciente(paciente);
    setDeleteModalOpen(true);
  };

  // TASK-CRM-003: confirmDelete mantém try/catch manual (não useAsyncAction) de
  // propósito — o `catch` aqui não é uma falha genérica a reportar como erro,
  // é uma decisão de negócio ("não pode excluir, oferecer inativar"). Usar o
  // toast de erro padrão do useAsyncAction neste ponto seria um retrocesso de
  // UX (mostraria "Erro" um instante antes de abrir o diálogo de inativação).
  const confirmDelete = async () => {
    if (!selectedPaciente) return;
    setDeleteLoading(true);
    try {
      await pacientesSvc.deletar(selectedPaciente.id); // A0.3: via service
      uiFeedbackService.sucesso('Paciente excluído com sucesso.');
      setDeleteModalOpen(false);
      fetchPacientes();
    } catch (error) {
      setDeleteModalOpen(false);
      setInativarModalOpen(true);
    } finally {
      setDeleteLoading(false);
    }
  };

  const { run: runInativar, loading: inativando } = useAsyncAction();
  const confirmInativar = () => {
    if (!selectedPaciente) return;
    runInativar(
      () => pacientesSvc.atualizar(selectedPaciente.id, { status: 'inativo' }), // A0.3: via service
      {
        successMessage: `"${selectedPaciente.nome}" foi inativado e não aparecerá mais como ativo.`,
        errorMessage: 'Erro ao inativar paciente.',
        onSuccess: () => { setInativarModalOpen(false); fetchPacientes(); },
      },
    );
  };

  return (
    <div className="space-y-4">
      <BaseTable>
        <BaseTable.Header>
          <BaseTable.Row>
            <BaseTable.Head className="w-10 text-muted-foreground">#</BaseTable.Head>
            <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('nome')}>
              Nome <SortIcon field="nome" sortField={sortBaseField} sortDir={sortDir} />
            </BaseTable.Head>
            <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('valor_diario')}>
              Valor Contrato <SortIcon field="valor_diario" sortField={sortBaseField} sortDir={sortDir} />
            </BaseTable.Head>
            <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('status')}>Status <SortIcon field="status" sortField={sortBaseField} sortDir={sortDir} /></BaseTable.Head>
            <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('observacoes')}>Observações <SortIcon field="observacoes" sortField={sortBaseField} sortDir={sortDir} /></BaseTable.Head>
            <BaseTable.Head className="text-right">Ações</BaseTable.Head>
          </BaseTable.Row>
        </BaseTable.Header>
        <BaseTable.Body>
          {loading ? (
            <TableLoading
              rows={5}
              columns={5}
              columnClassNames={['h-5 w-48', 'h-5 w-24', 'h-6 w-16 rounded-full', 'h-5 w-32', 'h-8 w-16 ml-auto']}
            />
          ) : data.length === 0 ? (
            <TableEmptyState colSpan={5} title="Nenhum paciente encontrado." />
          ) : (
            data.map((row, idx) => (
              <ClickableRow
                key={row.id}
                record={row}
                onView={handleView}
                className="[&_tr:nth-child(even)]:bg-muted/30 transition-colors hover:bg-muted/50"
              >
                <BaseTable.Cell className="text-xs text-muted-foreground">{(page - 1) * perPage + idx + 1}</BaseTable.Cell>
                <BaseTable.Cell className="font-medium text-foreground">{row.nome}</BaseTable.Cell>
                <BaseTable.Cell className="text-muted-foreground">
                  {(() => {
                    const tc = row.tipo_cobranca;
                    if (tc === 'mensal' && row.valor_contrato_mensal) return <span>{formatCurrency(row.valor_contrato_mensal)}<span className="text-xs ml-1 opacity-60">/mês</span></span>;
                    if (tc === 'quinzenal' && row.valor_quinzenal) return <span>{formatCurrency(row.valor_quinzenal)}<span className="text-xs ml-1 opacity-60">/quinzena</span></span>;
                    if (tc === 'semanal' && row.valor_semanal) return <span>{formatCurrency(row.valor_semanal)}<span className="text-xs ml-1 opacity-60">/semana</span></span>;
                    if (tc === 'por_plantao' && row.valor_plantao_diurno) return <span>{formatCurrency(row.valor_plantao_diurno)}<span className="text-xs ml-1 opacity-60">/plantão</span></span>;
                    if (tc === 'por_hora' && row.valor_hora) return <span>{formatCurrency(row.valor_hora)}<span className="text-xs ml-1 opacity-60">/hora</span></span>;
                    if (row.valor_diario) return <span>{formatCurrency(row.valor_diario)}<span className="text-xs ml-1 opacity-60">/dia</span></span>;
                    return <span className="text-muted-foreground/50">—</span>;
                  })()}
                </BaseTable.Cell>
                <BaseTable.Cell>
                  {/* Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor
                      atual: emerald p/ ativo, muted p/ demais; mesmo padrão de
                      WorkspaceActionBar.jsx). */}
                  <Badge tone={row.status === 'ativo' ? 'positive' : 'neutral'}>
                    {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
                  </Badge>
                </BaseTable.Cell>
                <BaseTable.Cell>
                  {row.observacoes ? (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="flex items-center gap-1 text-muted-foreground cursor-help">
                            <Info className="h-4 w-4" />
                            <span className="truncate max-w-[150px] inline-block">{row.observacoes}</span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-[300px] text-sm break-words">
                          <p>{row.observacoes}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ) : (
                    <span className="text-muted-foreground/50">-</span>
                  )}
                </BaseTable.Cell>
                <TableActions>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleView(row)} title="Ver Indicadores" aria-label="Ver Indicadores">
                      <TrendingUp className="h-4 w-4 text-muted-foreground hover:text-emerald-500 transition-colors" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => { setEscalaPaciente(row); setEscalaModalOpen(true); }} title="Configurar Escala Padrão" aria-label="Configurar Escala Padrão">
                      <CalendarCog className="h-4 w-4 text-muted-foreground hover:text-primary transition-colors" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(row)} title="Editar" aria-label="Editar">
                      <Pencil className="h-4 w-4 text-muted-foreground hover:text-primary transition-colors" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(row)} title="Excluir" aria-label="Excluir">
                      <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
                    </Button>
                  </div>
                </TableActions>
              </ClickableRow>
            ))
          )}
        </BaseTable.Body>
      </BaseTable>

      <TablePagination page={page} totalPages={totalPages} setPage={setPage} loading={loading} perPage={perPage} setPerPage={setPerPage} />

      <PacienteFormModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialData={selectedPaciente}
        onSuccess={fetchPacientes}
      />

      <EscalaPadraoModal
        isOpen={escalaModalOpen}
        onClose={() => setEscalaModalOpen(false)}
        paciente={escalaPaciente}
      />

      <BaseConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Paciente"
        description={`Tem certeza que deseja excluir permanentemente "${selectedPaciente?.nome}"? Pacientes com atendimentos vinculados não podem ser excluídos.`}
        confirmLabel="Excluir"
        variant="destructive"
        loading={deleteLoading}
      />

      <BaseConfirmDialog
        isOpen={inativarModalOpen}
        onClose={() => setInativarModalOpen(false)}
        onConfirm={confirmInativar}
        title={(
          <span className="flex items-center gap-2 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
            Não foi possível excluir
          </span>
        )}
        description={(
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">"{selectedPaciente?.nome}"</span> possui atendimentos, adiantamentos ou recebimentos vinculados e não pode ser excluído para preservar o histórico.
            </p>
            <p>
              Deseja <span className="font-semibold text-foreground">inativar</span> este paciente? Ele deixará de aparecer como ativo, mas todo o histórico será mantido.
            </p>
          </div>
        )}
        confirmLabel="Inativar Paciente"
        variant="default"
        loading={inativando}
      />
    </div>
  );
};

export default PacientesTable;
