
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import PageLayout from '@/components/PageLayout';
import { ActionBar, SecondaryActionButton } from '@/components/ui/action-bar';
import { Button, Select, Badge, Field, Input, DatePicker } from '@/design-system';
import { Search, Trash2, Info, CheckCircle, AlertCircle, AlertTriangle, FilterX, Bell } from 'lucide-react';
import { TablePagination, SortIcon } from '@/components/ui/TablePagination';
import { toast } from 'sonner';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

import { useAlertas } from '@/hooks/useAlertas';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import AlertaSummaryCards from '@/components/AlertaSummaryCards';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import { TIPOS_ALERTA } from '@/lib/alertEngine/tiposAlerta';
// FASE 5B — Realtime Alertas, primeiro fluxo do domínio (Night Shift,
// 27/08/2026): mesmo padrão comprovado em CoberturaView.jsx (Fase 5) e
// RecebimentosPage.jsx/PagamentosPage.jsx (Fase 5B) — auditoria própria de
// Alertas (não herdada de Escalas/Financeiro) em CHECKPOINT-08.
import { useRealtimeSubscription } from '@/hooks/useRealtimeSubscription';
import { createSequenceGuard } from '@/lib/realtimeFoundation/sequenceGuard';
import { logInfo } from '@/lib/realtimeFoundation/logger';

// GATE FINAL GL-002-R1 (21/08/2026): label/tone agora vêm de
// `@/lib/alertEngine/tiposAlerta` (fonte única compartilhada com o Smart
// Header) — mesmos valores de antes, só relocados; só o `icon` (dependência
// de UI, não usada pelo Smart Header) continua definido localmente aqui.
const typeConfig = {
  pagamento_cuidadora: { ...TIPOS_ALERTA.pagamento_cuidadora, icon: AlertCircle },
  recebimento_cliente: { ...TIPOS_ALERTA.recebimento_cliente, icon: AlertCircle },
  adiantamento: { ...TIPOS_ALERTA.adiantamento, icon: Info },
  margem_baixa: { ...TIPOS_ALERTA.margem_baixa, icon: AlertTriangle },
  documento_cuidadora: { ...TIPOS_ALERTA.documento_cuidadora, icon: AlertTriangle },
  escala_sem_cobertura: { ...TIPOS_ALERTA.escala_sem_cobertura, icon: AlertCircle },
  escala_conflito_cuidadora: { ...TIPOS_ALERTA.escala_conflito_cuidadora, icon: AlertTriangle },
  // GL-003 (2026-08-24) — Fila de Ação (Dashboard Operacional/Minha Empresa
  // Hoje) passou a linkar aqui com `?tipo=`; esses 3 tipos já existiam no
  // enum mas caíam no fallback "Desconhecido" nesta tela (ver tiposAlerta.js).
  documento_vencido: { ...TIPOS_ALERTA.documento_vencido, icon: AlertCircle },
  documento_a_vencer: { ...TIPOS_ALERTA.documento_a_vencer, icon: AlertTriangle },
  despesa_recorrente: { ...TIPOS_ALERTA.despesa_recorrente, icon: Info },
};

// FASE 5B: mesmo valor usado em CoberturaView.jsx/RecebimentosPage.jsx/
// PagamentosPage.jsx — sem medição própria de rajada de Alertas ainda;
// ponto de atenção já registrado (CHECKPOINT-05R §3.7, herdado).
const DEBOUNCE_REFETCH_MS = 400;

/**
 * ESTADO PADRÃO DOS FILTROS — BUG-HEADERACTIONS-001 (2026-08-16).
 *
 * Esta tela é a ÚNICA do sistema cujo estado inicial de filtro não é
 * "nenhum filtro": ela abre em `status: 'ativo'` de propósito (a Central de
 * Alertas serve para ver o que está em aberto, não o histórico resolvido).
 *
 * Enquanto "padrão da tela" e "nenhum filtro" eram conceitos implícitos, o
 * código comparava `statusFilter !== 'todos'` — que é VERDADEIRO já no
 * primeiro render. Resultado: "Limpar Filtros" aparecia com a tela recém
 * aberta, sem o usuário ter filtrado nada (relatado pelo PO em 16/08/2026).
 * Nas outras 11 telas o defeito não existia porque nelas o padrão coincide
 * com o vazio ('todos' / '').
 *
 * A correção torna o padrão EXPLÍCITO e o usa como fonte única em três
 * lugares que precisam concordar entre si: o estado inicial, o
 * `temFiltrosAtivos` e o `clearFilters`. Assim "limpar" passa a significar
 * "voltar ao estado em que a tela abriu" — e o botão desaparece de novo
 * depois do clique, que é a leitura correta de uma Ação Contextual.
 */
const FILTROS_PADRAO = Object.freeze({
  search: '',
  tipo: 'todos',
  status: 'ativo',
  dataInicial: '',
  dataFinal: '',
});

const AlertasPage = () => {
  const { fetchAlertas, updateAlertStatus, deleteAlerta } = useAlertas();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [sortField, setSortField] = useState('-created');
  
  // GL-003 (2026-08-24) — drill-down vindo dos dashboards (Fila de Ação/
  // Alertas de "Minha Empresa Hoje"): `?tipo=X` na URL pré-seleciona o
  // filtro de Tipo, reaproveitando o Select que já existe aqui (nenhum
  // filtro/rota novo — só lê o parâmetro uma vez, no valor inicial do
  // `useState`, exatamente como o handoff pede: "verificar rotas reais
  // antes de implementar", "todo KPI deve permitir navegação para o
  // detalhe correspondente"). Sem `?tipo=`, comportamento idêntico a antes.
  const [searchParams] = useSearchParams();
  const tipoInicial = searchParams.get('tipo') || FILTROS_PADRAO.tipo;

  // Filters — inicializados a partir de FILTROS_PADRAO (ver o bloco acima):
  // o valor de abertura da tela deixa de estar escrito à mão em cada linha.
  const [search, setSearch] = useState(FILTROS_PADRAO.search);
  const [tipoFilter, setTipoFilter] = useState(tipoInicial);
  const [statusFilter, setStatusFilter] = useState(FILTROS_PADRAO.status);
  const [startDate, setStartDate] = useState(FILTROS_PADRAO.dataInicial);
  const [endDate, setEndDate] = useState(FILTROS_PADRAO.dataFinal);

  // Modals
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // BUG-023 (2026-07-09): debounce isolado no valor de busca — ver
  // hooks/useDebouncedValue. Elimina o atraso artificial que existia no
  // primeiro carregamento da página.
  const debouncedSearch = useDebouncedValue(search, 400);

  // FASE 5B: geração monotônica para descartar respostas obsoletas — mesmo
  // padrão de CoberturaView.jsx/RecebimentosPage.jsx/PagamentosPage.jsx.
  // Necessário aqui porque `loadData()` pode ser disparado por múltiplas
  // origens concorrentes: troca de filtro/página/ordenação (já existia) e
  // agora também por evento Realtime (debounced) — sem o guard, a resposta
  // mais lenta poderia sobrescrever o estado mais recente.
  const guardRef = useRef(createSequenceGuard());

  const loadData = useCallback(async () => {
    const geracao = guardRef.current.next();
    setLoading(true);
    try {
      const filters = {
        tipo: tipoFilter,
        status: statusFilter,
        search: debouncedSearch,
        startDate,
        endDate
      };

      const result = await fetchAlertas(page, filters, sortField, perPage);
      if (!guardRef.current.isCurrent(geracao)) return; // resposta obsoleta — descartada
      setData(result.dados);
      setTotalPages(result.paginacao.totalPages);
    } catch (error) {
      if (!guardRef.current.isCurrent(geracao)) return;
      toast.error('Erro ao carregar alertas.');
    } finally {
      if (guardRef.current.isCurrent(geracao)) setLoading(false);
    }
  }, [page, tipoFilter, statusFilter, debouncedSearch, startDate, endDate, sortField, fetchAlertas, perPage]);

  // BUG-023: fetch dispara direto — o debounce já está isolado em
  // debouncedSearch. Nada atrasa o primeiro carregamento nem mudanças de
  // página/filtro/ordenação.
  useEffect(() => {
    loadData();
  }, [loadData]);

  // FASE 5B — INTEGRAÇÃO REALTIME ALERTAS (Night Shift, 27/08/2026).
  // Primeiro circuito vertical real do domínio Alertas:
  //   mutação real em `alertas` (100% SERVER-SIDE — hooks
  //   `pb_hooks/alerta-*.pb.js` reagindo a mudanças em outras collections;
  //   diferente de Financeiro/Escalas, esta tela NUNCA escreve um alerta
  //   novo diretamente, só `atualizarStatus`/`deletar` via useAlertas)
  //   → PocketBase grava em `alertas` → Realtime Foundation (Fase 4, sem
  //   alteração) → refetch (debounced) → PocketBase (fonte de verdade) →
  //   UI (tabela da Central de Alertas).
  //
  // COLLECTION (diretiva "não assumir que os padrões de Escalas/Financeiro
  // são idênticos aos de Alertas" — validado no código, auditoria própria
  // em CHECKPOINT-08): `alertas` é a ÚNICA collection real do domínio
  // (`alertasService.js`, DAL única) — não há um par de collections como em
  // Pagamento (`pagamentos_cuidadoras`+`historico_pagamentos`).
  //
  // ESCOPO (menor circuito vertical — diretiva explícita, não integrar
  // todos os consumidores de uma vez): esta assinatura cobre APENAS a
  // tabela desta página (`data`/`loadData`). `AlertaSummaryCards.jsx`
  // (renderizado abaixo) tem seu PRÓPRIO ciclo de busca independente
  // (`useAlertas().getAlertasCount()`, contagem GLOBAL via
  // `contarAtivosPorTipo`, não derivada de `data` como os indicadores de
  // Recebimento/Pagamento eram) — permanece com fetch único no mount,
  // NÃO conectado nesta rodada; ver CHECKPOINT-08 para o achado e a
  // decisão de escopo. `HeaderAlertStatus.jsx` (badge global do header) e
  // `AlertProvider.js` (Smart Header) também NÃO são tocados aqui — ambos
  // fora desta fase por decisão explícita da sequência
  // Alertas→Gate→Dashboard→Gate→Smart Header→Gate Final.
  //
  // O payload do evento Realtime NUNCA é lido como estado — só dispara o
  // refetch real via `fetchAlertas` (mesmo service já usado por `loadData`).
  const refetchTimeoutRef = useRef(null);
  useRealtimeSubscription('alertas', '*', () => {
    logInfo('Evento Realtime recebido em alertas — refetch da Central de Alertas agendado', {
      consumidor: 'AlertasPage',
    });
    if (refetchTimeoutRef.current) clearTimeout(refetchTimeoutRef.current);
    refetchTimeoutRef.current = setTimeout(() => {
      refetchTimeoutRef.current = null;
      loadData();
    }, DEBOUNCE_REFETCH_MS);
  });

  useEffect(() => () => {
    if (refetchTimeoutRef.current) {
      clearTimeout(refetchTimeoutRef.current);
      refetchTimeoutRef.current = null;
    }
  }, []);

  const handleSort = (field) => {
    setSortField(prev => prev === field ? `-${field}` : field);
  };

  // BUG-HEADERACTIONS-001 (2026-08-16): "limpar" passou a significar
  // "voltar ao estado em que a tela abriu" — inclusive `status: 'ativo'`.
  // Antes voltava para 'todos', o que trazia os alertas RESOLVIDOS para a
  // lista; nenhum usuário pede "limpar filtros" esperando ver mais coisa do
  // que via ao abrir a tela.
  const clearFilters = () => {
    setSearch(FILTROS_PADRAO.search);
    setTipoFilter(FILTROS_PADRAO.tipo);
    setStatusFilter(FILTROS_PADRAO.status);
    setStartDate(FILTROS_PADRAO.dataInicial);
    setEndDate(FILTROS_PADRAO.dataFinal);
    setPage(1);
  };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx.
  //
  // BUG-HEADERACTIONS-001 (2026-08-16): a condição comparava `statusFilter`
  // com 'todos' — literal que NÃO é o valor de abertura desta tela ('ativo').
  // Era verdadeira já no primeiro render, e o botão aparecia sozinho. Agora
  // a comparação é contra o próprio FILTROS_PADRAO: "há filtro ativo" passa
  // a ser, literalmente, "algum campo está diferente de como a tela abriu".
  const temFiltrosAtivos = search !== FILTROS_PADRAO.search
    || tipoFilter !== FILTROS_PADRAO.tipo
    || statusFilter !== FILTROS_PADRAO.status
    || startDate !== FILTROS_PADRAO.dataInicial
    || endDate !== FILTROS_PADRAO.dataFinal;

  const handleMarkResolved = async (id) => {
    try {
      await updateAlertStatus(id, 'resolvido');
      toast.success('Alerta resolvido!');
      loadData();
    } catch (error) {
      toast.error('Erro ao atualizar alerta.');
    }
  };

  const confirmDelete = async () => {
    if (!selectedItem) return;
    setDeleteLoading(true);
    try {
      await deleteAlerta(selectedItem.id);
      toast.success('Alerta excluído com sucesso.');
      setDeleteModalOpen(false);
      loadData();
    } catch (error) {
      toast.error('Erro ao excluir alerta.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Alertas e Notificações</title>
      </Helmet>

      {/* DS-022 FASE 2 (2026-08-03): wrapper próprio (`p-6`) migrado para
          PageLayout — mesmo padrão oficial já usado nas demais páginas do
          sistema. `usePageHeader()` direto substituído pela chamada
          equivalente já embutida em PageLayout. Nenhuma mudança de
          comportamento/conteúdo; espaçamento vertical passa a seguir o
          padrão oficial (px-6 pt-4 pb-6), consistente com o resto do
          sistema — ver DS022_PHASE2_IMPLEMENTATION_REPORT.md. */}
      <PageLayout
        title="Central de Alertas"
        icon={Bell}
        subtitle="Acompanhe pendências, vencimentos e anomalias na operação."
        // BUG-HEADERACTIONS-001 (2026-08-16): "Limpar Filtros" desta tela
        // vivia DENTRO da grade de filtros, como 5ª célula, com
        // `variant="primary"` — o mesmo peso visual reservado à ação
        // principal de criação da página (regra do DS: no máximo 1 primário
        // por tela). Além de destoar das outras 11 telas de listagem, ao
        // aparecer/sumir ele reflowava a própria grade de filtros. Agora usa
        // o slot oficial `headerActions` com `ActionBar` +
        // `SecondaryActionButton`, exatamente como Leads/Propostas/
        // Contratos/Pacientes/Cuidadoras. Nenhuma prop
        // `headerActionsVersion` é necessária: as ações chegam ao cabeçalho
        // por portal (ver PageHeaderContext.jsx).
        headerActions={
          <ActionBar
            secondary={temFiltrosAtivos ? (
              <SecondaryActionButton icon={FilterX} onClick={clearFilters}>Limpar Filtros</SecondaryActionButton>
            ) : null}
          />
        }
      >
      <div className="space-y-6">

        <AlertaSummaryCards activeType={tipoFilter} onSelectType={setTipoFilter} />

        {/* Filters */}
        <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <Field label="Tipo de Alerta">
              <Select value={tipoFilter} onChange={setTipoFilter} placeholder="Todos">
                  <Select.Option value="todos">Todos</Select.Option>
                  <Select.Option value="pagamento_cuidadora">Pagamento Profissional</Select.Option>
                  <Select.Option value="recebimento_cliente">Recebimento Cliente</Select.Option>
                  <Select.Option value="adiantamento">Adiantamento</Select.Option>
                  <Select.Option value="margem_baixa">Margem Baixa</Select.Option>
                  {/* BUG-006c — tipos de escala (pb_hooks/alerta-escala.pb.js) */}
                  <Select.Option value="escala_sem_cobertura">Escala Sem Cobertura</Select.Option>
                  <Select.Option value="escala_conflito_cuidadora">Conflito de Profissional</Select.Option>
                  {/* GL-003 (2026-08-24) — faltavam no filtro, apesar de já existirem no enum */}
                  <Select.Option value="documento_vencido">Documento Vencido</Select.Option>
                  <Select.Option value="documento_a_vencer">Documento a Vencer</Select.Option>
                  <Select.Option value="despesa_recorrente">Despesa Recorrente</Select.Option>
              </Select>
            </Field>

            <Field label="Status">
              <Select value={statusFilter} onChange={setStatusFilter} placeholder="Todos">
                  <Select.Option value="todos">Todos</Select.Option>
                  <Select.Option value="ativo">Ativo</Select.Option>
                  <Select.Option value="resolvido">Resolvido</Select.Option>
              </Select>
            </Field>

            <Field label="Data Inicial">
              <DatePicker value={startDate} onChange={setStartDate} />
            </Field>
            <Field label="Data Final">
              <DatePicker value={endDate} onChange={setEndDate} />
            </Field>

            {/* BUG-HEADERACTIONS-001 (2026-08-16): a 5ª célula desta grade
                era o botão de limpar (primário, `w-full`). Ele foi para o
                slot `headerActions` do PageLayout — ver o comentário lá em
                cima. A grade volta a ter só campos de filtro, e deixa de
                mudar de forma quando há ou não filtro aplicado. */}
          </div>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar na descrição do alerta..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Table */}
        {/* DS-017: wrapper padronizado nos tokens do DS Card (rounded-ds-card/
            border-ds-card-border/bg-ds-card-bg). `bare` mantido porque a
            TablePagination continua dentro da mesma caixa (mesmo padrão já
            resolvido em Despesas/Adiantamentos/Competencias na DS-015B/016). */}
        <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
          <div className="overflow-x-auto">
            <BaseTable bare>
              <BaseTable.Header>
                <BaseTable.Row className="bg-muted/50">
                  <BaseTable.Head className="w-10 text-muted-foreground">#</BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer whitespace-nowrap" onClick={() => handleSort('tipo')}>Tipo <SortIcon field="tipo" sortField={sortField} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer whitespace-nowrap" onClick={() => handleSort('descricao')}>Descrição <SortIcon field="descricao" sortField={sortField} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer whitespace-nowrap" onClick={() => handleSort('created')}>Data/Hora <SortIcon field="created" sortField={sortField} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer whitespace-nowrap" onClick={() => handleSort('status')}>Status <SortIcon field="status" sortField={sortField} /></BaseTable.Head>
                  <BaseTable.Head className="text-right whitespace-nowrap">Ações</BaseTable.Head>
                </BaseTable.Row>
              </BaseTable.Header>
              <BaseTable.Body>
                {loading ? (
                  <TableLoading
                    rows={5}
                    columns={6}
                    columnClassNames={[
                      'h-5 w-8',
                      'h-6 w-32 rounded-full',
                      'h-5 w-64',
                      'h-5 w-32',
                      'h-6 w-20 rounded-full',
                      'h-8 w-20 ml-auto'
                    ]}
                  />
                ) : data.length === 0 ? (
                  <TableEmptyState colSpan={6} title="Nenhum alerta encontrado com os filtros atuais." />
                ) : (
                  data.map((row) => {
                    const cfg = typeConfig[row.tipo] || { label: 'Desconhecido', tone: 'neutral', icon: Info };
                    const TypeIcon = cfg.icon;
                    const isResolvido = row.status === 'resolvido';

                    return (
                      <BaseTable.Row key={row.id} className={`[&_tr:nth-child(even)]:bg-muted/20 transition-colors ${isResolvido ? 'opacity-60' : 'hover:bg-muted/40'}`}>
                        <BaseTable.Cell className="text-xs text-muted-foreground">{(page - 1) * perPage + data.indexOf(row) + 1}</BaseTable.Cell>
                        <BaseTable.Cell>
                          <Badge tone={cfg.tone} icon={<TypeIcon className="h-3.5 w-3.5" />}>{cfg.label}</Badge>
                        </BaseTable.Cell>
                        <BaseTable.Cell>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="block truncate max-w-sm md:max-w-md font-medium text-foreground cursor-help">
                                  {row.descricao}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">{row.descricao}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </BaseTable.Cell>
                        <BaseTable.Cell className="whitespace-nowrap text-muted-foreground text-sm">
                          {new Date(row.created).toLocaleString('pt-BR')}
                        </BaseTable.Cell>
                        <BaseTable.Cell>
                          <Badge tone={isResolvido ? 'positive' : 'attention'}>{isResolvido ? 'Resolvido' : 'Ativo'}</Badge>
                        </BaseTable.Cell>
                        <BaseTable.Cell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="compact"
                              className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                              disabled={isResolvido}
                              onClick={() => handleMarkResolved(row.id)}
                            >
                              <CheckCircle className="h-4 w-4 mr-1.5" />
                              Resolver
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => { setSelectedItem(row); setDeleteModalOpen(true); }}
                            >
                              <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                            </Button>
                          </div>
                        </BaseTable.Cell>
                      </BaseTable.Row>
                    );
                  })
                )}
              </BaseTable.Body>
            </BaseTable>
          </div>

          <TablePagination page={page} totalPages={totalPages} setPage={setPage} loading={loading} perPage={perPage} setPerPage={setPerPage} />
        </div>
      </div>
      </PageLayout>

      <BaseConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Alerta"
        description="Tem certeza que deseja deletar este alerta? Esta ação não pode ser desfeita."
        loading={deleteLoading}
      />
    </>
  );
};

export default AlertasPage;
