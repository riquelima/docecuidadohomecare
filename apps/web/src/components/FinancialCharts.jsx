import React from 'react';
// 2026-07-30 (Frente 2 — eliminação de legado, DS "Card"): troca de
// `@/components/ui/card` (API antiga por nome — CardHeader/CardTitle/
// CardContent) pela API composta oficial do DS (`Card.Header`/`Card.Body`).
// Import de `@/design-system/primitives/Card` — mesmo caminho já usado em
// todo o restante do ERP (Dashboard/Pacientes/Profissionais/etc.); ver
// ressalva de Frente 7 sobre esse caminho vs. o barrel `@/design-system`.
import { Card } from '@/design-system/primitives/Card';
import {
  CARD_ACENTO, CARD_ACENTO_TONS, CARD_TOM_GENERICO,
} from '@/design-system/primitives/Card/Card.classes.js';
import { formatCurrencyCompact } from '@/lib/formatters';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';
import {
  CHART_COLORS, TOOLTIP_CONTENT_STYLE, TOOLTIP_LABEL_STYLE, TOOLTIP_ITEM_STYLE,
  TOOLTIP_WRAPPER_STYLE, BAR_CURSOR, LINE_CURSOR, AXIS_PROPS, GRID_PROPS, LEGEND_PROPS,
  BAR_ANIMATION, LINE_ANIMATION,
} from '@/lib/chartTheme';

const fmtCurrency = formatCurrencyCompact; // P4 alias → @/lib/formatters
const fmtPercent  = (v) => `${Number(v).toFixed(1)}%`;

const Tip = ({ active, payload, label, fmt }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={TOOLTIP_CONTENT_STYLE}>
      <p style={TOOLTIP_LABEL_STYLE}>{label}</p>
      {payload.map((e, i) => (
        <div key={i} className="flex items-center gap-2" style={TOOLTIP_ITEM_STYLE}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: e.color, display: 'inline-block', flexShrink: 0 }} />
          <span>{e.name}:</span>
          <span style={{ fontWeight: 600, color: '#0F172A' }}>{fmt ? fmt(e.value) : e.value}</span>
        </div>
      ))}
    </div>
  );
};

// BRAND-003 (Fase 1, P0 "FinancialCharts"): `cardStyle` (sombra/radius/borda
// hex fora do Design System) removido — `Card` já aplica border-ds-card-border
// + rounded-ds-card por padrão, e proíbe sombra por regra dura (Cap. 5:
// "elevação estrutural vem de borda, nunca sombra").
//
// CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — os 6 cards de
// gráfico eram neutros (sem filete), violando "todo card real tem filete".
// Sem número/contador isolado (são gráficos), então sem ícone tonal (mesma
// exceção de `ConferenciaCompetenciaPage.jsx`, card "Alertas"). Tom por
// conteúdo: Distribuição de Custos/Top Cuidadoras (Custo) → `pagamento`; Top
// Pacientes (Receita) → `recebimento`; os 3 restantes comparam receita E
// custo juntos (não é um domínio de negócio único) → institucional genérico.
const FinancialCharts = ({ monthlyData, costDistribution, topPatients, topCaregivers }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

    {/* Faturamento vs Custo */}
    <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
      <Card.Header className="px-4 pt-3 pb-1">
        <h3 className="text-sm font-semibold" style={{ color: '#374151' }}>Receita vs Custo</h3>
      </Card.Header>
      <Card.Body className="px-3 pb-3 pt-1">
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barGap={3}>
              <CartesianGrid {...GRID_PROPS} />
              <XAxis dataKey="month" {...AXIS_PROPS} />
              <YAxis tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} {...AXIS_PROPS} />
              <RechartsTooltip content={<Tip fmt={fmtCurrency} />} cursor={BAR_CURSOR} wrapperStyle={TOOLTIP_WRAPPER_STYLE} />
              <Legend {...LEGEND_PROPS} />
              <Bar dataKey="receita" name="Faturamento" fill={CHART_COLORS.receita} radius={[4,4,0,0]} maxBarSize={36} {...BAR_ANIMATION} />
              <Bar dataKey="custo"   name="Custo"       fill={CHART_COLORS.custo}   radius={[4,4,0,0]} maxBarSize={36} {...BAR_ANIMATION} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card.Body>
    </Card>

    {/* Margem Bruta */}
    <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
      <Card.Header className="px-4 pt-3 pb-1">
        <h3 className="text-sm font-semibold" style={{ color: '#374151' }}>Margem Bruta %</h3>
      </Card.Header>
      <Card.Body className="px-3 pb-3 pt-1">
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid {...GRID_PROPS} />
              <XAxis dataKey="month" {...AXIS_PROPS} />
              <YAxis tickFormatter={(v) => `${v}%`} {...AXIS_PROPS} />
              <RechartsTooltip content={<Tip fmt={fmtPercent} />} cursor={LINE_CURSOR} wrapperStyle={TOOLTIP_WRAPPER_STYLE} />
              <Legend {...LEGEND_PROPS} />
              <Line type="monotone" dataKey="margemPercent" name="Margem %" stroke={CHART_COLORS.margem}
                strokeWidth={2.5} dot={{ r: 3, fill: CHART_COLORS.margem, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: CHART_COLORS.margem, strokeWidth: 0 }} {...LINE_ANIMATION} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card.Body>
    </Card>

    {/* Distribuição de Custos */}
    <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS.pagamento}`}>
      <Card.Header className="px-4 pt-3 pb-1">
        <h3 className="text-sm font-semibold" style={{ color: '#374151' }}>Distribuição de Custos</h3>
      </Card.Header>
      <Card.Body className="px-3 pb-3 pt-1">
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={costDistribution} cx="50%" cy="50%" innerRadius={58} outerRadius={78} paddingAngle={2} dataKey="value" {...LINE_ANIMATION}>
                {costDistribution.map((entry, i) => (
                  <Cell key={i} fill={entry.fill || CHART_COLORS.pie[i % CHART_COLORS.pie.length]} stroke="none" />
                ))}
              </Pie>
              <RechartsTooltip content={<Tip fmt={fmtCurrency} />} wrapperStyle={TOOLTIP_WRAPPER_STYLE} />
              <Legend layout="vertical" verticalAlign="middle" align="right" {...LEGEND_PROPS} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Card.Body>
    </Card>

    {/* Top 5 Pacientes */}
    <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS.recebimento}`}>
      <Card.Header className="px-4 pt-3 pb-1">
        <h3 className="text-sm font-semibold" style={{ color: '#374151' }}>Top 5 Pacientes (Receita)</h3>
      </Card.Header>
      <Card.Body className="px-3 pb-3 pt-1">
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={topPatients} margin={{ top: 10, right: 10, left: 40, bottom: 0 }}>
              <CartesianGrid {...GRID_PROPS} vertical={true} horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} {...AXIS_PROPS} />
              <YAxis dataKey="nome" type="category" width={80} {...AXIS_PROPS} tick={{ ...AXIS_PROPS.tick, fontSize: 10 }} />
              <RechartsTooltip content={<Tip fmt={fmtCurrency} />} cursor={BAR_CURSOR} wrapperStyle={TOOLTIP_WRAPPER_STYLE} />
              <Bar dataKey="faturamento" name="Faturamento" fill={CHART_COLORS.receita} radius={[0,4,4,0]} maxBarSize={18} {...BAR_ANIMATION} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card.Body>
    </Card>

    {/* Top 5 Cuidadoras */}
    <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS.pagamento}`}>
      <Card.Header className="px-4 pt-3 pb-1">
        <h3 className="text-sm font-semibold" style={{ color: '#374151' }}>Top 5 Profissionais (Custo)</h3>
      </Card.Header>
      <Card.Body className="px-3 pb-3 pt-1">
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={topCaregivers} margin={{ top: 10, right: 10, left: 40, bottom: 0 }}>
              <CartesianGrid {...GRID_PROPS} vertical={true} horizontal={false} />
              <XAxis type="number" tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} {...AXIS_PROPS} />
              <YAxis dataKey="nome" type="category" width={80} {...AXIS_PROPS} tick={{ ...AXIS_PROPS.tick, fontSize: 10 }} />
              <RechartsTooltip content={<Tip fmt={fmtCurrency} />} cursor={BAR_CURSOR} wrapperStyle={TOOLTIP_WRAPPER_STYLE} />
              <Bar dataKey="custo" name="Custo" fill={CHART_COLORS.custo} radius={[0,4,4,0]} maxBarSize={18} {...BAR_ANIMATION} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card.Body>
    </Card>

    {/* Comparação Mensal */}
    <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
      <Card.Header className="px-4 pt-3 pb-1">
        <h3 className="text-sm font-semibold" style={{ color: '#374151' }}>Tendência Financeira</h3>
      </Card.Header>
      <Card.Body className="px-3 pb-3 pt-1">
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gReceita" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={CHART_COLORS.receita} stopOpacity={0.18} />
                  <stop offset="95%" stopColor={CHART_COLORS.receita} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gCusto" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={CHART_COLORS.custo} stopOpacity={0.15} />
                  <stop offset="95%" stopColor={CHART_COLORS.custo} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...GRID_PROPS} />
              <XAxis dataKey="month" {...AXIS_PROPS} />
              <YAxis tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} {...AXIS_PROPS} />
              <RechartsTooltip content={<Tip fmt={fmtCurrency} />} cursor={LINE_CURSOR} wrapperStyle={TOOLTIP_WRAPPER_STYLE} />
              <Legend {...LEGEND_PROPS} />
              <Area type="monotone" dataKey="receita" name="Receita" stroke={CHART_COLORS.receita} strokeWidth={2} fill="url(#gReceita)" dot={false} activeDot={{ r: 4, fill: CHART_COLORS.receita, strokeWidth: 0 }} {...LINE_ANIMATION} />
              <Area type="monotone" dataKey="custo"   name="Custo"   stroke={CHART_COLORS.custo}   strokeWidth={2} fill="url(#gCusto)"   dot={false} activeDot={{ r: 4, fill: CHART_COLORS.custo,   strokeWidth: 0 }} {...LINE_ANIMATION} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card.Body>
    </Card>

  </div>
);

export default FinancialCharts;
