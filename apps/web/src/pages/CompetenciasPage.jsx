import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { canDo, MODULES, ACTIONS } from '@/lib/permissions';
import { ActionBar, SecondaryActionButton } from '@/components/ui/action-bar';
// 2026-07-30 (Hardening Retroativo Controlado — Financeiro, Tipo B eliminado):
// `Card` importado via barrel único, não deep import — mesmo ajuste já feito
// em `PacientesPage.jsx`/`CuidadorasPage.jsx`.
import { Badge, Button, Card, Select, Field, Input, Textarea, Skeleton, DatePicker, ExportButton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
// DS-016, Wave 1 (2026-07-31): migração para a Família Table — troca
// mecânica de primitivo (Table→BaseTable, loop manual de Skeleton→
// TableLoading, linha vazia manual→TableEmptyState), sem nenhuma mudança
// de regra de negócio.
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import BaseModal from '@/components/BaseModal';
// UI Polish Program — Fase 1, Wave 1.1 (2026-07-30): AlertDialog reimplementado
// manualmente substituído por BaseConfirmDialog (C1) — padrão único para
// confirmações simples. O fluxo de reabrir/cancelar (motivoAcao, com Textarea
// obrigatória) permanece via BaseModal, fora do escopo do C1.
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Layers, FilterX, RefreshCw, PlayCircle, Camera, ClipboardCheck, Lock, Unlock,
  Ban, Banknote, History, Download, ShieldCheck, ShieldAlert, Loader2, Trash2, Search, ChevronDown,
  MoreHorizontal, AlertOctagon, AlertTriangle, AlertCircle, Info, Users, UserCheck2, TrendingUp, TrendingDown, Scale,
} from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import * as competenciaOperacaoService from '@/services/competenciaOperacaoService';
import { SEVERIDADE } from '@/lib/competenciaConferencia';
import { SortIcon } from '@/components/ui/sort-icon';
import { TablePagination } from '@/components/ui/TablePagination';
import { useDataTableController } from '@/hooks/useDataTableController';
import PageLayout from '@/components/PageLayout';
import { TableToolbar } from '@/components/ui/TableToolbar';

// ─── EPIC-COMP-001 — Operação Completa da Competência ────────────────────────
// Única tela operacional do ciclo de vida da Competência. Consome
// EXCLUSIVAMENTE `competenciaOperacaoService` (orquestrador) — nunca importa
// diretamente nenhum dos serviços internos de Competência. Nenhuma regra de
// negócio, cálculo financeiro ou decisão de máquina de estados existe neste
// arquivo: tudo é delegado ao orquestrador, que por sua vez delega aos
// serviços oficiais já existentes.
//
// Padrão Oficial de Tabelas (2026-07-20 — integração retroativa): esta
// página existia desde antes da sprint "Infraestrutura Única de Tabelas"
// (2026-07-12) e nunca tinha sido migrada — mantinha sortField/sortDir
// manuais próprios e nenhuma paginação. Migrado agora para
// `useDataTableController` (module: 'competencias', ver lib/tableDefaults.js),
// mesmo padrão já usado por ContratosPage/PropostasPage/LeadsPage/etc.

const fmtData = (d) => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') : '-';
const fmtDataHora = (d) => d ? new Date(d).toLocaleString('pt-BR') : '-';

const STATUS_LABEL = {
  aberta: 'Aberta', em_apuracao: 'Em apuração', fechada: 'Fechada', reaberta: 'Reaberta', cancelada: 'Cancelada',
};
// Wave 6 Fase 1 — swap mecânico p/ DS Badge: cor legada (Tailwind) trocada
// pelo tom correspondente do vocabulário do DS (verde/âmbar/vermelho/azul/
// cinza → positive/attention/critical/info/neutral). NOTA (Fase 2, fora
// deste escopo): este vocabulário de status é quase idêntico ao de
// ConferenciaCompetenciaPage.jsx (mesmos 4 níveis de severidade), mas
// permanece DUPLICADO propositalmente aqui — a consolidação em um módulo
// compartilhado é tarefa de Fase 2, não desta migração mecânica.
const STATUS_TONE = {
  aberta:      'info',
  em_apuracao: 'attention',
  fechada:     'positive',
  reaberta:    'attention',
  cancelada:   'neutral',
};
const TIPO_LABEL = { faturamento: 'Faturamento', pagamento: 'Pagamento' };

const SEVERIDADE_UI = {
  [SEVERIDADE.CRITICO]: { label: 'Crítico', icon: AlertOctagon, tone: 'critical' },
  [SEVERIDADE.ALTO]:    { label: 'Alto',    icon: AlertTriangle, tone: 'attention' },
  [SEVERIDADE.MEDIO]:   { label: 'Médio',   icon: AlertCircle,  tone: 'attention' },
  [SEVERIDADE.BAIXO]:   { label: 'Baixo',   icon: Info,         tone: 'neutral' },
};

// Ícone por ação — puramente visual, não afeta a lógica.
/**
 * `acoesDisponiveis()` devolve a variante no vocabulário do Button LEGADO
 * (`destructive`, `outline`) — é um serviço, e traduzi-lo aqui mantém a
 * migração dentro da camada de apresentação. Nomes iguais não são
 * equivalentes: ver ERP_MIGRATION_HOTFIX.md · BUG 01.
 */
const VARIANTE_DS = { destructive: 'danger', outline: 'outline' };

const ICONE_ACAO = {
  apurar: PlayCircle, gerarSnapshot: Camera, conferir: ClipboardCheck, fechar: Lock,
  reabrir: Unlock, cancelar: Ban, gerarFinanceiro: Banknote, visualizarSnapshot: ShieldCheck,
  visualizarHistorico: History, exportar: Download, excluir: Trash2,
};

// 2026-07-20 (refinamento pré-homologação — Problema 4 "Status"): a coluna
// Status ganha um subtítulo contextual (🟢/🟡/🔵/🟠/⚫/⚪ + frase curta),
// derivado só de campos que já existem na linha (`status`, `snapshot`,
// `financeiroJaGerado` — os mesmos consumidos por `acoesDisponiveis`).
// Nenhum estado novo é criado: "Snapshot" é apenas o rótulo de exibição do
// sub-momento em_apuracao/reaberta COM snapshot já gerado; o `status` real
// gravado no banco continua "em_apuracao"/"reaberta" (ver STATUS_LABEL,
// usado sem alteração em filtros/exportação/histórico). "Em Conferência"
// não virou um sub-estado próprio aqui porque a ação "Conferir" já fica
// disponível em TODO o período em_apuracao/reaberta (com ou sem snapshot) —
// não existe hoje nenhum campo persistido de "conferência realizada" que
// permita distinguir esse sub-momento sem inventar um dado novo (fora do
// escopo desta tarefa, que é só UX/UI).
const statusContextual = (l) => {
  const temSnapshot = !!l.snapshot;
  switch (l.status) {
    case 'aberta':
      return { emoji: '🟢', titulo: 'Aberta', subtitulo: 'Aguardando apuração' };
    case 'em_apuracao':
      return temSnapshot
        ? { emoji: '🔵', titulo: 'Snapshot', subtitulo: `Snapshot v${l.snapshot.versao} gerado` }
        : { emoji: '🟡', titulo: 'Em Apuração', subtitulo: 'Apuração em andamento' };
    case 'reaberta':
      return temSnapshot
        ? { emoji: '🔵', titulo: 'Snapshot', subtitulo: `Snapshot v${l.snapshot.versao} gerado (reaberta)` }
        : { emoji: '🟠', titulo: 'Reaberta', subtitulo: 'Reaberta para nova apuração' };
    case 'fechada':
      return { emoji: '⚫', titulo: 'Fechada', subtitulo: l.financeiroJaGerado ? 'Financeiro gerado' : 'Pronta para geração financeira' };
    case 'cancelada':
      return { emoji: '⚪', titulo: 'Cancelada', subtitulo: 'Cancelada — sem novas ações' };
    default:
      return { emoji: '⚪', titulo: STATUS_LABEL[l.status] || l.status, subtitulo: '' };
  }
};

// DS-022 FASE 3 (2026-08-03): o indicador visual `WorkflowStepper` (e o
// array `ETAPAS_FLUXO` que o alimentava) que ficava aqui foi REMOVIDO por
// diretriz do PO — fluxos horizontais de etapas no cabeçalho poluíam a
// interface e aumentavam a altura da primeira dobra sem valor suficiente o
// bastante para justificar a permanência. Não substituído por outro
// componente (ver DS022_PHASE3_IMPLEMENTATION_REPORT.md). Histórico: esse
// indicador já tinha substituído, em 2026-07-20, um texto corrido
// equivalente passado via `fluxo` ao PageLayout (prop ainda usada por
// Contratos/Leads/Plano Assistencial/Propostas até a mesma FASE 3 removê-la
// também dessas páginas).

// Formato compacto de período (Problema 3 do polimento): "Jul/2026" em vez
// de "julho de 2026" — só nesta tela, por decisão explícita desta tarefa;
// não mexe em `formatMonth` (lib/formatters.js), usado sem alteração pelas
// demais páginas do Financeiro (Adiantamentos/Despesas/Pagamentos/
// Recebimentos/Relatórios).
const MESES_ABREV = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const periodoCompacto = (dataStr) => {
  if (!dataStr) return '—';
  const d = new Date(`${String(dataStr).slice(0, 10)}T12:00:00`);
  if (isNaN(d.getTime())) return String(dataStr);
  return `${MESES_ABREV[d.getMonth()]}/${d.getFullYear()}`;
};

const CompetenciasPage = () => {
  const { currentUser, role } = useAuth();
  const usuarioId = currentUser?.id || null;
  // Somente admin/financeiro podem executar ações de escrita — mesma matriz
  // de permissões já usada por /pagamentos, /recebimentos, /fluxo-caixa
  // (permissions.js: coordenacao tem FINANCEIRO=READ, nunca UPDATE/CREATE).
  const podeEscrever = canDo(role, MODULES.FINANCEIRO, ACTIONS.UPDATE);

  const [linhas, setLinhas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [centrosCusto, setCentrosCusto] = useState([]);
  const [filtros, setFiltros] = useState({ status: '', tipo: '', centroCustoId: '', origem: '', dataInicio: '', dataFim: '' });
  // 2026-07-20 (Problema 3 — poluição visual): canceladas ficam ocultas da
  // listagem por padrão; este toggle revela — nunca apaga histórico, é só
  // apresentação. Ignorado quando o próprio filtro de Status já pede
  // "Cancelada" explicitamente (ver `linhasVisiveis` abaixo).
  const [mostrarCanceladas, setMostrarCanceladas] = useState(false);
  // Polimento final (Problema 2 — filtros ocupando muito espaço): só
  // Buscar/Status/Tipo ficam sempre visíveis; Data inicial/Data final/
  // Centro de custo/Origem entram em "Mais filtros", fechado por padrão.
  // Puramente de exibição — os 4 filtros continuam funcionando exatamente
  // como antes assim que expandidos.
  const [filtrosExpandido, setFiltrosExpandido] = useState(false);

  const [processandoId, setProcessandoId] = useState(null);

  // ── Modais / painéis ────────────────────────────────────────────────────
  const [confirmAcao, setConfirmAcao] = useState(null); // { acao, linha }
  const [motivoAcao, setMotivoAcao] = useState(null);   // { acao, linha, motivo }
  const [conferencia, setConferencia] = useState(null); // { linha, loading, dados, erro }
  const [snapshotView, setSnapshotView] = useState(null); // { linha, loading, versoes, selecionada, dados }
  const [historico, setHistorico] = useState(null);     // { linha, loading, dados }
  const [resultadoFinanceiro, setResultadoFinanceiro] = useState(null); // { linha, dados }

  const carregar = useCallback(async () => {
    setLoading(true);
    const filtrosLimpos = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v));
    const res = await competenciaOperacaoService.listar(filtrosLimpos);
    if (res.ok) setLinhas(res.dados);
    else toast.error(res.erro.mensagem || 'Erro ao carregar Competências.');
    setLoading(false);
  }, [filtros]);

  useEffect(() => { carregar(); }, [carregar]);

  useEffect(() => {
    (async () => {
      const res = await competenciaOperacaoService.listarCentrosCusto();
      if (res.ok) setCentrosCusto(res.dados);
    })();
  }, []);

  const origens = useMemo(
    () => [...new Set(linhas.map(l => l.origem).filter(Boolean))],
    [linhas]
  );

  // Quantas canceladas existem no recorte atual de filtros estruturados
  // (Status/Tipo/Centro/Origem/Datas — já aplicados no backend por
  // `carregar()`) — usado só para rotular o toggle abaixo.
  const totalCanceladas = useMemo(
    () => linhas.filter(l => l.status === 'cancelada').length,
    [linhas]
  );

  // Problema 3 — poluição visual: oculta canceladas por padrão. Se o próprio
  // filtro de Status já foi setado para "Cancelada", não há nada a ocultar
  // (o usuário pediu exatamente isso); do contrário, respeita o toggle.
  const linhasVisiveis = useMemo(() => {
    if (filtros.status === 'cancelada' || mostrarCanceladas) return linhas;
    return linhas.filter(l => l.status !== 'cancelada');
  }, [linhas, filtros.status, mostrarCanceladas]);

  // Padrão Oficial de Tabelas (2026-07-12), migração retroativa: modo
  // `client` sobre `linhasVisiveis` — o mesmo array já filtrado pelo backend
  // (carregar → competenciaOperacaoService.listar) e pela regra de
  // canceladas acima, sem uma segunda busca. Substitui o sortField/sortDir
  // manual que esta página mantinha antes de ser migrada.
  const {
    data: linhasPaginadas, page, setPage, perPage, setPerPage, totalPages,
    sortField, sortDir, handleSort, search, setSearch,
  } = useDataTableController({
    module: 'competencias',
    mode: 'client',
    sourceData: linhasVisiveis,
    sourceLoading: loading,
    filterFn: (item, { search: termo }) => {
      if (!termo) return true;
      const alvo = termo.toLowerCase();
      const centro = centrosCusto.find(c => c.id === item.centroCustoId)?.nome || '';
      const texto = [
        fmtData(item.dataInicio), fmtData(item.dataFim),
        TIPO_LABEL[item.tipo] || item.tipo,
        STATUS_LABEL[item.status] || item.status,
        centro, item.origem, item.responsavel,
      ].filter(Boolean).join(' ').toLowerCase();
      return texto.includes(alvo);
    },
    getSortValue: (item, field) => {
      switch (field) {
        case 'periodo':    return item.dataInicio || '';
        case 'tipo':       return item.tipo || '';
        case 'status':     return item.status || '';
        case 'receita':    return item.resumo?.receita || 0;
        case 'pagamento':  return item.resumo?.custo || 0;
        case 'margem':     return item.resumo?.margem || 0;
        default:           return '';
      }
    },
    onRefetch: carregar,
  });

  // ── Execução de ações ───────────────────────────────────────────────────

  const executar = async (acao, linha, extra = {}) => {
    setProcessandoId(linha.id);
    try {
      let res;
      switch (acao) {
        case 'apurar':         res = await competenciaOperacaoService.apurar(linha.id, { usuarioId }); break;
        case 'gerarSnapshot':   res = await competenciaOperacaoService.gerarSnapshot(linha.id, { usuarioId }); break;
        case 'fechar':          res = await competenciaOperacaoService.fechar(linha.id, { usuarioId }); break;
        case 'reabrir':          res = await competenciaOperacaoService.reabrir(linha.id, { usuarioId, motivo: extra.motivo }); break;
        case 'cancelar':          res = await competenciaOperacaoService.cancelar(linha.id, { usuarioId, motivo: extra.motivo }); break;
        case 'gerarFinanceiro':    res = await competenciaOperacaoService.gerarFinanceiro(linha.id, { usuarioId }); break;
        case 'excluir':          res = await competenciaOperacaoService.excluir(linha.id, { usuarioId }); break;
        default: res = { ok: false, erro: { mensagem: `Ação desconhecida: ${acao}` } };
      }

      if (res.ok) {
        const rotulos = {
          apurar: 'Apuração iniciada.', gerarSnapshot: 'Snapshot gerado com sucesso.',
          fechar: 'Competência fechada.', reabrir: 'Competência reaberta.',
          cancelar: 'Competência cancelada.',
          excluir: 'Competência excluída.',
          gerarFinanceiro: res.dados.jaGerado
            ? 'Lançamentos já haviam sido gerados para esta versão — nenhuma duplicação.'
            : `Financeiro gerado: ${res.dados.quantidadeRecebimentos} recebimento(s), ${res.dados.quantidadePagamentos} pagamento(s).`,
        };
        toast.success(rotulos[acao] || 'Operação concluída.');
        if (acao === 'gerarFinanceiro') setResultadoFinanceiro({ linha, dados: res.dados, auditoria: res._auditoria });
        await carregar();
      } else {
        toast.error(res.erro?.mensagem || 'Falha ao executar a operação.');
      }
    } finally {
      setProcessandoId(null);
      setConfirmAcao(null);
      setMotivoAcao(null);
    }
  };

  const abrirConferencia = async (linha) => {
    setConferencia({ linha, loading: true, dados: null, erro: null });
    const res = await competenciaOperacaoService.conferir(linha.id);
    if (res.ok) setConferencia({ linha, loading: false, dados: res.dados, erro: null });
    else setConferencia({ linha, loading: false, dados: null, erro: res.erro.mensagem });
  };

  const abrirSnapshot = async (linha) => {
    setSnapshotView({ linha, loading: true, versoes: [], selecionada: null, dados: null });
    const res = await competenciaOperacaoService.listarVersoesSnapshot(linha.id);
    if (!res.ok) { toast.error(res.erro.mensagem); setSnapshotView(null); return; }
    const versoes = res.dados;
    const maisRecente = versoes[0] || null;
    setSnapshotView({ linha, loading: false, versoes, selecionada: maisRecente?.id || null, dados: maisRecente });
  };

  const selecionarVersaoSnapshot = (snapshotId) => {
    setSnapshotView(prev => {
      if (!prev) return prev;
      const dados = prev.versoes.find(v => v.id === snapshotId) || null;
      return { ...prev, selecionada: snapshotId, dados };
    });
  };

  const abrirHistorico = async (linha) => {
    setHistorico({ linha, loading: true, dados: [] });
    const res = await competenciaOperacaoService.buscarHistorico(linha.id);
    if (res.ok) setHistorico({ linha, loading: false, dados: res.dados });
    else { toast.error(res.erro.mensagem); setHistorico(null); }
  };

  // 2026-07-30 (a pedido do usuário — "filtros do menu Financeiro fora do
  // padrão"): extraído do onClick inline do antigo botão "Limpar" (que ficava
  // solto dentro da grade de filtros, ao lado de "Mais filtros") para virar
  // o handler da ActionBar — mesmo padrão já aplicado hoje em Pacientes/
  // Profissionais/PAD/Escalas/Eventos Assistenciais/Recebimentos/Pagamentos/
  // Adiantamentos/Despesas. "Mais filtros" continua no lugar (é um toggle de
  // painel, não uma ação — não pertence à ActionBar).
  const limparFiltros = () => {
    setFiltros({ status: '', tipo: '', centroCustoId: '', origem: '', dataInicio: '', dataFim: '' });
    setSearch('');
  };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  const temFiltrosAtivos = Object.values(filtros).some(v => !!v) || !!search;

  const exportarCSV = () => {
    const linhasCsv = [
      ['Período', 'Tipo', 'Centro de Custo', 'Status', 'Receita', 'Pagamento', 'Margem', 'Pacientes', 'Profissionais', 'Versão Snapshot', 'Última atualização', 'Responsável'],
      ...linhas.map(l => [
        `${fmtData(l.dataInicio)} a ${fmtData(l.dataFim)}`,
        TIPO_LABEL[l.tipo] || l.tipo,
        centrosCusto.find(c => c.id === l.centroCustoId)?.nome || '',
        STATUS_LABEL[l.status] || l.status,
        l.resumo.receita, l.resumo.custo, l.resumo.margem,
        l.resumo.quantidadePacientes, l.resumo.quantidadeProfissionais,
        l.snapshot ? `v${l.snapshot.versao}` : '—',
        fmtDataHora(l.ultimaAtualizacao),
        l.responsavel || '',
      ]),
    ];
    const csv = linhasCsv.map(l => l.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'competencias.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  // ── Handlers de clique por tipo de ação ─────────────────────────────────

  const onClickAcao = (acao, linha) => {
    if (acao === 'conferir') return abrirConferencia(linha);
    if (acao === 'visualizarSnapshot') return abrirSnapshot(linha);
    if (acao === 'visualizarHistorico') return abrirHistorico(linha);
    if (acao === 'exportar') return exportarCSV();
    if (acao === 'reabrir' || acao === 'cancelar') return setMotivoAcao({ acao, linha, motivo: '' });
    return setConfirmAcao({ acao, linha });
  };

  const CONFIRMACAO_TEXTO = {
    apurar:          { titulo: 'Iniciar apuração?', desc: 'A Competência será movida para "Em apuração". Nenhum valor é alterado — apenas o estado.' },
    gerarSnapshot:   { titulo: 'Gerar novo Snapshot?', desc: 'Congela os valores apurados nesta versão. Snapshots já gerados nunca são alterados.' },
    fechar:          { titulo: 'Fechar Competência?', desc: 'Usa exclusivamente o Snapshot mais recente e válido. Após fechar, a Competência só volta a ficar editável via Reabertura.' },
    gerarFinanceiro: { titulo: 'Gerar lançamentos financeiros?', desc: 'Cria os Recebimentos/Pagamentos oficiais desta Competência a partir do Snapshot mais recente. Operação idempotente — não duplica se já gerado.' },
    // Problema 2 (regra de exclusão): só aparece quando `!linha.possuiVinculos`
    // (ver competenciaOperacaoService.acoesDisponiveis) — nesse caso a
    // Competência nunca teve nenhum Recebimento/Pagamento/Snapshot gerado,
    // então excluir não derruba nenhuma rastreabilidade financeira.
    excluir:         { titulo: 'Excluir Competência?', desc: 'Exclusão física e definitiva — esta Competência não possui nenhum Recebimento, Pagamento ou Snapshot vinculado. Esta ação não pode ser desfeita.' },
  };

  // Polimento final (Problema 2): Buscar/Status/Tipo — os filtros mais
  // usados — ficam sempre visíveis em 1 linha; Data inicial/Data final/
  // Centro de custo/Origem entram em "Mais filtros" (Collapsible, fechado
  // por padrão), liberando altura para a tabela. Nenhum filtro foi
  // removido — os 4 continuam com o mesmo `onChange`/estado de antes.
  const filtrosNode = (
    <Collapsible open={filtrosExpandido} onOpenChange={setFiltrosExpandido}>
      <TableToolbar columns={4}>
        <Field label="Buscar">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              className="pl-8"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Período, centro de custo, origem..."
            />
          </div>
        </Field>
        <Field label="Status">
          <Select value={filtros.status || '__all'} onChange={v => setFiltros(f => ({ ...f, status: v === '__all' ? '' : v }))}>
              <Select.Option value="__all">Todos</Select.Option>
              {Object.entries(STATUS_LABEL).map(([v, l]) => <Select.Option key={v} value={v}>{l}</Select.Option>)}
          </Select>
        </Field>
        <Field label="Tipo">
          <Select value={filtros.tipo || '__all'} onChange={v => setFiltros(f => ({ ...f, tipo: v === '__all' ? '' : v }))}>
              <Select.Option value="__all">Todos</Select.Option>
              {Object.entries(TIPO_LABEL).map(([v, l]) => <Select.Option key={v} value={v}>{l}</Select.Option>)}
          </Select>
        </Field>
        <div className="flex items-end gap-2">
          <CollapsibleTrigger asChild>
            <Button variant="outline" size="compact">
              Mais filtros
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${filtrosExpandido ? 'rotate-180' : ''}`} />
            </Button>
          </CollapsibleTrigger>
        </div>
      </TableToolbar>
      <CollapsibleContent>
        <TableToolbar columns={4} className="mt-3">
          <Field label="Data Inicial">
            <DatePicker value={filtros.dataInicio} onChange={value => setFiltros(f => ({ ...f, dataInicio: value }))} />
          </Field>
          <Field label="Data Final">
            <DatePicker value={filtros.dataFim} onChange={value => setFiltros(f => ({ ...f, dataFim: value }))} />
          </Field>
          <Field label="Centro de Custo">
            <Select value={filtros.centroCustoId || '__all'} onChange={v => setFiltros(f => ({ ...f, centroCustoId: v === '__all' ? '' : v }))}>
                <Select.Option value="__all">Todos</Select.Option>
                {centrosCusto.map(c => <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>)}
            </Select>
          </Field>
          <Field label="Origem">
            <Select value={filtros.origem || '__all'} onChange={v => setFiltros(f => ({ ...f, origem: v === '__all' ? '' : v }))}>
                <Select.Option value="__all">Todas</Select.Option>
                {origens.map(o => <Select.Option key={o} value={o}>{o}</Select.Option>)}
            </Select>
          </Field>
        </TableToolbar>
      </CollapsibleContent>
    </Collapsible>
  );

  return (
    <>
      <Helmet><title>Competências</title></Helmet>

      <PageLayout
        title="Competências"
        icon={Layers}
        subtitle="Ciclo de vida operacional da Competência."
        // DS-022 FASE 3 (2026-08-03): o slot `indicadores` (que passava o
        // stepper de etapas removido — ver nota junto à definição removida
        // logo acima) deixou de ser usado nesta página por diretriz do PO.
        // Não substituído — `filtros` abaixo permanece exatamente como
        // estava.
        //
        // 2026-07-17 (Fase 1.1 — expansão do Design System homologado): o
        // Badge "Somente leitura" não é uma ação — é um indicador de estado,
        // por isso fica ao lado da ActionBar, não dentro dela.
        headerActions={(
          <div className="flex items-center gap-2">
            {!podeEscrever && (
              <Badge tone="neutral" icon={<ShieldAlert className="h-3.5 w-3.5" />}>Somente leitura</Badge>
            )}
            <ActionBar
              secondary={[
                // DS-021, FASE 1 (2026-08-03): Ação Contextual (Tipo B) — só
                // aparece com filtro ativo (`temFiltrosAtivos`), mesmo
                // padrão já homologado em PendenciasPage.jsx.
                temFiltrosAtivos && (
                  <SecondaryActionButton key="limpar" icon={FilterX} onClick={limparFiltros}>
                    Limpar Filtros
                  </SecondaryActionButton>
                ),
                /* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (2026-08-01):
                   `exportarCSV` sempre gerou .csv (Blob) — rótulo
                   genérico "Exportar" trocado por
                   `<ExportButton type="csv">`. `Download` (ícone deste
                   botão) continua importado por causa do menu de ação
                   por linha (`ICONE_ACAO.exportar`), que não faz parte
                   desta migração — é um item de menu denso por linha, não
                   um botão de toolbar. Comentário fora de `{}`: isto é
                   array JS, não filhos JSX. */
                <ExportButton key="exportar" type="csv" onClick={exportarCSV} disabled={!linhas.length} />,
                /* BTN-STD-001 (2026-08-01): padrão definitivo de "Atualizar" passa
                   a ser o Button oficial do DS (variant="outline") — não mais
                   SecondaryActionButton. Sem loading/disabled: este botão nunca
                   teve indicador de carregamento wireado (comportamento
                   preservado, não é escopo desta migração). */
                <Button key="atualizar" variant="outline" onClick={carregar} iconStart={<RefreshCw className="h-4 w-4" />}>
                  Atualizar
                </Button>,
              ]}
            />
          </div>
        )}
        filtros={filtrosNode}
      >
        {/* Listagem */}
        <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
          <div className="overflow-x-auto">
            <BaseTable bare>
              <BaseTable.Header>
                <BaseTable.Row className="bg-muted/50">
                  <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('periodo')}>Competência <SortIcon field="periodo" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('status')}>Status <SortIcon field="status" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="cursor-pointer select-none text-right" onClick={() => handleSort('margem')}>Resultado <SortIcon field="margem" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                  <BaseTable.Head className="text-right">Ações</BaseTable.Head>
                </BaseTable.Row>
              </BaseTable.Header>
              <BaseTable.Body>
                {loading ? (
                  <TableLoading rows={4} columns={4} cellClassName="h-4 w-full" />
                ) : linhasPaginadas.length === 0 ? (
                  <TableEmptyState colSpan={4} title="Nenhuma Competência encontrada." />
                ) : linhasPaginadas.map(l => {
                  const ACOES_LEITURA = ['conferir', 'visualizarSnapshot', 'visualizarHistorico', 'exportar'];
                  const acoes = competenciaOperacaoService.acoesDisponiveis(l)
                    .filter(a => podeEscrever || ACOES_LEITURA.includes(a.acao));
                  const centro = centrosCusto.find(c => c.id === l.centroCustoId);
                  const processando = processandoId === l.id;
                  // Hierarquia de ações (Problema 1 — poluição de botões por linha):
                  // apenas a ação "principal" (próximo passo natural do ciclo,
                  // ver competenciaOperacaoService.acoesDisponiveis) vira um botão
                  // visível; todo o resto — inclusive as destrutivas Cancelar/
                  // Excluir, que nunca são marcadas como principal — fica dentro
                  // do menu "⋮". Nenhuma ação foi removida, só reorganizada.
                  const acaoPrincipal = acoes.find(a => a.principal);
                  const acoesSecundarias = acoes.filter(a => a !== acaoPrincipal);
                  const acoesNormais = acoesSecundarias.filter(a => a.variante !== 'destructive');
                  const acoesDestrutivas = acoesSecundarias.filter(a => a.variante === 'destructive');
                  const IconePrincipal = acaoPrincipal ? (ICONE_ACAO[acaoPrincipal.acao] || Info) : null;
                  const periodoTitulo = `${fmtData(l.dataInicio)} a ${fmtData(l.dataFim)}`;
                  const periodoLabel = periodoCompacto(l.dataInicio);
                  const statusInfo = statusContextual(l);
                  const statusTitulo = `Atualizado em ${fmtDataHora(l.ultimaAtualizacao)}${l.responsavel ? ` por ${l.responsavel}` : ''}`;
                  const margemPercentual = l.resumo.receita
                    ? Math.round((l.resumo.margem / l.resumo.receita) * 100)
                    : null;
                  const resultadoTitulo = `Receita: ${l.resumo.receita ? formatCurrency(l.resumo.receita) : '—'} · Pagamento: ${l.resumo.custo ? formatCurrency(l.resumo.custo) : '—'}`;
                  return (
                    <BaseTable.Row key={l.id}>
                      {/* Competência: período compacto — "Jul/2026" em vez de
                          "julho de 2026" (Problema 3 do polimento), reduzindo a
                          largura da coluna sem perder legibilidade. O intervalo
                          exato de datas fica no title. */}
                      <BaseTable.Cell className="py-1.5">
                        <div className="flex flex-col leading-tight">
                          <span className="font-medium" title={periodoTitulo}>{periodoLabel}</span>
                          <span className="text-xs text-muted-foreground">
                            {TIPO_LABEL[l.tipo] || l.tipo}{centro?.nome ? ` · ${centro.nome}` : ''}
                          </span>
                        </div>
                      </BaseTable.Cell>
                      {/* Status: emoji + rótulo agora vivem dentro do MESMO
                          Badge (Problema 4 do polimento — indicador/badge
                          percebidos como um único componente), subtítulo colado
                          logo abaixo, sem recuo artificial. Atualização/
                          responsável seguem no title. */}
                      <BaseTable.Cell className="py-1.5">
                        <div className="flex flex-col gap-0.5">
                          <Badge tone={STATUS_TONE[l.status] || 'neutral'} icon={<span aria-hidden="true">{statusInfo.emoji}</span>}>
                            {statusInfo.titulo}
                          </Badge>
                          <span className="text-[11px] text-muted-foreground" title={statusTitulo}>
                            {statusInfo.subtitulo}
                          </span>
                        </div>
                      </BaseTable.Cell>
                      {/* Resultado: Margem é a única métrica sempre visível
                          (rótulo + valor + % num único componente visual) —
                          Receita/Pagamento continuam disponíveis, só que no
                          title, para não crescer a altura da linha nem
                          competir com a Margem (Problema 5 do polimento). */}
                      <BaseTable.Cell className="py-1.5 text-right" title={resultadoTitulo}>
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Margem</span>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-sm font-semibold tabular-nums ${l.resumo.margem >= 0 ? 'text-positive' : 'text-negative'}`}>
                              {formatCurrency(l.resumo.margem)}
                            </span>
                            {margemPercentual !== null && (
                              <Badge tone={l.resumo.margem >= 0 ? 'positive' : 'critical'}>
                                {margemPercentual}%
                              </Badge>
                            )}
                          </div>
                        </div>
                      </BaseTable.Cell>
                      {/* Ações: 1 botão principal (próxima ação do ciclo) + menu
                          "⋮" com o restante. Cancelar/Excluir nunca aparecem
                          juntas — ver acoesDisponiveis() (Problema 2, Tarefa 2). */}
                      <BaseTable.Cell className="py-1.5">
                        <div className="flex items-center justify-end gap-1">
                          {acaoPrincipal && (
                            <Button
                              size="compact"
                              variant={VARIANTE_DS[acaoPrincipal.variante] || 'primary'}
                              className="text-xs"
                              disabled={!acaoPrincipal.habilitada || processando}
                              title={acaoPrincipal.motivoDesabilitada || acaoPrincipal.label}
                              onClick={() => onClickAcao(acaoPrincipal.acao, l)}
                            >
                              {processando && ['apurar', 'gerarSnapshot', 'fechar', 'gerarFinanceiro', 'excluir'].includes(acaoPrincipal.acao)
                                ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                : <IconePrincipal className="h-3.5 w-3.5" />}
                              {acaoPrincipal.label}
                            </Button>
                          )}
                          {acoesSecundarias.length > 0 && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  size="compact"
                                  variant="ghost"
                                  className="w-7 p-0"
                                  disabled={processando}
                                  title="Mais ações"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {acoesNormais.map(a => {
                                  const Icon = ICONE_ACAO[a.acao] || Info;
                                  return (
                                    <DropdownMenuItem
                                      key={a.acao}
                                      disabled={!a.habilitada || processando}
                                      title={a.motivoDesabilitada}
                                      onClick={() => onClickAcao(a.acao, l)}
                                    >
                                      <Icon className="h-3.5 w-3.5 mr-2" /> {a.label}
                                    </DropdownMenuItem>
                                  );
                                })}
                                {acoesNormais.length > 0 && acoesDestrutivas.length > 0 && <DropdownMenuSeparator />}
                                {acoesDestrutivas.map(a => {
                                  const Icon = ICONE_ACAO[a.acao] || Info;
                                  return (
                                    <DropdownMenuItem
                                      key={a.acao}
                                      disabled={!a.habilitada || processando}
                                      title={a.motivoDesabilitada}
                                      onClick={() => onClickAcao(a.acao, l)}
                                      className="text-destructive focus:text-destructive"
                                    >
                                      <Icon className="h-3.5 w-3.5 mr-2" /> {a.label}
                                    </DropdownMenuItem>
                                  );
                                })}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                          {!acaoPrincipal && acoesSecundarias.length === 0 && (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </div>
                      </BaseTable.Cell>
                    </BaseTable.Row>
                  );
                })}
              </BaseTable.Body>
            </BaseTable>
          </div>

          {/* Problema 3 — poluição visual: canceladas ficam ocultas por
              padrão (ver `linhasVisiveis` acima); nunca apagadas, só fora da
              visão padrão. Some quando não há nenhuma cancelada no recorte
              atual, ou quando o próprio filtro de Status já pede
              "Cancelada" (nesse caso `linhasVisiveis` já mostra todas). */}
          {totalCanceladas > 0 && filtros.status !== 'cancelada' && (
            <div className="border-t px-4 py-2">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                onClick={() => setMostrarCanceladas(v => !v)}
              >
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${mostrarCanceladas ? 'rotate-180' : ''}`} />
                {mostrarCanceladas ? 'Ocultar canceladas' : `Mostrar canceladas (${totalCanceladas})`}
              </button>
            </div>
          )}

          <TablePagination page={page} totalPages={totalPages} setPage={setPage} loading={loading} perPage={perPage} setPerPage={setPerPage} />
        </div>
      </PageLayout>

      {/* ── Confirmação simples (apurar / gerarSnapshot / fechar / gerarFinanceiro / excluir) ── */}
      <BaseConfirmDialog
        isOpen={!!confirmAcao}
        onClose={() => setConfirmAcao(null)}
        onConfirm={() => confirmAcao && executar(confirmAcao.acao, confirmAcao.linha)}
        title={confirmAcao ? CONFIRMACAO_TEXTO[confirmAcao.acao]?.titulo : ''}
        description={confirmAcao ? CONFIRMACAO_TEXTO[confirmAcao.acao]?.desc : ''}
        confirmLabel={confirmAcao?.acao === 'excluir' ? 'Excluir' : 'Confirmar'}
        loadingLabel={confirmAcao?.acao === 'excluir' ? 'Excluir' : 'Confirmar'}
        loading={!!confirmAcao && processandoId === confirmAcao.linha.id}
        variant={confirmAcao?.acao === 'excluir' ? 'destructive' : 'default'}
      />

      {/* ── Confirmação com motivo obrigatório (reabrir / cancelar) ── */}
      <BaseModal
        isOpen={!!motivoAcao}
        onClose={() => setMotivoAcao(null)}
        title={motivoAcao?.acao === 'reabrir' ? 'Reabrir Competência' : 'Cancelar Competência'}
        description="Esta é uma ação excepcional e é sempre auditada. Informe o motivo."
        footer={(
          <>
            <Button variant="outline" onClick={() => setMotivoAcao(null)} disabled={processandoId === motivoAcao?.linha.id}>Voltar</Button>
            <Button
              variant={motivoAcao?.acao === 'cancelar' ? 'danger' : 'primary'}
              disabled={!motivoAcao?.motivo?.trim() || processandoId === motivoAcao?.linha.id}
              onClick={() => motivoAcao && executar(motivoAcao.acao, motivoAcao.linha, { motivo: motivoAcao.motivo })}
            >
              {processandoId === motivoAcao?.linha.id && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              Confirmar
            </Button>
          </>
        )}
      >
        <Textarea
          placeholder="Motivo (obrigatório)"
          value={motivoAcao?.motivo || ''}
          onChange={e => setMotivoAcao(prev => ({ ...prev, motivo: e.target.value }))}
        />
      </BaseModal>

      {/* ── Conferência Financeira (reaproveita competenciaConferenciaService via orquestrador) ── */}
      <BaseModal
        isOpen={!!conferencia}
        onClose={() => setConferencia(null)}
        size="xl"
        hideFooter
        title={<span className="flex items-center gap-2"><ClipboardCheck className="h-5 w-5 text-primary" /> Conferência Financeira</span>}
        description={conferencia?.linha ? `${fmtData(conferencia.linha.dataInicio)} a ${fmtData(conferencia.linha.dataFim)} — somente leitura, nada é recalculado aqui.` : undefined}
      >
          {conferencia?.loading && <Skeleton delay={0} className="h-40 w-full" />}
          {conferencia?.erro && <p className="text-sm text-red-600">{conferencia.erro}</p>}

          {conferencia?.dados && (
            <div className="space-y-4">
              {/* CORREÇÃO (2026-08-16, Padronização Global de Cards, rodada 2): 5
                  cards de resumo sem filete/ícone tonal antes — agora cada um leva a
                  taxonomia de negócio correspondente ao seu conteúdo (Pacientes/
                  Profissionais = institucional genérico; Receita = recebimento;
                  Custo = pagamento; Margem = positivo/crítico conforme o sinal do
                  valor, nunca a cor do texto — o número continua sempre preto). */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'Pacientes', valor: conferencia.dados.resumo.quantidadePacientes, icon: Users, tom: CARD_TOM_GENERICO },
                  { label: 'Profissionais', valor: conferencia.dados.resumo.quantidadeProfissionais, icon: UserCheck2, tom: CARD_TOM_GENERICO },
                  { label: 'Receita', valor: formatCurrency(conferencia.dados.resumo.receita), icon: TrendingUp, tom: 'recebimento' },
                  { label: 'Custo', valor: formatCurrency(conferencia.dados.resumo.custo), icon: TrendingDown, tom: 'pagamento' },
                  { label: 'Margem', valor: formatCurrency(conferencia.dados.resumo.margem), icon: Scale, tom: conferencia.dados.resumo.margem >= 0 ? 'positive' : 'critical' },
                ].map(({ label, valor, icon: Icon, tom }) => (
                  <Card key={label} className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[tom]}`}>
                    <Card.Body className="p-3">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <span className={`flex items-center justify-center rounded-full ${CARD_TINT_TONS[tom].bg} h-5 w-5 shrink-0`}>
                          <Icon className={`h-3 w-3 ${CARD_TINT_TONS[tom].fg}`} />
                        </span>
                        {label}
                      </div>
                      <p className="text-sm font-bold tabular-nums text-ds-card-title">{valor}</p>
                    </Card.Body>
                  </Card>
                ))}
              </div>

              <div>
                <h3 className="text-sm font-semibold mb-2">Alertas</h3>
                {conferencia.dados.alertas.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum alerta.</p>
                ) : conferencia.dados.alertas.map((a, i) => {
                  const ui = SEVERIDADE_UI[a.severidade] || SEVERIDADE_UI[SEVERIDADE.BAIXO];
                  const Icon = ui.icon;
                  return (
                    <div key={i} className="flex items-start gap-2 py-1.5 border-b last:border-0">
                      <Icon className="h-4 w-4 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium">{a.titulo} <Badge tone={ui.tone} className="ml-1">{ui.label}</Badge></p>
                        <p className="text-xs text-muted-foreground">{a.mensagem}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <h3 className="text-sm font-semibold mb-2">Inconsistências</h3>
                <BaseTable bare>
                  <BaseTable.Header><BaseTable.Row><BaseTable.Head>Tipo</BaseTable.Head><BaseTable.Head>Sev.</BaseTable.Head><BaseTable.Head className="text-right">Qtd.</BaseTable.Head></BaseTable.Row></BaseTable.Header>
                  <BaseTable.Body>
                    {conferencia.dados.inconsistencias.length === 0 ? (
                      <TableEmptyState colSpan={3} title="Nenhuma." />
                    ) : conferencia.dados.inconsistencias.map((inc, i) => (
                      <BaseTable.Row key={i}>
                        <BaseTable.Cell className="text-sm">{inc.titulo}</BaseTable.Cell>
                        <BaseTable.Cell><Badge tone={SEVERIDADE_UI[inc.severidade]?.tone || 'neutral'}>{SEVERIDADE_UI[inc.severidade]?.label}</Badge></BaseTable.Cell>
                        <BaseTable.Cell className="text-right">{inc.quantidade}</BaseTable.Cell>
                      </BaseTable.Row>
                    ))}
                  </BaseTable.Body>
                </BaseTable>
              </div>
            </div>
          )}
      </BaseModal>

      {/* ── Snapshot (visualizar versões, nunca editar) ── */}
      <BaseModal
        isOpen={!!snapshotView}
        onClose={() => setSnapshotView(null)}
        hideFooter
        title={<span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> Snapshot da Competência</span>}
        description="Snapshots são imutáveis — cada versão é congelada no momento em que foi gerada."
      >
          {snapshotView?.loading && <Skeleton delay={0} className="h-32 w-full" />}
          {snapshotView && !snapshotView.loading && (
            <div className="space-y-3">
              {snapshotView.versoes.length > 1 && (
                <Select value={snapshotView.selecionada || ''} onChange={selecionarVersaoSnapshot} placeholder="Selecione a versão">
                    {snapshotView.versoes.map(v => <Select.Option key={v.id} value={v.id}>Versão {v.versao} — {fmtDataHora(v.created)}</Select.Option>)}
                </Select>
              )}
              {snapshotView.dados ? (() => {
                const s = snapshotView.dados;
                const resumo = { // reaproveita o mesmo shape do resumo — sem novo cálculo
                  receita: s.dados?.faturamento?.totalBruto || 0,
                  pagamento: s.dados?.pagamento?.total || 0,
                  margem: (s.dados?.faturamento?.totalBruto || 0) - (s.dados?.pagamento?.total || 0),
                  atendimentos: s.dados?.atendimentos?.length ?? '—',
                };
                return (
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div><p className="text-xs text-muted-foreground">Versão</p><p className="font-medium">v{s.versao}</p></div>
                    <div><p className="text-xs text-muted-foreground">Data</p><p className="font-medium">{fmtDataHora(s.created)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Usuário</p><p className="font-medium">{s.gerado_por || '—'}</p></div>
                    <div><p className="text-xs text-muted-foreground">Origem</p><p className="font-medium">{s.origem || '—'}</p></div>
                    <div><p className="text-xs text-muted-foreground">Hash</p><p className="font-mono text-xs truncate" title={s.hash}>{s.hash}</p></div>
                    <div><p className="text-xs text-muted-foreground">Qtd. atendimentos</p><p className="font-medium">{resumo.atendimentos}</p></div>
                    <div><p className="text-xs text-muted-foreground">Receita</p><p className="font-medium text-positive tabular-nums">{formatCurrency(resumo.receita)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Pagamento</p><p className="font-medium text-negative tabular-nums">{formatCurrency(resumo.pagamento)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Margem</p><p className={`font-medium tabular-nums ${resumo.margem >= 0 ? 'text-positive' : 'text-negative'}`}>{formatCurrency(resumo.margem)}</p></div>
                  </div>
                );
              })() : <p className="text-sm text-muted-foreground">Nenhum Snapshot gerado ainda.</p>}
            </div>
          )}
      </BaseModal>

      {/* ── Histórico (timeline) ── */}
      <Sheet open={!!historico} onOpenChange={(open) => !open && setHistorico(null)}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2"><History className="h-5 w-5 text-primary" /> Histórico</SheetTitle>
            <SheetDescription>Timeline completa de ações desta Competência.</SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-3">
            {historico?.loading && <Skeleton delay={0} className="h-40 w-full" />}
            {historico && !historico.loading && historico.dados.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum evento registrado.</p>
            )}
            {historico && !historico.loading && historico.dados.map((h, i) => (
              <div key={i} className="border-l-2 border-primary/30 pl-3 pb-3 relative">
                <div className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-primary" />
                <p className="text-xs text-muted-foreground">{fmtDataHora(h.data)}</p>
                <p className="text-sm font-medium capitalize">{h.acao?.replace(/_/g, ' ')}</p>
                {h.estado_anterior !== h.estado_novo && (
                  <p className="text-xs text-muted-foreground">
                    {STATUS_LABEL[h.estado_anterior] || h.estado_anterior || '—'} → {STATUS_LABEL[h.estado_novo] || h.estado_novo}
                  </p>
                )}
                {h.motivo && <p className="text-xs text-muted-foreground italic">Motivo: {h.motivo}</p>}
                {h.detalhes && (
                  <p className="text-xs text-muted-foreground">
                    {Object.entries(h.detalhes).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      {/* ── Resultado da Geração Financeira ── */}
      <BaseModal
        isOpen={!!resultadoFinanceiro}
        onClose={() => setResultadoFinanceiro(null)}
        hideFooter
        title={<span className="flex items-center gap-2"><Banknote className="h-5 w-5 text-primary" /> Geração Financeira</span>}
      >
          {resultadoFinanceiro && (
            <div className="space-y-2 text-sm">
              <p><span className="text-muted-foreground">Recebimentos gerados:</span> <strong>{resultadoFinanceiro.dados.quantidadeRecebimentos}</strong></p>
              <p><span className="text-muted-foreground">Pagamentos gerados:</span> <strong>{resultadoFinanceiro.dados.quantidadePagamentos}</strong></p>
              <p><span className="text-muted-foreground">Versão do Snapshot utilizada:</span> <strong>v{resultadoFinanceiro.dados.snapshotUtilizado.versao}</strong></p>
              <p><span className="text-muted-foreground">Já havia sido gerado?</span> <strong>{resultadoFinanceiro.dados.jaGerado ? 'Sim' : 'Não'}</strong></p>
              <p><span className="text-muted-foreground">Tempo da operação:</span> <strong>{resultadoFinanceiro.auditoria?.duracaoMs ?? '—'} ms</strong></p>
            </div>
          )}
      </BaseModal>
    </>
  );
};

export default CompetenciasPage;
