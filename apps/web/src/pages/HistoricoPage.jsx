
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
// BUSCA GLOBAL — FASE FINAL (2026-08-03): sincroniza a aba ativa com ?aba= na URL,
// para que o resultado da Busca Global (routeTree.js → /historico subRotas) abra
// exatamente na aba esperada (padrão já usado em ConfiguracoesPage.jsx).
import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { Badge, Select, Skeleton, CurrencyInput } from '@/design-system';
import { Card } from '@/design-system/primitives/Card';
import {
  CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO,
} from '@/design-system/primitives/Card/Card.classes.js';
import PageLayout from '@/components/PageLayout';
import {
  Users, UserCheck, UserX, Clock, TrendingDown, ArrowRight, CalendarDays, History
} from 'lucide-react';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { contratos as contratosSvc } from '@/services/contratosService'; // A0.3: DAL — Fase C, Grupo 2 (leitura da Fonte Oficial)
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import * as atendSvc from '@/services/atendimentosService'; // A0.3: DAL
import { format, differenceInDays, differenceInMonths, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency } from '@/lib/formatters';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, LineChart, Line, Legend
} from 'recharts';
import {
  CHART_COLORS, TOOLTIP_CONTENT_STYLE, TOOLTIP_WRAPPER_STYLE,
  BAR_CURSOR, LINE_CURSOR, AXIS_PROPS, GRID_PROPS, LEGEND_PROPS,
  BAR_ANIMATION, LINE_ANIMATION,
} from '@/lib/chartTheme';


const ChartTip = ({ active, payload, label, fmt }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={TOOLTIP_CONTENT_STYLE}>
      <p style={{ fontWeight:600, color:'#0F172A', marginBottom:4, fontSize:'12px' }}>{label}</p>
      {payload.map((e, i) => (
        <div key={i} style={{ display:'flex', alignItems:'center', gap:6, color:'#64748B', fontSize:'12px' }}>
          <span style={{ width:8, height:8, borderRadius:'50%', background:e.color, display:'inline-block' }} />
          <span>{e.name}:</span>
          <span className="tabular-nums" style={{ fontWeight:600, color:'#0F172A' }}>{fmt ? fmt(e.value) : e.value}</span>
        </div>
      ))}
    </div>
  );
};
// P4: formatCurrency → @/lib/formatters (formatCurrency)

const duracao = (inicio, fim) => {
  if (!inicio) return '-';
  const start = new Date(inicio);
  const end = fim ? new Date(fim) : new Date();
  const meses = differenceInMonths(end, start);
  const dias = differenceInDays(end, start);
  if (meses >= 1) return `${meses} mês${meses > 1 ? 'es' : ''}`;
  return `${dias} dia${dias !== 1 ? 's' : ''}`;
};

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual: emerald
// p/ ativo, muted p/ inativo). Wrapper local `StatusBadge` mantido — não é o
// StatusBadge do DS, que não é importado neste arquivo.
const StatusBadge = ({ status }) => {
  const cfg = {
    ativo:   { label: 'Ativo',   tone: 'positive' },
    inativo: { label: 'Inativo', tone: 'neutral' },
  };
  const c = cfg[status] || cfg.inativo;
  return <Badge tone={c.tone}>{c.label}</Badge>;
};

// ─── Aba Pacientes ────────────────────────────────────────────────────────────
const PacientesHistorico = () => {
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('todos');
  // Fase C (Grupo 2, Fonte Oficial Única, 2026-07-14): pacienteId -> vigencia_inicio
  // do contrato mais recente. Substitui a leitura direta de `p.data_inicio_contrato`
  // (congelado em `pacientes`) sem mudar o comportamento: mesma prioridade
  // (data_entrada primeiro), só troca de onde vem o fallback.
  const [vigenciaPorPaciente, setVigenciaPorPaciente] = useState(new Map());

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        let filter = '';
        if (statusFilter !== 'todos') filter = `status = "${statusFilter}"`;
        // PERF-047. A0.3: via service
        const resPage = await pacientesSvc.listar({ filter, sort: '-created' });
        setPacientes(resPage);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, [statusFilter]);

  // Busca em lote (1 consulta, mesmo padrão de `consultarContratosAtivosEmLote`
  // em comercialEngine/leitura.js) — só para os pacientes que não têm
  // `data_entrada` preenchida, já que esses são os únicos que precisavam do
  // fallback `data_inicio_contrato` antes desta migração.
  useEffect(() => {
    let cancelado = false;
    const carregarVigencias = async () => {
      const ids = pacientes.filter((p) => !p.data_entrada).map((p) => p.id);
      if (ids.length === 0) { setVigenciaPorPaciente(new Map()); return; }
      try {
        const filtroIds = ids.map((id) => `paciente_id = "${id}"`).join(' || ');
        const contratosDoLote = await contratosSvc.listar({ filter: `(${filtroIds})`, sort: '-created' });
        if (cancelado) return;
        const mapa = new Map();
        contratosDoLote.forEach((c) => { if (!mapa.has(c.paciente_id)) mapa.set(c.paciente_id, c.vigencia_inicio); });
        setVigenciaPorPaciente(mapa);
      } catch (e) {
        console.error('[HistoricoPage] Falha ao buscar vigência de contratos (Fase C, Grupo 2):', e);
        if (!cancelado) setVigenciaPorPaciente(new Map());
      }
    };
    if (pacientes.length > 0) carregarVigencias();
    return () => { cancelado = true; };
  }, [pacientes]);

  const inicioDoPaciente = (p) => p.data_entrada || vigenciaPorPaciente.get(p.id) || null;

  const ativos   = pacientes.filter(p => p.status === 'ativo').length;
  const inativos = pacientes.filter(p => p.status === 'inativo').length;

  const duracoes = pacientes
    .filter(p => inicioDoPaciente(p))
    .map(p => {
      const inicio = inicioDoPaciente(p);
      const fim    = p.data_saida   || (p.status === 'inativo' ? p.updated : null);
      return differenceInDays(fim ? new Date(fim) : new Date(), new Date(inicio));
    });

  const mediaDias = duracoes.length > 0
    ? Math.round(duracoes.reduce((a, b) => a + b, 0) / duracoes.length)
    : 0;

  // Entradas/saídas por mês (últimos 6 meses)
  const meses = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - i));
    return { key: format(d, 'yyyy-MM'), label: format(d, 'MMM/yy', { locale: ptBR }) };
  });

  const chartData = meses.map(m => ({
    month: m.label,
    entradas: pacientes.filter(p => (inicioDoPaciente(p) || p.created)?.substring(0, 7) === m.key).length,
    saidas:   pacientes.filter(p => p.data_saida?.substring(0, 7) === m.key).length,
  }));

  return (
    <div className="space-y-6">
      {/* KPIs */}
      {/* CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — os 4 cards não
          tinham filete e o ícone usava cor solta (`text-muted-foreground`),
          nunca a mesma do filete; o valor mudava de cor por `color` (violava
          "o número é sempre preto"). Alinhado ao padrão `CARD_ACENTO_TONS`/
          `CARD_TINT_TONS`: filete + ícone no mesmo tom, valor sempre
          `text-ds-card-title`. */}
      {/* CLIQUE-PARA-FILTRAR (2026-08-23): "Ativos"/"Inativos" mapeiam 1:1
          pro mesmo `statusFilter` que já alimenta o Select abaixo e a busca
          de `pacientes` — mesmo mecanismo de PacientesPage/PendenciasPage/
          AlertaSummaryCards/Leads/Propostas/Contratos. "Total"/"Tempo Médio"
          continuam informativos (sem `filtro`, não mapeiam pra um status
          único). */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Pacientes Ativos',   value: ativos,            icon: UserCheck, tom: 'positive',       filtro: 'ativo' },
          { label: 'Pacientes Inativos', value: inativos,          icon: UserX,     tom: CARD_TOM_GENERICO, filtro: 'inativo' },
          { label: 'Total',              value: pacientes.length,  icon: Users,     tom: CARD_TOM_GENERICO },
          { label: 'Tempo Médio (dias)', value: mediaDias,         icon: Clock,     tom: CARD_TOM_GENERICO },
        ].map(item => {
          const clicavel = item.filtro !== undefined;
          const ativo = clicavel && statusFilter === item.filtro;
          return (
            <Card
              key={item.label}
              className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[item.tom]} ${clicavel ? 'cursor-pointer transition-all hover:-translate-y-0.5' : ''} ${ativo ? 'ring-2 ring-ds-card-interactive-ring' : ''}`}
              onClick={clicavel ? () => setStatusFilter(ativo ? 'todos' : item.filtro) : undefined}
            >
              <Card.Body className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${CARD_TINT_TONS[item.tom].bg}`}>
                  <item.icon className={`h-5 w-5 ${CARD_TINT_TONS[item.tom].fg}`} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="text-xl font-bold text-ds-card-title">{item.value}</p>
                </div>
              </Card.Body>
            </Card>
          );
        })}
      </div>

      {/* Gráfico entradas/saídas */}
      <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
        <Card.Header title="Entradas e Saídas por Mês" />
        <Card.Body>
          <div className="h-[200px]">
            {loading ? <Skeleton delay={0} className="h-full w-full" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <RechartsTooltip content={<ChartTip />} cursor={BAR_CURSOR} wrapperStyle={TOOLTIP_WRAPPER_STYLE} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="entradas" name="Entradas" fill={CHART_COLORS.receita} radius={[3,3,0,0]} maxBarSize={30} {...BAR_ANIMATION} />
                  <Bar dataKey="saidas"   name="Saídas"   fill={CHART_COLORS.custo} radius={[3,3,0,0]} maxBarSize={30} {...BAR_ANIMATION} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card.Body>
      </Card>

      {/* Filtro + tabela */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">Linha do Tempo</p>
        <div className="w-36">
          <Select value={statusFilter} onChange={setStatusFilter}>
              <Select.Option value="todos">Todos</Select.Option>
              <Select.Option value="ativo">Ativos</Select.Option>
              <Select.Option value="inativo">Inativos</Select.Option>
          </Select>
        </div>
      </div>

      {/* Wave 4 (DS-019) — BaseTable substitui a <table> nativa; wrappers
          manuais removidos (a tabela é o único conteúdo da caixa). Loading
          (grade homogênea 5x6, mesmo skeleton em todas as células) migrado
          para TableLoading. */}
      <BaseTable className="text-sm">
        <BaseTable.Header className="bg-muted/50 text-xs text-muted-foreground">
          <BaseTable.Row className="hover:bg-muted/50">
            <BaseTable.Head className="text-left px-4 py-3">Paciente</BaseTable.Head>
            <BaseTable.Head className="text-left px-4 py-3">Entrada</BaseTable.Head>
            <BaseTable.Head className="text-left px-4 py-3">Saída</BaseTable.Head>
            <BaseTable.Head className="text-left px-4 py-3">Duração</BaseTable.Head>
            <BaseTable.Head className="text-left px-4 py-3">Status</BaseTable.Head>
            <BaseTable.Head className="text-right px-4 py-3">Valor/dia</BaseTable.Head>
          </BaseTable.Row>
        </BaseTable.Header>
        <BaseTable.Body>
          {loading ? (
            <TableLoading rows={5} columns={6} cellClassName="h-4 w-full" />
          ) : pacientes.length === 0 ? (
            <TableEmptyState colSpan={6} title="Nenhum paciente encontrado." />
          ) : (
            pacientes.map(p => {
              const inicio = inicioDoPaciente(p);
              const fim    = p.data_saida;
              return (
                <BaseTable.Row key={p.id} className="hover:bg-muted/40 transition-colors">
                  <BaseTable.Cell className="px-4 py-3 font-medium">{p.nome}</BaseTable.Cell>
                  <BaseTable.Cell className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                    {inicio ? format(new Date(inicio), 'dd/MM/yyyy') : '-'}
                  </BaseTable.Cell>
                  <BaseTable.Cell className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                    {fim ? format(new Date(fim), 'dd/MM/yyyy') : (
                      <span className="text-positive text-xs font-medium">Em andamento</span>
                    )}
                  </BaseTable.Cell>
                  <BaseTable.Cell className="px-4 py-3 whitespace-nowrap">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      {duracao(inicio, fim)}
                    </span>
                  </BaseTable.Cell>
                  <BaseTable.Cell className="px-4 py-3"><StatusBadge status={p.status} /></BaseTable.Cell>
                  <BaseTable.Cell className="px-4 py-3 text-right font-medium tabular-nums">{formatCurrency(p.valor_diario)}</BaseTable.Cell>
                </BaseTable.Row>
              );
            })
          )}
        </BaseTable.Body>
      </BaseTable>
    </div>
  );
};

// ─── Aba Cuidadoras ───────────────────────────────────────────────────────────
const ProfissionaisHistorico = () => {
  const [cuidadoras, setCuidadoras] = useState([]);
  const [atendimentos, setAtendimentos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        // Busca cuidadoras e atendimentos dos últimos 30 dias em paralelo
        const hoje = new Date();
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - 30);
        const cutoffStr = cutoffDate.toISOString().substring(0, 10);
        const hojeStr   = hoje.toISOString().substring(0, 10);

        // PERF-048. A0.3: via services
        const [cuidadoras, aRecentes, aTodos] = await Promise.all([
          cuidadorasSvc.listar({ sort: 'nome' }),
          atendSvc.listar(5000, {
            filter: `data >= "${cutoffStr} 00:00:00" && data <= "${hojeStr} 23:59:59"`,
            fields: 'cuidadora_diurno_id,cuidadora_noturno_id,data',
          }),
          atendSvc.listar(30000, {
            fields: 'cuidadora_diurno_id,cuidadora_noturno_id,data',
          }),
        ]);
        setCuidadoras(cuidadoras);
        setAtendimentos({ recentes: aRecentes, todos: aTodos });
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const ativas   = cuidadoras.filter(c => c.status === 'ativo').length;
  const inativas = cuidadoras.filter(c => c.status === 'inativo').length;

  /**
   * Conta plantões únicos por cuidadora usando Set de (data + turno).
   * Uma cuidadora pode aparecer em vários registros do mesmo dia (um por paciente),
   * mas fisicamente só realiza 1 turno diurno e 1 noturno por dia.
   * Usar Set garante contagem correta mesmo com dados inconsistentes.
   */
  const contarPlantoesUnicos = (lista, cuidadoraId) => {
    const diasDiurno  = new Set();
    const diasNoturno = new Set();
    lista.forEach(a => {
      const dia = (a.data || '').substring(0, 10);
      if (!dia) return;
      if (a.cuidadora_diurno_id  === cuidadoraId) diasDiurno.add(dia);
      if (a.cuidadora_noturno_id === cuidadoraId) diasNoturno.add(dia);
    });
    // Diurno e noturno são turnos distintos: somamos os dois Sets
    return diasDiurno.size + diasNoturno.size;
  };

  const todos    = atendimentos?.todos    || [];
  const recentes = atendimentos?.recentes || [];

  const plantoesPorCuidadora = cuidadoras.map(c => {
    const total     = contarPlantoesUnicos(todos,    c.id);
    const ultimos30 = contarPlantoesUnicos(recentes, c.id);
    return { ...c, total, ultimos30 };
  }).sort((a, b) => b.total - a.total);

  // Turnover: % cuidadoras inativas / total
  const turnover = cuidadoras.length > 0 ? ((inativas / cuidadoras.length) * 100).toFixed(1) : 0;

  // Top 5 mais ativas para gráfico
  const top5 = plantoesPorCuidadora.slice(0, 5).map(c => ({ nome: c.nome.split(' ')[0], plantoes: c.total }));

  return (
    <div className="space-y-6">
      {/* KPIs */}
      {/* CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — mesmo padrão
          da aba Pacientes acima: filete + ícone no mesmo tom
          (`CARD_ACENTO_TONS`/`CARD_TINT_TONS`), valor sempre
          `text-ds-card-title` (a severidade da Taxa de Rotatividade continua
          visível — agora no TOM do filete/ícone, nunca mais na cor do
          número). */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Profissionais Ativos',   value: ativas,             icon: UserCheck,    tom: 'positive' },
          { label: 'Profissionais Inativos', value: inativas,           icon: UserX,         tom: CARD_TOM_GENERICO },
          { label: 'Total',                  value: cuidadoras.length,  icon: Users,         tom: CARD_TOM_GENERICO },
          { label: 'Taxa Rotatividade',      value: `${turnover}%`,     icon: TrendingDown,  tom: parseFloat(turnover) > 30 ? 'critical' : CARD_TOM_GENERICO },
        ].map(item => (
          <Card key={item.label} className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[item.tom]}`}>
            <Card.Body className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${CARD_TINT_TONS[item.tom].bg}`}>
                <item.icon className={`h-5 w-5 ${CARD_TINT_TONS[item.tom].fg}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-xl font-bold text-ds-card-title">{item.value}</p>
              </div>
            </Card.Body>
          </Card>
        ))}
      </div>

      {/* Gráfico top 5 */}
      <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
        <Card.Header title="Top 5 Profissionais por Plantões (total)" />
        <Card.Body>
          <div className="h-[200px]">
            {loading ? <Skeleton delay={0} className="h-full w-full" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={top5} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={CHART_COLORS.grid} />
                  <XAxis type="text" inputMode="decimal" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis dataKey="nome" type="category" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={70} />
                  <RechartsTooltip content={<ChartTip />} cursor={BAR_CURSOR} wrapperStyle={TOOLTIP_WRAPPER_STYLE} />
                  <Bar dataKey="plantoes" name="Plantões" fill={CHART_COLORS.primary} radius={[0,3,3,0]} maxBarSize={22} {...BAR_ANIMATION} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card.Body>
      </Card>

      {/* Tabela */}
      {/* Wave 4 (DS-019) — mesmo padrão da tabela de Pacientes acima. Esta
          tabela nunca teve linha de "vazio" (sempre existe ao menos a lista
          de cuidadoras cadastradas) — preservado, TableEmptyState não
          adicionado aqui para não introduzir um caso novo fora do escopo
          mecânico desta wave. */}
      <BaseTable className="text-sm">
        <BaseTable.Header className="bg-muted/50 text-xs text-muted-foreground">
          <BaseTable.Row className="hover:bg-muted/50">
            <BaseTable.Head className="text-left px-4 py-3">Profissional</BaseTable.Head>
            <BaseTable.Head className="text-left px-4 py-3">Contrato</BaseTable.Head>
            <BaseTable.Head className="text-left px-4 py-3">Status</BaseTable.Head>
            <BaseTable.Head className="text-right px-4 py-3">Total Plantões</BaseTable.Head>
            <BaseTable.Head className="text-right px-4 py-3">Últimos 30 dias</BaseTable.Head>
            <BaseTable.Head className="text-right px-4 py-3">Valor/dia</BaseTable.Head>
          </BaseTable.Row>
        </BaseTable.Header>
        <BaseTable.Body>
          {loading ? (
            <TableLoading rows={5} columns={6} cellClassName="h-4 w-full" />
          ) : (
            plantoesPorCuidadora.map(c => (
              <BaseTable.Row key={c.id} className="hover:bg-muted/40 transition-colors">
                <BaseTable.Cell className="px-4 py-3 font-medium">{c.nome}</BaseTable.Cell>
                <BaseTable.Cell className="px-4 py-3 text-muted-foreground">{c.tipo_contrato || '-'}</BaseTable.Cell>
                <BaseTable.Cell className="px-4 py-3"><StatusBadge status={c.status} /></BaseTable.Cell>
                <BaseTable.Cell className="px-4 py-3 text-right font-medium">{c.total}</BaseTable.Cell>
                <BaseTable.Cell className="px-4 py-3 text-right">
                  <span className={c.ultimos30 > 0 ? 'text-positive font-medium' : 'text-muted-foreground'}>
                    {c.ultimos30}
                  </span>
                </BaseTable.Cell>
                <BaseTable.Cell className="px-4 py-3 text-right tabular-nums">{formatCurrency(c.valor_diario)}</BaseTable.Cell>
              </BaseTable.Row>
            ))
          )}
        </BaseTable.Body>
      </BaseTable>
    </div>
  );
};

// ─── Página principal ─────────────────────────────────────────────────────────
const HistoricoPage = () => {
  // 2026-07-17 (a pedido do usuário): as <Tabs> abaixo eram "não controladas"
  // (defaultValue, sem state) — convertidas para "controlada" (value +
  // onValueChange) para expor qual aba está ativa fora do componente Tabs
  // (usado, à época, para alimentar um 4º nível do Breadcrumb — removido em
  // DS-022 FASE 1, item 3, 2026-08-03, por falta de consumidor visual; ver
  // achado 3.2 em DS022_AUDITORIA.md). O comportamento visual das abas
  // continua o mesmo de antes — o state em si segue necessário para
  // controlar qual `<TabsContent>` está ativo.
  const ABAS_HISTORICO = ['pacientes', 'cuidadoras'];
  const [searchParams, setSearchParams] = useSearchParams();
  const abaDaUrl = searchParams.get('aba');
  const [abaHistorico, setAbaHistoricoState] = useState(
    ABAS_HISTORICO.includes(abaDaUrl) ? abaDaUrl : 'pacientes'
  );

  // Resincroniza caso a URL mude externamente (ex.: navegação via Busca Global
  // enquanto a página já está montada).
  useEffect(() => {
    if (ABAS_HISTORICO.includes(abaDaUrl) && abaDaUrl !== abaHistorico) {
      setAbaHistoricoState(abaDaUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abaDaUrl]);

  const setAbaHistorico = useCallback((novaAba) => {
    setAbaHistoricoState(novaAba);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('aba', novaAba);
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  // DS-022 FASE 2 — restaurado na Fase 3 (11/09/2026): título/ícone/subtítulo
  // passam por `PageLayout`, único ponto de chamada autorizado de
  // `usePageHeader()` fora das 2 exceções formais. O `p-6` sai do wrapper
  // interno porque o próprio PageLayout já aplica o padding da página
  // (`px-6 pt-4 pb-6`) — mesmo formato já usado em ConfiguracoesPage.jsx.
  return (
  <>
    <Helmet><title>Histórico e Turnover</title></Helmet>
    <PageLayout
      title="Histórico e Turnover"
      icon={History}
      subtitle="Linha do tempo de pacientes e profissionais, com indicadores de permanência e rotatividade."
    >
    <div className="space-y-6">
      <Tabs value={abaHistorico} onValueChange={setAbaHistorico}>
        <TabsList>
          <TabsTrigger value="pacientes" className="gap-2"><Users className="h-4 w-4" /> Pacientes</TabsTrigger>
          <TabsTrigger value="cuidadoras" className="gap-2"><UserCheck className="h-4 w-4" /> Profissionais</TabsTrigger>
        </TabsList>
        <TabsContent value="pacientes" className="mt-6"><PacientesHistorico /></TabsContent>
        <TabsContent value="cuidadoras" className="mt-6"><ProfissionaisHistorico /></TabsContent>
      </Tabs>
    </div>
    </PageLayout>
  </>
  );
};

export default HistoricoPage;