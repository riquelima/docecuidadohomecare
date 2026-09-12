
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { ClickableRow, RowActionsCell } from '@/components/ui/clickable-row';
import { Badge, Button, Tag, mapaDeCategorias, Skeleton } from '@/design-system';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Pencil, Trash2, Info, Users, Columns3, Check } from 'lucide-react';
import { TablePagination } from '@/components/ui/TablePagination';
import { SortIcon } from '@/components/ui/sort-icon';
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import { usePreferences } from '@/contexts/PreferencesContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDataTableController } from '@/hooks/useDataTableController';
import BaseConfirmDialog from './BaseConfirmDialog';
import CuidadoraFormModal from './CuidadoraFormModal';
import { toast } from 'sonner';
import { CLASSIFICACAO_ESCALA_OPTIONS } from '@/lib/escalaShared';
import { formatCurrency } from '@/lib/formatters';



const PROFISSAO_LABELS = {
  cuidador: 'Cuidador(a)',
  auxiliar_enfermagem: 'Auxiliar de Enfermagem',
  tecnico_enfermagem: 'Técnico(a) de Enfermagem',
  enfermeiro: 'Enfermeiro(a)',
  medico: 'Médico(a)',
  fisioterapeuta: 'Fisioterapeuta',
  nutricionista: 'Nutricionista',
};

// Wave 6 Fase 1 — swap mecânico p/ DS Tag: Profissão e Classificação de
// Escala são conjuntos categóricos fechados e não-semânticos (não dizem
// nada sobre o ESTADO do profissional), então viram Tag/mapaDeCategorias em
// vez de Badge tone. A cor específica de cada categoria muda para a escala
// própria do Tag (DS-006) — não é mais a mesma cor legada de
// PROFISSAO_COLORS/CLASSIFICACAO_ESCALA_COLORS, por design do componente.
const PROFISSAO_TAGS = mapaDeCategorias(Object.keys(PROFISSAO_LABELS));
const CLASSIFICACAO_ESCALA_TAGS = mapaDeCategorias(CLASSIFICACAO_ESCALA_OPTIONS);

const STATUS_LABELS = {
  ativo: 'Ativo',
  inativo: 'Inativo',
  bloqueado: 'Bloqueado',
  ferias: 'Férias',
  afastado: 'Afastado',
};

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// STATUS_COLORS; vocabulário em si intocado).
const TOM_STATUS = {
  ativo: 'positive',
  inativo: 'neutral',
  bloqueado: 'critical',
  ferias: 'info',
  afastado: 'attention',
};

const COLUMNS_CONFIG = [
  { key: 'profissao',  label: 'Profissão',     default: true,  alwaysOn: false },
  { key: 'valor',      label: 'Valor Plantão', default: true,  alwaysOn: false },
  { key: 'status',     label: 'Status',        default: true,  alwaysOn: false },
  { key: 'observacoes',label: 'Observações',   default: true,  alwaysOn: false },
  { key: 'cadastro',   label: 'Cadastro',      default: true,  alwaysOn: false },
];

const COLUMNS_DEFAULTS = COLUMNS_CONFIG.reduce((acc, c) => ({ ...acc, [c.key]: c.default }), {});

const sanitizeColumns = (saved) => {
  if (!saved) return COLUMNS_DEFAULTS;
  const sanitized = {};
  COLUMNS_CONFIG.forEach(c => { sanitized[c.key] = c.key in saved ? saved[c.key] : c.default; });
  return sanitized;
};

/**
 * CuidadorasTable — os filtros (busca/status/profissão/classificação/
 * disponibilidade) agora são controlados pela CuidadorasPage (slot
 * `filtros` do PageLayout, sprint "Padronização Global de Filtros/
 * Tabelas", 2026-07-09) e chegam aqui via props. A tabela mantém a
 * paginação/ordenação e o seletor de colunas visíveis (não é filtro,
 * é preferência de exibição — permanece local).
 */
const CuidadorasTable = ({ refreshTrigger, search = '', statusFilter = 'todos', profissaoFilter = 'todos', classificacaoFilter = 'todos', disponibilidadeFilter = 'todos' }) => {
  const { preferences, updatePreference } = usePreferences();
  const [showColumnPicker, setShowColumnPicker] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState(
    () => sanitizeColumns(preferences.modules.cuidadoras?.columns)
  );
  const columnPickerRef = useRef(null);

  useEffect(() => {
    if (!showColumnPicker) return;
    const handleClickOutside = (e) => {
      if (columnPickerRef.current && !columnPickerRef.current.contains(e.target)) {
        setShowColumnPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showColumnPicker]);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedCuidadora, setSelectedCuidadora] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  // Visualizar (somente leitura, 2026-07-12): antes só existia "Editar" —
  // sem opção de consultar os dados cadastrais sem risco de alterar algo.
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewCuidadora, setViewCuidadora] = useState(null);

  // BUG-023 (2026-07-09): debounce isolado no valor de busca, não mais no
  // fetch em si — ver apps/web/src/hooks/useDebouncedValue.js. Isso elimina
  // o atraso artificial que existia no primeiro carregamento da página.
  const debouncedSearch = useDebouncedValue(search, 300);

  // Padrão Oficial de Tabelas (2026-07-12): paginação/ordenação/persistência
  // centralizadas em useDataTableController — ver docs/design-system/anexos/UI_TABLE_PATTERNS.md.
  const fetchFn = useCallback(async ({ page, perPage, sort }) => {
    try {
      let filterStr = [];
      if (debouncedSearch) filterStr.push(`nome ~ "${debouncedSearch}"`);
      if (statusFilter !== 'todos') filterStr.push(`status = "${statusFilter}"`);
      if (profissaoFilter !== 'todos') filterStr.push(`profissao = "${profissaoFilter}"`);
      if (classificacaoFilter !== 'todos') filterStr.push(`classificacao_escala = "${classificacaoFilter}"`);
      if (disponibilidadeFilter !== 'todos') filterStr.push(`disponibilidade = "${disponibilidadeFilter}"`);

      // A0.3: via service — retorna { dados, paginacao }
      return await cuidadorasSvc.listarPaginado(page, perPage, {
        filter: filterStr.join(' && '),
        sort,
      });
    } catch (error) {
      console.error('Error fetching cuidadoras:', error);
      toast.error('Falha ao carregar lista de profissionais.');
      return { dados: [], paginacao: { totalPages: 1, totalItems: 0 } };
    }
  }, [debouncedSearch, statusFilter, profissaoFilter, classificacaoFilter, disponibilidadeFilter]);

  const {
    data, loading, totalItems, page, setPage, perPage, setPerPage, totalPages,
    sortField: sortBaseField, sortDir, handleSort, refetch: fetchCuidadoras,
  } = useDataTableController({
    module: 'cuidadoras',
    fetchFn,
    deps: [refreshTrigger],
  });

  // Filtros são controlados pela página — ao mudar, volta para a página 1.
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, profissaoFilter, classificacaoFilter, disponibilidadeFilter, setPage]);

  const toggleColumn = (key) => {
    setVisibleColumns(prev => {
      const next = { ...prev, [key]: !prev[key] };
      updatePreference('modules.cuidadoras.columns', next);
      return next;
    });
  };

  const sortIndicator = (field) => <SortIcon field={field} sortField={sortBaseField} sortDir={sortDir} />;

  const handleEdit = (cuidadora) => {
    setSelectedCuidadora(cuidadora);
    setEditModalOpen(true);
  };

  const handleView = (cuidadora) => {
    setViewCuidadora(cuidadora);
    setViewModalOpen(true);
  };

  const handleDeleteClick = (cuidadora) => {
    setSelectedCuidadora(cuidadora);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!selectedCuidadora) return;
    setDeleteLoading(true);
    try {
      await cuidadorasSvc.deletar(selectedCuidadora.id); // A0.3: via service
      toast.success('Profissional excluído(a) com sucesso.');
      setDeleteModalOpen(false);
      fetchCuidadoras();
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Erro ao excluir profissional. Verifique se há registros vinculados.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const hasActiveFilters = search || statusFilter !== 'todos' || profissaoFilter !== 'todos' || classificacaoFilter !== 'todos' || disponibilidadeFilter !== 'todos';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Users className="h-3.5 w-3.5" />
          {loading ? <Skeleton delay={0} className="h-4 w-32 inline-block" /> : (
            <span>{totalItems === 1 ? '1 profissional encontrado' : `${totalItems} profissionais encontrados`}</span>
          )}
        </div>
        <div className="relative" ref={columnPickerRef}>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowColumnPicker(v => !v)}
            title="Escolher colunas visíveis" aria-label="Escolher colunas visíveis"
            className={showColumnPicker ? 'bg-primary/10 text-primary border-primary/30' : ''}
          >
            <Columns3 className="h-4 w-4" />
          </Button>
          {showColumnPicker && (
            <div className="absolute right-0 top-full mt-1.5 z-20 w-56 rounded-lg border border-border bg-card shadow-lg p-2">
              <p className="text-xs font-medium text-muted-foreground px-2 py-1.5">Colunas visíveis</p>
              {COLUMNS_CONFIG.map(col => (
                <button
                  key={col.key}
                  onClick={() => toggleColumn(col.key)}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm text-foreground hover:bg-muted/50 transition-colors"
                >
                  <span>{col.label}</span>
                  {visibleColumns[col.key] && <Check className="h-3.5 w-3.5 text-primary" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Wave 4 (DS-019) — BaseTable substitui Table/TableHeader/TableBody/
          TableRow/TableHead/TableCell; wrapper manual removido (a tabela é
          o único conteúdo da caixa — TablePagination vive fora dela). */}
      <BaseTable>
        <BaseTable.Header>
          <BaseTable.Row>
            <BaseTable.Head className="w-10 text-muted-foreground">#</BaseTable.Head>
            <BaseTable.Head className="cursor-pointer" onClick={() => handleSort('nome')}>
              <div className="flex items-center gap-1 hover:text-primary">
                Nome {sortIndicator('nome')}
              </div>
            </BaseTable.Head>
            <BaseTable.Head className="cursor-pointer" onClick={() => handleSort('profissao')}>
              <div className="flex items-center gap-1 hover:text-primary">
                Profissão {sortIndicator('profissao')}
              </div>
            </BaseTable.Head>
            {visibleColumns.valor && (
              <BaseTable.Head className="cursor-pointer" onClick={() => handleSort('valor_plantao')}>
                <div className="flex items-center gap-1 hover:text-primary">
                  Valor Plantão {sortIndicator('valor_plantao')}
                </div>
              </BaseTable.Head>
            )}
            {visibleColumns.status && <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('status')}>Status {sortIndicator('status')}</BaseTable.Head>}
            {visibleColumns.observacoes && <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('observacoes')}>Observações {sortIndicator('observacoes')}</BaseTable.Head>}
            {visibleColumns.cadastro && (
              <BaseTable.Head className="cursor-pointer" onClick={() => handleSort('created')}>
                <div className="flex items-center gap-1 hover:text-primary">
                  Cadastro {sortIndicator('created')}
                </div>
              </BaseTable.Head>
            )}
            <BaseTable.Head className="text-right">Ações</BaseTable.Head>
          </BaseTable.Row>
        </BaseTable.Header>
        <BaseTable.Body>
          {loading ? (
            Array(5).fill(0).map((_, i) => (
              <BaseTable.Row key={i}>
                <BaseTable.Cell><Skeleton delay={0} className="h-5 w-48" /></BaseTable.Cell>
                <BaseTable.Cell><Skeleton delay={0} className="h-5 w-28" /></BaseTable.Cell>
                {visibleColumns.valor && <BaseTable.Cell><Skeleton delay={0} className="h-5 w-24" /></BaseTable.Cell>}
                {visibleColumns.status && <BaseTable.Cell><Skeleton delay={0} className="h-6 w-16 rounded-full" /></BaseTable.Cell>}
                {visibleColumns.observacoes && <BaseTable.Cell><Skeleton delay={0} className="h-5 w-32" /></BaseTable.Cell>}
                {visibleColumns.cadastro && <BaseTable.Cell><Skeleton delay={0} className="h-5 w-20" /></BaseTable.Cell>}
                <BaseTable.Cell><Skeleton delay={0} className="h-8 w-16 ml-auto" /></BaseTable.Cell>
              </BaseTable.Row>
            ))
          ) : data.length === 0 ? (
            <TableEmptyState
              colSpan={2 + Object.values(visibleColumns).filter(Boolean).length + 1}
              title={`Nenhum profissional encontrado${hasActiveFilters ? ' com os filtros atuais' : ''}.`}
            />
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
                <BaseTable.Cell>
                  {/* BUG relatado (2026-07-12): esta coluna mostrava a
                      classificação de escala NO LUGAR da profissão sempre
                      que a cuidadora tinha as duas preenchidas — então
                      filtrar por Profissão trazia resultados corretos, mas
                      a coluna "Profissão" não mostrava o valor filtrado,
                      parecendo que o filtro não funcionava. Corrigido:
                      profissão (campo realmente filtrado) sempre aparece.
                      SEGUNDO BUG relatado (2026-07-12): como
                      CLASSIFICACAO_ESCALA_OPTIONS reaproveita nomes de
                      profissão como rótulo ("Técnico de Enfermagem",
                      "Enfermeiro", "Fisioterapeuta", "Nutricionista" — ver
                      lib/escalaShared.js), o selo de classificação sem
                      identificação parecia uma SEGUNDA profissão (ex:
                      "Cuidador(a)" + "Técnico de Enfermagem" no mesmo
                      profissional). São dois campos diferentes —
                      Profissão (formação/registro real) e Classificação
                      de Escala (papel que ocupa na grade) — agora cada
                      selo vem com um rótulo curto acima explicando qual é
                      qual. */}
                  <div className="flex flex-col items-start gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground/60 w-14 shrink-0">Profissão</span>
                      {row.profissao ? (
                        <Tag category={PROFISSAO_TAGS[row.profissao] ?? 1}>
                          {PROFISSAO_LABELS[row.profissao] || row.profissao}
                        </Tag>
                      ) : (
                        <span className="text-muted-foreground/50">-</span>
                      )}
                    </div>
                    {row.classificacao_escala && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground/60 w-14 shrink-0">Escala</span>
                        <Tag category={CLASSIFICACAO_ESCALA_TAGS[row.classificacao_escala] ?? 1}>
                          {row.classificacao_escala}
                        </Tag>
                      </div>
                    )}
                  </div>
                </BaseTable.Cell>
                {visibleColumns.valor && (
                  <BaseTable.Cell className="text-muted-foreground">{formatCurrency(row.valor_plantao ?? row.valor_diario)}</BaseTable.Cell>
                )}
                {visibleColumns.status && (
                  <BaseTable.Cell>
                    <Badge tone={TOM_STATUS[row.status] || 'neutral'}>
                      {STATUS_LABELS[row.status] || row.status}
                    </Badge>
                  </BaseTable.Cell>
                )}
                {visibleColumns.observacoes && (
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
                )}
                {visibleColumns.cadastro && (
                  <BaseTable.Cell className="text-muted-foreground text-xs whitespace-nowrap">
                    {row.created ? new Date(row.created).toLocaleDateString('pt-BR') : '-'}
                  </BaseTable.Cell>
                )}
                <RowActionsCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(row)} title="Editar" aria-label="Editar">
                      <Pencil className="h-4 w-4 text-muted-foreground hover:text-primary transition-colors" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(row)} title="Excluir" aria-label="Excluir">
                      <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive transition-colors" />
                    </Button>
                  </div>
                </RowActionsCell>
              </ClickableRow>
            ))
          )}
        </BaseTable.Body>
      </BaseTable>

      <TablePagination page={page} totalPages={totalPages} setPage={setPage} loading={loading} perPage={perPage} setPerPage={setPerPage} />

      <CuidadoraFormModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialData={selectedCuidadora}
        onSuccess={fetchCuidadoras}
      />

      <CuidadoraFormModal
        isOpen={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        initialData={viewCuidadora}
        readOnly
      />

      <BaseConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Profissional"
        description={`Tem certeza que deseja deletar "${selectedCuidadora?.nome}"?`}
        loading={deleteLoading}
      />
    </div>
  );
};

export default CuidadorasTable;
