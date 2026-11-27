
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { ClickableRow, TableActions } from '@/components/ui/clickable-row';
import { ActionBar, PrimaryActionButton, SecondaryActionButton } from '@/components/ui/action-bar';
import { Badge, Button, Select, Field, Input, Skeleton } from '@/design-system';
// Wave 6 Fase 1 — swap mecânico p/ DS Badge. O badge de temperatura do card
// Kanban usa `corCatalogo(temperaturas, ...)`, hex EDITÁVEL pelo usuário na
// collection `leads_catalogos` (ver useLeadCatalogos.js) — cor dinâmica de
// catálogo, não um enum fechado do código. BLOCKED nesse ponto específico:
// mantido como Badge legado (alias `LegacyBadge`), fora do escopo mecânico
// da Fase 1 (consolidação de vocabulário é Fase 2).
import { Badge as LegacyBadge } from '@/components/ui/badge';
import { Plus, Search, Pencil, Trash2, FilterX, Users2, LayoutGrid, List, ArrowRightCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { uiFeedbackService } from '@/lib/uiFeedbackService';
import { leadService } from '@/services/leadService';
import { useAuth } from '@/contexts/AuthContext';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';
// EPIC-CRM-002: Lead congelado (status "ganho") não aceita mais edição — ver
// `validarPodeReceberAtividade` em leadEngine/index.js (única fonte da regra,
// mesma usada por leadService.atualizarLead/mudarResponsavel/criarFollowup).
import { STATUS_LEAD } from '@/lib/leadEngine';
import { useLeadCatalogos } from '@/hooks/useLeadCatalogos';
import LeadFormModal from '@/components/LeadFormModal';
import LeadViewModal from '@/components/LeadViewModal';
import VisitaTecnicaWizard from '@/components/VisitaTecnicaWizard';
// UI Polish Program — Fase 1, Wave 1.1 (2026-07-30): substituição de window.confirm() por BaseConfirmDialog (C1).
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import IndicadoresModulo from '@/components/IndicadoresModulo';
import { PeriodoFilterField } from '@/components/ui/PeriodoFilterField';
import { resolverPeriodo } from '@/hooks/usePeriodoFiltro';
import { KanbanColumn } from '@/components/ui/kanban-column';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TOM_GENERICO, CARD_INTERATIVO } from '@/design-system/primitives/Card/Card.classes.js';
import { SortIcon } from '@/components/ui/sort-icon';
import { TablePagination } from '@/components/ui/TablePagination';
import { useDataTableController } from '@/hooks/useDataTableController';
import { indicadoresLeads } from '@/lib/indicadoresComercial';
// BUG-020: `invalidarCacheDashboard` existe desde o TASK-DASH-002 mas nunca
// era chamado por nenhuma tela — o Dashboard cacheia `leads`/`propostas`/etc.
// por até 60s (dashboardService._CACHE_TTL_MS), então criar/editar/excluir um
// Lead aqui podia continuar aparecendo "contabilizado" no Dashboard por até
// 1 minuto depois da ação. Chamado no import (não em `leadService`, para não
// criar dependência circular: `dashboardService` já importa `leadService`).
import { invalidarCacheDashboard } from '@/services/dashboardService';
import PageLayout from '@/components/PageLayout';

const fmtData = (d) => d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '-';

// TASK-HML-007+ — o Kanban de Leads deixa de mostrar colunas dedicadas para
// as etapas Proposta Rascunho/Enviada/Negociação e Contrato Rascunho/Vigente.
// Motivo: essas etapas já têm vida própria e mais detalhe nas páginas de
// Propostas e Contratos (status, versão, valor, itens) — mostrar o mesmo
// Lead "parado" numa coluna genérica do Kanban duplicava a informação sem
// agregar nada. O campo `status` do Lead continua existindo e transitando
// normalmente por esses valores (leadEngine/TRANSICOES_PERMITIDAS inalterado)
// — só a coluna visual do Kanban some; o filtro de Status e a visão de Lista
// continuam mostrando esses status normalmente.
//
// EPIC-CRM-003 (Bloco 2, 2026-07-11): a migration 092 adicionou 8 novos
// códigos ao catálogo de status para cobrir a Jornada Comercial de 16
// etapas — sem esta lista, cada um vira uma coluna própria no Kanban
// (regressão visível: board saltou de 5 para 14 colunas, a maioria vazia).
// Mesmo motivo de cima: Visita/Avaliação Técnica agora são conduzidas pelo
// Assistente (não por arrastar card no Kanban) e Proposta Aceita/Contrato
// Enviado/Contrato Assinado/Paciente Ativo/Início do Atendimento espelham
// o ciclo de vida próprio de Proposta/Contrato (`status_comercial`/
// `status_contratual`, migration 095) — cada um já visível na página do
// respectivo módulo, e a visão consolidada por Lead vem no Bloco 3
// (Timeline operacional completa).
const COLUNAS_OCULTAS_NO_KANBAN = new Set([
  'proposta_rascunho', 'proposta_enviada', 'negociacao',
  'contrato_rascunho', 'contrato_vigente',
  'visita_agendada', 'visita_realizada', 'avaliacao_tecnica',
  'proposta_aceita', 'contrato_enviado', 'contrato_assinado',
  'paciente_ativo', 'inicio_atendimento',
]);

/**
 * LeadsPage — EPIC-CRM-001. Porta de entrada oficial da Jornada Comercial.
 *
 * "Melhoria obrigatória #1": Kanban e Lista compartilham EXATAMENTE a mesma
 * fonte de dados (`leads`, buscada uma única vez) — a alternância de
 * visualização é só uma projeção diferente do mesmo estado em memória,
 * nunca uma segunda busca/lógica de filtro divergente.
 */
const LeadsPage = () => {
  const { currentUser } = useAuth();
  const { origens, temperaturas, status: statusCatalogo } = useLeadCatalogos();
  const corCatalogo = (lista, codigo) => lista.find(x => x.codigo === codigo)?.cor;
  const nomeCatalogo = (lista, codigo) => lista.find(x => x.codigo === codigo)?.nome || codigo || '—';
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visao, setVisao] = useState('kanban'); // 'kanban' | 'lista'

  const [busca, setBusca] = useState('');
  const [filtroOrigem, setFiltroOrigem] = useState('todos');
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [filtroTemperatura, setFiltroTemperatura] = useState('todos');
  const [ordenacao, setOrdenacao] = useState('recentes');
  // Filtro de período (2026-08-23, a pedido do usuário — ver usePeriodoFiltro.js):
  // Leads filtra por `created` ("quantos leads foram criados em determinado
  // período"), em memória junto com os demais filtros (mesma fonte única).
  const [periodoPreset, setPeriodoPreset] = useState('todos');
  const [periodoInicio, setPeriodoInicio] = useState('');
  const [periodoFim, setPeriodoFim] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  // EPIC-CRM-003: Assistente de Visita/Avaliação Técnica — tela cheia,
  // nunca um módulo à parte; abre sempre a partir do Lead selecionado.
  const [wizardLead, setWizardLead] = useState(null);
  const [autoAbrirProposta, setAutoAbrirProposta] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setLeads(await leadService.listar()); }
    catch { toast.error('Erro ao carregar Leads. Verifique se as migrations foram aplicadas.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  // BUG-020: toda mutação de Lead (criar/editar/mudar status/excluir) precisa
  // invalidar o cache do Dashboard — senão o Dashboard pode continuar
  // mostrando o Lead antigo por até 60s (TTL do cache).
  const loadEInvalidarDashboard = useCallback(() => {
    invalidarCacheDashboard();
    load();
  }, [load]);

  // ── Fonte única — filtragem/ordenação em memória, compartilhada por Kanban e Lista ──
  const leadsFiltrados = useMemo(() => {
    let arr = leads;
    if (busca.trim()) {
      const b = busca.trim().toLowerCase();
      arr = arr.filter(l => l.nome?.toLowerCase().includes(b) || l.codigo?.toLowerCase().includes(b) || l.email?.toLowerCase().includes(b) || l.telefone?.includes(b));
    }
    if (filtroOrigem !== 'todos') arr = arr.filter(l => l.origem === filtroOrigem);
    if (filtroStatus !== 'todos') arr = arr.filter(l => l.status === filtroStatus);
    if (filtroTemperatura !== 'todos') arr = arr.filter(l => l.temperatura === filtroTemperatura);
    // Filtro de período (created), inclusivo dos dois lados — ver comentário
    // no `useState` acima e `usePeriodoFiltro.js` para a convenção de datas.
    const { inicio: periodoInicioResolvido, fim: periodoFimResolvido } = resolverPeriodo(periodoPreset, periodoInicio, periodoFim);
    if (periodoInicioResolvido) arr = arr.filter(l => l.created && l.created >= `${periodoInicioResolvido} 00:00:00`);
    if (periodoFimResolvido) arr = arr.filter(l => l.created && l.created <= `${periodoFimResolvido} 23:59:59`);

    arr = [...arr];
    if (ordenacao === 'recentes') arr.sort((a, b) => new Date(b.created) - new Date(a.created));
    else if (ordenacao === 'antigos') arr.sort((a, b) => new Date(a.created) - new Date(b.created));
    else if (ordenacao === 'nome') arr.sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
    else if (ordenacao === 'proximo_followup') arr.sort((a, b) => new Date(a.proximo_followup || '9999-12-31') - new Date(b.proximo_followup || '9999-12-31'));
    return arr;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leads, busca, filtroOrigem, filtroStatus, filtroTemperatura, ordenacao, periodoPreset, periodoInicio, periodoFim]);

  // Padrão Oficial de Tabelas (2026-07-12): a Lista usa useDataTableController
  // em modo `client` — recebe `leadsFiltrados` (a MESMA fonte que alimenta o
  // Kanban acima, "Melhoria obrigatória #1") e só ordena+pagina em memória
  // sobre ela, sem buscar dados de novo.
  const {
    data: leadsPaginados, page, setPage, perPage, setPerPage, totalPages,
    sortField, sortDir, handleSort,
  } = useDataTableController({
    module: 'leads',
    mode: 'client',
    sourceData: leadsFiltrados,
    sourceLoading: loading,
    getSortValue: (item, field) => {
      switch (field) {
        case 'codigo': return item.codigo || '';
        case 'nome': return item.nome || '';
        case 'status': return nomeCatalogo(statusCatalogo, item.status) || '';
        case 'temperatura': return nomeCatalogo(temperaturas, item.temperatura) || '';
        case 'followup': return item.proximo_followup || '9999-12-31';
        default: return '';
      }
    },
    onRefetch: loadEInvalidarDashboard,
  });

  // ── Indicadores contextuais do módulo Leads (TASK-HML-007+) ───────────────
  // Cálculo puro em @/lib/indicadoresComercial.js — mesma infra reutilizada
  // por Propostas e, futuramente, Estudos Comerciais/Contratos (ver ROADMAP).
  const indicadores = useMemo(() => indicadoresLeads(leads), [leads]);

  const limparFiltros = () => { setBusca(''); setFiltroOrigem('todos'); setFiltroStatus('todos'); setFiltroTemperatura('todos'); setOrdenacao('recentes'); setPeriodoPreset('todos'); setPeriodoInicio(''); setPeriodoFim(''); };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Limpar Filtros" é uma
  // Ação Contextual (Tipo B) e só deve aparecer quando há filtro ativo,
  // igual ao padrão já homologado em PendenciasPage.jsx (`temFiltrosAtivos &&`).
  // `ordenacao` não entra na condição: é ordenação, não filtro (a taxonomia
  // DS-021 define Tipo B como dependente de filtro/busca/seleção).
  const temFiltrosAtivos = !!busca || filtroOrigem !== 'todos' || filtroStatus !== 'todos' || filtroTemperatura !== 'todos' || periodoPreset !== 'todos';

  // Se o formulário foi aberto a partir do modal de visualização (Editar),
  // ao fechar (Salvar OU Cancelar) devemos reabrir a visualização — nunca
  // deixar as duas telas fechadas de uma vez, como acontecia antes (parecia
  // que o Lead tinha "sumido"). `novoLead()` não passa por aqui: criar um
  // Lead novo não tem view anterior para voltar.
  const [formVeioDeView, setFormVeioDeView] = useState(false);
  const novoLead = () => { setSelected(null); setFormVeioDeView(false); setFormOpen(true); };
  // EPIC-CRM-002/DEC-006/ADR-D034: Lead congelado (status "ganho", quando o
  // Contrato é Ativado) não aceita mais edição — mesma regra de
  // leadEngine.validarPodeReceberAtividade(), aqui só para UX (abrir/não
  // abrir o formulário; o backend já rejeita de qualquer forma).
  const leadCongelado = (l) => l?.status === STATUS_LEAD.GANHO;
  const editar = (l) => {
    setViewOpen(false);
    if (leadCongelado(l)) return;
    setSelected(l);
    setFormVeioDeView(true);
    setFormOpen(true);
  };
  const visualizar = (l) => { setSelected(l); setViewOpen(true); };

  // EPIC-CRM-003: abre o Assistente em tela cheia por cima de tudo (fecha o
  // modal de visualização primeiro, para não empilhar as duas camadas).
  const iniciarVisita = (l) => { setViewOpen(false); setWizardLead(l); };
  const fecharWizard = async (resultado) => {
    setWizardLead(null);
    if (resultado?.leadId) {
      try {
        const leadAtualizado = await leadService.buscarPorId(resultado.leadId);
        setSelected(leadAtualizado);
        setAutoAbrirProposta(!!resultado.abrirProposta);
        setViewOpen(true);
      } catch { /* Lead pode ter sido removido — ignora */ }
    }
    loadEInvalidarDashboard();
  };

  // Botão "Avançar" do card do Kanban — só existe nas 3 colunas visíveis
  // antes da Proposta (ver COLUNAS_OCULTAS_NO_KANBAN acima; as etapas de
  // Proposta/Contrato avançam sozinhas via workflow, não manualmente aqui):
  //   - novo_lead / contato_inicial → cria o Estudo Comercial DIRETO com os
  //     dados do Lead (mesma ação do botão "Converter" dentro do Lead,
  //     workflow CONVERSAO_LEAD_EC — TRANSICOES_PERMITIDAS já permite o
  //     salto direto de ambos os estágios pra estudo_comercial).
  //   - estudo_comercial → não dá pra automatizar (Gerar Proposta exige
  //     valor do plantão, digitado pelo operador) — o botão só abre o Lead.
  const [convertendoId, setConvertendoId] = useState(null);
  const handleAvancarLead = async (l) => {
    if (l.status !== STATUS_LEAD.NOVO_LEAD && l.status !== STATUS_LEAD.CONTATO_INICIAL) {
      visualizar(l);
      return;
    }
    if (l.estudo_comercial_id) {
      toast.info('Este Lead já possui um Estudo Comercial. Abrindo...');
      visualizar(l);
      return;
    }
    setConvertendoId(l.id);
    try {
      const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
      const resultado = await wfe.executar(WORKFLOW_IDS.CONVERSAO_LEAD_EC, {
        leadId: l.id, lead: l, operadorId: currentUser?.email || 'Sistema',
      });
      if (!resultado.ok) {
        console.error('[LeadsPage] Erro ao avançar Lead (criar EC):', resultado.erro);
        toast.error(resultado.erro || 'Erro ao criar Estudo Comercial.');
        return;
      }
      toast.success('Estudo Comercial criado com sucesso!');
      // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
      uiFeedbackService.avisosDeWorkflow(resultado);
      loadEInvalidarDashboard();
    } catch (err) {
      console.error('[LeadsPage] Exceção ao avançar Lead (criar EC):', err);
      toast.error(getPbErrorMessage(err, 'Erro ao criar Estudo Comercial.'));
    } finally { setConvertendoId(null); }
  };

  // Fecha o formulário e, se veio da visualização, volta pra ela com os
  // dados frescos do banco (Salvar OU Cancelar têm o mesmo destino).
  const fecharFormLead = async () => {
    setFormOpen(false);
    if (formVeioDeView && selected?.id) {
      try { setSelected(await leadService.buscarPorId(selected.id)); } catch { /* mantém o que tinha */ }
      setViewOpen(true);
    }
  };

  const [leadParaExcluir, setLeadParaExcluir] = useState(null);
  const [excluindoLead, setExcluindoLead] = useState(false);

  const handleExcluir = (l) => {
    setLeadParaExcluir(l);
  };

  const confirmarExclusaoLead = async () => {
    const l = leadParaExcluir;
    if (!l) return;
    setExcluindoLead(true);
    try {
      const resultado = await leadService.excluirLead(l.id);
      if (!resultado.ok) { toast.error(resultado.erro?.mensagem || 'Erro ao excluir.'); return; }
      toast.success('Lead excluído.');
      loadEInvalidarDashboard();
      setLeadParaExcluir(null);
    } catch { toast.error('Erro ao excluir Lead.'); }
    finally { setExcluindoLead(false); }
  };

  const filtrosNode = (
    <div className="flex flex-col lg:flex-row gap-3 lg:items-end">
      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <Field label="Status">
          <Select value={filtroStatus} onChange={setFiltroStatus}>
            <Select.Option value="todos">Todos</Select.Option>{statusCatalogo.map(s => <Select.Option key={s.codigo} value={s.codigo}>{s.nome}</Select.Option>)}
          </Select>
        </Field>
        <Field label="Buscar">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input className="pl-8" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Nome, código, e-mail..." />
          </div>
        </Field>
        <Field label="Origem">
          <Select value={filtroOrigem} onChange={setFiltroOrigem}>
            <Select.Option value="todos">Todas</Select.Option>{origens.map(o => <Select.Option key={o.codigo} value={o.codigo}>{o.nome}</Select.Option>)}
          </Select>
        </Field>
        <Field label="Temperatura">
          <Select value={filtroTemperatura} onChange={setFiltroTemperatura}>
            <Select.Option value="todos">Todas</Select.Option>{temperaturas.map(t => <Select.Option key={t.codigo} value={t.codigo}>{t.nome}</Select.Option>)}
          </Select>
        </Field>
        <Field label="Ordenar por">
          <Select value={ordenacao} onChange={setOrdenacao}>
              <Select.Option value="recentes">Mais recentes</Select.Option>
              <Select.Option value="antigos">Mais antigos</Select.Option>
              <Select.Option value="nome">Nome (A-Z)</Select.Option>
              <Select.Option value="proximo_followup">Próximo follow-up</Select.Option>
          </Select>
        </Field>
        {/* 2026-08-23 (a pedido do usuário): substitui o antigo filtro de
            calendário avulso (que nem existia em Leads) por um seletor de
            período com presets — "quantos leads foram criados em determinado
            período". Filtra por `created`, ver useMemo `leadsFiltrados` acima. */}
        <PeriodoFilterField
          preset={periodoPreset}
          onPresetChange={setPeriodoPreset}
          inicio={periodoInicio}
          onInicioChange={setPeriodoInicio}
          fim={periodoFim}
          onFimChange={setPeriodoFim}
        />
      </div>
      {/* 2026-07-17 (a pedido do usuário — padronização global da Action Bar):
          "Limpar Filtros" saiu daqui e foi para a ActionBar, ao lado de
          "Novo Lead" (ver headerActions abaixo). O toggle Kanban/Lista
          continua aqui — é um segmented control (controle de visualização),
          não uma ação, e a especificação pede que fique visualmente
          separado da Action Bar.
          Fase 1.1 (mesmo dia, refinamento visual): size="sm" (h-8) removido
          dos botões — ficava mais baixo que a Action Bar (h-9) e que o
          toggle equivalente em Escalas. Agora herda a altura default do
          Button (h-9), igual ao resto da interface. */}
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
      <Helmet><title>Leads</title></Helmet>
      <PageLayout
        title="Leads"
        icon={Users2}
        subtitle="Porta de entrada oficial da Jornada Comercial."
        // DS-022 FASE 3 (2026-08-03): prop `fluxo` ("Lead → Contato → Est.
        // Comercial → Proposta → Negociação → Aprovação → Conversão.")
        // removida por diretriz do PO — fluxos horizontais de etapas no
        // cabeçalho poluíam a interface e aumentavam a altura da primeira
        // dobra sem valor suficiente. Não substituído por outro componente
        // (ver DS022_PHASE3_IMPLEMENTATION_REPORT.md).
        // 2026-07-17 (a pedido do usuário — padronização global da Action
        // Bar): "Novo Lead" era um <Button variant="primary"> com cor hardcoded (bg-accent),
        // diferente do padrão institucional (--primary) usado no resto do
        // sistema. Agora usa PrimaryActionButton/SecondaryActionButton
        // (components/ui/action-bar.jsx), que já aplicam a cor/altura/
        // ordem corretas — terciário → secundário → primário, por último
        // à direita.
        headerActions={
          <ActionBar
            // DS-021, FASE 1 (2026-08-03): Ação Contextual (Tipo B) — só
            // aparece com filtro ativo (`temFiltrosAtivos`), mesmo padrão
            // já homologado em PendenciasPage.jsx.
            secondary={temFiltrosAtivos ? (
              <SecondaryActionButton icon={FilterX} onClick={limparFiltros}>Limpar Filtros</SecondaryActionButton>
            ) : null}
            primary={
              <PrimaryActionButton icon={Plus} onClick={novoLead}>Novo Lead</PrimaryActionButton>
            }
          />
        }
        filtros={filtrosNode}
        /* CLIQUE-PARA-FILTRAR (2026-08-23, revisado no mesmo dia): Ganhos/
           Perdidos mapeiam 1:1 pro mesmo `filtroStatus` que já alimenta o
           Select "Status" e o Kanban — mesmo mecanismo de PendenciasPage/
           AlertaSummaryCards. "Total de Leads" funciona como Limpar Filtros
           (`resetar: true` no descritor, chama a mesma `limparFiltros` do
           botão do header). "Taxa de Conversão" ganhou `tooltip` com a
           conta (ver `indicadoresComercial.js`). */
        indicadores={<IndicadoresModulo indicadores={indicadores} compact filtroAtivo={filtroStatus} onSelecionarFiltro={setFiltroStatus} onLimparFiltros={limparFiltros} />}
      >
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Array(6).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-28 w-full" />)}
          </div>
        ) : visao === 'kanban' ? (
          <div className="overflow-x-auto -mx-1 px-1 pb-2">
          <div className="grid grid-flow-col auto-cols-[minmax(240px,1fr)] lg:auto-cols-fr gap-2 pb-2 min-w-max lg:min-w-0">
            {statusCatalogo.filter(col => !COLUNAS_OCULTAS_NO_KANBAN.has(col.codigo)).map(col => {
              const itens = leadsFiltrados.filter(l => l.status === col.codigo);
              return (
                <KanbanColumn key={col.codigo} title={col.nome} count={itens.length} emptyLabel="Nenhum Lead" color={col.cor}>
                  {itens.map(l => {
                    // Terminal (ganho/perdido/cancelado) — sem avançar manual.
                    const podeAvancar = !leadCongelado(l) && l.status !== STATUS_LEAD.PERDIDO && l.status !== STATUS_LEAD.CANCELADO;
                    const tituloAvancar = l.status === STATUS_LEAD.ESTUDO_COMERCIAL
                      ? 'Abrir para gerar Proposta'
                      : 'Avançar — cria o Estudo Comercial direto com os dados do Lead';
                    // CORREÇÃO (2026-08-16, rodada 2): card Kanban ganha filete
                    // institucional (status já é sinalizado pela cor da coluna) +
                    // hover padronizado, no lugar do `hover:border-accent` ad-hoc.
                    return (
                      <div key={l.id} className={`w-full text-left rounded-ds-card border border-ds-card-border bg-ds-card-bg p-2 ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]} ${CARD_INTERATIVO}`} onClick={() => visualizar(l)}>
                        <p className="text-xs font-medium truncate">{l.nome}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{nomeCatalogo(origens, l.origem)}{l.cidade ? ` · ${l.cidade}` : ''}</p>
                        <div className="flex items-center justify-between mt-1">
                          {l.temperatura && (
                            <LegacyBadge className="text-[10px] px-1.5 py-0" style={corCatalogo(temperaturas, l.temperatura) ? { backgroundColor: `${corCatalogo(temperaturas, l.temperatura)}22`, color: corCatalogo(temperaturas, l.temperatura), border: 'none' } : undefined}>
                              {nomeCatalogo(temperaturas, l.temperatura)}
                            </LegacyBadge>
                          )}
                          <span className="text-[10px] text-muted-foreground">{fmtData(l.proximo_followup)}</span>
                        </div>
                        {podeAvancar && (
                          <div className="flex justify-end mt-1" onClick={(e) => e.stopPropagation()}>
                            <Button
                              variant="ghost" size="icon"
                              title={tituloAvancar} aria-label={tituloAvancar}
                              disabled={convertendoId === l.id}
                              onClick={() => handleAvancarLead(l)}
                            >
                              {convertendoId === l.id ? <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" /> : <ArrowRightCircle className="h-3 w-3 text-muted-foreground" />}
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </KanbanColumn>
              );
            })}
          </div>
          </div>
        ) : (
          // DS-018: wrapper padronizado nos tokens do DS Card. `bare`
          // mantido — a TablePagination continua dentro da mesma caixa
          // (mesma regra já aplicada em Alertas/Despesas/Adiantamentos/
          // Competencias). Sem skeleton de loading nesta tabela (nunca
          // existiu aqui — a visão Kanban acima tem o seu próprio; não
          // adicionado agora).
          <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
            <div className="overflow-x-auto">
              <BaseTable bare>
                <BaseTable.Header>
                  <BaseTable.Row className="bg-muted/50">
                    <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('codigo')}>Código <SortIcon field="codigo" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                    <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('nome')}>Nome <SortIcon field="nome" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                    <BaseTable.Head>Origem</BaseTable.Head>
                    <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('status')}>Status <SortIcon field="status" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                    <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('temperatura')}>Temperatura <SortIcon field="temperatura" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                    <BaseTable.Head>Responsável Comercial</BaseTable.Head>
                    <BaseTable.Head className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort('followup')}>Próx. Follow-up <SortIcon field="followup" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
                    <BaseTable.Head className="text-right">Ações</BaseTable.Head>
                  </BaseTable.Row>
                </BaseTable.Header>
                <BaseTable.Body>
                  {leadsPaginados.length === 0 ? (
                    <TableEmptyState colSpan={8} title="Nenhum Lead encontrado." />
                  ) : leadsPaginados.map(l => (
                    <ClickableRow key={l.id} record={l} onView={visualizar} className="hover:bg-muted/40 transition-colors">
                      <BaseTable.Cell className="font-medium whitespace-nowrap">{l.codigo}</BaseTable.Cell>
                      <BaseTable.Cell>{l.nome}</BaseTable.Cell>
                      <BaseTable.Cell className="capitalize">{nomeCatalogo(origens, l.origem)}</BaseTable.Cell>
                      <BaseTable.Cell><Badge tone="neutral" className="text-[11px]">{nomeCatalogo(statusCatalogo, l.status)}</Badge></BaseTable.Cell>
                      <BaseTable.Cell className="capitalize">{nomeCatalogo(temperaturas, l.temperatura)}</BaseTable.Cell>
                      <BaseTable.Cell>{l.responsavel_id || '—'}</BaseTable.Cell>
                      <BaseTable.Cell className="whitespace-nowrap">{fmtData(l.proximo_followup)}</BaseTable.Cell>
                      <TableActions>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost" size="icon"
                            title={leadCongelado(l) ? 'Edição bloqueada — Lead ganho (congelado)' : 'Editar'} aria-label={leadCongelado(l) ? 'Edição bloqueada — Lead ganho (congelado)' : 'Editar'}
                            disabled={leadCongelado(l)}
                            onClick={() => editar(l)}
                          ><Pencil className="h-4 w-4 text-muted-foreground" /></Button>
                          <Button variant="ghost" size="icon" title="Excluir" aria-label="Excluir" onClick={() => handleExcluir(l)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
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

      <LeadFormModal isOpen={formOpen} onClose={fecharFormLead} onSuccess={loadEInvalidarDashboard} initialData={selected} />
      <LeadViewModal
        isOpen={viewOpen}
        onClose={() => { setViewOpen(false); setAutoAbrirProposta(false); }}
        lead={selected}
        onEdit={editar}
        onSuccess={loadEInvalidarDashboard}
        onIniciarVisita={iniciarVisita}
        autoAbrirProposta={autoAbrirProposta}
      />
      {wizardLead && <VisitaTecnicaWizard lead={wizardLead} onClose={fecharWizard} />}
      <BaseConfirmDialog
        isOpen={!!leadParaExcluir}
        onClose={() => setLeadParaExcluir(null)}
        onConfirm={confirmarExclusaoLead}
        title="Excluir Lead"
        description={leadParaExcluir ? `Excluir o Lead "${leadParaExcluir.nome}"? Esta ação não pode ser desfeita.` : ''}
        confirmLabel="Excluir"
        loadingLabel="Excluindo..."
        loading={excluindoLead}
        variant="destructive"
      />
    </>
  );
};

export default LeadsPage;
