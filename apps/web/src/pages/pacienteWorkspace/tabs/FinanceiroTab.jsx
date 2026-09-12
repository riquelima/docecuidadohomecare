/**
 * FinanceiroTab — portado de `PacienteDetalheModal` (aba "Financeiro"), sem
 * alteração de regra de negócio: mesmos KPIs, mesmo gráfico de 6 meses,
 * mesma fonte de dados (`atendimentosService`, A0.3 DAL). A única mudança é
 * estrutural: os atendimentos dos últimos 6 meses são buscados 1x e
 * cacheados (`setCache`) — trocar o mês no seletor recalcula os KPIs a
 * partir do dado já em memória, sem nova requisição.
 */
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Card, Select, Skeleton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
import { TrendingUp, DollarSign, CalendarDays, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartTooltip, ResponsiveContainer, Legend } from 'recharts';
import { CHART_COLORS, TOOLTIP_CONTENT_STYLE, TOOLTIP_WRAPPER_STYLE, TOOLTIP_LABEL_STYLE, TOOLTIP_ITEM_STYLE, BAR_CURSOR, BAR_ANIMATION } from '@/lib/chartTheme';
import * as atendSvc from '@/services/atendimentosService'; // A0.3: DAL
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency } from '@/lib/formatters';
import ErrorMessage from '@/components/ErrorMessage';
// CORREÇÃO 03 (BUG-E2E-021): esta aba mostra uma PROJEÇÃO OPERACIONAL (soma de `atendimentos.faturamento`, ao vivo, nunca alterada por esta correção). Estes dois imports servem exclusivamente para detectar e avisar quando essa projeção diverge do financeiro OFICIAL já apurado pelo pipeline real de Competência — nunca para substituir os KPIs acima, que continuam sendo a mesma projeção de sempre.
import { buscarFonteOficialDoPeriodo } from '@/services/competenciaFonteOficialService';
import { resolverDivergenciaFonteOficial } from '@/lib/competenciaFonteOficial';

// GO-LIVE-001 (B4-B-006): '#0F172A'/'#64748B' hardcoded eram exatamente
// CHART.ink/CHART.inkMuted, já tokenizados em chartTheme.js como
// TOOLTIP_LABEL_STYLE/TOOLTIP_ITEM_STYLE (usados por outros gráficos do
// sistema) — reaproveitados aqui em vez de duplicar o valor literal.
const ChartTip = ({ active, payload, label, fmt }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={TOOLTIP_CONTENT_STYLE}>
      <p style={TOOLTIP_LABEL_STYLE}>{label}</p>
      {payload.map((e, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, ...TOOLTIP_ITEM_STYLE }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: e.color, display: 'inline-block' }} />
          <span>{e.name}:</span>
          <span style={{ ...TOOLTIP_LABEL_STYLE, marginBottom: 0 }}>{fmt ? fmt(e.value) : e.value}</span>
        </div>
      ))}
    </div>
  );
};

const formatPct = (v) => `${(v || 0).toFixed(1)}%`;

const generateMonths = (n = 6) => {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = subMonths(now, n - 1 - i);
    return { key: format(d, 'yyyy-MM'), label: format(d, 'MMM/yy', { locale: ptBR }), date: d };
  });
};

const FinanceiroTab = ({ paciente, cached, setCache }) => {
  const [byMonth, setByMonth] = useState(cached || null);
  const [loading, setLoading] = useState(!cached);
  const [erro, setErro] = useState(false);
  const [monthFilter, setMonthFilter] = useState(format(new Date(), 'yyyy-MM'));
  const [divergenciaOficial, setDivergenciaOficial] = useState(null); // CORREÇÃO 03 (BUG-E2E-021)

  const months = useMemo(() => generateMonths(6), []);
  const monthOptions = useMemo(() => [...months.map(m => ({ value: m.key, label: m.label }))].reverse(), [months]);

  // Fase B.1 (homologação — achado #3): `atendSvc.listar` nunca lança por
  // estar vazia — se lançar, é erro real; mostra `ErrorMessage` com retry
  // em vez de um gráfico zerado (que parecia "sem movimento financeiro").
  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(false);
    try {
      const start = startOfMonth(subMonths(new Date(), 5));
      const end = endOfMonth(new Date());
      const atendimentos = await atendSvc.listar(500, {
        filter: `paciente_id = "${paciente.id}" && data >= "${format(start, 'yyyy-MM-dd')} 00:00:00" && data <= "${format(end, 'yyyy-MM-dd')} 23:59:59"`,
        expand: 'cuidadora_diurno_id,cuidadora_noturno_id',
      });

      const agrupado = {};
      months.forEach((m) => { agrupado[m.key] = { month: m.label, atendimentos: 0, faturamento: 0, custo: 0, semCobertura: 0 }; });
      atendimentos.forEach((a) => {
        const key = a.data.substring(0, 7);
        if (!agrupado[key]) return;
        agrupado[key].atendimentos++;
        agrupado[key].faturamento += (a.faturamento || 0);
        agrupado[key].custo += (a.custo_total || 0);
        if (!a.cuidadora_diurno_id && !a.cuidadora_noturno_id) agrupado[key].semCobertura++;
      });

      setByMonth(agrupado);
      setCache(agrupado);
    } catch (e) {
      console.error('[FinanceiroTab]', e);
      setErro(true);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paciente.id, months]);

  useEffect(() => {
    if (cached) return;
    carregar();
  }, [cached, carregar]);

  // CORREÇÃO 03 (BUG-E2E-021) — "Regra de Fonte de Verdade" (missão §27/§36):
  // consulta best-effort, independente do carregamento principal acima —
  // uma falha aqui nunca deve quebrar a aba (por isso o catch silencioso).
  // Só liga o aviso quando existe divergência real (Competência FECHADA com
  // zero recebimentos oficiais, apesar de haver atendimentos no mês).
  useEffect(() => {
    let cancelado = false;
    setDivergenciaOficial(null);
    (async () => {
      try {
        const refDoMes = `${monthFilter}-01`;
        const { competenciaOficial, totalOficial } = await buscarFonteOficialDoPeriodo(paciente.id, refDoMes);
        if (cancelado) return;
        const mesData = byMonth?.[monthFilter] || {};
        const divergencia = resolverDivergenciaFonteOficial({
          competenciaOficial,
          totalOficial,
          quantidadeAtendimentosProjecao: mesData.atendimentos || 0,
          valorProjecao: mesData.faturamento || 0,
        });
        if (!cancelado) setDivergenciaOficial(divergencia);
      } catch {
        // Best-effort: nunca propaga erro para a aba principal.
        if (!cancelado) setDivergenciaOficial(null);
      }
    })();
    return () => { cancelado = true; };
  }, [paciente.id, monthFilter, byMonth]);

  const monthlyData = useMemo(() => {
    if (!byMonth) return [];
    return months.map((m) => ({ ...byMonth[m.key], lucro: (byMonth[m.key]?.faturamento || 0) - (byMonth[m.key]?.custo || 0) }));
  }, [byMonth, months]);

  const kpis = useMemo(() => {
    if (!byMonth) return null;
    const mesData = byMonth[monthFilter] || {};
    const fat = mesData.faturamento || 0;
    const cus = mesData.custo || 0;
    const lucro = fat - cus;
    return { atendimentos: mesData.atendimentos || 0, faturamento: fat, custo: cus, lucro, margem: fat > 0 ? (lucro / fat) * 100 : 0, semCobertura: mesData.semCobertura || 0 };
  }, [byMonth, monthFilter]);

  const mesLabel = monthOptions.find((m) => m.value === monthFilter)?.label || '';

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Array(6).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-20 rounded-ds-card" />)}
        </div>
        <Skeleton delay={0} className="h-52 w-full rounded-ds-card" />
      </div>
    );
  }

  if (erro) {
    return <ErrorMessage message="Não foi possível carregar os dados financeiros deste paciente." onRetry={carregar} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground whitespace-nowrap">Mês de referência:</span>
        <div className="w-36">
          <Select value={monthFilter} onChange={setMonthFilter}>
              {monthOptions.map((m) => <Select.Option key={m.value} value={m.value}>{m.label}</Select.Option>)}
          </Select>
        </div>
      </div>

      {/* CORREÇÃO 03 (BUG-E2E-021): aviso explícito quando a Competência
          FECHADA deste período gerou financeiro oficial divergente da
          projeção operacional acima — nunca escondido, nunca uma segunda
          verdade silenciosa (missão §27/§36). Some sozinho quando não há
          divergência (`divergenciaOficial?.divergente` falso ou nulo). */}
      {divergenciaOficial?.divergente && (
        <div className="flex items-start gap-2 rounded-ds-card border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-3 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-medium text-amber-800 dark:text-amber-300">
              Divergência com o Financeiro Oficial da Competência
            </p>
            <p className="text-amber-700 dark:text-amber-400 text-xs mt-0.5">
              A Competência deste período já foi <strong>fechada</strong>, mas gerou{' '}
              <strong>{formatCurrency(divergenciaOficial.totalOficial)}</strong> em recebimentos oficiais —
              a projeção operacional abaixo ({formatCurrency(kpis?.faturamento || 0)}) é apenas uma estimativa
              baseada nos atendimentos e pode não refletir o valor realmente apurado. Consulte a Conferência de
              Competência para o valor oficial.
            </p>
          </div>
        </div>
      )}

      {kpis && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {/* CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16): os 6
              cards eram contagem/valor sem filete/ícone tonal, e o número
              usava cor semântica (positivo/negativo) — regras 2/4/5/6/7.
              Tom por conteúdo: Atendimentos = operacional (agenda/cobertura),
              Receita = recebimento, Custo = pagamento, Sem Cobertura =
              conflito (mesma taxonomia de lacuna de escala). Lucro/Margem
              seguem o mesmo precedente já usado em
              ConferenciaCompetenciaPage.jsx: o FILETE (dimensão de
              severidade, positive/critical) reflete o sinal do resultado,
              mas o VALOR em si nunca muda de cor (sempre `text-ds-card-title`). */}
          {[
            { label: 'Atendimentos', value: kpis.atendimentos, icon: CalendarDays, tom: 'operacional' },
            { label: 'Receita Prevista', value: formatCurrency(kpis.faturamento), icon: TrendingUp, tom: 'recebimento' },
            { label: 'Custo Previsto', value: formatCurrency(kpis.custo), icon: DollarSign, tom: 'pagamento' },
            { label: 'Lucro Bruto', value: formatCurrency(kpis.lucro), icon: TrendingUp, tom: kpis.lucro >= 0 ? 'positive' : 'critical' },
            // Limiar de 20% preservado (era a régua de negócio original —
            // ver histórico DS-021 — "text-positive" acima/"attention"
            // abaixo de 20%, nunca sign-based como Lucro Bruto acima): só o
            // MECANISMO mudou (de cor no texto para filete/ícone, regra 6/7).
            { label: 'Margem (%)', value: formatPct(kpis.margem), icon: TrendingUp, tom: kpis.margem >= 20 ? 'positive' : 'attention' },
            { label: 'Sem Cobertura', value: kpis.semCobertura, icon: AlertTriangle, tom: 'conflito' },
          ].map((item) => (
            <Card key={item.label} className={`p-3 gap-1 ${CARD_ACENTO} ${CARD_ACENTO_TONS[item.tom]}`}>
              <div className="flex items-center gap-1.5">
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${CARD_TINT_TONS[item.tom].bg}`}>
                  <item.icon className={`h-3.5 w-3.5 ${CARD_TINT_TONS[item.tom].fg}`} />
                </span>
                <span className="text-[11px] text-muted-foreground">{item.label}</span>
              </div>
              <p className="text-lg font-bold leading-tight text-ds-card-title">{item.value}</p>
              <span className="text-[10px] text-muted-foreground">{mesLabel}</span>
            </Card>
          ))}
        </div>
      )}

      <Card className={`p-4 ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
        <p className="text-sm font-medium text-foreground mb-3">Histórico 6 meses</p>
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <RechartTooltip content={<ChartTip />} cursor={BAR_CURSOR} wrapperStyle={TOOLTIP_WRAPPER_STYLE} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="faturamento" name="Faturamento" fill={CHART_COLORS.azul} radius={[3, 3, 0, 0]} maxBarSize={30} {...BAR_ANIMATION} />
              <Bar dataKey="custo" name="Custo" fill={CHART_COLORS.custo} radius={[3, 3, 0, 0]} maxBarSize={30} {...BAR_ANIMATION} />
              <Bar dataKey="lucro" name="Lucro" fill={CHART_COLORS.receita} radius={[3, 3, 0, 0]} maxBarSize={30} {...BAR_ANIMATION} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {(paciente?.responsavel_financeiro || paciente?.dia_faturamento || paciente?.dia_vencimento || paciente?.valor_contrato_mensal) && (
        <Card className={`p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm ${CARD_ACENTO} ${CARD_ACENTO_TONS.recebimento}`}>
          {paciente.responsavel_financeiro && (
            <div><p className="text-xs text-muted-foreground">Responsável Financeiro</p><p className="font-medium">{paciente.responsavel_financeiro}</p></div>
          )}
          {paciente.valor_contrato_mensal && (
            <div><p className="text-xs text-muted-foreground">Valor Mensal Contratado</p><p className="font-medium text-ds-card-title">{formatCurrency(paciente.valor_contrato_mensal)}</p></div>
          )}
          {paciente.dia_faturamento && (
            <div><p className="text-xs text-muted-foreground">Dia de Faturamento</p><p className="font-medium">Dia {paciente.dia_faturamento}</p></div>
          )}
          {paciente.dia_vencimento && (
            <div><p className="text-xs text-muted-foreground">Dia de Vencimento</p><p className="font-medium">Dia {paciente.dia_vencimento}</p></div>
          )}
        </Card>
      )}
    </div>
  );
};

export default FinanceiroTab;
