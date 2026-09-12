
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
// DS-016, Wave 1 (2026-07-31): migração para a Família Table — troca
// mecânica de primitivo (Table→BaseTable, loop manual de Skeleton→
// TableLoading), sem nenhuma mudança de regra de negócio.
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
// 2026-07-30 (Hardening Retroativo Controlado — Financeiro, Tipo B eliminado):
// `Card` importado via barrel único, não deep import — mesmo ajuste já feito
// em `PacientesPage.jsx`/`CuidadorasPage.jsx`.
import { Alert, Card, Skeleton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
// Mesmo componente de Empty State já usado no Dashboard Executivo para "sem
// dado disponível" (DashboardPage.jsx) — reutilizado aqui em vez de um Empty
// State específico desta tela (Wave — "reutilizar componentes sempre que
// possível", família Analytics).
import { WidgetEmptyState } from '@/components/widgets';
import { ArrowUpCircle, ArrowDownCircle, Wallet, AlertCircle, AlertOctagon } from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts';
import {
  CHART_COLORS,
  BAR_CURSOR, LINE_CURSOR,
  BAR_ANIMATION, LINE_ANIMATION,
} from '@/lib/chartTheme';
import { cn } from '@/lib/utils';

import { useFluxoCaixa } from '@/hooks/useFluxoCaixa';
import { formatCurrency, formatCurrencyCompact } from '@/lib/formatters';
import PageLayout from '@/components/PageLayout';
// F1.1 — FinancialEngine: FIN-025 delegado ao motor central
import { calcFluxoCaixaAcumulado } from '@/services/financialService';
// SYNC HARDENING (Night Shift, 27/08/2026) — achado novo (SYNC-HARDENING-01
// §2): esta página nunca teve nenhuma reatividade (nem DomainEventBus, nem
// Realtime Foundation) — carregava uma vez no mount e nunca mais
// atualizava, nem para mutações da própria sessão. Fecha o gap com o
// mesmo padrão já 7x provado nesta missão (useRealtimeSubscription +
// debounce 400ms), assinando as duas collections reais que
// `useFluxoCaixa.js` já lê (`recebimentos_clientes`/`pagamentos_cuidadoras`
// — mesmas collections já cobertas por `RecebimentosPage.jsx`/
// 'PagamentosPage.jsx' desde CHECKPOINT-06/07). `adiantamentos`/`despesas`
// (as outras 2 fontes de `useFluxoCaixa.js`) não têm nenhuma UI de mutação
// direta identificada nesta auditoria — fora do escopo desta rodada
// (menor circuito vertical primeiro).
import { useRealtimeSubscription } from '@/hooks/useRealtimeSubscription';
import { logInfo } from '@/lib/realtimeFoundation/logger';

const DEBOUNCE_REFETCH_MS = 400;

// P4: formatCurrency → @/lib/formatters (formatCurrency)
// P4 → @/lib/formatters

// ─── WAVE — Refatoração UI Analytics (2026-08-02) ────────────────────────────
// Fonte normativa: RELATORIO_MELHORIAS_FLUXO_DE_CAIXA.md (achados 1-6).
// Mudanças desta passada, todas rastreáveis a um achado do relatório:
//   1. KPI com sinal duplo (ícone colorido + valor colorido) → sinal único
//      (dot semântico junto ao rótulo; valor sempre em tinta neutra forte).
//   2. Cores de série fora do vocabulário semântico (azul/âmbar decorativos)
//      → "Entradas" passa a usar o mesmo tom "positivo" (verde/Success) já
//      usado no resto da tela; "Acumulado" deixa de usar âmbar — reservado
//      para pendência real (achado 2) — e passa a cinza neutro, com "Saldo
//      do Mês" como única série em foco (teal institucional).
//   3. Cards com sombra — NENHUMA mudança necessária: o primitivo `Card` do
//      Design System já proíbe sombra por regra dura (Cap. 5, "elevação
//      estrutural vem de borda, nunca sombra") e já era o que esta tela
//      usava — não havia CSS local divergente a remover.
//   4. Gráficos/tabela renderizando meses fictícios quando não há nenhuma
//      movimentação (ex.: logo após "Zerar Sistema") — decisão do Product
//      Owner: nesse caso a tela inteira (KPIs + gráficos + tabela + aviso)
//      dá lugar a um único Empty State oficial — nenhum card com R$ 0,00
//      repetido, nenhum gráfico com linha achatada em zero.
//   5. Legenda de rodapé para 2 séries → rótulo direto no cabeçalho do card.
const ChartTip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border p-3 rounded-lg shadow-lg">
        <p className="font-medium text-foreground mb-2">{label}</p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2 text-sm mb-1">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-semibold text-foreground tabular-nums">{formatCurrency(entry.value)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

// CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — os 4 KPIs desta
// tela pintavam ícone E valor com a mesma paleta local (`TONE_BG`/`TONE_TEXT`,
// tons "positive/negative/primary/attention" fora do vocabulário fechado de
// negócio) — violação de "o número é sempre preto" (regra 6) e de "filete
// obrigatório em todo card real" (regra 2, sem mais exceção para KPI). Trocado
// para os tons oficiais do DS (`CARD_ACENTO_TONS`/`CARD_TINT_TONS`): filete +
// ícone na MESMA cor, valor sempre `text-ds-card-title`. "Entradas"/"Saídas"
// usam a taxonomia de negócio (`recebimento`/`pagamento`, dinheiro entrando/
// saindo); "Saldo" segue o padrão já usado em ConferenciaCompetenciaPage.jsx
// (Margem: tom por sinal, `positive`/`critical`, número sempre preto); "A
// Receber / A Pagar" é pendência em aberto → `attention`.

/** Rótulo direto de série (substitui a Legend de rodapé do Recharts — achado
 *  5: "com 2 séries ou menos, rotular direto"). Um dot semântico + o nome da
 *  série, no próprio cabeçalho do card — nenhuma cor nova, mesmas classes já
 *  usadas nos KPIs abaixo. */
const SeriesLabel = ({ tone, children }) => (
  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
    <span className={cn('h-2 w-2 shrink-0 rounded-full', tone)} aria-hidden="true" />
    {children}
  </span>
);

/** KPI financeiro do Fluxo de Caixa — HISTÓRICO: a passada de 02/08/2026
 *  chegou a reverter "valor sempre neutro" a pedido do PO na época ("Ícones
 *  — manter coloridos. Valores — manter coloridos."). A Padronização Global
 *  de Cards de 16/08/2026 (regra 6, sem exceção) SUBSTITUI essa decisão: o
 *  valor volta a ser sempre `text-ds-card-title` (ver `CARD_ACENTO`/
 *  `CARD_TINT_TONS` acima) — o sinal semântico agora vive só no filete +
 *  ícone, nunca mais no texto do número. `icon`/`tom` continuam
 *  parametrizados para não duplicar os 4 cards quase idênticos.
 *
 *  WAVE UX-001 (2026-08-02) — `subtitle` (opcional, sem valor padrão que
 *  quebre uso existente): uma linha curta de contexto de negócio abaixo do
 *  valor, mesmo padrão já usado nos KPIs do Dashboard nesta mesma Wave —
 *  não muda cor, não muda a regra de "Zerar Sistema"/Empty State, só
 *  acrescenta uma explicação de uma linha. */
const KpiCaixa = ({ label, icon: Icon, tom, value, subtitle, loading }) => (
  // ACHADO (2026-08-16, validação real): `cn()` (`@/lib/utils`, `tailwind-merge`
  // NU, sem o `extendTailwindMerge` de `design-system/tokens/cx.js`) não
  // reconhece a escala customizada `ds-accent`/`ds-card-accent-*` — as duas
  // classes de LARGURA (`border-l-ds-accent`) e COR (`border-l-ds-card-accent-*`)
  // do filete caem no mesmo grupo de conflito do twMerge e uma desaparece
  // (confirmado: `FluxoCaixaPage.test.jsx` acusou a cor do filete ausente do
  // DOM). Por isso o filete usa concatenação simples de string aqui — mesma
  // técnica já usada em todas as outras páginas migradas nesta correção —,
  // nunca `cn(CARD_ACENTO, CARD_ACENTO_TONS[...])`.
  <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[tom]}`}>
    <Card.Body className="flex items-center gap-3">
      <div className={cn('p-2 rounded-lg', CARD_TINT_TONS[tom].bg)}>
        <Icon className={cn('h-5 w-5', CARD_TINT_TONS[tom].fg)} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {loading ? (
          <Skeleton delay={0} className="h-6 w-24 mt-1" />
        ) : (
          <>
            {/* Regra 6: o número nunca herda o tom — token neutro sempre,
                mesmo em saldo negativo (o sinal já está no filete/ícone). */}
            <p className="text-lg font-bold tabular-nums text-ds-card-title">{value}</p>
            {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
          </>
        )}
      </div>
    </Card.Body>
  </Card>
);

const FluxoCaixaPage = () => {
  const { loading, getFluxoCaixaMensal } = useFluxoCaixa();
  const [mensal, setMensal] = useState([]);
  const [totais, setTotais] = useState({ totalAReceber: 0, totalAPagar: 0 });

  const load = useCallback(async () => {
    const { mensal, totalAReceber, totalAPagar } = await getFluxoCaixaMensal(6);
    setMensal(mensal);
    setTotais({ totalAReceber, totalAPagar });
  }, [getFluxoCaixaMensal]);

  useEffect(() => { load(); }, [load]);

  // SYNC HARDENING (Night Shift, 27/08/2026) — ver nota de import acima.
  // O payload do evento (`action`/`record`) NUNCA é lido como estado — só
  // dispara o refetch real via `getFluxoCaixaMensal` (PocketBase continua
  // sendo a única fonte de verdade). Handler/timer de debounce
  // compartilhado entre as duas collections — uma rajada em qualquer uma
  // delas gera no máximo 1 refetch, nunca 2.
  const refetchTimeoutRef = useRef(null);

  const agendarRefetchFluxoCaixa = useCallback((origem) => {
    logInfo('Evento Realtime recebido — refetch de fluxo de caixa agendado', {
      consumidor: 'FluxoCaixaPage',
      origem,
    });
    if (refetchTimeoutRef.current) clearTimeout(refetchTimeoutRef.current);
    refetchTimeoutRef.current = setTimeout(() => {
      refetchTimeoutRef.current = null;
      load();
    }, DEBOUNCE_REFETCH_MS);
  }, [load]);

  useRealtimeSubscription('recebimentos_clientes', '*', () => agendarRefetchFluxoCaixa('recebimentos_clientes'));
  useRealtimeSubscription('pagamentos_cuidadoras', '*', () => agendarRefetchFluxoCaixa('pagamentos_cuidadoras'));

  useEffect(() => () => {
    if (refetchTimeoutRef.current) {
      clearTimeout(refetchTimeoutRef.current);
      refetchTimeoutRef.current = null;
    }
  }, []);

  const ultimoMes = mensal[mensal.length - 1];

  // F1.1: FIN-025 → calcFluxoCaixaAcumulado (FinancialEngine.calculator)
  const acumulado = useMemo(() => calcFluxoCaixaAcumulado(mensal), [mensal]);

  // Decisão do Product Owner (WAVE Analytics, 2026-08-02): "Zerar Sistema"
  // não deixa nenhum registro de recebimento/pagamento/adiantamento/despesa
  // no período — mas `getFluxoCaixaMensal` sempre devolve os 6 meses da
  // janela (com todos os campos em zero), porque a janela de tempo em si
  // não é um dado, é um parâmetro da consulta. Sem esta checagem, a tela
  // renderizava 6 "meses reais" com R$ 0,00 repetido — meses fictícios.
  const temMovimento = useMemo(
    () =>
      mensal.some((m) => (m.entradas || 0) !== 0 || (m.saidas || 0) !== 0) ||
      (totais.totalAReceber || 0) !== 0 ||
      (totais.totalAPagar || 0) !== 0,
    [mensal, totais]
  );

  return (
    <>
      <Helmet>
        <title>Fluxo de Caixa</title>
      </Helmet>

      <PageLayout
        title="Fluxo de Caixa"
        icon={Wallet}
        subtitle="Visão consolidada de entradas, saídas e saldo dos últimos 6 meses."
      >
      {/* WAVE UX-002 (2026-08-02) — CORREÇÃO DE REGRESSÃO: até esta rodada,
          o resumo financeiro (os 4 KPIs abaixo) ficava DENTRO do mesmo ramo
          condicional que o Empty State substituía por inteiro — ou seja,
          sem movimentação no período a tela virava só "Título → Empty
          State gigante", sem nenhum KPI visível. Isso contraria a
          instrução do Product Owner: os 4 KPIs (Entradas/Saídas/Saldo/A
          Receber-A Pagar) fazem parte do resumo financeiro e NUNCA podem
          desaparecer — inclusive zerados (R$ 0,00), o que já é exatamente o
          que `ultimoMes`/`totais` contêm quando não há movimento (o hook
          sempre devolve os 6 meses da janela, com os campos em zero; ver
          comentário de `temMovimento`, acima). Os KPIs saíram do ramo
          condicional e agora são renderizados incondicionalmente, sempre no
          topo da página — só o que vem DEPOIS deles (gráficos + tabela)
          continua sendo substituído pelo Empty State quando não há
          movimentação real, exatamente como pedido: "KPIs → Empty State →
          fim da página. Sem gráfico. Sem tabela. Sem linhas fictícias." */}
      <div className="space-y-5">
        {/* Resumo financeiro — sempre visível, mesmo sem nenhuma movimentação no período. */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCaixa
            label="Entradas (mês atual)"
            icon={ArrowUpCircle}
            tom="recebimento"
            value={formatCurrency(ultimoMes?.entradas)}
            subtitle="Recebido no mês"
            loading={loading}
          />
          <KpiCaixa
            label="Saídas (mês atual)"
            icon={ArrowDownCircle}
            tom="pagamento"
            value={formatCurrency(ultimoMes?.saidas)}
            subtitle="Pagamentos + adiantamentos + despesas"
            loading={loading}
          />
          <KpiCaixa
            label="Saldo (mês atual)"
            icon={Wallet}
            tom={(ultimoMes?.saldo ?? 0) >= 0 ? 'positive' : 'critical'}
            value={formatCurrency(ultimoMes?.saldo)}
            subtitle="Entradas menos saídas do mês"
            loading={loading}
          />
          <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS.attention}`}>
            <Card.Body className="flex items-center gap-3">
              <div className={cn('p-2 rounded-lg', CARD_TINT_TONS.attention.bg)}>
                <AlertCircle className={cn('h-5 w-5', CARD_TINT_TONS.attention.fg)} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">A Receber / A Pagar (geral)</p>
                {loading ? <Skeleton delay={0} className="h-6 w-24 mt-1" /> : (
                  // Regra 6: os dois valores ficam neutros — o sinal já está
                  // no filete/ícone attention (pendência em aberto), não no
                  // texto do valor.
                  <p className="text-sm font-bold tabular-nums text-ds-card-title">
                    {formatCurrency(totais.totalAReceber)}
                    {' / '}
                    {formatCurrency(totais.totalAPagar)}
                  </p>
                )}
              </div>
            </Card.Body>
          </Card>
        </div>

        {!loading && !temMovimento ? (
          // Sem movimentação real: Empty State compacto substitui SÓ
          // gráficos+tabela+aviso (nunca os KPIs, acima) — "não deixar
          // grandes áreas mortas": o Empty State não força um Card cheio de
          // padding vazio, só o mínimo pra centralizar ícone/texto.
          <WidgetEmptyState
            icon={Wallet}
            title="Nenhuma movimentação financeira no período"
            description="Registre recebimentos, pagamentos, adiantamentos ou despesas para ver os gráficos e a tabela dos últimos 6 meses aqui."
          />
        ) : (
      <>
        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Regra 2 (sem exceção para card "genérico"): os dois cards de
              gráfico abaixo são cards reais (borda + cabeçalho + corpo) e
              também recebem o filete institucional padrão. */}
          <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
            <Card.Header
              title="Entradas vs Saídas (mensal)"
              action={
                <div className="flex items-center gap-3">
                  <SeriesLabel tone="bg-positive">Entradas</SeriesLabel>
                  <SeriesLabel tone="bg-negative">Saídas</SeriesLabel>
                </div>
              }
            />
            <Card.Body>
              <div className="h-[260px] w-full">
                {loading ? <Skeleton delay={0} className="h-full w-full" /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    {/* FASE 1 (WAVE DASHBOARD IMPLEMENTATION, 2026-08-03), item 1.1 —
                        Design Review achado 3.1 (bug real, confirmado por
                        screenshot): rótulos do eixo Y apareciam cortados à
                        esquerda ("16.000" → ".6.000"). Causa raiz: `left: -20`
                        empurrava a área do eixo Y para dentro da margem
                        esquerda do container (`ResponsiveContainer`), cortando
                        o primeiro caractere de rótulos mais largos (moeda
                        formatada, "R$ 16.000"). `width` explícito no `YAxis`
                        reserva espaço suficiente para o rótulo mais largo da
                        série, independentemente do valor — correção definitiva
                        (não depende de adivinhar quantos dígitos o valor terá),
                        não só um ajuste pontual de margem. */}
                    <BarChart data={mensal} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                      <YAxis width={72} tickFormatter={formatCurrencyCompact} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                      <RechartsTooltip content={<ChartTip />} cursor={BAR_CURSOR} />
                      <Bar dataKey="entradas" name="Entradas" fill={CHART_COLORS.lucro} radius={[4,4,0,0]} maxBarSize={40} {...BAR_ANIMATION} />
                      <Bar dataKey="saidas" name="Saídas" fill={CHART_COLORS.custo} radius={[4,4,0,0]} maxBarSize={40} {...BAR_ANIMATION} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card.Body>
          </Card>

          <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
            <Card.Header
              title="Saldo Acumulado"
              action={
                <div className="flex items-center gap-3">
                  <SeriesLabel tone="bg-primary">Saldo do Mês</SeriesLabel>
                  <SeriesLabel tone="bg-muted-foreground/40">Acumulado</SeriesLabel>
                </div>
              }
            />
            <Card.Body>
              <div className="h-[260px] w-full">
                {loading ? <Skeleton delay={0} className="h-full w-full" /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    {/* FASE 1, item 1.1 — mesma correção do gráfico "Entradas vs
                        Saídas" acima (achado 3.1): `left: 0` + `width` explícito
                        no YAxis. */}
                    <LineChart data={acumulado} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                      <YAxis width={72} tickFormatter={formatCurrencyCompact} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                      <RechartsTooltip content={<ChartTip />} cursor={LINE_CURSOR} />
                      {/* Achado 6: "Saldo do Mês" (foco) fica em teal
                          institucional; "Acumulado" (contexto) passa de
                          âmbar — reservado para pendência (achado 2) — para
                          cinza neutro. */}
                      <Line type="monotone" dataKey="saldo" name="Saldo do Mês" stroke={CHART_COLORS.primary} strokeWidth={2.5} dot={{ r:3, fill:CHART_COLORS.primary, strokeWidth:0 }} activeDot={{ r:5, strokeWidth:0 }} {...LINE_ANIMATION} />
                      <Line type="monotone" dataKey="acumulado" name="Acumulado" stroke={CHART_COLORS.axis} strokeWidth={2} strokeDasharray="5 3" dot={{ r:3, fill:CHART_COLORS.axis, strokeWidth:0 }} {...LINE_ANIMATION} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card.Body>
          </Card>
        </div>

        {/* Table */}
        <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
          <div className="overflow-x-auto">
            <BaseTable bare>
              <BaseTable.Header>
                <BaseTable.Row className="bg-muted/50">
                  <BaseTable.Head className="whitespace-nowrap">Mês</BaseTable.Head>
                  <BaseTable.Head className="text-right whitespace-nowrap">Entradas (Recebido)</BaseTable.Head>
                  <BaseTable.Head className="text-right whitespace-nowrap">Pagamentos Profissionais</BaseTable.Head>
                  <BaseTable.Head className="text-right whitespace-nowrap">Adiantamentos</BaseTable.Head>
                  <BaseTable.Head className="text-right whitespace-nowrap">Despesas</BaseTable.Head>
                  <BaseTable.Head className="text-right whitespace-nowrap">Total Saídas</BaseTable.Head>
                  <BaseTable.Head className="text-right whitespace-nowrap">Saldo</BaseTable.Head>
                </BaseTable.Row>
              </BaseTable.Header>
              <BaseTable.Body>
                {loading ? (
                  <TableLoading rows={6} columns={7} cellClassName="h-5 w-full" />
                ) : (
                  // WAVE UX-001 (2026-08-02) — correção de seletor CSS: a
                  // classe anterior (`[&_tr:nth-child(even)]:bg-muted/20`)
                  // procurava um `<tr>` DESCENDENTE de outro `<tr>`, o que
                  // nunca existe em HTML — a listra zebra nunca era
                  // aplicada. Trocado para o modificador `even:` do
                  // Tailwind, que mira a própria linha quando ela é a
                  // N-ésima par entre as irmãs — mesmo efeito visual
                  // pretendido desde sempre, nenhuma cor nova.
                  mensal.map((m) => (
                    <BaseTable.Row key={m.mesKey} className="even:bg-muted/20 hover:bg-muted/40 transition-colors">
                      <BaseTable.Cell className="font-medium capitalize">{m.month}</BaseTable.Cell>
                      <BaseTable.Cell className="text-right text-positive tabular-nums">{formatCurrency(m.entradas)}</BaseTable.Cell>
                      <BaseTable.Cell className="text-right text-muted-foreground tabular-nums">{formatCurrency(m.saidasPagamentos)}</BaseTable.Cell>
                      <BaseTable.Cell className="text-right text-muted-foreground tabular-nums">{formatCurrency(m.saidasAdiantamentos)}</BaseTable.Cell>
                      <BaseTable.Cell className="text-right text-muted-foreground tabular-nums">{formatCurrency(m.saidasDespesas)}</BaseTable.Cell>
                      <BaseTable.Cell className="text-right text-negative tabular-nums">{formatCurrency(m.saidas)}</BaseTable.Cell>
                      <BaseTable.Cell className={`text-right font-bold tabular-nums ${m.saldo >= 0 ? 'text-positive' : 'text-negative'}`}>
                        {formatCurrency(m.saldo)}
                      </BaseTable.Cell>
                    </BaseTable.Row>
                  ))
                )}
              </BaseTable.Body>
            </BaseTable>
          </div>
        </div>

        <Alert tone="attention">
          <div className="flex items-start gap-3">
            <AlertOctagon className="h-5 w-5 mt-0.5 shrink-0" />
            <p className="text-sm">
              As "Entradas" consideram apenas valores já marcados como recebidos. Os valores "A Receber" e "A Pagar"
              no card acima representam pendências em aberto que ainda vão impactar o caixa nos próximos meses.
            </p>
          </div>
        </Alert>
      </>
        )}
      </div>
      </PageLayout>
    </>
  );
};

export default FluxoCaixaPage;
