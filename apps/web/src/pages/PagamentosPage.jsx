
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { Button, Select, Badge, Field } from '@/design-system';
import { ActionBar, SecondaryActionButton } from '@/components/ui/action-bar';
import { Loader2, DollarSign, CheckCircle2, Clock, AlertCircle, FilterX, Wallet } from 'lucide-react';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
import { toast } from 'sonner';
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import { pagamentos as pagSvc } from '@/services/financeiroService'; // A0.3: DAL
import { formatCurrency } from '@/lib/formatters';
// F1.1 (ETAPA 2+3): escritas financeiras centralizadas no hook usePagamentos
import { usePagamentos } from '@/hooks/usePagamentos';
import { SortIcon } from '@/components/ui/sort-icon';
import PageLayout from '@/components/PageLayout';
import { TableToolbar } from '@/components/ui/TableToolbar';
// DS-016, Wave 1 (2026-07-31): migração para a Família Table — a marcação
// nativa (<table>/<tr>/<td>) vira BaseTable, o loop manual de Skeleton vira
// TableLoading, a linha de texto vazio vira TableEmptyState. Preservado
// integralmente, por não ser escopo desta sprint (só Família Table, não
// TAB-01 completo): ausência de useDataTableController/TablePagination
// (esta tela nunca teve paginação real) e o <input> nativo em vez de um
// componente do DS (nenhuma API de formulário foi tocada).
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
// FASE 5B — Realtime Financeiro, segundo fluxo (Night Shift, 27/08/2026):
// mesmo padrão comprovado em RecebimentosPage.jsx (Pagamento é o 2o dos 2
// fluxos financeiros do CHECKPOINT-06/07 — auditoria em
// CHECKPOINT-05R_AMBIENTE_FINANCEIRO_PREP_2026-08-27.md secao 3.2, nao refeita).
import { useRealtimeSubscription } from '@/hooks/useRealtimeSubscription';
import { createSequenceGuard } from '@/lib/realtimeFoundation/sequenceGuard';
import { logInfo, logAviso } from '@/lib/realtimeFoundation/logger';

const fmt = formatCurrency; // P4 alias → @/lib/formatters

// FASE 5B: mesmo valor usado em CoberturaView.jsx (Fase 5) e
// RecebimentosPage.jsx (Fase 5B) — sem medição própria de rajada financeira
// ainda; ponto de atenção já registrado em CHECKPOINT-05R secao 3.7.
const DEBOUNCE_REFETCH_MS = 400;

const generateMonths = () => {
  const months = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const val = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    const label = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    months.push({ value: val, label: label.charAt(0).toUpperCase() + label.slice(1) });
  }
  return months;
};

const STATUS_CONFIG = {
  pendente: { label: 'Pendente', tone: 'attention' },
  parcial:  { label: 'Parcial',  tone: 'info' },
  pago:     { label: 'Pago',     tone: 'positive' },
};

const PagamentosPage = () => {
  // TASK-AUD-006: consolidarCompetencia (geração legada) eliminado — Pagamentos
  // só são gerados pelo pipeline oficial de Competência (CompetenciaGeracaoFinanceiraService).
  // registrarPagamentoAvulso permanece: registra pagamento contra um registro já existente.
  const { registrarPagamentoAvulso } = usePagamentos();

  const monthOptions = useMemo(() => generateMonths(), []);
  const [monthFilter, setMonthFilter] = useState(monthOptions[0].value);
  const [cuidadoraFilter, setCuidadoraFilter] = useState('todos');
  // Sprint padronização visual: Status filtrado em memória (mesma lista do
  // mês já carregada do backend) — não altera pagSvc.listar/service.
  const [statusFilter, setStatusFilter] = useState('todos');
  const [cuidadoras, setCuidadoras] = useState([]);
  const [pagamentos, setPagamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagandoId, setPagandoId] = useState(null);
  const [valorInput, setValorInput] = useState({});
  const [refreshKey, setRefreshKey] = useState(0);
  const [sortField, setSortField] = useState('nome');
  const [sortDir, setSortDir] = useState('asc');

  // FASE 5B: gerações monotônicas para descartar respostas obsoletas — mesmo
  // padrão de RecebimentosPage.jsx/CoberturaView.jsx. Necessário aqui porque
  // `load()` pode ser disparado por 3 origens concorrentes: troca de filtro
  // (mês/cuidadora), `refreshKey` (pós-pagamento avulso local) e agora evento
  // Realtime (debounced) — sem o guard, a resposta mais lenta poderia
  // sobrescrever o estado mais recente.
  const guardRef = useRef(createSequenceGuard());

  useEffect(() => {
    // PERF-019. A0.3: via service
    cuidadorasSvc.listarAtivas({ sort: 'nome', fields: 'id,nome' })
      .then(setCuidadoras).catch(console.error);
  }, []);

  const load = async () => {
    const geracao = guardRef.current.next();
    setLoading(true);
    try {
      const filterParts = [`mes = "${monthFilter}"`];
      if (cuidadoraFilter !== 'todos') filterParts.push(`cuidadora_id = "${cuidadoraFilter}"`);
      // PERF-019b. A0.3: via service
      const res = await pagSvc.listar(500, {
        filter: filterParts.join(' && '),
        expand: 'cuidadora_id',
      });
      if (!guardRef.current.isCurrent(geracao)) return; // resposta obsoleta — descartada
      setPagamentos(res);
    } catch (e) {
      if (!guardRef.current.isCurrent(geracao)) return;
      toast.error('Erro ao carregar pagamentos.');
    } finally {
      if (guardRef.current.isCurrent(geracao)) setLoading(false);
    }
  };

  useEffect(() => { load(); }, [monthFilter, cuidadoraFilter, refreshKey]);

  // FASE 5B — INTEGRAÇÃO REALTIME FINANCEIRO, FLUXO PAGAMENTO (Night Shift,
  // 27/08/2026). Segundo circuito vertical real do domínio Financeiro:
  //   mutação real em `pagamentos_cuidadoras` (usePagamentos.registrarPagamentoAvulso,
  //   e também recalculateParentPagamento — chamado por createPagamento/
  //   deletePagamento, o caminho de fechamento formal de Competência)
  //   → evento `PagamentoEfetuado` (Event Contract, Fase 2, sem alteração)
  //   → Realtime Foundation (Fase 4, sem alteração) → refetch (debounced)
  //   → PocketBase (fonte de verdade) → UI.
  //
  // COLLECTION (diretiva #4 — validado no código, não assumido igual a
  // Recebimento): Pagamento toca DUAS collections reais —
  // `pagamentos_cuidadoras` (registro-pai: saldo/status, o que esta tela
  // exibe) e `historico_pagamentos` (trilha de auditoria dos lançamentos).
  // Esta tela lê exclusivamente de `pagamentos_cuidadoras` (`pagSvc.listar`
  // acima) — e TODO caminho de mutação real (avulso via
  // `registrarPagamentoAvulso`, ou formal via `createPagamento`/
  // `deletePagamento`, que sempre chamam `recalculateParentPagamento`)
  // termina escrevendo em `pagamentos_cuidadoras`. Por isso a assinatura
  // Realtime única sobre `pagamentos_cuidadoras` cobre todos os caminhos de
  // mutação reais desta tela — não é necessário assinar `historico_pagamentos`
  // também, pois nada nesta tela lê diretamente dessa collection.
  //
  // O payload do evento Realtime NUNCA é lido como estado — só dispara o
  // refetch real via `pagSvc.listar` (mesmo service já usado por `load`).
  const refetchTimeoutRef = useRef(null);
  useRealtimeSubscription('pagamentos_cuidadoras', '*', () => {
    logInfo('Evento Realtime recebido em pagamentos_cuidadoras — refetch de pagamentos agendado', {
      consumidor: 'PagamentosPage',
    });
    if (refetchTimeoutRef.current) clearTimeout(refetchTimeoutRef.current);
    refetchTimeoutRef.current = setTimeout(() => {
      refetchTimeoutRef.current = null;
      load();
    }, DEBOUNCE_REFETCH_MS);
  });

  useEffect(() => () => {
    if (refetchTimeoutRef.current) {
      clearTimeout(refetchTimeoutRef.current);
      refetchTimeoutRef.current = null;
    }
  }, []);

  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const filtrados = useMemo(() => {
    if (statusFilter === 'todos') return pagamentos;
    return pagamentos.filter(p => p.status === statusFilter);
  }, [pagamentos, statusFilter]);

  const sorted = useMemo(() => {
    const copy = [...filtrados];
    copy.sort((a, b) => {
      let va, vb;
      if (sortField === 'nome')              { va = a.expand?.cuidadora_id?.nome || ''; vb = b.expand?.cuidadora_id?.nome || ''; }
      else if (sortField === 'total_atend')  { va = a.total_atendimentos || 0; vb = b.total_atendimentos || 0; }
      else if (sortField === 'adiantado')    { va = a.total_adiantado || 0; vb = b.total_adiantado || 0; }
      else if (sortField === 'pago')         { va = a.total_pago || 0; vb = b.total_pago || 0; }
      else if (sortField === 'saldo')        { va = a.saldo_pagar || 0; vb = b.saldo_pagar || 0; }
      else if (sortField === 'status')       { va = a.status || ''; vb = b.status || ''; }
      else { va = 0; vb = 0; }
      if (typeof va === 'string') return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      return sortDir === 'asc' ? va - vb : vb - va;
    });
    return copy;
  }, [filtrados, sortField, sortDir]);

  // F1.1 (ETAPA 2+3): handlePagar delega ao hook usePagamentos.registrarPagamentoAvulso
  // Escritas: pagamentos_cuidadoras.update + historico_pagamentos.create centralizadas no hook
  // Fórmulas: calcSaldoPagar + calcStatusPagamento via FinancialEngine
  const handlePagar = async (id) => {
    // AJUSTE PAGAMENTOS/RECEBIMENTOS (2026-08-29): "campo vazio" != "valor
    // zero". Campo intocado (string vazia) => usa o saldo vigente (resolvido
    // dentro do hook, a partir da leitura fresca do registro, nunca de um
    // valor potencialmente desatualizado). Campo editado (qualquer string
    // não vazia, inclusive "0") => usa exatamente o que o usuário informou,
    // sujeito às mesmas validações de sempre.
    const raw = (valorInput[id] ?? '').toString().trim();
    const naoEditado = raw === '';
    let val = null;
    if (!naoEditado) {
      val = parseFloat(raw.replace(',', '.'));
      if (!Number.isFinite(val) || val <= 0) { toast.error('Informe um valor válido.'); return; }
    }
    setPagandoId(id);
    try {
      const atual = pagamentos.find(p => p.id === id);
      if (!atual) return;
      await registrarPagamentoAvulso(atual, val);
      toast.success('Pagamento registrado!');
      setValorInput(p => ({ ...p, [id]: '' }));
      setRefreshKey(k => k + 1);
    } catch (e) { toast.error(e.message || 'Erro ao registrar.'); }
    finally { setPagandoId(null); }
  };

  // 2026-07-30 (a pedido do usuário — "filtros do menu Financeiro fora do
  // padrão"): extraído do onClick inline do antigo botão "Limpar Filtros"
  // para virar o handler da ActionBar, mesmo padrão já aplicado hoje em
  // Pacientes/Profissionais/PAD/Escalas/Eventos Assistenciais.
  const limparFiltros = () => {
    setMonthFilter(monthOptions[0].value);
    setCuidadoraFilter('todos');
    setStatusFilter('todos');
  };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  const temFiltrosAtivos = monthFilter !== monthOptions[0].value || cuidadoraFilter !== 'todos' || statusFilter !== 'todos';

  const totalAPagar  = filtrados.reduce((s, p) => s + (p.saldo_pagar || 0), 0);
  const totalPago    = filtrados.reduce((s, p) => s + (p.total_pago || 0), 0);
  const totalApurado = filtrados.reduce((s, p) => s + (p.total_atendimentos || 0), 0);
  const pendentes    = filtrados.filter(p => p.status !== 'pago').length;

  const thClass = "px-4 py-3 cursor-pointer select-none whitespace-nowrap hover:text-foreground transition-colors";

  // Sprint padronização visual: 3 filtros reais (Status, Cuidadora, Mês) —
  // não chega aos 5 do padrão Contratos por exceção documentada: a coleção
  // pagamentos_cuidadoras só tem cuidadora_id/mes/status como campos
  // filtráveis (sem um equivalente ao "tipo_cobranca/descricao" que existe em
  // recebimentos_clientes, e sem campo de método/forma de pagamento). Não
  // inventamos filtro sem dado real por trás.
  const filtrosNode = (
    <TableToolbar columns={4}>
      <Field label="Status">
        <Select value={statusFilter} onChange={setStatusFilter}>
            <Select.Option value="todos">Todos</Select.Option>
            <Select.Option value="pendente">Pendente</Select.Option>
            <Select.Option value="parcial">Parcial</Select.Option>
            <Select.Option value="pago">Pago</Select.Option>
        </Select>
      </Field>
      <Field label="Profissional">
        <Select value={cuidadoraFilter} onChange={setCuidadoraFilter} placeholder="Todas as profissionais">
            <Select.Option value="todos">Todas as profissionais</Select.Option>
            {cuidadoras.map(c => <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>)}
        </Select>
      </Field>
      <Field label="Mês">
        <Select value={monthFilter} onChange={setMonthFilter}>
            {monthOptions.map(m => <Select.Option key={m.value} value={m.value}>{m.label}</Select.Option>)}
        </Select>
      </Field>
    </TableToolbar>
  );

  // CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — os 4 cards já
  // tinham ícone com cor de status (`k.color`/`k.bg`, hex Tailwind local),
  // mas nenhum filete. Trocados para os tons oficiais do DS
  // (`CARD_ACENTO_TONS`/`CARD_TINT_TONS`) — mesma fonte de cor para filete E
  // ícone, por construção (regra "ícone usa a cor do filete"). "Total
  // Apurado" não é status (não é vencido/pago/pendente), é o total-base do
  // cálculo — cai no padrão institucional genérico (`CARD_TOM_GENERICO`).
  const tomPendentes = pendentes > 0 ? 'critical' : 'positive';
  const indicadoresNode = (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {[
        { label: 'A Pagar',       value: fmt(totalAPagar),  icon: Clock,        tom: 'attention' },
        { label: 'Já Pago',       value: fmt(totalPago),    icon: CheckCircle2, tom: 'positive' },
        { label: 'Total Apurado', value: fmt(totalApurado), icon: DollarSign,   tom: CARD_TOM_GENERICO },
        { label: 'Pendentes',     value: pendentes,         icon: AlertCircle,  tom: tomPendentes },
      ].map(k => (
        <div key={k.label} className={`rounded-ds-card border border-ds-card-border bg-ds-card-bg p-3.5 flex items-center gap-2.5 transition-colors motion-reduce:transition-none hover:border-ds-card-interactive-border-hover ${CARD_ACENTO} ${CARD_ACENTO_TONS[k.tom]}`}>
          <div className={`p-2 rounded-lg ${CARD_TINT_TONS[k.tom].bg}`}><k.icon className={`h-4 w-4 ${CARD_TINT_TONS[k.tom].fg}`} /></div>
          {/* REVERSÃO (2026-08-17): a família monoespaçada (BRAND-003 Fase 3)
              foi revertida — padrão numérico agora é o de Leads
              (`IndicatorCard`, font-bold simples). `tabular-nums` mantido
              (alinhamento de dígitos). O número nunca herda `k.tom` — token
              principal sempre, mesmo em zero/pendente (regra do PO). */}
          <div><p className="text-[11px] text-muted-foreground">{k.label}</p><p className="text-2xl font-bold leading-tight tabular-nums text-ds-kpi-value">{k.value}</p></div>
        </div>
      ))}
    </div>
  );

  const footerNode = (
    <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
      <strong className="text-foreground">Como funciona:</strong> os pagamentos exibidos aqui são gerados exclusivamente pelo fechamento oficial da Competência (Financeiro → Competências → Gerar Financeiro). Para registrar um pagamento parcial ou total contra um pagamento já gerado, informe o valor e clique em <strong>"Pagar"</strong>.
    </div>
  );

  return (
    <>
      <Helmet><title>Pagamentos</title></Helmet>
      <PageLayout
        title="Pagamentos"
        icon={Wallet}
        subtitle="Registro de pagamentos gerados pela Competência."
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
              <SecondaryActionButton icon={FilterX} onClick={limparFiltros}>
                Limpar Filtros
              </SecondaryActionButton>
            ) : null}
          />
        )}
        filtros={filtrosNode}
        indicadores={indicadoresNode}
        footer={footerNode}
      >
        <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
          <div className="overflow-x-auto">
            <BaseTable bare className="text-sm">
              <BaseTable.Header className="bg-muted/50 text-xs text-muted-foreground">
                <BaseTable.Row>
                  <BaseTable.Head className="px-4 py-3 text-left w-10">#</BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-left`} onClick={() => handleSort('nome')}>
                    Profissional <SortIcon field="nome" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-right`} onClick={() => handleSort('total_atend')}>
                    Total Apurado <SortIcon field="total_atend" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-right`} onClick={() => handleSort('adiantado')}>
                    Adiantado <SortIcon field="adiantado" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-right`} onClick={() => handleSort('pago')}>
                    Já Pago <SortIcon field="pago" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-right`} onClick={() => handleSort('saldo')}>
                    Saldo <SortIcon field="saldo" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-left`} onClick={() => handleSort('status')}>
                    Status <SortIcon field="status" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className="px-4 py-3 text-left min-w-[200px]">Registrar Pagamento</BaseTable.Head>
                </BaseTable.Row>
              </BaseTable.Header>
              <BaseTable.Body>
                {loading && sorted.length === 0 ? (
                  // CORREÇÃO — página "pula"/se move ao clicar em Pagar (2026-08-29):
                  // `load()` roda de novo após todo pagamento avulso (via `refreshKey`)
                  // e também no refetch Realtime — cada chamada fazia `setLoading(true)`
                  // e isso trocava a tabela inteira pelo skeleton de 5 linhas antes de
                  // trazer os dados de volta, mesmo já havendo linhas na tela. A altura
                  // do skeleton nunca bate exatamente com a da tabela real, então tudo
                  // abaixo da tabela (e o scroll) pulava a cada Pagar. Mostrar o
                  // skeleton só quando ainda não há nenhuma linha carregada (primeira
                  // carga real) resolve — nos refetches seguintes as linhas antigas
                  // continuam visíveis até as novas chegarem, sem flash.
                  <TableLoading rows={5} columns={8} cellClassName="h-4 w-full" />
                ) : sorted.length === 0 ? (
                  <TableEmptyState
                    colSpan={8}
                    title="Nenhum pagamento encontrado para este mês."
                    description="Pagamentos são gerados exclusivamente pelo fechamento da Competência (menu Financeiro → Competências)."
                  />
                ) : (
                  sorted.map((p, idx) => {
                    const st = STATUS_CONFIG[p.status] || STATUS_CONFIG.pendente;
                    const isPago = p.status === 'pago';
                    return (
                      <BaseTable.Row key={p.id} className="border-t hover:bg-muted/40 transition-colors">
                        <BaseTable.Cell className="px-4 py-3 text-xs text-muted-foreground">{idx + 1}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 font-medium">{p.expand?.cuidadora_id?.nome || '-'}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right font-medium tabular-nums">{fmt(p.total_atendimentos)}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right text-muted-foreground tabular-nums">{fmt(p.total_adiantado)}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right text-positive tabular-nums">{fmt(p.total_pago)}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right font-bold text-amber-600 tabular-nums">{fmt(p.saldo_pagar)}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <Badge tone={st.tone}>{st.label}</Badge>
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          {!isPago ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text" inputMode="decimal"
                                placeholder={`Máx. ${fmt(p.saldo_pagar)}`}
                                value={valorInput[p.id] || ''}
                                onChange={e => setValorInput(prev => ({ ...prev, [p.id]: e.target.value }))}
                                // AJUSTE UI+UX (2026-08-29): padrão único gray-100/gray-300/
                                // gray-500 (mesmos tokens em RecebimentosPage.jsx), caixa
                                // compacta (120-150px, 32px de altura), texto centralizado —
                                // referência visual pedida pelo usuário para unificar os dois
                                // campos de valor.
                                className="min-w-[120px] max-w-[150px] h-8 rounded border border-gray-300 bg-gray-100 px-2.5 text-xs text-gray-500 text-center"
                              />
                              <Button variant="primary" size="compact" disabled={pagandoId === p.id} onClick={() => handlePagar(p.id)}>
                                {pagandoId === p.id ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Pagar'}
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-positive flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" /> Quitado
                            </span>
                          )}
                        </BaseTable.Cell>
                      </BaseTable.Row>
                    );
                  })
                )}
              </BaseTable.Body>
            </BaseTable>
          </div>
        </div>
      </PageLayout>
    </>
  );
};

export default PagamentosPage;
