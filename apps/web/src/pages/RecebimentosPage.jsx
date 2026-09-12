
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { Button, Select, Badge, Field, Input } from '@/design-system';
import { ActionBar, SecondaryActionButton } from '@/components/ui/action-bar';
import { Loader2, DollarSign, CheckCircle2, Clock, AlertCircle, FilterX, Inbox } from 'lucide-react';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
import { SortIcon } from '@/components/ui/sort-icon';
import { TablePagination } from '@/components/ui/TablePagination';
// DS-016, Wave 1 (2026-07-31): migração para a Família Table — a marcação
// nativa (<table>/<tr>/<td>) vira BaseTable, o loop manual de Skeleton vira
// TableLoading, o <Empty> avulso vira TableEmptyState (mesmo Empty do DS por
// baixo). Sem nenhuma mudança de regra de negócio — mesmo useDataTableController,
// mesma ordenação, mesma paginação, mesmos filtros.
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { toast } from 'sonner';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { useRecebimentos } from '@/hooks/useRecebimentos';
import { useDataTableController } from '@/hooks/useDataTableController';
import { formatCurrency } from '@/lib/formatters';
import PageLayout from '@/components/PageLayout';
import { TableToolbar } from '@/components/ui/TableToolbar';
// FASE 5B — Realtime Financeiro (Night Shift, 27/08/2026): primeira conexão
// real do domínio Financeiro sobre a Realtime Foundation (Fase 4), seguindo
// exatamente o mesmo padrão comprovado em CoberturaView.jsx (Fase 5 —
// Escalas): useRealtimeSubscription + sequenceGuard (POC4, contra resposta
// obsoleta) + debounce (coalescer rajada — ex.: fechamento de Competência
// gera N recebimentos de uma vez). Zero infraestrutura nova.
import { useRealtimeSubscription } from '@/hooks/useRealtimeSubscription';
import { createSequenceGuard } from '@/lib/realtimeFoundation/sequenceGuard';
import { logInfo, logAviso } from '@/lib/realtimeFoundation/logger';

const fmt = formatCurrency; // P4 alias → @/lib/formatters

// FASE 5B: mesmo valor usado em CoberturaView.jsx (Fase 5) — sem medição
// própria de rajada financeira ainda; ponto de atenção registrado em
// CHECKPOINT-05R_AMBIENTE_FINANCEIRO_PREP_2026-08-27.md §3.7.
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
  recebido: { label: 'Recebido', tone: 'positive' },
};

const RecebimentosPage = () => {
  const monthOptions = useMemo(() => generateMonths(), []);
  const [monthFilter, setMonthFilter] = useState(monthOptions[0].value);
  const [pacienteFilter, setPacienteFilter] = useState('todos');
  // Sprint padronização visual: Status e Cobrança adicionados como filtros
  // (dados já presentes em cada recebimento — status/descricao/tipo_cobranca).
  // Filtrados em memória (a lista do mês já vem inteira do backend, até 500
  // registros) — não altera fetchRecebimentos/service, só a exibição.
  const [statusFilter, setStatusFilter] = useState('todos');
  const [cobrancaFilter, setCobrancaFilter] = useState('');
  const [pacientes, setPacientes] = useState([]);
  const [recebimentos, setRecebimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recebendoId, setRecebendoId] = useState(null);
  const [valorInput, setValorInput] = useState({});

  // TASK-AUD-006: consolidarMes (geração legada) eliminado — Recebimentos só
  // são gerados pelo pipeline oficial de Competência (CompetenciaGeracaoFinanceiraService).
  const { fetchRecebimentos, registrarRecebimento } = useRecebimentos();

  // FASE 5B: gerações monotônicas para descartar respostas obsoletas —
  // mesmo padrão de CoberturaView.jsx (Fase 5), reaproveitando o
  // sequenceGuard já existente da Realtime Foundation (Fase 4). Necessário
  // aqui porque agora `load()` pode ser disparado por 3 origens concorrentes:
  // troca de filtro (mês/paciente), evento Realtime (debounced) e uma futura
  // chamada manual — sem o guard, a resposta mais lenta poderia sobrescrever
  // o estado mais recente.
  const guardRef = useRef(createSequenceGuard());

  useEffect(() => {
    // A0.3: via service
    pacientesSvc.listar({ sort: 'nome', fields: 'id,nome' })
      .then(setPacientes).catch(console.error);
  }, []);

  const load = async () => {
    const geracao = guardRef.current.next();
    setLoading(true);
    try {
      const res = await fetchRecebimentos(monthFilter, pacienteFilter);
      if (!guardRef.current.isCurrent(geracao)) return; // resposta obsoleta — descartada
      setRecebimentos(res);
    } catch (e) {
      if (!guardRef.current.isCurrent(geracao)) return;
      toast.error('Erro ao carregar recebimentos.');
    } finally {
      if (guardRef.current.isCurrent(geracao)) setLoading(false);
    }
  };

  useEffect(() => { load(); }, [monthFilter, pacienteFilter]);

  // FASE 5B — INTEGRAÇÃO REALTIME FINANCEIRO (Night Shift, 27/08/2026).
  // Primeiro circuito vertical real do domínio Financeiro:
  //   mutação real em `recebimentos_clientes` (useRecebimentos.registrarRecebimento)
  //   → evento `RecebimentoEfetuado` (Event Contract, Fase 2, sem alteração)
  //   → Realtime Foundation (Fase 4, sem alteração) → refetch (debounced)
  //   → PocketBase (fonte de verdade) → UI.
  // O payload do evento Realtime NUNCA é lido como estado — só dispara o
  // refetch real via `fetchRecebimentos` (mesmo service já usado por `load`).
  // PocketBase permanece fonte de verdade, exatamente como em CoberturaView.
  const refetchTimeoutRef = useRef(null);
  useRealtimeSubscription('recebimentos_clientes', '*', () => {
    logInfo('Evento Realtime recebido em recebimentos_clientes — refetch de recebimentos agendado', {
      consumidor: 'RecebimentosPage',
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

  // Filtros de Status/Cobrança continuam em memória, exatamente como antes
  // (a lista do mês já vem inteira do backend) — `filtrados` alimenta tanto
  // os indicadores (que precisam do total do mês, não só da página atual)
  // quanto o controller de tabela abaixo.
  const filtrados = useMemo(() => {
    return recebimentos.filter(r => {
      if (statusFilter !== 'todos' && r.status !== statusFilter) return false;
      if (cobrancaFilter) {
        const texto = (r.descricao || r.tipo_cobranca || '').toLowerCase();
        if (!texto.includes(cobrancaFilter.toLowerCase())) return false;
      }
      return true;
    });
  }, [recebimentos, statusFilter, cobrancaFilter]);

  // Padrão Oficial de Tabelas (2026-07-12): não existia paginação nesta
  // tela (todos os recebimentos do mês apareciam numa tabela só) — modo
  // `client` sobre `filtrados` adiciona ordenação + paginação real,
  // preservando os filtros de Status/Cobrança já aplicados acima.
  const {
    data: sorted, page, setPage, perPage, setPerPage, totalPages,
    sortField, sortDir, handleSort,
  } = useDataTableController({
    module: 'recebimentos',
    mode: 'client',
    sourceData: filtrados,
    sourceLoading: loading,
    getSortValue: (item, field) => {
      switch (field) {
        case 'paciente': return item.expand?.paciente_id?.nome || '';
        case 'cobr': return item.descricao || item.tipo_cobranca || '';
        case 'plant': return item.total_plantoes || 0;
        case 'total': return item.valor_receber || 0;
        case 'receb': return item.total_recebido || 0;
        case 'saldo': return item.saldo_receber || 0;
        case 'status': return item.status || '';
        default: return '';
      }
    },
    onRefetch: load,
  });

  // Status/Cobrança são filtros client-side externos ao controller — ao
  // mudar, volta para a página 1 (mesmo padrão de PacientesTable/PAD).
  useEffect(() => {
    setPage(1);
  }, [statusFilter, cobrancaFilter, setPage]);

  const handleRegistrar = async (id) => {
    // AJUSTE PAGAMENTOS/RECEBIMENTOS (2026-08-29): "campo vazio" != "valor
    // zero". Campo intocado (string vazia) => usa o saldo vigente (resolvido
    // dentro do hook, a partir da leitura fresca do registro, nunca de um
    // valor potencialmente desatualizado). Campo editado (qualquer string
    // não vazia, inclusive "0") => usa exatamente o que o usuário informou,
    // sujeito às mesmas validações de sempre. Mesma regra de Pagamentos
    // (usePagamentos.registrarPagamentoAvulso).
    const raw = (valorInput[id] ?? '').toString().trim();
    const naoEditado = raw === '';
    let val = null;
    if (!naoEditado) {
      val = parseFloat(raw.replace(',', '.'));
      if (!Number.isFinite(val) || val <= 0) { toast.error('Informe um valor válido.'); return; }
    }
    setRecebendoId(id);
    try {
      await registrarRecebimento(id, val);
      toast.success('Recebimento registrado!');
      setValorInput(p => ({ ...p, [id]: '' }));
      load();
    } catch (e) { toast.error(e.message || 'Erro ao registrar.'); }
    finally { setRecebendoId(null); }
  };

  // 2026-07-30 (a pedido do usuário — "filtros do menu Financeiro fora do
  // padrão"): extraído do onClick inline do antigo botão "Limpar Filtros"
  // (que ficava solto dentro da grade de filtros) para virar o handler da
  // ActionBar, mesmo padrão já aplicado hoje em Pacientes/Profissionais/PAD/
  // Escalas/Eventos Assistenciais (menu Assistência).
  const limparFiltros = () => {
    setMonthFilter(monthOptions[0].value);
    setPacienteFilter('todos');
    setStatusFilter('todos');
    setCobrancaFilter('');
  };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  const temFiltrosAtivos = monthFilter !== monthOptions[0].value || pacienteFilter !== 'todos' ||
    statusFilter !== 'todos' || !!cobrancaFilter;

  const totalReceber  = filtrados.reduce((s, r) => s + (r.saldo_receber || 0), 0);
  const totalRecebido = filtrados.reduce((s, r) => s + (r.total_recebido || 0), 0);
  const pendentes     = filtrados.filter(r => r.status !== 'recebido').length;

  const thClass = "px-4 py-2.5 cursor-pointer select-none whitespace-nowrap hover:text-foreground transition-colors";

  // Sprint padronização visual: expandido de 2 para 4 filtros reais (Status,
  // Paciente, Mês, Cobrança). Não chegou aos 5 do padrão Contratos por
  // exceção documentada: o único outro campo real candidato seria
  // "Competência" (recebimentos_clientes.competencia_id), mas esse campo foi
  // criado só para uso futuro (migration 027 — "nenhum código lê ou grava
  // este campo ainda"), então filtrar por ele hoje não teria efeito nenhum
  // nos dados. Preferimos não fingir um filtro funcional.
  const filtrosNode = (
    <TableToolbar columns={5}>
      <Field label="Status">
        <Select value={statusFilter} onChange={setStatusFilter}>
            <Select.Option value="todos">Todos</Select.Option>
            <Select.Option value="pendente">Pendente</Select.Option>
            <Select.Option value="parcial">Parcial</Select.Option>
            <Select.Option value="recebido">Recebido</Select.Option>
        </Select>
      </Field>
      <Field label="Paciente">
        <Select value={pacienteFilter} onChange={setPacienteFilter} placeholder="Todos os pacientes">
            <Select.Option value="todos">Todos os pacientes</Select.Option>
            {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
        </Select>
      </Field>
      <Field label="Mês">
        <Select value={monthFilter} onChange={setMonthFilter}>
            {monthOptions.map(m => <Select.Option key={m.value} value={m.value}>{m.label}</Select.Option>)}
        </Select>
      </Field>
      <Field label="Cobrança">
        <Input value={cobrancaFilter} onChange={e => setCobrancaFilter(e.target.value)} placeholder="Buscar cobrança..." />
      </Field>
    </TableToolbar>
  );

  // CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — mesmo raciocínio
  // de PagamentosPage.jsx: cada card usa a leitura mais específica do PRÓPRIO
  // conteúdo (pendência/sucesso/genérico), não uma cor fixa de página — "A
  // Receber" É uma pendência (âmbar), "Já Recebido" É uma conclusão (verde),
  // não "um card de recebimento" genérico (que tornaria os 4 cards
  // idênticos em cor, sem sinal nenhum). "Total Faturado" é o total-base,
  // não status — padrão institucional genérico.
  const tomPendentes = pendentes > 0 ? 'critical' : 'positive';
  const indicadoresNode = (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {[
        { label: 'A Receber',     value: fmt(totalReceber),              icon: Clock,        tom: 'attention' },
        { label: 'Já Recebido',   value: fmt(totalRecebido),             icon: CheckCircle2, tom: 'positive' },
        { label: 'Total Faturado',value: fmt(totalReceber + totalRecebido), icon: DollarSign, tom: CARD_TOM_GENERICO },
        { label: 'Pendentes',     value: pendentes,                      icon: AlertCircle,  tom: tomPendentes },
      ].map(k => (
        <div key={k.label} className={`rounded-ds-card border border-ds-card-border bg-ds-card-bg p-3.5 flex items-center gap-2.5 transition-colors motion-reduce:transition-none hover:border-ds-card-interactive-border-hover ${CARD_ACENTO} ${CARD_ACENTO_TONS[k.tom]}`}>
          <div className={`p-2 rounded-lg ${CARD_TINT_TONS[k.tom].bg}`}><k.icon className={`h-4 w-4 ${CARD_TINT_TONS[k.tom].fg}`} /></div>
          {/* REVERSÃO (2026-08-17): a família monoespaçada (BRAND-003 Fase 3)
              foi revertida — padrão numérico agora é o de Leads
              (`IndicatorCard`, font-bold simples). `tabular-nums` mantido
              (alinhamento de dígitos). O número nunca herda `k.tom` — token
              principal sempre, mesmo em zero/pendente. */}
          <div><p className="text-[11px] text-muted-foreground">{k.label}</p><p className="text-2xl font-bold leading-tight tabular-nums text-ds-kpi-value">{k.value}</p></div>
        </div>
      ))}
    </div>
  );

  const footerNode = (
    <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
      <strong className="text-foreground">Como funciona:</strong> os recebimentos exibidos aqui são gerados exclusivamente pelo fechamento oficial da Competência (Financeiro → Competências → Gerar Financeiro). Para registrar um recebimento parcial ou total contra um recebimento já gerado, informe o valor e clique em <strong>"Receber"</strong>.
    </div>
  );

  return (
    <>
      <Helmet><title>Recebimentos</title></Helmet>
      <PageLayout
        title="Recebimentos de Clientes"
        subtitle="Registro de recebimentos gerados pela Competência."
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
                  <BaseTable.Head className="px-4 py-2.5 text-left w-10">#</BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-left`} onClick={() => handleSort('paciente')}>
                    Paciente <SortIcon field="paciente" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-left`} onClick={() => handleSort('cobr')}>
                    Cobrança <SortIcon field="cobr" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-right`} onClick={() => handleSort('plant')}>
                    Plantões <SortIcon field="plant" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-right`} onClick={() => handleSort('total')}>
                    Valor Total <SortIcon field="total" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-right`} onClick={() => handleSort('receb')}>
                    Recebido <SortIcon field="receb" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-right`} onClick={() => handleSort('saldo')}>
                    Saldo <SortIcon field="saldo" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className={`${thClass} text-left`} onClick={() => handleSort('status')}>
                    Status <SortIcon field="status" sortField={sortField} sortDir={sortDir} />
                  </BaseTable.Head>
                  <BaseTable.Head className="px-4 py-2.5 text-left min-w-[200px]">Registrar Recebimento</BaseTable.Head>
                </BaseTable.Row>
              </BaseTable.Header>
              <BaseTable.Body>
                {loading && sorted.length === 0 ? (
                  // CORREÇÃO — página "pula"/se move ao clicar em Receber (2026-08-29):
                  // mesma causa raiz de PagamentosPage.jsx — `load()` roda de novo após
                  // todo recebimento avulso e no refetch Realtime, e cada chamada fazia
                  // `setLoading(true)`, trocando a tabela inteira pelo skeleton mesmo já
                  // havendo linhas na tela. Skeleton só quando ainda não há nenhuma linha
                  // carregada; nos refetches seguintes as linhas antigas continuam
                  // visíveis até as novas chegarem, sem flash/pulo de layout.
                  <TableLoading rows={4} columns={9} cellClassName="h-4 w-full" />
                ) : sorted.length === 0 ? (
                  <TableEmptyState
                    colSpan={9}
                    className="border-none"
                    icon={<Inbox />}
                    title="Nenhum recebimento encontrado"
                    description="Recebimentos são gerados pelo fechamento da Competência (Financeiro → Competências)."
                  />
                ) : (
                  sorted.map((r, idx) => {
                    const st = STATUS_CONFIG[r.status] || STATUS_CONFIG.pendente;
                    const isRecebido = r.status === 'recebido';
                    return (
                      <BaseTable.Row key={r.id} className="border-t hover:bg-muted/40 transition-colors">
                        <BaseTable.Cell className="px-4 py-3 text-xs text-muted-foreground">{(page - 1) * perPage + idx + 1}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 font-medium">{r.expand?.paciente_id?.nome || '-'}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-muted-foreground text-xs">{r.descricao || r.tipo_cobranca || '-'}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right">{r.total_plantoes || '-'}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right font-medium tabular-nums">{fmt(r.valor_receber)}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right text-positive tabular-nums">{fmt(r.total_recebido)}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right font-bold text-amber-600 tabular-nums">{fmt(r.saldo_receber)}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <Badge tone={st.tone}>{st.label}</Badge>
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          {!isRecebido ? (
                            <div className="flex items-center gap-2">
                              {/* AJUSTE UI+UX (2026-08-29): trocado de <Input> (design-system)
                                  para <input> nativo, igual ao de PagamentosPage.jsx — o
                                  <Input> do DS não tem opção de alinhamento centralizado
                                  (Field.classes.js ALINHAMENTO só define left/right) e a
                                  missão pede exatamente o mesmo componente/estilo visual nas
                                  duas telas, não um design equivalente. Nenhuma mudança no
                                  componente Input do design-system. */}
                              <input
                                type="text" inputMode="decimal"
                                placeholder={`Máx. ${fmt(r.saldo_receber)}`}
                                value={valorInput[r.id] || ''}
                                onChange={e => setValorInput(p => ({ ...p, [r.id]: e.target.value }))}
                                className="min-w-[120px] max-w-[150px] h-8 rounded border border-gray-300 bg-gray-100 px-2.5 text-xs text-gray-500 text-center"
                              />
                              <Button variant="primary" size="compact" disabled={recebendoId === r.id} onClick={() => handleRegistrar(r.id)}>
                                {recebendoId === r.id ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Receber'}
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

        <TablePagination page={page} totalPages={totalPages} setPage={setPage} loading={loading} perPage={perPage} setPerPage={setPerPage} />
      </PageLayout>
    </>
  );
};

export default RecebimentosPage;
