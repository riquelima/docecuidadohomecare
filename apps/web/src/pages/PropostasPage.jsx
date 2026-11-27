
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { ClickableRow, TableActions } from '@/components/ui/clickable-row';
import { ActionBar, PrimaryActionButton, SecondaryActionButton } from '@/components/ui/action-bar';
import { Badge, Button, Select, Field, Input, Skeleton } from '@/design-system';
import { PeriodoFilterField } from '@/components/ui/PeriodoFilterField';
import { resolverPeriodo } from '@/hooks/usePeriodoFiltro';
import { Plus, Search, Pencil, Trash2, FilterX, FileText, ArrowRightCircle, CheckCircle2, LayoutGrid, List } from 'lucide-react';
import { toast } from 'sonner';
import { usePropostas, PropostaBloqueadaError, WorkflowIncompletoError } from '@/hooks/usePropostas';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useAuth } from '@/contexts/AuthContext';
import { STATUS_PROPOSTA, formatBRL, PROXIMA_TRANSICAO_PROPOSTA, TOM_STATUS_PROPOSTA } from '@/lib/propostasShared';
import { PROPOSTA_STATUS_HEX } from '@/lib/statusColors';
import PropostaFormModal from '@/components/PropostaFormModal';
import PropostaViewModal from '@/components/PropostaViewModal';
import PropostaConverterModal from '@/components/PropostaConverterModal';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import IndicadoresModulo from '@/components/IndicadoresModulo';
import { KanbanColumn } from '@/components/ui/kanban-column';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TOM_GENERICO, CARD_INTERATIVO } from '@/design-system/primitives/Card/Card.classes.js';
import { SortIcon } from '@/components/ui/sort-icon';
import { TablePagination } from '@/components/ui/TablePagination';
import { useDataTableController } from '@/hooks/useDataTableController';
import { indicadoresPropostas } from '@/lib/indicadoresComercial';
import PropostaWorkflowRecoveryDialog from '@/components/PropostaWorkflowRecoveryDialog';
import TransicaoComercialDialog from '@/components/TransicaoComercialDialog';
import PageLayout from '@/components/PageLayout';

const fmtData = (d) => d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '-';

// Kanban de Propostas — colunas ocultas: "historica" (versão substituída,
// mantida só para auditoria — ver propostaVersioningService.js) e
// "processando_versionamento" (estado transitório interno do workflow,
// nunca selecionável manualmente, exige recuperação explícita via
// PropostaWorkflowRecoveryDialog). Nenhuma das duas é uma etapa real do
// funil visual — mesmo critério já aplicado ao Kanban de Leads.
const COLUNAS_OCULTAS_NO_KANBAN_PROPOSTAS = new Set(['historica', 'processando_versionamento']);

const PropostasPage = () => {
  // Homologação Etapa Proposta Rascunho/Negociação — esta tela não decide
  // mais atualizar x nova versão x bloquear (ver propostaVersioningService).
  // `rotuloAcaoEdicao` é usado só para o tooltip/estado do botão Editar —
  // puramente informativo, recalculado de novo no Save contra o status real.
  const { currentUser } = useAuth();
  const { fetchPropostas, deleteProposta, rotuloAcaoEdicao, edicaoBloqueada, avancarProposta, temWorkflowIncompleto, continuarWorkflow, cancelarWorkflow } = usePropostas();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recuperacao, setRecuperacao] = useState(null); // proposta com workflow incompleto, se houver
  const [visao, setVisao] = useState('kanban'); // 'kanban' | 'lista' — padrão Kanban (congelado, mesmo critério das 3 telas do módulo Comercial)

  const [status, setStatus] = useState('todos');
  const [cliente, setCliente] = useState('');
  const [paciente, setPaciente] = useState('');
  const [numero, setNumero] = useState('');
  // 2026-08-23 (a pedido do usuário): substitui o antigo "Início Previsto
  // Até" (DatePicker avulso) por um seletor de período com presets — ver
  // usePeriodoFiltro.js. Filtra por `updated` (server-side, fetchPropostas).
  const [periodoPreset, setPeriodoPreset] = useState('todos');
  const [periodoInicio, setPeriodoInicio] = useState('');
  const [periodoFim, setPeriodoFim] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // BUG-023 (2026-07-09): debounce isolado nos campos de texto livre — ver
  // hooks/useDebouncedValue. Elimina o atraso artificial que existia no
  // primeiro carregamento da página.
  const debouncedCliente = useDebouncedValue(cliente, 300);
  const debouncedPaciente = useDebouncedValue(paciente, 300);
  const debouncedNumero = useDebouncedValue(numero, 300);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { inicio: periodoInicioResolvido, fim: periodoFimResolvido } = resolverPeriodo(periodoPreset, periodoInicio, periodoFim);
      setData(await fetchPropostas({ status, cliente: debouncedCliente, paciente: debouncedPaciente, numero: debouncedNumero, periodoInicio: periodoInicioResolvido, periodoFim: periodoFimResolvido }));
    } catch {
      toast.error('Erro ao carregar propostas. Verifique se as migrations foram aplicadas.');
    } finally { setLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, debouncedCliente, debouncedPaciente, debouncedNumero, periodoPreset, periodoInicio, periodoFim]);

  // BUG-023: fetch dispara direto — o debounce já está isolado acima.
  useEffect(() => {
    load();
  }, [load]);

  const limpar = () => { setStatus('todos'); setCliente(''); setPaciente(''); setNumero(''); setPeriodoPreset('todos'); setPeriodoInicio(''); setPeriodoFim(''); };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  const temFiltrosAtivos = status !== 'todos' || !!cliente || !!paciente || !!numero || periodoPreset !== 'todos';

  // Padrão Oficial de Tabelas (2026-07-12): a Lista usa useDataTableController
  // em modo `client` sobre `data` — o mesmo array já filtrado pelo backend
  // (fetchPropostas) que alimenta o Kanban acima, sem uma segunda busca.
  const {
    data: propostasPaginadas, page, setPage, perPage, setPerPage, totalPages,
    sortField, sortDir, handleSort,
  } = useDataTableController({
    module: 'propostas',
    mode: 'client',
    sourceData: data,
    sourceLoading: loading,
    getSortValue: (item, field) => {
      switch (field) {
        case 'numero': return item.numero_proposta || '';
        case 'cliente': return item.cliente || '';
        case 'paciente': return item.paciente || '';
        case 'emissao': return item.data_emissao || '';
        case 'status': return item.status || '';
        case 'total': return item.valor_total || 0;
        default: return '';
      }
    },
    onRefetch: load,
  });

  const novaProposta = () => { setSelected(null); setFormOpen(true); };

  // TASK-HML-007 (Workflow por Estados) — esta tela só abre o formulário. Ela
  // não sabe (nem precisa saber) se o Save vai atualizar, versionar ou
  // bloquear — isso é decidido de novo, com dados frescos do banco, dentro
  // de `propostaVersioningService` a cada Save. Dois casos são tratados aqui
  // puramente por UX (não são decisão de negócio):
  //   - status terminal (aprovada/rejeitada/expirada/convertida/historica):
  //     edição sempre bloqueada, nem abre o formulário — `edicaoBloqueada()`
  //     é a mesma fonte única usada no `disabled` dos botões Pencil abaixo.
  //   - "processando_versionamento": workflow incompleto — mostra a
  //     recuperação explícita (Continuar/Cancelar) em vez do formulário.
  const editar = (p) => {
    setViewOpen(false);
    if (temWorkflowIncompleto(p)) { setRecuperacao(p); return; }
    if (edicaoBloqueada(p.status)) return;
    setSelected(p);
    setFormOpen(true);
  };
  const visualizar = (p) => { setSelected(p); setViewOpen(true); };

  // TASK-CRM-004: régua de avanço simples do card do Kanban (seta e
  // arrastar-e-soltar chamam a mesma função) — sempre via `avancarProposta`
  // (usePropostas), nunca update direto (respeita o motor de versionamento,
  // DEC-005/ADR-D033). Mesmo tratamento de erro de PropostaFormModal.jsx.
  const [avancandoId, setAvancandoId] = useState(null);

  // C3 (Consolidação Comercial): transições auditáveis (→enviada, →aprovada)
  // abrem primeiro o diálogo de registro (canal/forma/quem — mig 093) e só
  // então seguem pelo MESMO caminho sancionado de sempre (avancarProposta →
  // salvarProposta → propostaVersioningService, que aplica o carimbo
  // automático). O diálogo só aparece na PRIMEIRA vez (idempotência: rastro
  // já gravado nunca é pedido/regravado de novo).
  const [transicaoPendente, setTransicaoPendente] = useState(null); // { proposta, novoStatus, tipo }
  const handleAvancarProposta = async (p, novoStatus) => {
    if (novoStatus === 'enviada' && !p.data_envio) {
      setTransicaoPendente({ proposta: p, novoStatus, tipo: 'proposta_envio' });
      return;
    }
    if (novoStatus === 'aprovada' && !p.data_aceite) {
      setTransicaoPendente({ proposta: p, novoStatus, tipo: 'proposta_aceite' });
      return;
    }
    return executarAvanco(p, novoStatus, {});
  };

  const executarAvanco = async (p, novoStatus, extras) => {
    setAvancandoId(p.id);
    try {
      const { versionou, proposta } = await avancarProposta(p, novoStatus, currentUser?.email || 'Sistema', extras);
      if (versionou) {
        toast.success(`Nova versão (V${proposta.versao}) criada a partir de ${proposta.numero_proposta}.`);
      } else {
        toast.success(`Status atualizado para ${STATUS_PROPOSTA[novoStatus] || novoStatus}.`);
      }
      load();
    } catch (e) {
      if (e instanceof PropostaBloqueadaError) { toast.error(e.message); return; }
      if (e instanceof WorkflowIncompletoError) {
        toast.error('Esta proposta tem um workflow de versionamento incompleto — resolva-o (Continuar/Cancelar) antes de avançar.');
        return;
      }
      toast.error(e.message || 'Erro ao avançar a proposta.');
    } finally { setAvancandoId(null); }
  };

  // Soltar um card em outra coluna = mesma transição de status de cima —
  // diferente da seta, o drag permite pular direto pra qualquer coluna (não
  // só a próxima da régua), mas continua bloqueado em status terminal.
  const handleDropProposta = (id, novoStatus) => {
    const p = data.find((x) => x.id === id);
    if (!p || p.status === novoStatus) return;
    if (edicaoBloqueada(p.status)) { toast.error(rotuloAcaoEdicao(p.status)); return; }
    handleAvancarProposta(p, novoStatus);
  };

  // ── Indicadores contextuais do módulo Propostas (TASK-HML-007+) ───────────
  // Mesma infra reutilizada em Leads — cálculo puro em @/lib/indicadoresComercial.js.
  const indicadores = useMemo(() => indicadoresPropostas(data), [data]);

  const confirmarExclusao = async () => {
    if (!selected) return;
    setActionLoading(true);
    try { await deleteProposta(selected.id); toast.success('Proposta excluída.'); setDeleteOpen(false); load(); }
    catch { toast.error('Erro ao excluir.'); }
    finally { setActionLoading(false); }
  };

  const filtrosNode = (
    <div className="flex flex-col lg:flex-row gap-3 lg:items-end">
      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <Field label="Status">
          <Select value={status} onChange={setStatus}>
              <Select.Option value="todos">Todos</Select.Option>
              {Object.entries(STATUS_PROPOSTA).filter(([k]) => !COLUNAS_OCULTAS_NO_KANBAN_PROPOSTAS.has(k)).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
          </Select>
        </Field>
        <Field label="Número da Proposta">
          <Input value={numero} onChange={e => setNumero(e.target.value)} placeholder="Buscar número..." />
        </Field>
        <Field label="Cliente">
          <Input value={cliente} onChange={e => setCliente(e.target.value)} placeholder="Buscar cliente..." />
        </Field>
        <Field label="Paciente">
          <Input value={paciente} onChange={e => setPaciente(e.target.value)} placeholder="Buscar paciente..." />
        </Field>
        {/* 2026-08-23 (a pedido do usuário): substitui o antigo "Início
            Previsto Até" — "quantas propostas foram ganhas/perdidas em cada
            período" (filtra por `updated`, ver load() acima). */}
        <PeriodoFilterField
          preset={periodoPreset}
          onPresetChange={setPeriodoPreset}
          inicio={periodoInicio}
          onInicioChange={setPeriodoInicio}
          fim={periodoFim}
          onFimChange={setPeriodoFim}
        />
      </div>
      {/* 2026-07-17 (Fase 1.1 — expansão do Design System homologado, mesmo
          tratamento já homologado em Leads/Contratos): "Limpar Filtros" foi
          para a ActionBar (ver headerActions abaixo); o toggle Kanban/Lista
          continua aqui — é um segmented control, não uma ação — e perdeu o
          size="sm" para usar a mesma altura (h-9) do resto da interface. */}
      <div className="flex gap-2">
        <div className="flex rounded-lg border overflow-hidden">
          <Button variant={visao === 'kanban' ? 'primary' : 'ghost'} className="rounded-none" onClick={() => setVisao('kanban')}><LayoutGrid className="h-4 w-4" /> Kanban</Button>
          <Button variant={visao === 'lista' ? 'primary' : 'ghost'} className="rounded-none" onClick={() => setVisao('lista')}><List className="h-4 w-4" /> Lista</Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Helmet><title>Propostas</title></Helmet>
      <PageLayout
        title="Propostas"
        icon={FileText}
        subtitle="Gestão de propostas comerciais."
        // DS-022 FASE 3 (2026-08-03): prop `fluxo` ("Lead → Proposta →
        // Negociação → Aprovação → Contrato.") removida por diretriz do PO
        // — fluxos horizontais de etapas no cabeçalho poluíam a interface e
        // aumentavam a altura da primeira dobra sem valor suficiente. Não
        // substituído por outro componente (ver
        // DS022_PHASE3_IMPLEMENTATION_REPORT.md).
        headerActions={(
          <ActionBar
            // DS-021, FASE 1 (2026-08-03): Ação Contextual (Tipo B) — só
            // aparece com filtro ativo (`temFiltrosAtivos`), mesmo padrão
            // já homologado em PendenciasPage.jsx.
            secondary={temFiltrosAtivos ? (
              <SecondaryActionButton icon={FilterX} onClick={limpar}>Limpar Filtros</SecondaryActionButton>
            ) : null}
            primary={
              <PrimaryActionButton icon={Plus} onClick={novaProposta}>Nova Proposta</PrimaryActionButton>
            }
          />
        )}
        filtros={filtrosNode}
        /* CLIQUE-PARA-FILTRAR (2026-08-23): os 5 status mapeiam 1:1 pro
           mesmo `status` que já alimenta `fetchPropostas`/o Select — mesmo
           mecanismo de PendenciasPage/AlertaSummaryCards. "Valor Total"
           continua informativo (sem `filtro`, ver indicadoresComercial.js). */
        indicadores={<IndicadoresModulo indicadores={indicadores} compact filtroAtivo={status} onSelecionarFiltro={setStatus} />}
      >
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-28 w-full" />)}
          </div>
        ) : visao === 'kanban' ? (
          <div className="overflow-x-auto -mx-1 px-1 pb-2">
          <div className="grid grid-flow-col auto-cols-[minmax(240px,1fr)] lg:auto-cols-fr gap-2 pb-2 min-w-max lg:min-w-0">
            {Object.entries(STATUS_PROPOSTA).filter(([codigo]) => !COLUNAS_OCULTAS_NO_KANBAN_PROPOSTAS.has(codigo)).map(([codigo, nome]) => {
              const itens = data.filter(p => p.status === codigo);
              return (
                <KanbanColumn
                  key={codigo} title={nome} count={itens.length} emptyLabel="Nenhuma proposta" color={PROPOSTA_STATUS_HEX[codigo]}
                  onDropCard={(id) => handleDropProposta(id, codigo)}
                >
                  {itens.map(p => {
                    const proximaTransicao = PROXIMA_TRANSICAO_PROPOSTA[p.status];
                    const podeArrastar = !edicaoBloqueada(p.status);
                    // CORREÇÃO (2026-08-16, rodada 2): card Kanban ganha filete
                    // institucional + hover padronizado, no lugar do
                    // `hover:border-accent` ad-hoc.
                    return (
                      <div
                        key={p.id}
                        className={`w-full text-left rounded-ds-card border border-ds-card-border bg-ds-card-bg p-2 ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]} ${CARD_INTERATIVO} ${podeArrastar ? 'cursor-grab active:cursor-grabbing' : ''}`}
                        onClick={() => visualizar(p)}
                        draggable={podeArrastar}
                        onDragStart={podeArrastar ? (e) => e.dataTransfer.setData('text/plain', p.id) : undefined}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs font-medium truncate">{p.numero_proposta || '-'}</p>
                          <Badge tone="neutral" className="text-[10px] font-mono shrink-0 px-1.5 py-0">V{p.versao || 1}</Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">{p.cliente || '-'}{p.paciente ? ` · ${p.paciente}` : ''}</p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[10px] text-muted-foreground">{fmtData(p.data_emissao)}</span>
                          <span className="text-[11px] font-medium tabular-nums">{formatBRL(p.valor_total)}</span>
                        </div>
                        <div className="flex justify-end gap-1 mt-1" onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="icon" title={rotuloAcaoEdicao(p.status)} aria-label={rotuloAcaoEdicao(p.status)} disabled={edicaoBloqueada(p.status)} onClick={() => editar(p)}><Pencil className="h-3 w-3 text-muted-foreground" /></Button>
                          {proximaTransicao && (
                            <Button
                              variant="ghost" size="icon"
                              title={proximaTransicao.label} aria-label={proximaTransicao.label}
                              disabled={avancandoId === p.id}
                              onClick={() => handleAvancarProposta(p, proximaTransicao.status)}
                            >
                              <ArrowRightCircle className="h-3 w-3 text-muted-foreground" />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" title="Converter em Contrato" aria-label="Converter em Contrato" disabled={p.status !== 'aprovada'} onClick={() => { setSelected(p); setConvertOpen(true); }}><CheckCircle2 className="h-3 w-3 text-muted-foreground" /></Button>
                          <Button variant="ghost" size="icon" title="Excluir" aria-label="Excluir" onClick={() => { setSelected(p); setDeleteOpen(true); }}><Trash2 className="h-3 w-3 text-muted-foreground" /></Button>
                        </div>
                      </div>
                    );
                  })}
                </KanbanColumn>
              );
            })}
          </div>
          </div>
        ) : (
        // DS-018: wrapper padronizado nos tokens do DS Card. `bare` mantido
        // — a TablePagination continua dentro da mesma caixa (mesma regra
        // já aplicada em Leads/Alertas/Despesas/Adiantamentos).
        <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
          <div className="overflow-x-auto">
            <BaseTable bare>
              <BaseTable.Header>
                <BaseTable.Row className="bg-muted/50">
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('numero')}>Nº <SortIcon field="numero" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="whitespace-nowrap" title="Versão desta proposta. Ao ser negociada e ter algo comercial alterado, a proposta gera uma nova versão (V2, V3...) e a anterior fica Histórica.">Versão</BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('cliente')}>Cliente <SortIcon field="cliente" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('paciente')}>Paciente <SortIcon field="paciente" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('emissao')}>Emissão <SortIcon field="emissao" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="whitespace-nowrap" title="Data Prevista de Início — data em que se espera iniciar o atendimento.">Início Previsto</BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('status')}>Status <SortIcon field="status" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="text-right cursor-pointer select-none" onClick={() => handleSort('total')}>Total <SortIcon field="total" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="text-right">Ações</BaseTable.Head>
                </BaseTable.Row>
              </BaseTable.Header>
              <BaseTable.Body>
                {propostasPaginadas.length === 0 ? (
                  <TableEmptyState colSpan={9} title="Nenhuma proposta encontrada." />
                ) : propostasPaginadas.map(p => (
                  <ClickableRow key={p.id} record={p} onView={visualizar} className="hover:bg-muted/40 transition-colors">
                    <BaseTable.Cell className="font-medium whitespace-nowrap">{p.numero_proposta || '-'}</BaseTable.Cell>
                    <BaseTable.Cell className="whitespace-nowrap">
                      <Badge tone="neutral" className={`text-[11px] font-mono ${p.status === 'historica' ? 'opacity-60' : ''}`}>V{p.versao || 1}</Badge>
                    </BaseTable.Cell>
                    <BaseTable.Cell>{p.cliente || '-'}</BaseTable.Cell>
                    <BaseTable.Cell>{p.paciente || '-'}</BaseTable.Cell>
                    <BaseTable.Cell className="whitespace-nowrap">{fmtData(p.data_emissao)}</BaseTable.Cell>
                    <BaseTable.Cell className="whitespace-nowrap">{fmtData(p.inicio_previsto_atendimento)}</BaseTable.Cell>
                    <BaseTable.Cell><Badge tone={TOM_STATUS_PROPOSTA[p.status] || 'neutral'} className="text-[11px]">{STATUS_PROPOSTA[p.status] || p.status}</Badge></BaseTable.Cell>
                    <BaseTable.Cell className="text-right tabular-nums font-medium">{formatBRL(p.valor_total)}</BaseTable.Cell>
                    <TableActions>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost" size="icon"
                          title={rotuloAcaoEdicao(p.status)} aria-label={rotuloAcaoEdicao(p.status)}
                          disabled={edicaoBloqueada(p.status)}
                          onClick={() => editar(p)}
                        ><Pencil className="h-4 w-4 text-muted-foreground" /></Button>
                        <Button variant="ghost" size="icon" title="Converter em Contrato" aria-label="Converter em Contrato" disabled={p.status !== 'aprovada'} onClick={() => { setSelected(p); setConvertOpen(true); }}><ArrowRightCircle className="h-4 w-4 text-muted-foreground" /></Button>
                        <Button variant="ghost" size="icon" title="Excluir" aria-label="Excluir" onClick={() => { setSelected(p); setDeleteOpen(true); }}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
                      </div>
                    </TableActions>
                  </ClickableRow>
                ))}
              </BaseTable.Body>
            </BaseTable>
          </div>
          <TablePagination page={page} totalPages={totalPages} setPage={setPage} loading={loading} perPage={perPage} setPerPage={setPerPage} />
        </div>
        )}
      </PageLayout>

      <PropostaFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSuccess={load}
        initialData={selected}
      />
      <PropostaViewModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        proposta={selected}
        onEdit={editar}
        onConverter={(p) => { setSelected(p); setConvertOpen(true); }}
        onAprovado={() => { setViewOpen(false); load(); }}
        onAprovar={(p) => { setViewOpen(false); handleAvancarProposta(p, 'aprovada'); }}
      />
      <TransicaoComercialDialog
        isOpen={!!transicaoPendente}
        onClose={() => setTransicaoPendente(null)}
        tipo={transicaoPendente?.tipo}
        entidadeLabel={transicaoPendente?.proposta?.numero_proposta}
        proposta={transicaoPendente?.proposta}
        loading={avancandoId === transicaoPendente?.proposta?.id}
        onConfirm={async (extras) => {
          const { proposta, novoStatus } = transicaoPendente;
          await executarAvanco(proposta, novoStatus, extras);
          setTransicaoPendente(null);
        }}
      />
      <BaseConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmarExclusao}
        loading={actionLoading}
        title="Excluir proposta"
        description="Tem certeza que deseja excluir esta proposta? Os itens também serão removidos. Esta ação não pode ser desfeita."
      />
      <PropostaConverterModal
        isOpen={convertOpen}
        onClose={() => setConvertOpen(false)}
        proposta={selected}
        onSuccess={() => { setViewOpen(false); load(); }}
      />
      <PropostaWorkflowRecoveryDialog
        isOpen={!!recuperacao}
        onClose={() => setRecuperacao(null)}
        proposta={recuperacao}
        onContinuar={continuarWorkflow}
        onCancelar={cancelarWorkflow}
        onResolvido={load}
      />
    </>
  );
};

export default PropostasPage;
