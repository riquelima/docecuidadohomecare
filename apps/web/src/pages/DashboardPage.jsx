import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
// BUSCA GLOBAL — FASE FINAL (2026-08-03): sincroniza o layout ativo com ?aba=
// na URL, para que um resultado da Busca Global (routeTree.js → /dashboard
// subRotas: executivo/operacional/empresaHoje) abra exatamente no layout
// esperado. Convive com a persistência via Configuration Engine (Etapa 4,
// ver comentário abaixo, em `layoutAtivoId`): a URL só é aplicada quando traz
// um `aba` válido (navegação vinda da Busca) — sem `?aba=`, o comportamento
// de sempre (última preferência salva) é mantido sem alteração.
import { useSearchParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  BarChart, Bar, Line, XAxis, YAxis,
  CartesianGrid, Tooltip as RTooltip, Legend, ResponsiveContainer,
} from 'recharts';
import PageLayout from '@/components/PageLayout';
import { ActionBar, SecondaryActionButton } from '@/components/ui/action-bar';
import { Button, Select, Field, Input, Card, Skeleton, DatePicker, Counter, Chip } from '@/design-system';
// WAVE — Refatoração UI Analytics (2026-08-02), §4 do relatório de dashboards:
// os 8 campos de filtro saem de uma linha sempre visível e passam a viver
// num painel lateral (`Sheet`, já existente na base de componentes — nenhum
// primitivo novo), acionado por um único gatilho "Filtros · N". `Sheet` é o
// mesmo Radix Dialog usado em outras partes do sistema, não um componente
// inventado para esta Wave.
import { Sheet, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet';
// FASE 1 (WAVE DASHBOARD IMPLEMENTATION, 2026-08-03), item 1.7 — mesmo
// primitivo Radix já usado em outras telas do sistema (ver `dropdown-menu.jsx`,
// já existente na base de componentes — nenhum primitivo novo criado para
// esta Wave), usado aqui para consolidar os 3 botões de exportação num único
// menu "Exportar" (Design Review achado 7.3 / Implementation Plan item 1.7).
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import {
  BarChart2, ClipboardList, Home, RefreshCw,
  Filter, FilterX, Briefcase, FileText as FileTextIcon, TrendingUp, Users, Layers,
  Wallet, Scale, AlertOctagon, AlertTriangle, AlertCircle, Info, CalendarClock,
  UserPlus, CheckCircle2, Download, FileSpreadsheet, FileType2, Sheet as SheetIcon,
} from 'lucide-react';
// ─── Sprint B5 — Dashboard Executivo Migration ───────────────────────────────
// KPI Cards e Gráficos legados (FinancialIndicatorCard / Recharts cru) foram
// substituídos pela infraestrutura oficial das Sprints B3 (Data Visualization)
// e B4 (KPI & Widget Foundation). `BarChart`/`LineChart`/`PieChart` da B3 são
// importados com o prefixo `Viz` para conviver com os componentes de mesmo
// nome do Recharts cru, ainda necessários para o único gráfico não migrado
// (`fluxoCaixa` — combo Barra+Linha, sem equivalente em B3; ver auditoria).
import { BarChart as VizBarChart, LineChart as VizLineChart, PieChart as VizPieChart } from '@/components/charts';
import { CRMKPICard, FinancialKPICard } from '@/components/kpi';
import { WidgetContainer, ChartWidget, TableWidget, WidgetEmptyState, WidgetErrorState } from '@/components/widgets';
import { formatCurrency, formatPercent, formatDate } from '@/lib/formatters';
import { SEVERIDADE } from '@/lib/competenciaConferencia';
// FASE 1 (WAVE DASHBOARD IMPLEMENTATION, 2026-08-03), item 1.4 — `STATUS_LEAD`
// é a mesma fonte de verdade dos 11 status oficiais do Pipeline Comercial já
// usada em `LeadsPage.jsx`/`leadEngine` (módulo puro, zero IO — ver
// `STATUS_LEAD_LABEL`, abaixo). Nenhuma regra de negócio nova: só reaproveita
// o enum existente para rotular o mesmo dado que `dashboardEngine` já
// devolve (`dados.graficos.leadsPipeline[].status`, agrupado por
// `serieLeadsPipeline` em `dashboardEngine/indicators.js`, não alterado).
import { STATUS_LEAD } from '@/lib/leadEngine';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { COMPANY_SHORT } from '@/lib/branding';
import { buscarDashboardExecutivo, buscarOpcoesFiltroDashboard } from '@/services/dashboardService';
import { listarLayoutsDisponiveis } from '@/lib/dashboardLayouts';
import { exportDashboardToExcel } from '@/lib/ExcelExportDashboard';
import { CHART_COLORS, AXIS_PROPS, GRID_PROPS, LEGEND_PROPS, TOOLTIP_CONTENT_STYLE, TOOLTIP_LABEL_STYLE, BAR_ANIMATION, LINE_ANIMATION, BAR_CURSOR } from '@/lib/chartTheme';
import { STATUS } from '@/lib/designTokens';
import { PeriodoFilterField } from '@/components/ui/PeriodoFilterField';
import { PRESETS_PERIODO, resolverPeriodo } from '@/hooks/usePeriodoFiltro';
// GL-004 (2026-08-24) — `periodoPadrao` já era importado por `dashboardService.js`
// (mesma fonte de verdade do período implícito de 6 meses aplicado quando o
// usuário não filtra). Reaproveitado aqui SÓ para exibir esse período de forma
// explícita no painel de Filtros (achado da avaliação de 23/08 — "período
// implícito, não sinalizado ao usuário") — leitura pura, nenhum cálculo novo.
import { periodoPadrao } from '@/lib/dashboardEngine';
// DASHBOARD EXPERIENCE REFINEMENT (2026-08-24) — funil comercial real,
// mesma fonte (`dados.graficos.leadsPipeline`) do gráfico de barras que
// existia neste slot; só a forma visual muda (ver comentário no render,
// seção "Leads", abaixo, e `funilComercial.js` para o porquê do bucket
// "Outros" — nenhum lead real é omitido).
import { montarFunilComercial } from '@/lib/dashboardGL003/funilComercial.js';
import { FunilComercialVisual, FilaAcaoLista } from '@/components/dashboardGL003/painelPrimitivos.jsx';
// DASHBOARD EXPERIENCE REFINEMENT (2026-08-24) — Fila de Ação (Operacional):
// `montarFilaAcao` é PURO (zero IO); `useAlertas` é o MESMO hook que
// `AlertasPage.jsx` já usa para a Central de Alertas real — nenhuma fonte
// nova, só reaproveitada aqui como "única verdade dos dados" (seção 3 da
// missão) em vez de duplicar/inventar uma contagem própria.
import { montarFilaAcao } from '@/lib/dashboardGL003/filaAcao.js';
import { useAlertas } from '@/hooks/useAlertas';
// FASE 5B — Realtime Dashboard, primeiro fluxo do domínio (Night Shift,
// 27/08/2026): mesmo padrão comprovado em CoberturaView.jsx/RecebimentosPage.jsx/
// PagamentosPage.jsx/AlertasPage.jsx — auditoria própria em CHECKPOINT-09.
// Menor circuito vertical real (diretiva "não integrar todos os widgets
// simultaneamente"): assina APENAS `recebimentos_clientes` — a mesma
// collection já coberta pelo consumidor in-process existente
// (`dashboardService.registrarConsumidorDashboard`, Fase 3, que já invalida
// `dashboardCache` em `RecebimentoEfetuado`/`PagamentoEfetuado`/
// `EscalaGerada`). Widget representativo escolhido: card "Receita Recebida"
// (`dados.receita.recebida`, seção Financeiro) — KPI derivado diretamente de
// `recebimentos`, já auditado e comprovado em CHECKPOINT-06.
import { useRealtimeSubscription } from '@/hooks/useRealtimeSubscription';
import { createSequenceGuard } from '@/lib/realtimeFoundation/sequenceGuard';
import { logInfo } from '@/lib/realtimeFoundation/logger';
import { invalidarCacheDashboard } from '@/services/dashboardService';

// ─── TASK-DASH-002 — Plataforma Oficial de Dashboards (rota única) ───────────
// Esta é a ÚNICA página de Dashboard do sistema (substitui definitivamente o
// DashboardPage legado e o DashboardExecutivoPage criado na EPIC-DASH-001,
// ambos removidos). Consome EXCLUSIVAMENTE `dashboardService` — nunca
// `dashboardEngine` diretamente — e renderiza suas seções conforme o layout
// ativo (`dashboardLayouts/{executivo,operacional,empresaHoje}.js`),
// escolhido por perfil/permissão, nunca por página duplicada. Todo cálculo
// permanece 100% em `dashboardEngine`; este arquivo só decide QUAIS seções
// (já calculadas) mostrar, na ordem definida pelo layout.

const ICONES_LAYOUT = { BarChart2, ClipboardList, Home };

const FILTROS_VAZIOS = {
  dataInicio: '', dataFim: '', centroCustoId: '', pacienteId: '',
  contratoId: '', competenciaId: '', status: '', origem: '',
};

// WAVE — Refatoração UI Analytics (2026-08-02), §4: rótulo humano de cada
// campo de filtro, usado nos chips do novo painel de filtros.
const FILTRO_LABELS = {
  dataInicio: 'De', dataFim: 'Até', centroCustoId: 'Centro de Custo',
  pacienteId: 'Paciente', contratoId: 'Contrato', competenciaId: 'Competência',
  status: 'Status', origem: 'Origem',
};

// Sprint 1 — Dashboard · UI Polish (2026-07-30, item DASH-06): grid ÚNICO de
// KPI para todas as seções. Antes, cada seção calibrava `lg:grid-cols-N`
// manualmente para o número exato de cards (6/3/5/6/5 colunas), fazendo a
// largura do MESMO card variar de seção para seção ao rolar a página — e
// deixando Financeiro (8 cards em grid de 6) com a 2ª linha 2/6 preenchida.
// Classe compartilhada conforme solução homologada no
// UI_POLISH_CORRECTIONS_BACKLOG.md. (O grid de Alertas NÃO usa esta classe:
// alertas são tiles largos de texto, não cards de KPI.)
const KPI_GRID = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3';

// WAVE UX-001 (2026-08-02), ETAPA 2/4 do escopo: hierarquia de 3 níveis
// visuais (Principal/Secundário/Informativo) para os indicadores de destaque
// da Faixa 1 (ver `kpiHierarquia` e `brief`, mais abaixo) — e identidade
// própria por Dashboard, já que cada layout tende a promover um grupo
// diferente a "Principal":
//   executivo    → financeiro   (saúde financeira é o sinal mais crítico da visão estratégica completa)
//   operacional  → competencias (o que está "em apuração" é o que exige ação HOJE — foco da coordenação)
//   empresaHoje  → contratos    (proxy mais direto do estado atual do negócio, pra leitura rápida)
// Se o grupo designado não estiver disponível no layout ativo (perfil sem
// aquele KPI), cai no primeiro disponível em `ORDEM_PRIORIDADE_KPI`. Nenhum
// indicador novo é calculado aqui — só uma ordem de prioridade de leitura
// sobre os mesmos 5 grupos que a tela já mostrava.
const KPI_PRINCIPAL_POR_LAYOUT = {
  executivo: 'financeiro',
  operacional: 'competencias',
  empresaHoje: 'contratos',
};
const ORDEM_PRIORIDADE_KPI = ['financeiro', 'competencias', 'contratos', 'comercial', 'leads'];

const SEVERIDADE_UI = {
  [SEVERIDADE.CRITICO]: { label: 'Crítico', icon: AlertOctagon, variant: 'danger' },
  [SEVERIDADE.ALTO]:    { label: 'Alto',    icon: AlertTriangle, variant: 'warning' },
  [SEVERIDADE.MEDIO]:   { label: 'Médio',   icon: AlertCircle,  variant: 'info' },
  [SEVERIDADE.BAIXO]:   { label: 'Baixo',   icon: Info,         variant: 'neutral' },
};

const PIZZA_STATUS_LABEL = {
  rascunho: 'Rascunho', enviada: 'Enviada', em_negociacao: 'Em negociação',
  aprovada: 'Aprovada', rejeitada: 'Rejeitada', expirada: 'Expirada', convertida: 'Convertida',
  aberta: 'Aberta', em_apuracao: 'Em apuração', fechada: 'Fechada', reaberta: 'Reaberta', cancelada: 'Cancelada',
};

// FASE 1 (WAVE DASHBOARD IMPLEMENTATION, 2026-08-03), item 1.4 — Design
// Review achado 3.18 (bug real, confirmado por screenshot): o gráfico
// "Pipeline Comercial (Leads por Status)" mostrava o status cru do banco
// ("em_contato") com `capitalizarPrimeiraLetra`, que só maiúscula a 1ª letra
// e NÃO remove o `_` do enum — resultado: "Em_contato" na tela, em vez de
// "Contato Inicial". Causa raiz: `capitalizarPrimeiraLetra` foi desenhado
// para valores de texto livre (ex.: origem de Lead: "manual", "workflow"),
// nunca para os 11 status oficiais do Pipeline (`STATUS_LEAD`), que têm seu
// próprio vocabulário e já são rotulados em outras telas (`LeadsPage.jsx`,
// via catálogo `leads_catalogos`/`useLeadCatalogos`). Mapa estático aqui
// (mesmo padrão de `PIZZA_STATUS_LABEL`, acima) — não usa o catálogo
// dinâmico de `LeadsPage` para não introduzir uma nova consulta/hook nesta
// tela (fora do escopo desta FASE, que não altera hooks/consultas);
// registrado como pendência de consistência de longo prazo no relatório
// desta Wave. `sem_status` cobre o fallback de `serieLeadsPipeline`
// (`dashboardEngine/indicators.js`) para leads sem status preenchido.
const STATUS_LEAD_LABEL = {
  [STATUS_LEAD.NOVO_LEAD]: 'Novo Lead',
  [STATUS_LEAD.CONTATO_INICIAL]: 'Contato Inicial',
  [STATUS_LEAD.ESTUDO_COMERCIAL]: 'Estudo Comercial',
  [STATUS_LEAD.PROPOSTA_RASCUNHO]: 'Proposta (Rascunho)',
  [STATUS_LEAD.PROPOSTA_ENVIADA]: 'Proposta Enviada',
  [STATUS_LEAD.NEGOCIACAO]: 'Negociação',
  [STATUS_LEAD.CONTRATO_RASCUNHO]: 'Contrato (Rascunho)',
  [STATUS_LEAD.CONTRATO_VIGENTE]: 'Contrato Vigente',
  [STATUS_LEAD.GANHO]: 'Ganho',
  [STATUS_LEAD.PERDIDO]: 'Perdido',
  [STATUS_LEAD.CANCELADO]: 'Cancelado',
  sem_status: 'Sem status',
};

/** Replica o efeito visual do `className="capitalize"` (CSS `text-transform`)
 *  usado nos eixos de categoria dos gráficos legados de Leads — os
 *  componentes de gráfico oficiais da Sprint B3 não expõem `className` nos
 *  ticks do eixo, então a capitalização é aplicada aqui, no dado em si, para
 *  preservar exatamente a mesma aparência (ex.: "manual" → "Manual"). */
function capitalizarPrimeiraLetra(str) {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * BUGFIX (2026-08-23, auditoria "bater dados do Dashboard com Leads/
 * Propostas/Contratos" a pedido do usuário): mesma classe de bug do achado
 * 3.18 acima ("em_contato" cru na tela), só que nos gráficos "Leads por
 * Origem"/"Leads por Responsável" — quando o Lead não tem origem/responsável
 * preenchido, `dashboardEngine/indicators.js` usa o fallback `'sem_origem'`/
 * `'sem_responsavel'` (snake_case) como chave de agrupamento; passado por
 * `capitalizarPrimeiraLetra` (que só maiúscula a 1ª letra, não mexe no `_`),
 * vira "Sem_origem" na tela — e "Leads por Responsável" nem tinha
 * `capitalizarPrimeiraLetra`, mostrava "sem_responsavel" cru. Este helper
 * troca `_` por espaço e capitaliza cada palavra — cobre o fallback E
 * qualquer origem real em snake_case (ex.: "trafego_pago" → "Trafego Pago"),
 * sem precisar de um catálogo/consulta nova (fora do escopo desta correção).
 */
function formatarRotuloSnakeCase(str) {
  if (!str) return str;
  return String(str).split('_').filter(Boolean).map(capitalizarPrimeiraLetra).join(' ');
}

/** WAVE UX-001 (2026-08-02) — pequeno utilitário de concordância, usado só
 *  pelo Executive Brief (ver `brief`, abaixo) para não escrever "1 contratos
 *  ativos" ou "2 competência está". Puramente de apresentação — não calcula
 *  nem consulta nada. */
function plural(n, singular, pluralForm) {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

/** Exporta uma tabela simples para CSV — mesma técnica client-side já usada
 *  em outras telas do sistema (ex.: ConferenciaCompetenciaPage). Não é um
 *  "novo layout" de relatório — apenas um dump tabular dos dados já exibidos. */
function exportarCSV(nomeArquivo, cabecalhos, linhas) {
  const linhaCsv = (arr) => arr.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';');
  const conteudo = [linhaCsv(cabecalhos), ...linhas.map(linhaCsv)].join('\n');
  const blob = new Blob([`﻿${conteudo}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Cabeçalho único da tabela de indicadores exportada — mesma primeira linha
// para CSV e Excel (ver `construirLinhasIndicadoresDashboard` abaixo).
const CABECALHOS_INDICADORES_DASHBOARD = ['Indicador', 'Valor'];

/** Hotfix — Exportação Excel do Dashboard (2026-07-30, homologado pelo PO):
 *  fonte ÚNICA da lista de indicadores exportados, usada tanto por
 *  `handleExportarCSV` quanto por `handleExportarExcel` — extraída do que
 *  já era montado inline dentro de `handleExportarCSV` (nenhum valor, nome
 *  de campo ou formatação mudou; só deixou de estar duplicado). Nenhum
 *  cálculo acontece aqui — só leitura direta dos campos já retornados por
 *  `dashboardService`/`dashboardEngine` (`dados`, já refletindo os filtros
 *  aplicados na última busca) e formatação de exibição (`formatCurrency`/
 *  `formatPercent`/`formatDate`, as mesmas de sempre). */
function construirLinhasIndicadoresDashboard(dados) {
  return [
    ['Período', `${formatDate(dados.periodo.dataInicio)} a ${formatDate(dados.periodo.dataFim)}`],
    ['Número de propostas', dados.comercial.numeroPropostas],
    ['Propostas abertas', dados.comercial.propostasAbertas],
    ['Propostas aprovadas', dados.comercial.propostasAprovadas],
    ['Taxa de conversão', formatPercent(dados.comercial.taxaConversao * 100)],
    ['Valor total proposto', formatCurrency(dados.comercial.valorTotalProposto)],
    ['Valor médio da proposta', formatCurrency(dados.comercial.valorMedioProposta)],
    ['Contratos ativos', dados.contratos.contratosAtivos],
    ['Contratos encerrados', dados.contratos.contratosEncerrados],
    ['Novos contratos', dados.contratos.novosContratos],
    ['Competências abertas', dados.competencias.abertas],
    ['Competências em apuração', dados.competencias.emApuracao],
    ['Competências fechadas', dados.competencias.fechadas],
    ['Competências reabertas', dados.competencias.reabertas],
    ['Competências canceladas', dados.competencias.canceladas],
    ['Leads — total no funil', dados.leads.totalLeads],
    ['Leads — novos no período', dados.leads.novosNoPeriodo],
    ['Leads — ganhos', dados.leads.ganhos],
    ['Leads — perdidos', dados.leads.perdidos],
    ['Leads — taxa de conversão', formatPercent(dados.leads.taxaConversao * 100)],
    ['Leads — tempo médio (dias)', dados.leads.tempoMedioDias.toFixed(1)],
    ['Receita prevista', formatCurrency(dados.receita.prevista)],
    ['Receita realizada', formatCurrency(dados.receita.realizada)],
    ['Receita recebida', formatCurrency(dados.receita.recebida)],
    ['Valor pago', formatCurrency(dados.pagamento.valorPago)],
    ['Valor pendente', formatCurrency(dados.pagamento.valorPendente)],
    ['Adiantamentos', formatCurrency(dados.pagamento.adiantamentos)],
    ['Despesas', formatCurrency(dados.pagamento.despesas)],
    ['Margem bruta', formatCurrency(dados.margem.bruta)],
    ['Margem operacional', formatCurrency(dados.margem.operacional)],
  ];
}

/** Nome de arquivo compartilhado por CSV/Excel — mesmo padrão de sempre
 *  (`dashboard-{layoutId}_{inicio}_{fim}`), só a extensão muda. */
function nomeBaseExportacaoDashboard(layout, dados) {
  return `dashboard-${layout?.id || 'geral'}_${dados.periodo.dataInicio}_${dados.periodo.dataFim}`;
}

// FASE 5B: mesmo valor usado em todas as integrações Realtime anteriores —
// sem medição própria de rajada do Dashboard ainda; ponto de atenção já
// registrado (CHECKPOINT-05R §3.7, herdado).
const DEBOUNCE_REFETCH_MS = 400;

const DashboardPage = () => {
  const { role } = useAuth();
  const layoutsDisponiveis = useMemo(() => listarLayoutsDisponiveis(role), [role]);

  // Fase 1.6 (Etapa 4): layout ativo agora persiste via Configuration Engine
  // (preferences.dashboard.layoutAtivoId) em vez de um useState local, que
  // perdia a seleção a cada reload (achado da auditoria 2026-07-19). Sem
  // efeito de "auto-gravação" no mount: se o id salvo não existir mais para
  // o perfil atual (ex.: troca de role), o fallback abaixo já resolve para
  // o primeiro layout disponível — só grava quando o usuário clica em um
  // botão de layout (ver seletor mais abaixo).
  // Etapa 11 (Refatoração da Personalização, 2026-07-24 — auditoria de
  // hardcodes): `companyIdentity` (já fornecido por PreferencesProvider,
  // ver Etapa 4) substitui o "Doce Cuidado" fixo no <title> da aba do
  // navegador abaixo. Referência ao PRODUTO ("Salutis Care OS") não existe
  // nesta tela e não foi introduzida — só a referência institucional foi
  // trocada, conforme diretriz do usuário.
  const { preferences, updatePreference, companyIdentity } = usePreferences();
  const layoutAtivoId = preferences?.dashboard?.layoutAtivoId ?? null;
  const setLayoutAtivoId = (id) => updatePreference('dashboard.layoutAtivoId', id);

  // BUSCA GLOBAL — FASE FINAL: ao chegar via um resultado da Busca com
  // `?aba=<layoutId>`, aplica esse layout (gravando na preferência, como um
  // clique manual faria) uma única vez por navegação. Não sobrescreve a
  // preferência salva quando não há `?aba=` na URL.
  const [searchParams, setSearchParams] = useSearchParams();
  const abaDaUrl = searchParams.get('aba');
  useEffect(() => {
    if (abaDaUrl && layoutsDisponiveis.some((l) => l.id === abaDaUrl) && abaDaUrl !== layoutAtivoId) {
      setLayoutAtivoId(abaDaUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abaDaUrl, layoutsDisponiveis]);

  // Seleção manual (clique no seletor de layouts) também reflete na URL, para
  // que a Busca Global e o compartilhamento de link apontem para o layout
  // correto.
  const selecionarLayout = useCallback((id) => {
    setLayoutAtivoId(id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('aba', id);
      return next;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setSearchParams]);

  const layout = layoutsDisponiveis.find(l => l.id === layoutAtivoId) || layoutsDisponiveis[0] || null;
  const c = layout?.componentes || {};
  const temKpi = (grupo) => c.kpis?.includes(grupo);
  const temGrafico = (chave) => c.graficos?.includes(chave);
  const temTabela = (chave) => c.tabelas?.includes(chave);

  const [filtros, setFiltros] = useState(FILTROS_VAZIOS);
  // GL-004 (2026-08-24) — mesmo seletor de período com presets já usado em
  // Leads/Propostas/Contratos (`PeriodoFilterField`/`usePeriodoFiltro.js`,
  // 23/08), trazido para o Dashboard (achado da avaliação de vídeo: "painel
  // de Filtros do Dashboard ainda usa datepicker cru, inconsistente com o
  // resto do sistema"). Estado só de apresentação — `filtros.dataInicio`/
  // `filtros.dataFim` continuam sendo os únicos valores que `carregar()`/
  // `dashboardService` recebem (nenhuma mudança de contrato com o backend);
  // `resolverPeriodo` só traduz o preset escolhido para essas duas datas.
  const [periodoPreset, setPeriodoPreset] = useState('todos');
  const [periodoInicioManual, setPeriodoInicioManual] = useState('');
  const [periodoFimManual, setPeriodoFimManual] = useState('');
  const aplicarPeriodo = (preset, inicioManual = periodoInicioManual, fimManual = periodoFimManual) => {
    const { inicio, fim } = resolverPeriodo(preset, inicioManual, fimManual);
    setFiltros(p => ({ ...p, dataInicio: inicio || '', dataFim: fim || '' }));
  };
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(true);
  // FASE 5B: geração monotônica para descartar respostas obsoletas — mesmo
  // padrão de CoberturaView.jsx/RecebimentosPage.jsx/PagamentosPage.jsx/
  // AlertasPage.jsx. Necessário aqui porque `carregar()` pode ser disparado
  // por múltiplas origens concorrentes: aplicar/limpar filtros (já existia)
  // e agora também por evento Realtime (debounced) — sem o guard, a
  // resposta mais lenta poderia sobrescrever o estado mais recente.
  const guardRef = useRef(createSequenceGuard());
  // GL-003 (2026-08-24, escopo ajustado — "refinamento visual aditivo", ver
  // docs/dashboard/GL003_DASHBOARDS_REFATORACAO_FECHAMENTO.md §3): até aqui
  // uma falha de rede/backend (`!resultado.ok` ou `catch`) e um resultado
  // genuinamente vazio (filtro sem nenhum registro) caíam na MESMA tela —
  // "Nenhum dado disponível para os filtros selecionados." — apagando o
  // sinal de "algo quebrou, tente de novo" atrás de uma mensagem que sugere
  // "seu filtro não encontrou nada". Nenhuma chamada nova: mesma resposta de
  // `buscarDashboardExecutivo` já tratada em `carregar`, só passa a guardar
  // a distinção que já existia ali (branch `!resultado.ok`/`catch`) num
  // estado próprio, para o render (abaixo) escolher o estado certo —
  // reaproveita `WidgetErrorState`, o mesmo primitivo de erro já usado pelos
  // outros widgets desta própria tela (nenhum componente novo).
  const [erroCarregamento, setErroCarregamento] = useState(null);
  const [opcoes, setOpcoes] = useState({ contratos: [], competencias: [], centrosCusto: [] });
  // WAVE — Refatoração UI Analytics (2026-08-02), §4: painel de filtros
  // (Sheet) controlado — aberto pelo botão "Filtros · N", fechado ao
  // aplicar. Estado só de apresentação; não interfere em `filtros`/`dados`.
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);

  // Opções de filtro (Contrato/Competência/Centro de Custo) — busca leve e
  // independente, uma única vez, apenas para rotular os seletores.
  useEffect(() => {
    buscarOpcoesFiltroDashboard()
      .then(setOpcoes)
      .catch(() => setOpcoes({ contratos: [], competencias: [], centrosCusto: [] }));
  }, []);

  const carregar = useCallback(async (filtrosAtuais) => {
    const geracao = guardRef.current.next();
    setLoading(true);
    setErroCarregamento(null);
    try {
      const filtrosSemVazios = Object.fromEntries(
        Object.entries(filtrosAtuais).filter(([, v]) => v !== '' && v != null)
      );
      // Mesma chamada, independentemente do layout ativo — todos os layouts
      // compartilham exatamente o mesmo resultado de dashboardEngine
      // (nenhuma consulta/agregação duplicada por layout).
      const resultado = await buscarDashboardExecutivo(filtrosSemVazios);
      if (!guardRef.current.isCurrent(geracao)) return; // resposta obsoleta — descartada
      if (!resultado.ok) {
        const mensagem = resultado.erro?.mensagem || 'Erro ao carregar o Dashboard.';
        toast.error(mensagem);
        setDados(null);
        setErroCarregamento(mensagem);
        return;
      }
      setDados(resultado.dados);
    } catch (e) {
      if (!guardRef.current.isCurrent(geracao)) return;
      const mensagem = e.message || 'Erro ao carregar o Dashboard.';
      toast.error(mensagem);
      setDados(null);
      setErroCarregamento(mensagem);
    } finally {
      if (guardRef.current.isCurrent(geracao)) setLoading(false);
    }
  }, []);

  useEffect(() => { carregar(filtros); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // FASE 5B — INTEGRAÇÃO REALTIME DASHBOARD (Night Shift, 27/08/2026);
  // AMPLIADO em SYNC HARDENING (Night Shift, 27/08/2026, item 5 do plano de
  // migração SYNC-HARDENING-01 §4) para fechar o gap Classe C identificado:
  // `dashboardService.registrarConsumidorDashboard()` (DomainEventBus,
  // in-process, Fase 3) assina 3 eventos — `RecebimentoEfetuado`,
  // `PagamentoEfetuado`, `EscalaGerada` — mas só `RecebimentoEfetuado` tinha
  // cobertura Realtime Foundation (cross-client) até esta rodada.
  //
  //   mutação real em `recebimentos_clientes` (useRecebimentos.registrarRecebimento,
  //   já comprovada em CHECKPOINT-06) OU em `pagamentos_cuidadoras`
  //   (usePagamentos, mesma collection já coberta por PagamentosPage.jsx
  //   desde CHECKPOINT-07) OU em `atendimentos` (geração/edição de escala,
  //   mesma collection já coberta por CoberturaView.jsx) → PocketBase →
  //   Realtime Foundation (Fase 4, sem alteração) → invalidarCacheDashboard()
  //   (mesma função já usada pelo consumidor in-process de Fase 3) →
  //   refetch debounced (`carregar`) → `buscarDashboardExecutivo` (cache já
  //   invalidado, busca real no PocketBase) → `dashboardEngine` recomputa →
  //   widgets financeiros/operacionais atualizados.
  //
  // ACHADO (SYNC-HARDENING-01 §2): `PagamentoEfetuado` (o evento de domínio
  // em si) nunca é publicado por nenhum código de produção — só declarado/
  // assinado, mas jamais disparado (`eventBus.publish(pagamentoEfetuado(...))`
  // não tem nenhuma chamada real no repositório). Ou seja, o consumidor
  // DomainEventBus do Dashboard para pagamentos já estava morto ANTES desta
  // missão, tanto para convergência local quanto cross-client — a assinatura
  // Realtime em `pagamentos_cuidadoras` abaixo é a PRIMEIRA cobertura real
  // (local ou cross-client) que este dado já teve.
  //
  // ESCOPO (diretiva "não integrar todos os widgets simultaneamente"):
  // apenas as 3 collections que já tinham consumidor Classe C explícito em
  // `registrarConsumidorDashboard()` ganham assinatura aqui. Os outros
  // recursos que o Dashboard agrega (contratos, competências, despesas,
  // adiantamentos, propostas, leads) NÃO ganham assinatura Realtime própria
  // nesta entrega — ver CHECKPOINT-09/SYNC-HARDENING-01 para o mapa de
  // dependências completo.
  //
  // INVALIDAÇÃO: reaproveita integralmente `invalidarCacheDashboard()` (Fase
  // 3, já usada pelo DomainEventBus in-process) — nenhum mecanismo de cache
  // novo ou paralelo. Como a chave de cache é por PERÍODO (não por recurso),
  // não há granularidade abaixo disso para invalidar seletivamente; a
  // "invalidação seletiva" real aqui é a de ESCOPO (só as 3 collections que
  // realmente alimentam o Dashboard acionam isto — não um recompute a cada
  // mutação de qualquer uma das 8 fontes agregadas).
  //
  // Handler/timer de debounce COMPARTILHADO entre as 3 collections (mesmo
  // padrão já provado em CoverageProvider.js/FinanceiroProvider.js/
  // CoberturaView.jsx/FluxoCaixaPage.jsx nesta missão) — uma rajada em
  // qualquer combinação delas gera no máximo 1 refetch do Dashboard, nunca
  // 2 ou 3. O payload do evento Realtime NUNCA é lido como estado — só
  // dispara invalidação + refetch real via `carregar` (mesma função já
  // usada pelos filtros).
  const refetchTimeoutRef = useRef(null);
  const agendarRefetchDashboard = useCallback((origem) => {
    logInfo('Evento Realtime recebido — invalidação + refetch do Dashboard agendados', {
      consumidor: 'DashboardPage',
      origem,
    });
    invalidarCacheDashboard();
    if (refetchTimeoutRef.current) clearTimeout(refetchTimeoutRef.current);
    refetchTimeoutRef.current = setTimeout(() => {
      refetchTimeoutRef.current = null;
      carregar(filtros);
    }, DEBOUNCE_REFETCH_MS);
  }, [carregar, filtros]);

  useRealtimeSubscription('recebimentos_clientes', '*', () => agendarRefetchDashboard('recebimentos_clientes'));
  useRealtimeSubscription('pagamentos_cuidadoras', '*', () => agendarRefetchDashboard('pagamentos_cuidadoras'));
  useRealtimeSubscription('atendimentos', '*', () => agendarRefetchDashboard('atendimentos'));

  useEffect(() => () => {
    if (refetchTimeoutRef.current) {
      clearTimeout(refetchTimeoutRef.current);
      refetchTimeoutRef.current = null;
    }
  }, []);

  // DASHBOARD EXPERIENCE REFINEMENT (2026-08-24), seção 12 — estado
  // "Partial": Fila de Ação (Operacional) busca de uma fonte INDEPENDENTE
  // (`alertasService.contarAtivosPorTipo`, via `useAlertas`) — se essa
  // consulta falhar, o resto do Dashboard (KPIs/gráficos já buscados por
  // `carregar`, acima) continua funcionando normalmente; só o bloco da Fila
  // de Ação mostra seu próprio estado de erro (ver render, mais abaixo).
  // Buscada uma única vez por carregamento de página (não depende de
  // `filtros` — mesma convenção do header global, que também não filtra
  // por período).
  const { getAlertasCount } = useAlertas();
  const [contagemAlertas, setContagemAlertas] = useState(null);
  const [loadingFilaAcao, setLoadingFilaAcao] = useState(true);
  const [erroFilaAcao, setErroFilaAcao] = useState(null);
  useEffect(() => {
    let cancelado = false;
    setLoadingFilaAcao(true);
    getAlertasCount()
      .then((contagem) => { if (!cancelado) { setContagemAlertas(contagem); setErroFilaAcao(null); } })
      .catch((e) => { if (!cancelado) setErroFilaAcao(e.message || 'Erro ao carregar a Fila de Ação.'); })
      .finally(() => { if (!cancelado) setLoadingFilaAcao(false); });
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const filaAcao = useMemo(() => montarFilaAcao(contagemAlertas || {}), [contagemAlertas]);

  const aplicarFiltros = () => carregar(filtros);
  const limparFiltros = () => {
    setFiltros(FILTROS_VAZIOS);
    // GL-004 (2026-08-24) — o preset de período vive fora de `filtros`
    // (mesmo padrão de Leads/Propostas/Contratos), então "Limpar" precisa
    // resetá-lo explicitamente, senão o painel reabriria mostrando o preset
    // antigo (ex.: "Este mês") já sem nenhum filtro de fato aplicado.
    setPeriodoPreset('todos');
    setPeriodoInicioManual('');
    setPeriodoFimManual('');
    carregar(FILTROS_VAZIOS);
  };

  // GL-004 (2026-08-24) — período efetivo mostrado ao usuário mesmo quando
  // nenhum filtro foi escolhido (`preset==='todos'`): o backend aplica os
  // últimos 6 meses por padrão (`periodoPadrao()`, `dashboardEngine/
  // aggregator.js`) de forma silenciosa. Achado da avaliação de vídeo de
  // 23/08: "período implícito, não sinalizado ao usuário" — Seção 11 da
  // missão GL-004 exige que o período fique sempre explícito.
  const periodoEfetivo = useMemo(() => {
    if (periodoPreset !== 'todos') return { dataInicio: filtros.dataInicio, dataFim: filtros.dataFim };
    return periodoPadrao();
  }, [periodoPreset, filtros.dataInicio, filtros.dataFim]);

  // WAVE — Refatoração UI Analytics (2026-08-02), §4: chips removíveis do
  // painel de filtros — mesmos valores de `filtros`, só resolvidos pro
  // rótulo legível (ex.: id de contrato → nome do contrato via `opcoes`).
  // GL-004 (2026-08-24) — `dataInicio`/`dataFim` agora saem como UM chip
  // "Período" (rótulo do preset escolhido), não mais 2 chips separados
  // "De"/"Até" — mais legível e consistente com o novo seletor de presets.
  const filtrosAtivos = useMemo(() => {
    const resolverValor = (chave, valor) => {
      if (chave === 'centroCustoId') return opcoes.centrosCusto.find(o => o.id === valor)?.label ?? valor;
      if (chave === 'contratoId') return opcoes.contratos.find(o => o.id === valor)?.label ?? valor;
      if (chave === 'competenciaId') return opcoes.competencias.find(o => o.id === valor)?.label ?? valor;
      return valor;
    };
    const chipsPeriodo = periodoPreset !== 'todos'
      ? [{ chave: 'periodo', label: `Período: ${PRESETS_PERIODO.find(p => p.id === periodoPreset)?.label || periodoPreset}` }]
      : [];
    const outrosChips = Object.entries(filtros)
      .filter(([chave, v]) => chave !== 'dataInicio' && chave !== 'dataFim' && v !== '' && v != null)
      .map(([chave, valor]) => ({ chave, label: `${FILTRO_LABELS[chave]}: ${resolverValor(chave, valor)}` }));
    return [...chipsPeriodo, ...outrosChips];
  }, [filtros, opcoes, periodoPreset]);

  // Remoção de um filtro isolado (chip) já reaplica a busca — diferente do
  // botão "Aplicar filtros" do painel, que é para edição em lote.
  const removerFiltro = (chave) => {
    if (chave === 'periodo') {
      setPeriodoPreset('todos');
      setPeriodoInicioManual('');
      setPeriodoFimManual('');
      const proximo = { ...filtros, dataInicio: '', dataFim: '' };
      setFiltros(proximo);
      carregar(proximo);
      return;
    }
    const proximo = { ...filtros, [chave]: '' };
    setFiltros(proximo);
    carregar(proximo);
  };

  // Cor explícita por fatia (Sprint B5): preserva a paleta de 8 cores já em
  // uso (`CHART_COLORS.pie`), em vez de depender da ordem categórica default
  // do PieChart oficial — que recolocaria as cores erradas nesta série.
  const pieDados = useMemo(() => {
    if (!dados) return [];
    return dados.graficos.conversaoPropostas.map((d, i) => ({
      name: PIZZA_STATUS_LABEL[d.status] || d.status,
      value: d.quantidade,
      color: CHART_COLORS.pie[i % CHART_COLORS.pie.length],
    }));
  }, [dados]);

  // Sprint B5 (Etapa 7 — Performance): séries/colunas/linhas dos gráficos e
  // tabelas migrados, memoizadas para não gerar arrays/objetos novos a cada
  // render — os componentes oficiais de gráfico/widget são `React.memo`, mas
  // sem isso continuariam re-renderizando a cada digitação nos filtros
  // (mesmo comportamento — ou pior — que o baseline, que não memoizava nada).
  const seriesReceitaPorMes = useMemo(() => ([
    { dataKey: 'previsto', name: 'Previsto', color: CHART_COLORS.azul },
    { dataKey: 'recebido', name: 'Recebido', color: CHART_COLORS.lucro },
  ]), []);
  const seriesPagamentoPorMes = useMemo(() => ([
    { dataKey: 'pago', name: 'Pago', color: CHART_COLORS.custo },
    { dataKey: 'pendente', name: 'Pendente', color: CHART_COLORS.amarelo },
  ]), []);
  const seriesMargemPorMes = useMemo(() => ([
    { dataKey: 'margemBruta', name: 'Margem Bruta', color: CHART_COLORS.margem },
    { dataKey: 'margemOperacional', name: 'Margem Operacional', color: CHART_COLORS.azul },
  ]), []);
  const seriesNovosContratosPorMes = useMemo(() => ([
    { dataKey: 'quantidade', name: 'Novos Contratos', color: CHART_COLORS.primary },
  ]), []);
  // DASHBOARD EXPERIENCE REFINEMENT (2026-08-24) — `seriesCompetenciasPorStatus`
  // removida junto com o gráfico "Competências por Status" (ver comentário
  // no render, seção "Competências", abaixo — duplicava os 5 KPI cards).
  const seriesLeadsPorOrigem = useMemo(() => ([
    { dataKey: 'quantidade', name: 'Leads', color: CHART_COLORS.primary },
  ]), []);
  const seriesLeadsPorResponsavel = useMemo(() => ([
    { dataKey: 'quantidade', name: 'Leads', color: CHART_COLORS.azul },
  ]), []);
  // DASHBOARD EXPERIENCE REFINEMENT (2026-08-24) — `seriesLeadsPipeline`
  // (config de série do VizBarChart) removida: o gráfico "Pipeline
  // Comercial" virou funil (`FunilComercialVisual`, ver `funilComercial`
  // abaixo), que não usa mais o formato `series` do Recharts.

  // WAVE UX-003 (2026-08-02) — BLOCO 1 do Cockpit Executivo: "4 KPIs
  // principais. Somente. Nada além disso." A Wave anterior (UX-002) ainda
  // tinha uma 2ª faixa de "KPIs secundários" (o 5º grupo, quando existia)
  // logo abaixo do Brief — removida nesta Wave: nenhum dado se perde, o
  // mesmo indicador (ex.: "Leads no Funil") já aparece, com mais detalhe,
  // dentro do próprio bloco "Visão por área" (BLOCO 3, seção Leads) — só
  // deixou de ser duplicado no topo da página. `kpiHierarquia` agora só
  // calcula (e só retorna) os até-4 "principais". A causa raiz do problema
  // "card esticado pra 100% da largura" (identificada na WAVE UX-002) segue
  // corrigida: TODOS os principais vivem juntos num único grid responsivo,
  // nunca um card solto fora de um grid.
  const kpiHierarquia = useMemo(() => {
    if (!dados) return { principais: [] };
    const porGrupo = {};
    if (temKpi('comercial')) {
      porGrupo.comercial = { key: 'comercial', title: 'Propostas Abertas', value: dados.comercial.propostasAbertas, icon: FileTextIcon, status: 'warning', subtitle: `${dados.comercial.numeroPropostas} proposta(s) no período` };
    }
    if (temKpi('contratos')) {
      porGrupo.contratos = { key: 'contratos', title: 'Contratos Ativos', value: dados.contratos.contratosAtivos, icon: Users, status: 'success', subtitle: `${dados.contratos.novosContratos} novo(s) no período` };
    }
    if (temKpi('competencias')) {
      porGrupo.competencias = { key: 'competencias', title: 'Competências em Apuração', value: dados.competencias.emApuracao, icon: Layers, status: 'warning', subtitle: `${dados.competencias.abertas} aberta(s) · ${dados.competencias.fechadas} fechada(s)` };
    }
    if (temKpi('financeiro')) {
      porGrupo.financeiro = { key: 'financeiro', title: 'Margem Operacional', value: formatCurrency(dados.margem.operacional), icon: Scale, status: dados.margem.operacional >= 0 ? 'success' : 'danger', subtitle: 'Resultado do período — receita menos custos e despesas' };
    }
    if (temKpi('leads')) {
      porGrupo.leads = { key: 'leads', title: 'Leads no Funil', value: dados.leads.totalLeads, icon: UserPlus, status: 'info', subtitle: `${dados.leads.novosNoPeriodo} novo(s) no período` };
    }

    const grupoDesejado = KPI_PRINCIPAL_POR_LAYOUT[layout.id];
    const chavePrincipal = (grupoDesejado && porGrupo[grupoDesejado])
      ? grupoDesejado
      : ORDEM_PRIORIDADE_KPI.find(g => porGrupo[g]);

    // Reordena para o grupo Principal vir primeiro, mantendo a mesma ordem
    // de prioridade geral para os demais.
    const ordemComPrincipalPrimeiro = chavePrincipal
      ? [chavePrincipal, ...ORDEM_PRIORIDADE_KPI.filter(g => g !== chavePrincipal)]
      : ORDEM_PRIORIDADE_KPI;
    const disponiveis = ordemComPrincipalPrimeiro.filter(g => porGrupo[g]);

    // BLOCO 1: só os "principais" (até 4) — o 5º grupo, quando existe, não
    // tem mais representação nesta faixa (ver comentário acima).
    return { principais: disponiveis.slice(0, 4).map(g => porGrupo[g]) };
  }, [dados, c.kpis, layout.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // WAVE UX-001 (2026-08-02), ETAPA 1 do escopo: frases de negócio corridas
  // por grupo de indicador, usadas originalmente só no Executive Brief.
  // WAVE UX-003 (2026-08-02) — extraídas para um useMemo próprio
  // (`frasesPorGrupo`), porque agora são reaproveitadas em DOIS lugares:
  // (1) o Executive Brief (BLOCO 1, manchete + linha de apoio) e (2) o
  // "mini resumo" de cada seção do BLOCO 3 ("Visão por área": KPIs → gráfico
  // → resumo, nesta ordem, por área — pedido explícito desta Wave). Mesmos
  // campos já calculados de sempre — nenhuma consulta nova, nenhum
  // indicador novo, só uma 2ª leitura do mesmo texto em outro lugar da
  // página.
  const frasesPorGrupo = useMemo(() => {
    if (!dados) return null;
    const { comercial, contratos, competencias, margem, leads } = dados;
    return {
      financeiro: margem.operacional >= 0
        ? `A operação fecha o período com margem operacional positiva de ${formatCurrency(margem.operacional)}.`
        : `Atenção: a margem operacional está negativa em ${formatCurrency(Math.abs(margem.operacional))} neste período.`,
      competencias: competencias.emApuracao > 0
        ? `${plural(competencias.emApuracao, 'competência está', 'competências estão')} em apuração, aguardando fechamento.`
        : 'Nenhuma competência pendente de apuração no momento.',
      contratos: `A base soma ${plural(contratos.contratosAtivos, 'contrato ativo', 'contratos ativos')}${contratos.novosContratos > 0 ? `, ${plural(contratos.novosContratos, 'novo', 'novos')} neste período` : ''}.`,
      comercial: `${plural(comercial.numeroPropostas, 'proposta comercial', 'propostas comerciais')} no período, com ${formatPercent(comercial.taxaConversao * 100)} de conversão.`,
      leads: `O funil comercial tem ${plural(leads.totalLeads, 'oportunidade', 'oportunidades')} em andamento.`,
    };
  }, [dados]);

  // WAVE UX-001 (2026-08-02), ETAPA 1 do escopo: Executive Brief em
  // linguagem de negócio corrida, substituindo o bloco anterior
  // (`resumoExecutivo.destaques`, frases técnicas fixas geradas por
  // `dashboardEngine`, tipo "Receita recebida: R$ 0.00 (prevista: R$
  // 0.00)."). Pensado pra leitura em poucos segundos: uma manchete (o sinal
  // mais crítico — mesmo grupo escolhido como "Indicador Principal" do
  // BLOCO 1) seguida de 1 frase de contexto corrido, sem listas.
  // WAVE UX-002 (2026-08-02) — o Brief tem no MÁXIMO 2 linhas: manchete +
  // UMA única frase de apoio. Os alertas saíram do Brief — viraram bloco
  // próprio (BLOCO 2).
  // WAVE UX-003 (2026-08-02) — "Continuar curto. Máximo: Título + 1 linha.
  // Nunca voltar a textos longos": comportamento já era exatamente esse
  // desde a UX-002, mantido sem alteração nesta Wave — só a fonte das
  // frases mudou (agora vem de `frasesPorGrupo`, acima, compartilhado com o
  // BLOCO 3).
  const brief = useMemo(() => {
    if (!dados || !c.resumoExecutivo || !frasesPorGrupo) return null;
    const { margem } = dados;

    const grupoDesejado = KPI_PRINCIPAL_POR_LAYOUT[layout.id];
    const chavePrincipal = (grupoDesejado && temKpi(grupoDesejado))
      ? grupoDesejado
      : ORDEM_PRIORIDADE_KPI.find(g => temKpi(g));

    // Só a PRÓXIMA frase disponível na ordem de prioridade — no máximo 1,
    // não a lista inteira das outras 4 áreas.
    const proximoGrupo = ORDEM_PRIORIDADE_KPI.find(g => g !== chavePrincipal && temKpi(g));

    const tone = chavePrincipal === 'financeiro'
      ? (margem.operacional >= 0 ? 'success' : 'danger')
      : 'neutral';
    const icone = tone === 'success' ? CheckCircle2 : tone === 'danger' ? AlertTriangle : Scale;

    return {
      manchete: chavePrincipal ? frasesPorGrupo[chavePrincipal] : null,
      linhaApoio: proximoGrupo ? frasesPorGrupo[proximoGrupo] : null,
      tone,
      icone,
      // WAVE UX-003 (2026-08-02) — expostos pra evitar DUPLICAÇÃO literal de
      // texto: o "mini resumo" de cada seção do BLOCO 3 (ver render abaixo)
      // usa a MESMA fonte de frases (`frasesPorGrupo`) que o Brief — sem
      // isso, a área escolhida como Principal (`grupoManchete`) e a
      // escolhida para a linha de apoio (`grupoApoio`) mostrariam,
      // literalmente, a MESMA frase 2x na página (uma vez no Brief, de
      // novo no resumo da própria seção). O render usa estes 2 campos pra
      // suprimir o resumo só nessas 2 áreas — as outras continuam com
      // resumo normalmente, já que ali a informação é genuinamente nova
      // (não repetida do Brief).
      grupoManchete: chavePrincipal,
      grupoApoio: proximoGrupo,
    };
  }, [dados, c.kpis, c.resumoExecutivo, layout.id, frasesPorGrupo]); // eslint-disable-line react-hooks/exhaustive-deps

  // WAVE UX-003 (2026-08-02) — decide se a seção `grupo` (BLOCO 3, "Visão
  // por área") mostra seu "mini resumo": só quando existe frase pra esse
  // grupo E esse grupo NÃO é nem o `grupoManchete` nem o `grupoApoio` do
  // Brief (BLOCO 1) — evita a MESMA frase aparecer 2x na página (ver
  // comentário em `brief`, acima).
  const mostraResumoArea = (grupo) => Boolean(
    frasesPorGrupo?.[grupo] && brief?.grupoManchete !== grupo && brief?.grupoApoio !== grupo
  );


  const dadosLeadsPorOrigem = useMemo(() => {
    if (!dados) return [];
    // BUGFIX 2026-08-23 — ver `formatarRotuloSnakeCase` acima: era
    // `capitalizarPrimeiraLetra`, que deixava "Sem_origem" na tela.
    return dados.graficos.leadsPorOrigem.map(d => ({ ...d, origemLabel: formatarRotuloSnakeCase(d.origem) }));
  }, [dados]);

  // BUGFIX 2026-08-23 — "Leads por Responsável" não tinha NENHUM tratamento
  // de rótulo (usava `dados.graficos.leadsPorResponsavel` cru direto no
  // gráfico) — quando sem responsável, mostrava "sem_responsavel" cru na
  // tela. Ver `formatarRotuloSnakeCase` acima.
  const dadosLeadsPorResponsavel = useMemo(() => {
    if (!dados) return [];
    return dados.graficos.leadsPorResponsavel.map(d => ({ ...d, responsavelLabel: formatarRotuloSnakeCase(d.responsavel) }));
  }, [dados]);

  const dadosLeadsPipeline = useMemo(() => {
    if (!dados) return [];
    // GL-004 BUGFIX (2026-08-24, achado da avaliação de vídeo de 23/08):
    // `STATUS_LEAD_LABEL` só cobre os 8 status oficiais atuais de `STATUS_LEAD`
    // (ADR-CRM-004) — mas a coleção `leads` ainda tem, em uso real, os 13
    // códigos "operacionais" legados da Jornada Comercial de 16 etapas
    // (`proposta_aceita`, `visita_agendada`, `paciente_ativo` etc. — ver
    // `COLUNAS_OCULTAS_NO_KANBAN` em `LeadsPage.jsx`), que não existem nesse
    // mapa. Para esses casos o fallback caía em `capitalizarPrimeiraLetra`,
    // que só maiúscula a 1ª letra e NÃO troca `_` por espaço — resultado:
    // "Proposta_aceita" cru na tela (mesma classe do achado 3.18 acima,
    // reaberta aqui porque este gráfico específico não tinha sido tocado pela
    // correção de 23/08 em "Leads por Origem"/"Leads por Responsável").
    // Troca para `formatarRotuloSnakeCase` (mesmo helper daquela correção):
    // resolve o caso geral sem precisar hardcodar os 13 rótulos legados aqui
    // (a fonte de verdade desses nomes é o catálogo dinâmico `leads_catalogos`
    // que `LeadsPage.jsx` já consome via `useLeadCatalogos` — inventar aqui um
    // texto em português fixo por código, sem ler esse catálogo, arriscaria
    // divergir da acentuação/redação oficial; registrado como gap no relatório
    // de fechamento GL-004 para uma correção definitiva via catálogo).
    return dados.graficos.leadsPipeline.map(d => ({ ...d, statusLabel: STATUS_LEAD_LABEL[d.status] || formatarRotuloSnakeCase(d.status) }));
  }, [dados]);

  // DASHBOARD EXPERIENCE REFINEMENT (2026-08-24) — dado real por trás do
  // funil comercial (ver render, seção "Leads", abaixo). `dadosLeadsPipeline`
  // (acima) é mantido só porque o teste FASE 1 item 1.4 e outras leituras
  // futuras deste array cru continuam válidas; `funilComercial` é a MESMA
  // fonte (`dados.graficos.leadsPipeline`), só reagregada em formato de funil.
  const funilComercial = useMemo(() => {
    if (!dados) return { etapas: [], emAndamento: 0, perdidoCancelado: 0, outros: 0 };
    return montarFunilComercial(dados.graficos.leadsPipeline);
  }, [dados]);

  const colunasCompetenciasEmAlerta = useMemo(() => ([
    { key: 'label', label: 'Competência' },
    { key: 'statusLabel', label: 'Status' },
    { key: 'dias', label: 'Dias', align: 'right' },
  ]), []);
  const linhasCompetenciasEmAlerta = useMemo(() => {
    if (!dados) return [];
    return dados.detalhes.competenciasEmAlerta.map(cp => ({
      id: cp.id,
      label: cp.label,
      statusLabel: PIZZA_STATUS_LABEL[cp.status] || cp.status,
      dias: cp.dias ?? '-',
    }));
  }, [dados]);

  const colunasContratosVencendo = useMemo(() => ([
    { key: 'numero', label: 'Contrato' },
    { key: 'vigenciaFimLabel', label: 'Vigência Fim' },
    { key: 'diasRestantes', label: 'Dias restantes', align: 'right' },
  ]), []);
  const linhasContratosVencendo = useMemo(() => {
    if (!dados) return [];
    return dados.detalhes.contratosVencendo.map(ct => ({
      id: ct.id,
      numero: ct.numero,
      vigenciaFimLabel: formatDate(ct.vigenciaFim),
      diasRestantes: ct.diasRestantes,
    }));
  }, [dados]);

  // WAVE UX-003 (2026-08-02) — BLOCO 2 "Atenção imediata": os mesmos dados
  // de sempre (`dados.alertas`, `linhasCompetenciasEmAlerta`,
  // `linhasContratosVencendo` — todos já calculados acima), só resumidos em
  // 3 flags booleanas pra decidir se o bloco (e cada tile dentro dele)
  // aparece. `temTabela(...)` respeita o layout ativo — mesma regra que já
  // decidia se a tabela completa aparecia no BLOCO 4.
  const temAlertasCriticos = Boolean(c.alertas && dados?.alertas?.length > 0);
  const temCompetenciasEmAlertaResumo = Boolean(dados && temTabela('competenciasEmAlerta') && linhasCompetenciasEmAlerta.length > 0);
  const temContratosVencendoResumo = Boolean(dados && temTabela('contratosVencendo') && linhasContratosVencendo.length > 0);

  const handleExportarCSV = () => {
    if (!dados) return;
    exportarCSV(
      `${nomeBaseExportacaoDashboard(layout, dados)}.csv`,
      CABECALHOS_INDICADORES_DASHBOARD,
      construirLinhasIndicadoresDashboard(dados)
    );
  };

  // Hotfix — Exportação Excel do Dashboard (2026-07-30, homologado pelo PO):
  // mesmíssimos `cabecalhos`/`linhas` da exportação CSV acima — nenhum dado
  // novo, nenhum recálculo, só outro formato de arquivo. Funciona igual
  // para os 3 layouts (Executivo/Operacional/Minha Empresa Hoje) sem
  // nenhum tratamento específico por layout, pelo mesmo motivo de sempre:
  // os 3 compartilham o mesmo `dados` (ver comentário em `carregar`,
  // acima) — não há "dado do Operacional" versus "dado do Executivo" para
  // tratar separadamente.
  const handleExportarExcel = () => {
    if (!dados) return;
    exportDashboardToExcel(
      `${nomeBaseExportacaoDashboard(layout, dados)}.xlsx`,
      CABECALHOS_INDICADORES_DASHBOARD,
      construirLinhasIndicadoresDashboard(dados)
    );
  };

  if (!layout) {
    return (
      <div className="p-6">
        <Card><Card.Body className="p-8 text-center text-muted-foreground">Nenhum layout de Dashboard disponível para o seu perfil.</Card.Body></Card>
      </div>
    );
  }

  // HISTÓRICO — hotfix "ActionBar do Dashboard desabilitada até troca de
  // layout" (2026-07-30): esta página declarava aqui um
  // `headerActionsVersion = (loading ? 1 : 0) + (dados ? 2 : 0)`, porque o
  // cabeçalho persistente só relia `headerActions` quando algo no array de
  // dependências do `useLayoutEffect` de `usePageHeader` mudava — e
  // `headerActions` não estava nesse array (era lido via ref). Sem esse
  // contador, a carga inicial (`loading: true → false`) nunca chegava aos
  // botões: só trocar de layout, que muda `title`/`subtitle`, os
  // "descongelava".
  //
  // BUG-HEADERACTIONS-001 (2026-08-16): o mecanismo do ref foi substituído
  // por um PORTAL (ver `PageHeaderContext.jsx`), e `headerActions` passou a
  // acompanhar o estado desta página pelo caminho normal do React. O
  // contador foi REMOVIDO daqui — nunca foi uma solução, era uma muleta que
  // cada tela precisava lembrar de carregar; 12 telas de listagem não
  // lembraram, e foi assim que "Limpar Filtros" sumiu de Leads, Propostas e
  // Contratos.

  // 2026-07-17 (Fase 1.1 — expansão do Design System homologado): página
  // somente-leitura, sem ação de criação — nenhum botão primário.
  const headerActions = (
    <ActionBar
      secondary={[
        // DS-021 (Contextual Actions), FASE 2 — Ação Contextual (Tipo B):
        // "Limpar Filtros" só existe quando há o que limpar. Esta regra foi
        // aprovada em 2026-08-03 e já estava protegida por teste
        // (`ds021.fase2ComplexScreens.consolidation.test.js`), mas nunca
        // havia sido aplicada ao código — o botão continuava incondicional,
        // e era o único do sistema visível o tempo todo, inclusive num
        // Dashboard sem filtro algum. `disabled={loading}` permanece: com
        // filtro ativo e recarga em curso, o botão existe mas não aceita
        // clique.
        filtrosAtivos.length > 0 && (
          <SecondaryActionButton key="limpar" icon={FilterX} onClick={limparFiltros} disabled={loading}>
            Limpar Filtros
          </SecondaryActionButton>
        ),
        /* BTN-STD-001 (2026-08-01): padrão definitivo de "Atualizar" passa a
           ser o Button oficial do DS (variant="outline") — não mais
           SecondaryActionButton. */
        <Button key="atualizar" variant="outline" onClick={() => carregar(filtros)} loading={loading} loadingLabel="Atualizando" iconStart={<RefreshCw className="h-4 w-4" />}>
          Atualizar
        </Button>,
        // FASE 1 (WAVE DASHBOARD IMPLEMENTATION, 2026-08-03), item 1.7 —
        // Design Review achado 7.3 / Implementation Plan item 1.7: os 3
        // botões de exportação (CSV/PDF/Excel), antes sempre visíveis lado a
        // lado com o mesmo peso visual de "Atualizar"/"Limpar Filtros",
        // fundem-se num único gatilho "Exportar" — mesma ação (tirar o dado
        // da tela), 3 formatos. Handlers (`handleExportarCSV`/
        // `handleExportarExcel`) e a regra `disabled={!dados}` não mudaram —
        // só deixaram de ficar todos abertos por padrão. Cores de ícone por
        // formato preservadas (mesmos tokens de `ExportButton.classes.js`:
        // verde/Excel, vermelho/PDF, neutro/CSV) — identidade visual do
        // formato continua reconhecível dentro do menu.
        <DropdownMenu key="exportar">
          <DropdownMenuTrigger asChild>
            <Button variant="outline" iconStart={<Download className="h-4 w-4" />}>
              Exportar
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {/* `onSelect` (não `onClick`) — API documentada do Radix Item para
                cobrir seleção por mouse E por teclado (Enter/Space) igualmente;
                fecha o menu automaticamente após a ação, comportamento
                esperado após exportar. */}
            <DropdownMenuItem onSelect={handleExportarCSV} disabled={!dados}>
              <SheetIcon className="h-4 w-4 text-ds-badge-neutral-fg" aria-hidden="true" />
              Exportar CSV
            </DropdownMenuItem>
            {/* PDF permanece em espera — etapa futura (decisão do Product
                Owner de 2026-07-30, hotfix "Exportações do Dashboard": sem
                screenshot/html2canvas; será tratado à parte). */}
            <DropdownMenuItem disabled title="Exportação em PDF — em breve">
              <FileType2 className="h-4 w-4 text-ds-badge-critical-fg" aria-hidden="true" />
              PDF
            </DropdownMenuItem>
            {/* Hotfix — Exportação Excel do Dashboard (2026-07-30,
                homologado pelo PO): reaproveita `lib/ExcelExportDashboard.js`,
                mesmos `cabecalhos`/`linhas` da exportação CSV — sem
                recalcular nada. */}
            <DropdownMenuItem onSelect={handleExportarExcel} disabled={!dados}>
              <FileSpreadsheet className="h-4 w-4 text-ds-badge-positive-fg" aria-hidden="true" />
              Excel
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>,
      ]}
    />
  );

  // Sprint 1 — Dashboard · UI Polish (2026-07-30, item DASH-03): o seletor de
  // layout e o card de Filtros saíram do `children` (onde tudo dividia um
  // único `space-y-5`) e passaram a ocupar os slots oficiais do PageLayout
  // (`indicadores` e `filtros`), adotando o ritmo vertical institucional
  // (16px entre indicadores/filtros, 24px antes do conteúdo). Nenhuma lógica
  // mudou — só a posição estrutural dos mesmos nós.

  // Seletor de layout — só aparece quando o perfil tem acesso a mais de
  // um layout. A seleção da view é por permissão/configuração, nunca
  // por rota/página duplicada.
  // WAVE — Refatoração UI Analytics (2026-08-02), §7 do relatório de
  // dashboards: "Tabs implementadas como botão" — o seletor usava
  // `Button variant="primary"` (pílula sólida) para o item ativo, vocabulário
  // de AÇÃO, não de NAVEGAÇÃO entre views. Troca só de casca visual (mesmo
  // onClick/mesmo texto/mesmo ícone) para sublinhado de 2px na cor
  // institucional — não usa o `Button` do Design System aqui porque o botão
  // aplica sua própria classe de fundo/borda por variante e sobrepor isso
  // via `className` não garante vitória de especificidade CSS; um `<button>`
  // nativo dá controle total sobre a classe final sem essa incerteza.
  const seletorLayouts = layoutsDisponiveis.length > 1 ? (
    <div className="flex flex-wrap gap-1 border-b border-border">
      {layoutsDisponiveis.map((l) => {
        const Icone = ICONES_LAYOUT[l.icone] || BarChart2;
        const ativo = l.id === layout.id;
        return (
          <button
            key={l.id}
            type="button"
            onClick={() => selecionarLayout(l.id)}
            className={`flex items-center gap-1.5 px-3 py-2 -mb-px border-b-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
              ativo
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
            }`}
          >
            <Icone className="h-3.5 w-3.5" /> {l.nome}
          </button>
        );
      })}
    </div>
  ) : null;

  // WAVE — Refatoração UI Analytics (2026-08-02), §4 do relatório de
  // dashboards: "8 campos crus em uma linha, sempre visíveis" → gatilho
  // único ("Filtros · N") que abre um painel (`Sheet`), com os filtros
  // aplicados aparecendo como chips removíveis na toolbar. Reduz a barra de
  // filtros de ~110px de altura permanente para uma linha de toolbar.
  // Os 8 campos, o estado (`filtros`/`setFiltros`) e as funções
  // (`aplicarFiltros`/`limparFiltros`) não mudaram — só a casca visual em
  // que vivem.
  //
  // CORREÇÃO DE UM ERRO DE LEITURA (BUG-HEADERACTIONS-001, 2026-08-16):
  // este comentário afirmava que "Limpar Filtros" do header havia sido
  // deliberadamente MANTIDO incondicional porque torná-lo contextual
  // "quebraria o teste existente". A premissa estava errada nas duas
  // pontas: `DashboardPage.headerActionsVersion.test.jsx` já havia sido
  // atualizado na DS-021 FASE 2 e exigia justamente o CONTRÁRIO (botão
  // ausente sem filtro) — ou seja, o teste estava VERMELHO desde então, e
  // o que o comentário protegia era a regressão, não o teste.
  const filtrosToolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <Sheet open={filtrosAbertos} onOpenChange={setFiltrosAbertos}>
        <SheetTrigger asChild>
          <Button variant="secondary" size="compact" iconStart={<Filter className="h-3.5 w-3.5" />}>
            Filtros
            {filtrosAtivos.length > 0 && <Counter value={filtrosAtivos.length} tone="info" className="ml-1" />}
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Filtros do Dashboard</SheetTitle>
            <SheetDescription>Refine os indicadores por período, contrato, competência e mais.</SheetDescription>
          </SheetHeader>
          {/* 2026-07-18 (correção de bug herdada — grid "vazando" pra fora
              do painel, mais visível nos campos de data): mesma causa raiz
              de sempre (CSS Grid, min-width:auto) — min-w-0 em cada campo. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4">
            {/* GL-004 (2026-08-24) — troca dos 2 `DatePicker` soltos (Data
                Inicial/Data Final) pelo mesmo seletor de período com presets
                (Hoje/7 dias/30 dias/Este mês/Personalizado) já usado em
                Leads/Propostas/Contratos desde 23/08. Achado da avaliação de
                vídeo: este era o único filtro de data do sistema ainda sem
                atalhos. `sm:col-span-2`: o campo de período merece a largura
                cheia do painel (é o filtro mais usado), evitando o Select de
                preset ficar espremido ao lado de um campo vazio. */}
            <div className="sm:col-span-2 min-w-0 space-y-1">
              <PeriodoFilterField
                label="Período"
                preset={periodoPreset}
                onPresetChange={(id) => { setPeriodoPreset(id); aplicarPeriodo(id); }}
                inicio={periodoInicioManual}
                onInicioChange={(v) => { setPeriodoInicioManual(v); aplicarPeriodo('personalizado', v, periodoFimManual); }}
                fim={periodoFimManual}
                onFimChange={(v) => { setPeriodoFimManual(v); aplicarPeriodo('personalizado', periodoInicioManual, v); }}
              />
              {/* Seção 11 da missão GL-004 — "o usuário deve saber exatamente
                  o que este dashboard está mostrando": quando nenhum período é
                  escolhido, o backend aplica os últimos 6 meses por padrão
                  (`periodoPadrao()`) de forma silenciosa. Este texto deixa
                  esse padrão visível em vez de implícito. */}
              <p className="text-xs text-muted-foreground">
                {periodoPreset === 'todos'
                  ? `Sem período escolhido — mostrando os últimos 6 meses por padrão (${formatDate(periodoEfetivo.dataInicio)} a ${formatDate(periodoEfetivo.dataFim)}).`
                  : `Mostrando ${formatDate(periodoEfetivo.dataInicio)} a ${formatDate(periodoEfetivo.dataFim)}.`}
              </p>
            </div>
            <Field label="Centro de Custo" className="min-w-0">
              <Select value={filtros.centroCustoId || '__todos__'} onChange={v => setFiltros(p => ({ ...p, centroCustoId: v === '__todos__' ? '' : v }))} placeholder="Todos">
                  <Select.Option value="__todos__">Todos</Select.Option>
                  {opcoes.centrosCusto.map(cc => <Select.Option key={cc.id} value={cc.id}>{cc.label}</Select.Option>)}
              </Select>
            </Field>
            <Field label="Contrato" className="min-w-0">
              <Select value={filtros.contratoId || '__todos__'} onChange={v => setFiltros(p => ({ ...p, contratoId: v === '__todos__' ? '' : v }))} placeholder="Todos">
                  <Select.Option value="__todos__">Todos</Select.Option>
                  {opcoes.contratos.map(ct => <Select.Option key={ct.id} value={ct.id}>{ct.label}</Select.Option>)}
              </Select>
            </Field>
            <Field label="Competência" className="min-w-0">
              <Select value={filtros.competenciaId || '__todos__'} onChange={v => setFiltros(p => ({ ...p, competenciaId: v === '__todos__' ? '' : v }))} placeholder="Todas">
                  <Select.Option value="__todos__">Todas</Select.Option>
                  {opcoes.competencias.map(cp => <Select.Option key={cp.id} value={cp.id}>{cp.label}</Select.Option>)}
              </Select>
            </Field>
            <Field label="Paciente" className="min-w-0">
              <Input placeholder="Nome do paciente" value={filtros.pacienteId} onChange={e => setFiltros(p => ({ ...p, pacienteId: e.target.value }))} />
            </Field>
            {/* GL-004 (2026-08-24) — achado da avaliação de vídeo de 23/08:
                "Status"/"Origem" pedem texto livre porque `dashboardEngine/
                filters.js` aplica o MESMO valor cru simultaneamente contra
                Propostas.status, Competências.status, Recebimentos.status,
                Pagamentos.status (para "Status") e Leads.origem,
                Recebimentos.origem_geracao, Pagamentos.origem_geracao (para
                "Origem") — não existe UM vocabulário único de opções válidas
                para oferecer num único `Select` sem redesenhar o filtro para
                ser por entidade (fora do escopo seguro desta missão: exigiria
                decisão de produto sobre como separar os campos por seção do
                Dashboard). Mantido como texto livre, mas com o motivo
                explícito na tela em vez de um placeholder ambíguo — registrado
                como gap no relatório de fechamento GL-004. */}
            <Field label="Status" className="min-w-0" hint="Aplica ao mesmo tempo em Propostas, Competências, Recebimentos e Pagamentos — digite o valor exato do sistema (ex.: aprovada, em_apuracao).">
              <Input placeholder="ex: aprovada, em_apuracao..." value={filtros.status} onChange={e => setFiltros(p => ({ ...p, status: e.target.value }))} />
            </Field>
            <Field label="Origem" className="min-w-0" hint="Aplica ao mesmo tempo em Leads, Recebimentos e Pagamentos — digite o valor exato do sistema (ex.: manual, workflow).">
              <Input placeholder="ex: manual, workflow..." value={filtros.origem} onChange={e => setFiltros(p => ({ ...p, origem: e.target.value }))} />
            </Field>
          </div>
          <SheetFooter>
            {/* DS-021 FASE 2: dentro do painel o "Limpar" NÃO some (sumiria
                o rodapé do painel embaixo do usuário); ele fica DESABILITADO
                quando não há nada a limpar — a mesma informação, na forma
                adequada a um controle que precisa manter sua posição. */}
            <Button variant="secondary" onClick={limparFiltros} disabled={loading || filtrosAtivos.length === 0}>Limpar</Button>
            <Button variant="primary" onClick={() => { aplicarFiltros(); setFiltrosAbertos(false); }} disabled={loading}>Aplicar filtros</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {filtrosAtivos.map(f => (
        <Chip key={f.chave} onRemove={() => removerFiltro(f.chave)} removeLabel={`Remover filtro ${f.label}`}>
          {f.label}
        </Chip>
      ))}
    </div>
  );

  // FASE 1 (WAVE DASHBOARD IMPLEMENTATION, 2026-08-03), item 1.2 — Design
  // Review achado 3.10 / Design Freeze §10.9: o subtítulo fixo do `<h1>`
  // (`layout.descricao`, o mesmo texto sempre, por layout) duplicava o papel
  // do Executive Brief — os dois "apresentam" a tela em texto corrido, um
  // estático, um dinâmico, um embaixo do outro. Removido especificamente
  // onde o Brief existe (`c.resumoExecutivo`, propriedade ESTÁTICA do
  // layout, não dependente de `dados`/`loading` — evita o subtítulo
  // aparecer/desaparecer conforme o carregamento). O layout Operacional
  // (`resumoExecutivo:false`, achado 3.9) não tem Brief — mantém o
  // subtítulo, único texto de contexto que aquela tela tem.
  const subtitlePagina = c.resumoExecutivo ? undefined : layout.descricao;

  return (
    <PageLayout
      title={layout.nome}
      icon={BarChart2}
      subtitle={subtitlePagina}
      headerActions={headerActions}
      indicadores={seletorLayouts}
      filtros={filtrosToolbar}
    >
      <Helmet><title>{layout.nome}</title></Helmet>

      {/* WAVE UX-003 (2026-08-02) — "Reduzir drasticamente" o espaço entre
          blocos: `space-y-4` (16px) → `space-y-3` (12px) no wrapper de nível
          mais alto. Combinado com as alturas de gráfico reduzidas de 240
          para 220px (ver seções "Visão por área" abaixo) e a eliminação da
          faixa de "KPIs secundários" do BLOCO 1, o resultado é uma redução
          mensurável de altura total em TODAS as telas do Dashboard, não só
          nas que tinham mais conteúdo. */}
      <div className="space-y-3">
      {loading && !dados ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton delay={0} key={i} className="h-24 rounded-xl" />)}
        </div>
      ) : erroCarregamento ? (
        // GL-003 (refinamento visual aditivo) — estado de ERRO distinto do
        // estado vazio (ver comentário em `erroCarregamento`, acima). Botão
        // "Tentar novamente" reaplica os MESMOS filtros já selecionados
        // (`carregar(filtros)`), igual ao botão "Aplicar filtros" do painel —
        // nenhum comportamento de busca novo.
        <Card>
          <Card.Body className="p-2">
            <WidgetErrorState description={erroCarregamento} />
            <div className="flex justify-center pb-3">
              <Button variant="outline" size="compact" onClick={() => carregar(filtros)}>Tentar novamente</Button>
            </div>
          </Card.Body>
        </Card>
      ) : !dados ? (
        <Card><Card.Body className="p-2"><WidgetEmptyState title="Nenhum dado disponível para os filtros selecionados." /></Card.Body></Card>
      ) : (
        <>
          {/* WAVE UX-003 (2026-08-02) — BLOCO 1 "Situação Geral": Executive
              Brief + os 4 KPIs principais. Somente isso — nada além disso
              neste bloco (nem alertas, nem uma 2ª faixa de KPI secundário,
              como havia na WAVE UX-002). Objetivo explícito da Wave: tudo
              isso precisa caber na primeira dobra. Brief continua no
              máximo 2 linhas (manchete + 1 frase de apoio), prosa corrida,
              nunca lista técnica. */}
          {brief && (brief.manchete || brief.linhaApoio) && (
            // PADRONIZAÇÃO GLOBAL DE CARDS (SDP-PO-015, 2026-08-16):
            // `border-l-4` (4px, classe Tailwind crua, sem token) trocado
            // por `border-l-ds-accent` — a MESMA largura de 3px que todo
            // filete do sistema usa (`--ds-card-accent-width`, E-02). A cor
            // continua vindo de `STATUS[brief.tone]` (camada de negócio,
            // igual antes) — só a largura da borda deixou de ser um valor
            // solto.
            <Card className="border-l-ds-accent" style={{ borderLeftColor: (STATUS[brief.tone] || STATUS.neutral).fg }}>
              <Card.Body className="flex items-start gap-3 py-2.5">
                <brief.icone className="h-5 w-5 mt-0.5 shrink-0" style={{ color: (STATUS[brief.tone] || STATUS.neutral).fg }} aria-hidden="true" />
                <div className="min-w-0">
                  {brief.manchete && <p className="text-base font-semibold text-foreground leading-snug">{brief.manchete}</p>}
                  {brief.linhaApoio && <p className="text-sm text-muted-foreground leading-snug">{brief.linhaApoio}</p>}
                </div>
              </Card.Body>
            </Card>
          )}

          {/* BLOCO 1 (continuação): os até-4 KPIs "principais" — nível
              visual "Principal" da hierarquia de 3 níveis pedida nesta Wave
              (Principal/Importante/Complementar). TODOS juntos num único
              grid responsivo (nunca um card sozinho esticado pra 100% da
              largura — causa raiz corrigida na WAVE UX-002, mantida aqui).
              Ver `kpiHierarquia`, acima. */}
          {kpiHierarquia.principais.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {kpiHierarquia.principais.map(k => (
                <FinancialKPICard key={k.key} title={k.title} value={k.value} subtitle={k.subtitle} icon={k.icon} status={k.status} />
              ))}
            </div>
          )}

          {/* WAVE UX-003 (2026-08-02) — BLOCO 2 "Atenção imediata": tudo que
              exige ação agora, num único bloco compacto — Alertas (já
              existia) + duas novas faixas de atenção que ANTES só viviam
              como tabela completa lá embaixo, no BLOCO 4 (Competências em
              Alerta / Contratos Vencendo). Aqui elas aparecem como um tile
              de CONTAGEM (não a lista inteira — a lista completa continua
              no BLOCO 4, "Detalhamento", pra quem quiser abrir e ler linha a
              linha). Nenhuma consulta nova: mesmos `dados.alertas` e mesmas
              listas (`linhasCompetenciasEmAlerta`/`linhasContratosVencendo`)
              já calculadas mais abaixo neste arquivo, só uma 2ª leitura
              (contagem) delas aqui em cima. "Somente quando existirem —
              quando vazio, não ocupar espaço": o bloco inteiro só renderiza
              se houver PELO MENOS um alerta, uma competência em alerta ou um
              contrato vencendo — senão, zero espaço ocupado. */}
          {(temAlertasCriticos || temCompetenciasEmAlertaResumo || temContratosVencendoResumo) && (
            <WidgetContainer title="Atenção imediata">
              {/* FASE 1 (WAVE DASHBOARD IMPLEMENTATION, 2026-08-03), item 1.3 —
                  Design Review achado 3.3: com um grid de colunas FIXAS
                  (`sm:grid-cols-2 lg:grid-cols-3`), qualquer contagem de tiles
                  que não seja múltiplo exato do nº de colunas deixa 1 tile
                  sozinho na última linha, esticado/desalinhado — exatamente o
                  antipadrão que a WAVE UX-002 já tinha corrigido no BLOCO 1 e
                  que reapareceu aqui. Causa raiz: nº de colunas fixo não
                  acompanha a quantidade real e VARIÁVEL de tiles (1 a N
                  alertas + até 2 contagens). Correção definitiva:
                  `auto-fit`/`minmax` deixa o grid decidir quantas colunas
                  cabem por linha e ESTICA os itens da última linha para
                  preencher o espaço (nunca um item sozinho ocupando 1/3 da
                  largura com 2/3 vazios) — funciona para qualquer contagem de
                  tiles, não só para o caso de 4 observado no achado. */}
              <div className="grid grid-cols-1 sm:[grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] gap-2">
                {temAlertasCriticos && dados.alertas.map((a, i) => {
                  const ui = SEVERIDADE_UI[a.severidade] || SEVERIDADE_UI[SEVERIDADE.BAIXO];
                  const Icon = ui.icon;
                  const tone = STATUS[ui.variant] || STATUS.neutral;
                  return (
                    <div key={`alerta-${i}`} className="flex items-start gap-2 rounded-lg border p-2.5 text-xs">
                      <Icon className="h-4 w-4 shrink-0 mt-0.5" style={{ color: tone.fg }} />
                      <div>
                        <span className="font-semibold">{ui.label}: </span>
                        <span className="text-muted-foreground">{a.mensagem}</span>
                      </div>
                    </div>
                  );
                })}

                {/* FASE 1 (WAVE DASHBOARD IMPLEMENTATION, 2026-08-03), item 1.5 —
                    Design Review achado 3.20: "Ver Detalhamento" parecia
                    call-to-action mas era texto estático, sem `href`/`onClick`
                    — promessa de interação que a interface não cumpria. Agora
                    é uma âncora real (`#detalhamento-...`), que rola até a
                    tabela correspondente no BLOCO 4 (ids abaixo, ver seção
                    "Detalhamento"). `scroll-mt-4` na seção de destino evita que
                    o topo da tabela fique colado na borda da viewport ao
                    chegar pela âncora. */}
                {temCompetenciasEmAlertaResumo && (
                  <div className="flex items-start gap-2 rounded-lg border p-2.5 text-xs">
                    <CalendarClock className="h-4 w-4 shrink-0 mt-0.5" style={{ color: STATUS.warning.fg }} />
                    <div>
                      <span className="font-semibold">Competências em alerta: </span>
                      <span className="text-muted-foreground">{plural(linhasCompetenciasEmAlerta.length, 'competência precisa', 'competências precisam')} de atenção. </span>
                      <a href="#detalhamento-competencias-em-alerta" className="font-medium text-primary underline underline-offset-2 hover:no-underline">Ver Detalhamento</a>
                    </div>
                  </div>
                )}

                {temContratosVencendoResumo && (
                  <div className="flex items-start gap-2 rounded-lg border p-2.5 text-xs">
                    <Users className="h-4 w-4 shrink-0 mt-0.5" style={{ color: STATUS.danger.fg }} />
                    <div>
                      <span className="font-semibold">Contratos vencendo: </span>
                      <span className="text-muted-foreground">{plural(linhasContratosVencendo.length, 'contrato está', 'contratos estão')} perto do fim da vigência. </span>
                      <a href="#detalhamento-contratos-vencendo" className="font-medium text-primary underline underline-offset-2 hover:no-underline">Ver Detalhamento</a>
                    </div>
                  </div>
                )}
              </div>
            </WidgetContainer>
          )}

          {/* DASHBOARD EXPERIENCE REFINEMENT (2026-08-24), seção 4 —
              "Operacional: a fila de ação deve ter prioridade visual" e
              "evitar transformar o Operacional em um 2º Executivo". Só neste
              layout (Executivo não deve mostrar filas de execução — seção 4;
              Hoje já tem seu próprio resumo compacto de alertas, mantido como
              estava). Fonte: `alertasService.contarAtivosPorTipo` (via
              `useAlertas`), a MESMA da Central de Alertas real — mais
              completa (financeiro+documentos+escala) que `dados.alertas`
              (só financeiro), sem duplicar cálculo algum (seção 3).
              Bloco ADITIVO — o bloco "Atenção imediata" acima continua
              mostrando `dados.alertas` sem alteração (preserva o teste
              existente do GL-004); risco de sobreposição parcial de
              conteúdo entre os dois registrado no relatório final, seção de
              gaps, em vez de removido/alterado unilateralmente. */}
          {layout.id === 'operacional' && (
            <WidgetContainer
              title="Fila de Ação"
              subtitle="Pendências reais por tipo, da mais crítica para a menos — mesma fonte da Central de Alertas."
              loading={loadingFilaAcao}
              error={erroFilaAcao}
              empty={!loadingFilaAcao && !erroFilaAcao && filaAcao.length === 0}
              emptyTitle="Nenhuma pendência ativa no momento."
            >
              <FilaAcaoLista itens={filaAcao} Item={Link} />
            </WidgetContainer>
          )}

          {/* WAVE UX-001 (2026-08-02), ETAPA 5 do escopo: cada área agora
              mostra seus indicadores E os gráficos que os explicam NO MESMO
              bloco (antes: os 5 blocos de KPI ficavam juntos e TODOS os
              gráficos, de todas as áreas, ficavam num bloco "Gráficos" solto
              no fim da página, sem relação visual com o indicador que
              descrevem). Nenhum dado novo, nenhum gráfico novo, nenhum
              indicador removido ou movido para outra página — só
              reagrupamento por assunto ("indicador → gráfico que explica
              esse indicador" em vez de duas listas soltas). Mover
              Contratos/Competências/Leads para as páginas de módulo (como os
              relatórios anteriores também sugeriam) continua fora do raio
              desta Wave — fica como pendência registrada para uma rodada
              futura, decisão do respectivo módulo, não desta tela.
              WAVE UX-002 (2026-08-02) — BLOCO 5: "Análise por área" (nome
              alinhado à estrutura de 6 blocos do redesenho executivo; título
              anterior era "Detalhamento por área", conteúdo/lógica
              inalterados).
              WAVE UX-003 (2026-08-02) — BLOCO 3 do Cockpit Executivo: "Visão
              por área" (nome alinhado à nova estrutura de 4 blocos; mesma
              seção, conteúdo/lógica inalterados). Cada área ganhou um "mini
              resumo" (1 frase, reaproveitada de `frasesPorGrupo` — a mesma
              fonte de texto do Brief) fechando a sequência KPIs → Gráfico →
              Resumo pedida explicitamente nesta Wave. Alturas de gráfico
              reduzidas de 240 para 220 (redução de scroll, sem perder
              legibilidade). */}
          {(temKpi('comercial') || temKpi('contratos') || temKpi('competencias') || temKpi('financeiro') || temKpi('leads')) && (
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground pt-1">Visão por área</h2>
          )}

          {/* Comercial — KPIs + gráfico de Conversão de Propostas + resumo */}
          {temKpi('comercial') && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5"><Briefcase className="h-4 w-4" /> Comercial</h2>
              <div className={KPI_GRID}>
                {/* WAVE — Refatoração UI Analytics (2026-08-02), §2 do
                    relatório de dashboards: "contadores neutros de volume
                    (nº de propostas...) → neutral, não uma cor aleatória".
                    As 5 outras seções desta tela já resolvem a cor do ícone
                    exclusivamente pelos 5 tons de `STATUS` (ver
                    `BaseKPICard.jsx`) — nenhuma delas usa hex livre; estas
                    duas eram os únicos 2 casos, de ~30 KPIs nesta tela, que
                    usavam `info` para uma contagem/agregado neutro. */}
                <CRMKPICard title="Nº Propostas" value={dados.comercial.numeroPropostas} icon={FileTextIcon} status="neutral" />
                <CRMKPICard title="Abertas" value={dados.comercial.propostasAbertas} icon={FileTextIcon} status="warning" />
                <CRMKPICard title="Aprovadas" value={dados.comercial.propostasAprovadas} icon={FileTextIcon} status="success" />
                <CRMKPICard title="Taxa de Conversão" value={formatPercent(dados.comercial.taxaConversao * 100)} icon={TrendingUp} status="success" />
                <CRMKPICard title="Valor Total Proposto" value={formatCurrency(dados.comercial.valorTotalProposto)} icon={Wallet} status="neutral" />
                <CRMKPICard title="Valor Médio" value={formatCurrency(dados.comercial.valorMedioProposta)} icon={Wallet} status="neutral" />
              </div>
              {temGrafico('conversaoPropostas') && (
                <ChartWidget title="Conversão de Propostas" empty={pieDados.length === 0}>
                  <VizPieChart data={pieDados} height={220} />
                </ChartWidget>
              )}
              {mostraResumoArea('comercial') && <p className="text-xs text-muted-foreground">{frasesPorGrupo.comercial}</p>}
            </section>
          )}

          {/* Contratos — KPIs + gráfico de Novos Contratos por Mês + resumo */}
          {temKpi('contratos') && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5"><Users className="h-4 w-4" /> Contratos</h2>
              <div className={KPI_GRID}>
                <CRMKPICard title="Ativos" value={dados.contratos.contratosAtivos} icon={Users} status="success" />
                <CRMKPICard title="Encerrados" value={dados.contratos.contratosEncerrados} icon={Users} status="neutral" />
                <CRMKPICard title="Novos no Período" value={dados.contratos.novosContratos} icon={Users} status="info" />
              </div>
              {temGrafico('novosContratosPorMes') && (
                <ChartWidget title="Novos Contratos por Mês" empty={dados.graficos.novosContratosPorMes.length === 0}>
                  <VizBarChart
                    data={dados.graficos.novosContratosPorMes}
                    xKey="mes"
                    series={seriesNovosContratosPorMes}
                    height={220}
                    allowDecimals={false}
                  />
                </ChartWidget>
              )}
              {mostraResumoArea('contratos') && <p className="text-xs text-muted-foreground">{frasesPorGrupo.contratos}</p>}
            </section>
          )}

          {/* Competências — KPIs + gráfico de Competências por Status + resumo */}
          {temKpi('competencias') && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5"><Layers className="h-4 w-4" /> Competências</h2>
              <div className={KPI_GRID}>
                <FinancialKPICard title="Abertas" value={dados.competencias.abertas} icon={Layers} status="info" />
                <FinancialKPICard title="Em Apuração" value={dados.competencias.emApuracao} icon={Layers} status="warning" />
                <FinancialKPICard title="Fechadas" value={dados.competencias.fechadas} icon={Layers} status="success" />
                <FinancialKPICard title="Reabertas" value={dados.competencias.reabertas} icon={Layers} status="warning" />
                <FinancialKPICard title="Canceladas" value={dados.competencias.canceladas} icon={Layers} status="neutral" />
              </div>
              {/* DASHBOARD EXPERIENCE REFINEMENT (2026-08-24), seção 6/11 —
                  gráfico "Competências por Status" REMOVIDO: `serieCompetenciasPorStatus`
                  conta por `Object.values(ESTADOS_COMPETENCIA)` (5 estados:
                  aberta/em_apuracao/fechada/reaberta/cancelada) sobre o MESMO
                  `competenciasEscopo` que `indicadoresCompetencias` já usa —
                  ou seja, o gráfico repetia, em barras, exatamente os 5
                  números que os 5 KPI cards logo acima já mostram (mesma
                  fonte, mesma agregação, zero decisão adicional habilitada).
                  Aplicando o teste da seção 11 ("se eu remover, o usuário
                  perde uma informação necessária?") — não perde, a
                  informação está inteira nos cards. Nenhum dado/fonte
                  alterado; `dados.graficos.competenciasPorStatus` continua
                  existindo no payload (não é usado por mais nada nesta
                  tela), removido só de `dashboardLayouts/operacional.js`. */}
              {mostraResumoArea('competencias') && <p className="text-xs text-muted-foreground">{frasesPorGrupo.competencias}</p>}
            </section>
          )}

          {/* Financeiro — KPIs + os 4 gráficos financeiros (Receita/Pagamento/Fluxo de Caixa/Margem por Mês) + resumo */}
          {temKpi('financeiro') && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5"><Scale className="h-4 w-4" /> Financeiro</h2>
              <div className={KPI_GRID}>
                <FinancialKPICard title="Receita Prevista" value={formatCurrency(dados.receita.prevista)} icon={TrendingUp} status="info" />
                <FinancialKPICard title="Receita Realizada" value={formatCurrency(dados.receita.realizada)} icon={TrendingUp} status="info" tooltip="Recebimentos vinculados a Competências já FECHADAS (regime de competência)." />
                <FinancialKPICard title="Receita Recebida" value={formatCurrency(dados.receita.recebida)} icon={TrendingUp} status="success" tooltip="Valor efetivamente recebido em caixa (regime de caixa)." />
                <FinancialKPICard title="Valor Pago" value={formatCurrency(dados.pagamento.valorPago)} icon={Wallet} status="neutral" />
                <FinancialKPICard title="Valor Pendente" value={formatCurrency(dados.pagamento.valorPendente)} icon={Wallet} status="warning" />
                <FinancialKPICard title="Despesas + Adiantamentos" value={formatCurrency(dados.pagamento.despesas + dados.pagamento.adiantamentos)} icon={Wallet} status="neutral" />
                <FinancialKPICard title="Margem Bruta" value={formatCurrency(dados.margem.bruta)} icon={Scale} status={dados.margem.bruta >= 0 ? 'success' : 'danger'} />
                <FinancialKPICard title="Margem Operacional" value={formatCurrency(dados.margem.operacional)} icon={Scale} status={dados.margem.operacional >= 0 ? 'success' : 'danger'} />
              </div>
              {(temGrafico('receitaPorMes') || temGrafico('pagamentoPorMes') || temGrafico('fluxoCaixa') || temGrafico('margemPorMes')) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* WAVE — Refatoração UI Analytics (2026-08-02), §5 do
                      relatório de dashboards: "só 1 de 6 gráficos mostra 'Sem
                      dados para exibir'" — todos os gráficos abaixo recebem
                      `empty={dado.length === 0}`, mesmo tratamento uniforme
                      (mantido desta Wave anterior). */}
                  {temGrafico('receitaPorMes') && (
                    <ChartWidget title="Receita por Mês" empty={dados.graficos.receitaPorMes.length === 0}>
                      <VizBarChart data={dados.graficos.receitaPorMes} xKey="mes" series={seriesReceitaPorMes} height={220} valueFormatter={formatCurrency} />
                    </ChartWidget>
                  )}

                  {temGrafico('pagamentoPorMes') && (
                    <ChartWidget title="Pagamento por Mês" empty={dados.graficos.pagamentoPorMes.length === 0}>
                      <VizBarChart data={dados.graficos.pagamentoPorMes} xKey="mes" series={seriesPagamentoPorMes} height={220} valueFormatter={formatCurrency} />
                    </ChartWidget>
                  )}

                  {temGrafico('fluxoCaixa') && (
                    // Migrado de `Card` avulso (Recharts cru sem tratamento de
                    // estado vazio) para `ChartWidget` — mesma moldura/mesmo
                    // Empty State dos demais gráficos desta seção (§5). Cor de
                    // "Entradas" corrigida de `receita` (azul, fora do
                    // vocabulário semântico para esta série) para `lucro`
                    // (verde/Success), alinhando com a mesma série na tela
                    // dedicada de Fluxo de Caixa — instrução do PO: manter
                    // Entradas em verde, Saídas em vermelho, sempre.
                    <ChartWidget title="Fluxo de Caixa" empty={dados.graficos.fluxoCaixaAcumulado.length === 0}>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={dados.graficos.fluxoCaixaAcumulado}>
                          <CartesianGrid {...GRID_PROPS} />
                          <XAxis dataKey="month" {...AXIS_PROPS} />
                          <YAxis {...AXIS_PROPS} />
                          {/* GL-004 BUGFIX (2026-08-24, achado da avaliação de vídeo de
                              23/08 — "barra alta em mês com Entradas/Saídas = R$0,00"):
                              causa raiz confirmada = este era o ÚNICO `BarChart` da tela
                              sem `cursor` explícito no `<Tooltip>`. Todos os outros
                              gráficos de barra passam por `components/charts/BarChart.jsx`,
                              que já define `cursor={BAR_CURSOR}` — este bloco usa Recharts
                              cru (não migrado, ver comentário no import de `VizBarChart`
                              acima) e por isso caía no cursor default do Recharts: um
                              retângulo cobrindo a ALTURA TOTAL do gráfico ao passar o
                              mouse sobre qualquer categoria, independente do valor real
                              da barra — não é o dado (que estava e continua correto). */}
                          <RTooltip cursor={BAR_CURSOR} contentStyle={TOOLTIP_CONTENT_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} formatter={(v) => formatCurrency(v)} />
                          <Legend {...LEGEND_PROPS} />
                          <Bar dataKey="entradas" name="Entradas" fill={CHART_COLORS.lucro} radius={[4, 4, 0, 0]} {...BAR_ANIMATION} />
                          <Bar dataKey="saidas" name="Saídas" fill={CHART_COLORS.custo} radius={[4, 4, 0, 0]} {...BAR_ANIMATION} />
                          <Line type="monotone" dataKey="acumulado" name="Saldo Acumulado" stroke={CHART_COLORS.acumulado} strokeWidth={2} dot={false} {...LINE_ANIMATION} />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartWidget>
                  )}

                  {temGrafico('margemPorMes') && (
                    <ChartWidget title="Margem por Mês" empty={dados.graficos.margemPorMes.length === 0}>
                      <VizLineChart data={dados.graficos.margemPorMes} xKey="mes" series={seriesMargemPorMes} height={220} valueFormatter={formatCurrency} />
                    </ChartWidget>
                  )}
                </div>
              )}
              {mostraResumoArea('financeiro') && <p className="text-xs text-muted-foreground">{frasesPorGrupo.financeiro}</p>}
            </section>
          )}

          {/* Leads — KPIs + os 3 gráficos de Leads/Pipeline (EPIC-CRM-001) + resumo */}
          {temKpi('leads') && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5"><UserPlus className="h-4 w-4" /> Leads</h2>
              <div className={KPI_GRID}>
                <CRMKPICard title="Total no Funil" value={dados.leads.totalLeads} icon={UserPlus} status="info" />
                <CRMKPICard title="Novos no Período" value={dados.leads.novosNoPeriodo} icon={UserPlus} status="neutral" />
                <CRMKPICard title="Ganhos" value={dados.leads.ganhos} icon={TrendingUp} status="success" />
                <CRMKPICard title="Perdidos" value={dados.leads.perdidos} icon={AlertTriangle} status="danger" />
                <CRMKPICard title="Taxa de Conversão" value={formatPercent(dados.leads.taxaConversao * 100)} icon={TrendingUp} status="success" tooltip="Ganhos / (Ganhos + Perdidos) entre os Leads entrados no período." />
              </div>
              {(temGrafico('leadsPorOrigem') || temGrafico('leadsPorResponsavel') || temGrafico('leadsPipeline')) && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {temGrafico('leadsPorOrigem') && (
                    <ChartWidget title="Leads por Origem" empty={dadosLeadsPorOrigem.length === 0}>
                      <VizBarChart data={dadosLeadsPorOrigem} xKey="origemLabel" series={seriesLeadsPorOrigem} height={220} horizontal allowDecimals={false} />
                    </ChartWidget>
                  )}

                  {temGrafico('leadsPorResponsavel') && (
                    <ChartWidget title="Leads por Responsável" empty={dadosLeadsPorResponsavel.length === 0}>
                      <VizBarChart data={dadosLeadsPorResponsavel} xKey="responsavelLabel" series={seriesLeadsPorResponsavel} height={220} horizontal />
                    </ChartWidget>
                  )}

                  {/* DASHBOARD EXPERIENCE REFINEMENT (2026-08-24) — barra
                      horizontal ("Pipeline Comercial") trocada por um funil
                      real (mesma fonte, `dados.graficos.leadsPipeline` via
                      `serieLeadsPipeline`): a sequência do Pipeline Comercial
                      é linear por natureza (um lead avança de etapa em
                      etapa), então um funil comunica "quantos avançam / onde
                      o volume cai" melhor do que barras soltas sem ordem
                      implícita — mesmo princípio da seção 6/7 da missão
                      ("existe uma visualização melhor para este dado?").
                      Nenhum dado novo, nenhuma proporção inventada (largura
                      é a contagem real por estágio); leads com status
                      legado/sem_status somem no bucket "Outros", nunca
                      descartados (ver `funilComercial.js`). */}
                  {temGrafico('leadsPipeline') && (
                    <ChartWidget title="Funil Comercial" className="lg:col-span-2" empty={dados.graficos.leadsPipeline.length === 0}>
                      <FunilComercialVisual etapas={funilComercial.etapas} perdidoCancelado={funilComercial.perdidoCancelado} />
                    </ChartWidget>
                  )}
                </div>
              )}
              {mostraResumoArea('leads') && <p className="text-xs text-muted-foreground">{frasesPorGrupo.leads}</p>}
            </section>
          )}

          {/* WAVE UX-003 (2026-08-02) — BLOCO 4 "Detalhamento": tabelas de
              pendência (histórico/listas), sempre ao final da página —
              "tudo que exige leitura mais longa". Mesmas tabelas completas
              de sempre (nada foi removido daqui: quem quiser abrir e ler
              linha a linha continua encontrando tudo); a novidade desta
              Wave é só a contagem-resumo que passou a aparecer também no
              BLOCO 2 ("Atenção imediata"), lá em cima, pra quem só precisa
              saber SE existe algo pra olhar aqui embaixo. */}
          {c.tabelas?.length > 0 && (temTabela('competenciasEmAlerta') || temTabela('contratosVencendo')) && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground pt-1">Detalhamento</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* FASE 1, item 1.5 — alvos das âncoras "Ver Detalhamento" do
                    BLOCO 2 ("Atenção imediata"), acima. `scroll-mt-4` dá uma
                    folga de 16px no topo ao rolar até aqui pela âncora. */}
                {temTabela('competenciasEmAlerta') && (
                  <div id="detalhamento-competencias-em-alerta" className="scroll-mt-4">
                    <TableWidget
                      title={<span className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4" /> Competências em Alerta</span>}
                      columns={colunasCompetenciasEmAlerta}
                      rows={linhasCompetenciasEmAlerta}
                      rowKey={(row) => row.id}
                      emptyTitle="Nenhuma competência em alerta."
                    />
                  </div>
                )}
                {temTabela('contratosVencendo') && (
                  <div id="detalhamento-contratos-vencendo" className="scroll-mt-4">
                    <TableWidget
                      title={<span className="flex items-center gap-1.5"><Users className="h-4 w-4" /> Contratos Vencendo</span>}
                      columns={colunasContratosVencendo}
                      rows={linhasContratosVencendo}
                      rowKey={(row) => row.id}
                      emptyTitle="Nenhum contrato vencendo."
                    />
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}
      </div>
    </PageLayout>
  );
};

export default DashboardPage;
