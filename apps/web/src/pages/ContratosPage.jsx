
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { ClickableRow, TableActions } from '@/components/ui/clickable-row';
import { ActionBar, SecondaryActionButton } from '@/components/ui/action-bar';
import { Badge, Button, Select, Field, Input, Skeleton } from '@/design-system';
import { PeriodoFilterField } from '@/components/ui/PeriodoFilterField';
import { resolverPeriodo } from '@/hooks/usePeriodoFiltro';
import { Trash2, FilterX, FileSignature, LayoutGrid, List, ArrowRightCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useContratos } from '@/hooks/useContratos';
import { useAuth } from '@/contexts/AuthContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import TransicaoComercialDialog from '@/components/TransicaoComercialDialog';
import { STATUS_CONTRATO, PROXIMA_TRANSICAO_MANUAL, formatBRL } from '@/lib/contratosShared';
import { CONTRATO_STATUS_HEX } from '@/lib/statusColors';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import ContratoViewModal from '@/components/ContratoViewModal';
import ContratoFormModal from '@/components/ContratoFormModal';
import IndicadoresModulo from '@/components/IndicadoresModulo';
import { indicadoresContratos } from '@/lib/indicadoresComercial';
import { KanbanColumn } from '@/components/ui/kanban-column';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TOM_GENERICO, CARD_INTERATIVO } from '@/design-system/primitives/Card/Card.classes.js';
import { SortIcon } from '@/components/ui/sort-icon';
import { TablePagination } from '@/components/ui/TablePagination';
import { useDataTableController } from '@/hooks/useDataTableController';
import PageLayout from '@/components/PageLayout';

const fmtData = (d) => d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '-';

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// STATUS_CONTRATO_COLORS; mesmo vocabulário de ContratoViewModal.jsx).
//
// GO-LIVE-001 (B4-A-003): `rascunho` e `encerrado` divergiam do vocabulário
// oficial travado em `design-system/primitives/Badge/badgeVocabulary.js`
// (`BADGE_VOCABULARY.contrato`: RASCUNHO=neutral, ENCERRADO=critical) — não
// era só estético, "Encerrado" aparecia neutro em vez de crítico. Corrigido
// para bater com a fonte única; os demais tons (enviado/assinado/vigente/
// suspenso) já estavam corretos e não foram tocados.
const TOM_STATUS_CONTRATO = {
  rascunho: 'neutral',
  enviado: 'attention',
  assinado: 'attention',
  vigente: 'positive',
  suspenso: 'attention',
  encerrado: 'critical',
};

/**
 * ContratosPage — TASK-HML-007+ (pendência #29 do roadmap: página de
 * listagem de Contratos, antes só existia o modal de conversão da Proposta).
 *
 * Leitura/listagem + exclusão + transições de status (pendência #26,
 * Automação de Contrato): Rascunho→Enviado→Assinado são simples botões de
 * avanço; →Vigente dispara o WF-021 (cria Cliente+Paciente+Plano e congela
 * o Lead — DEC-006/ADR-D034), por isso tem confirmação própria. Criação do
 * Contrato em si continua exclusivamente via `PropostaConverterModal`
 * (Proposta aprovada → Converter).
 */
const ContratosPage = () => {
  const { currentUser } = useAuth();
  const { fetchContratos, deleteContrato, avancarStatus, ativarContrato } = useContratos();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visao, setVisao] = useState('kanban'); // 'kanban' | 'lista' — padrão Kanban (congelado, mesmo critério das 3 telas do módulo Comercial)

  const [status, setStatus] = useState('todos');
  const [cliente, setCliente] = useState('');
  const [numero, setNumero] = useState('');
  const [paciente, setPaciente] = useState('');
  // 2026-08-23 (a pedido do usuário): substitui o antigo "Vigência Até"
  // (DatePicker avulso) por um seletor de período com presets — ver
  // usePeriodoFiltro.js. Filtra por `updated` (server-side, fetchContratos).
  const [periodoPreset, setPeriodoPreset] = useState('todos');
  const [periodoInicio, setPeriodoInicio] = useState('');
  const [periodoFim, setPeriodoFim] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [ativarOpen, setAtivarOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // BUG-023 (2026-07-09): debounce isolado nos campos de texto livre, não
  // mais no fetch em si — ver hooks/useDebouncedValue. Elimina o atraso
  // artificial que existia no primeiro carregamento da página.
  const debouncedCliente = useDebouncedValue(cliente, 300);
  const debouncedNumero = useDebouncedValue(numero, 300);
  const debouncedPaciente = useDebouncedValue(paciente, 300);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { inicio: periodoInicioResolvido, fim: periodoFimResolvido } = resolverPeriodo(periodoPreset, periodoInicio, periodoFim);
      setData(await fetchContratos({ status, cliente: debouncedCliente, numero: debouncedNumero, paciente: debouncedPaciente, periodoInicio: periodoInicioResolvido, periodoFim: periodoFimResolvido }));
    } catch {
      toast.error('Erro ao carregar contratos. Verifique se as migrations foram aplicadas.');
    } finally { setLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, debouncedCliente, debouncedNumero, debouncedPaciente, periodoPreset, periodoInicio, periodoFim]);

  // BUG-023: fetch dispara direto — o debounce já está isolado acima. Nada
  // atrasa o primeiro carregamento nem mudanças de status/data.
  useEffect(() => {
    load();
  }, [load]);

  const limpar = () => { setStatus('todos'); setCliente(''); setNumero(''); setPaciente(''); setPeriodoPreset('todos'); setPeriodoInicio(''); setPeriodoFim(''); };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  const temFiltrosAtivos = status !== 'todos' || !!cliente || !!numero || !!paciente || periodoPreset !== 'todos';

  const indicadores = useMemo(() => indicadoresContratos(data), [data]);

  const nomePaciente = (c) => c.expand?.paciente_id?.nome || '-';

  // Padrão Oficial de Tabelas (2026-07-12): a Lista usa useDataTableController
  // em modo `client` sobre `data` — o mesmo array já filtrado pelo backend
  // (fetchContratos) que alimenta o Kanban acima, sem uma segunda busca.
  const {
    data: contratosPaginados, page, setPage, perPage, setPerPage, totalPages,
    sortField, sortDir, handleSort,
  } = useDataTableController({
    module: 'contratos',
    mode: 'client',
    sourceData: data,
    sourceLoading: loading,
    getSortValue: (item, field) => {
      switch (field) {
        case 'numero': return item.numero || '';
        case 'cliente': return item.cliente_pagador || '';
        case 'paciente': return nomePaciente(item);
        case 'vigencia': return item.vigencia_inicio || '';
        case 'status': return item.status || '';
        default: return '';
      }
    },
    onRefetch: load,
  });

  const confirmarExclusao = async () => {
    if (!selected) return;
    setActionLoading(true);
    try { await deleteContrato(selected.id); toast.success('Contrato excluído.'); setDeleteOpen(false); load(); }
    catch { toast.error('Erro ao excluir.'); }
    finally { setActionLoading(false); }
  };

  const visualizar = (c) => { setSelected(c); setViewOpen(true); };

  // Editar (só disponível em Rascunho — ver `podeEditar` no ContratoViewModal).
  // Fecha a visualização e abre o formulário, mesmo padrão de Lead/Proposta.
  const editar = (c) => { setSelected(c); setViewOpen(false); setFormOpen(true); };

  // Rascunho→Enviado, Enviado→Assinado.
  // C3 (Consolidação Comercial): a transição abre primeiro o diálogo de
  // registro de auditoria (canal/forma/quem — mig 094) e só então segue pelo
  // mesmo `avancarStatus` de sempre, que aplica o carimbo automático
  // (data/quem/origem — regra pura em contratosShared). Diálogo só aparece
  // na PRIMEIRA vez (rastro já gravado nunca é pedido/regravado de novo).
  const [transicaoPendente, setTransicaoPendente] = useState(null); // { contrato, novoStatus, tipo }
  const handleAvancarSimples = (c) => {
    const transicao = PROXIMA_TRANSICAO_MANUAL[c.status];
    if (!transicao) return;
    if (transicao.status === 'enviado' && !c.data_envio) {
      setTransicaoPendente({ contrato: c, novoStatus: transicao.status, tipo: 'contrato_envio' });
      return;
    }
    if (transicao.status === 'assinado' && !c.data_assinatura) {
      setTransicaoPendente({ contrato: c, novoStatus: transicao.status, tipo: 'contrato_assinatura' });
      return;
    }
    return executarAvancoContrato(c, transicao.status, {});
  };

  const executarAvancoContrato = async (c, novoStatus, extras) => {
    try {
      await avancarStatus(c, novoStatus, extras, currentUser?.email || 'Sistema');
      toast.success(`Contrato marcado como ${STATUS_CONTRATO[novoStatus]}.`);
      setViewOpen(false);
      load();
    } catch { toast.error('Erro ao avançar status do contrato.'); }
  };

  // →Vigente — dispara WF-021 (Cliente+Paciente+Plano+congela Lead), por
  // isso pede confirmação explícita antes.
  const confirmarAtivacao = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await ativarContrato(selected.id);
      toast.success('Contrato ativado! Cliente, Paciente e PAD criados.');
      // GAP-VENCIMENTO-001 (C20) + GAP-WF-001 (C21): os avisos não-fatais da
      // ativação (config de faturamento sem dia de vencimento, Lead que não
      // pôde ser congelado, documento não gerado) são emitidos por
      // `useContratos.ativarContrato` — a política do C21 é que QUEM CHAMA
      // `wfe.executar` emite, para que exista exatamente um emissor por
      // execução. Aqui a tela cuida só do sucesso.
      setAtivarOpen(false);
      setViewOpen(false);
      load();
    } catch (e) {
      toast.error(e.message || 'Erro ao ativar contrato.');
    } finally { setActionLoading(false); }
  };

  const filtrosNode = (
    <div className="flex flex-col lg:flex-row gap-3 lg:items-end">
      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <Field label="Status">
          <Select value={status} onChange={setStatus}>
              <Select.Option value="todos">Todos</Select.Option>
              {Object.entries(STATUS_CONTRATO).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
          </Select>
        </Field>
        <Field label="Número">
          <Input value={numero} onChange={e => setNumero(e.target.value)} placeholder="Buscar número..." />
        </Field>
        <Field label="Cliente/Pagador">
          <Input value={cliente} onChange={e => setCliente(e.target.value)} placeholder="Buscar cliente..." />
        </Field>
        <Field label="Paciente">
          <Input value={paciente} onChange={e => setPaciente(e.target.value)} placeholder="Buscar paciente..." />
        </Field>
        {/* 2026-08-23 (a pedido do usuário): substitui o antigo "Vigência
            Até" — mesmo filtro de período de Leads/Propostas (updated). */}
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
          tratamento já homologado em Leads/Propostas): o toggle Kanban/Lista
          é um segmented control — continua aqui, fora da ActionBar — e
          perdeu o size="sm" para usar a mesma altura (h-9) do resto da
          interface. "Limpar Filtros" foi para a ActionBar (headerActions
          abaixo). Contratos não tem botão primário — são gerados a partir
          de Propostas convertidas, não criados diretamente aqui (ver
          subtitle abaixo). */}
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
      <Helmet><title>Contratos</title></Helmet>
      <PageLayout
        title="Contratos"
        icon={FileSignature}
        subtitle="Contratos gerados a partir de Propostas aprovadas e convertidas."
        // DS-022 FASE 3 (2026-08-03): prop `fluxo` ("Rascunho → Enviado →
        // Assinado → Vigente.") removida por diretriz do PO — fluxos
        // horizontais de etapas no cabeçalho poluíam a interface e
        // aumentavam a altura da primeira dobra sem valor suficiente. Não
        // substituído por outro componente (ver
        // DS022_PHASE3_IMPLEMENTATION_REPORT.md). `indicadores` abaixo
        // (IndicadoresModulo) é um mecanismo diferente — KPIs numéricos,
        // não navegação por estágios — e não foi tocado.
        headerActions={
          <ActionBar
            // DS-021, FASE 1 (2026-08-03): Ação Contextual (Tipo B) — só
            // aparece com filtro ativo (`temFiltrosAtivos`), mesmo padrão
            // já homologado em PendenciasPage.jsx.
            secondary={temFiltrosAtivos ? (
              <SecondaryActionButton icon={FilterX} onClick={limpar}>Limpar Filtros</SecondaryActionButton>
            ) : null}
          />
        }
        filtros={filtrosNode}
        /* CLIQUE-PARA-FILTRAR (2026-08-23, revisado 2x no mesmo dia): Enviado/
           Assinado/Vigentes/Suspensos/Encerrados mapeiam 1:1 pro mesmo
           `status` que já alimenta a listagem/Kanban — mesmo mecanismo de
           PendenciasPage/AlertaSummaryCards. "Enviado" substituiu "Rascunho"
           na régua de cards, e o antigo card combinado "Enviado/Assinado"
           virou só "Assinado" (pedido do usuário) — os 6 cards resultantes
           batem exatamente com as 6 colunas do Kanban, sem sentinel/OR.
           "Total de Contratos" funciona como Limpar Filtros (`resetar: true`
           no descritor, mesmo padrão de "Total de Leads"). */
        indicadores={<IndicadoresModulo indicadores={indicadores} compact filtroAtivo={status} onSelecionarFiltro={setStatus} onLimparFiltros={limpar} />}
      >
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-28 w-full" />)}
          </div>
        ) : visao === 'kanban' ? (
          <div className="overflow-x-auto -mx-1 px-1 pb-2">
          <div className="grid grid-flow-col auto-cols-[minmax(240px,1fr)] lg:auto-cols-fr gap-2 pb-2 min-w-max lg:min-w-0">
            {Object.entries(STATUS_CONTRATO).map(([codigo, nome]) => {
              const itens = data.filter(c => c.status === codigo);
              return (
                <KanbanColumn key={codigo} title={nome} count={itens.length} emptyLabel="Nenhum Contrato" color={CONTRATO_STATUS_HEX[codigo]}>
                    {itens.map(c => (
                      // CORREÇÃO (2026-08-16, Padronização Global de Cards, rodada 2): card
                      // Kanban é um card real (informação discreta + clicável) — ganha filete
                      // institucional (`CARD_TOM_GENERICO`, sem categoria mais específica —
                      // status já é sinalizado pela cor da coluna Kanban, não repetir aqui
                      // sob pena do "arco-íris" que o PO pediu para evitar) e hover
                      // padronizado (`CARD_INTERATIVO`, mesmo dispositivo do `Card` oficial)
                      // no lugar do `hover:border-accent` ad-hoc anterior.
                      <div key={c.id} className={`w-full text-left rounded-ds-card border border-ds-card-border bg-ds-card-bg p-2 ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]} ${CARD_INTERATIVO}`} onClick={() => visualizar(c)}>
                        <p className="text-xs font-medium truncate">{c.numero || '-'}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{c.cliente_pagador || '-'}{nomePaciente(c) !== '-' ? ` · ${nomePaciente(c)}` : ''}</p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[10px] text-muted-foreground">{fmtData(c.vigencia_inicio)}</span>
                          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                            {PROXIMA_TRANSICAO_MANUAL[c.status] && (
                              <Button variant="ghost" size="iconCompact" title={PROXIMA_TRANSICAO_MANUAL[c.status].label} aria-label={PROXIMA_TRANSICAO_MANUAL[c.status].label} onClick={() => handleAvancarSimples(c)}><ArrowRightCircle className="h-3 w-3 text-muted-foreground" /></Button>
                            )}
                            {c.status === 'assinado' && (
                              <Button variant="ghost" size="iconCompact" title="Ativar Contrato (cria Cliente + Paciente + Plano)" aria-label="Ativar Contrato (cria Cliente + Paciente + Plano)" onClick={() => { setSelected(c); setAtivarOpen(true); }}><CheckCircle2 className="h-3 w-3 text-emerald-600" /></Button>
                            )}
                            <Button variant="ghost" size="iconCompact" title="Excluir" aria-label="Excluir" onClick={() => { setSelected(c); setDeleteOpen(true); }}><Trash2 className="h-3 w-3 text-muted-foreground" /></Button>
                          </div>
                        </div>
                      </div>
                    ))}
                </KanbanColumn>
              );
            })}
          </div>
          </div>
        ) : (
          // DS-018: wrapper padronizado nos tokens do DS Card. `bare`
          // mantido — a TablePagination continua dentro da mesma caixa
          // (mesma regra já aplicada em Leads/Propostas). Os botões
          // `size="iconCompact"` do Kanban acima (falha pré-existente
          // conhecida de design-system-uso.test.js) não pertencem a esta
          // tabela e não foram tocados — fora do escopo desta migração.
          <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
            <div className="overflow-x-auto">
              <BaseTable bare>
                <BaseTable.Header>
                  <BaseTable.Row className="bg-muted/50">
                    <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('numero')}>Número <SortIcon field="numero" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                    <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('cliente')}>Cliente/Pagador <SortIcon field="cliente" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                    <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('paciente')}>Paciente <SortIcon field="paciente" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                    <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('vigencia')}>Vigência Início <SortIcon field="vigencia" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                    <BaseTable.Head className="whitespace-nowrap">Vigência Fim</BaseTable.Head>
                    <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('status')}>Status <SortIcon field="status" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                    <BaseTable.Head className="text-right">Ações</BaseTable.Head>
                  </BaseTable.Row>
                </BaseTable.Header>
                <BaseTable.Body>
                  {contratosPaginados.length === 0 ? (
                    <TableEmptyState colSpan={7} title="Nenhum contrato encontrado." />
                  ) : contratosPaginados.map(c => (
                    <ClickableRow key={c.id} record={c} onView={visualizar} className="hover:bg-muted/40 transition-colors">
                      <BaseTable.Cell className="font-medium whitespace-nowrap">{c.numero || '-'}</BaseTable.Cell>
                      <BaseTable.Cell>{c.cliente_pagador || '-'}</BaseTable.Cell>
                      <BaseTable.Cell>{nomePaciente(c)}</BaseTable.Cell>
                      <BaseTable.Cell className="whitespace-nowrap">{fmtData(c.vigencia_inicio)}</BaseTable.Cell>
                      <BaseTable.Cell className="whitespace-nowrap">{fmtData(c.vigencia_fim)}</BaseTable.Cell>
                      <BaseTable.Cell><Badge tone={TOM_STATUS_CONTRATO[c.status] || 'neutral'}>{STATUS_CONTRATO[c.status] || c.status || '-'}</Badge></BaseTable.Cell>
                      <TableActions>
                        <div className="flex justify-end gap-1">
                          {PROXIMA_TRANSICAO_MANUAL[c.status] && (
                            <Button variant="ghost" size="icon" title={PROXIMA_TRANSICAO_MANUAL[c.status].label} aria-label={PROXIMA_TRANSICAO_MANUAL[c.status].label} onClick={() => handleAvancarSimples(c)}><ArrowRightCircle className="h-4 w-4 text-muted-foreground" /></Button>
                          )}
                          {c.status === 'assinado' && (
                            <Button variant="ghost" size="icon" title="Ativar Contrato (cria Cliente + Paciente + Plano)" aria-label="Ativar Contrato (cria Cliente + Paciente + Plano)" onClick={() => { setSelected(c); setAtivarOpen(true); }}><CheckCircle2 className="h-4 w-4 text-emerald-600" /></Button>
                          )}
                          <Button variant="ghost" size="icon" title="Excluir" aria-label="Excluir" onClick={() => { setSelected(c); setDeleteOpen(true); }}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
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

      <ContratoViewModal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        contrato={selected}
        onAvancar={handleAvancarSimples}
        onAtivar={(c) => { setSelected(c); setAtivarOpen(true); }}
        onEdit={editar}
      />
      <ContratoFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        contrato={selected}
        onSuccess={() => { setFormOpen(false); load(); }}
      />
      <BaseConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmarExclusao}
        loading={actionLoading}
        title="Excluir contrato"
        description="Tem certeza que deseja excluir este contrato? Esta ação não pode ser desfeita."
      />
      <BaseConfirmDialog
        isOpen={ativarOpen}
        onClose={() => setAtivarOpen(false)}
        onConfirm={confirmarAtivacao}
        loading={actionLoading}
        title="Ativar contrato (Vigente)"
        description={`Isso vai criar automaticamente o Cliente, o Paciente e o PAD a partir dos dados do Lead/Estudo Comercial, e marcar o Lead vinculado como "Ganho". Confirma a ativação do contrato ${selected?.numero || ''}?`}
      />
      <TransicaoComercialDialog
        isOpen={!!transicaoPendente}
        onClose={() => setTransicaoPendente(null)}
        tipo={transicaoPendente?.tipo}
        entidadeLabel={transicaoPendente?.contrato?.numero}
        onConfirm={async (extras) => {
          const { contrato, novoStatus } = transicaoPendente;
          await executarAvancoContrato(contrato, novoStatus, extras);
          setTransicaoPendente(null);
        }}
      />
    </>
  );
};

export default ContratosPage;
