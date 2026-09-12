import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import {
  Plus, RefreshCw, Filter, FilterX, Search, Pencil, Trash2, CheckCircle2,
  XCircle, PauseCircle, PlayCircle, Calendar, ChevronRight, Stethoscope,
} from 'lucide-react';
import { ActionBar, PrimaryActionButton, SecondaryActionButton } from '@/components/ui/action-bar';
import { Badge, Button, Field, Input, Select, Textarea, DatePicker } from '@/design-system';
// TipoBadge (abaixo) usa `ColorBadge` (@/components/ui/color-badge.jsx),
// componente compartilhado com AgendaEventosPage.jsx que ainda envolve o
// Badge legado internamente com hex por tipo (TIPO_EVENTO_COLOR, mapa
// estático fechado). Arquivo fora da lista deste lote — não tocado aqui.
import { ColorBadge } from '@/components/ui/color-badge';
import BaseModal from '@/components/BaseModal';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { toast } from 'sonner';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { contratos as contratosSvc, planos as planosSvc } from '@/services/contratosService'; // A0.3: DAL
import {
  TIPO_EVENTO, TIPO_EVENTO_COLOR, STATUS_EVENTO, STATUS_EVENTO_COLOR,
  FREQUENCIA_PERIODO, formatFrequencia,
  fetchEventos, criarEvento, atualizarEvento, deletarEvento,
  suspenderEvento, reativarEvento, concluirEvento,
} from '@/services/eventosAssistenciaisService';
import { AgendaTab } from './AgendaEventosPage.jsx';
import { SortIcon } from '@/components/ui/sort-icon';
import PageLayout from '@/components/PageLayout';
import { TableToolbar } from '@/components/ui/TableToolbar';

const fmtData = (d) => d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';
const fmtValor = (v) => v != null ? `R$ ${Number(v).toFixed(2).replace('.', ',')}` : '—';

// ── Badge de Tipo ─────────────────────────────────────────────────────────────
const TipoBadge = ({ tipo }) => (
  <ColorBadge color={TIPO_EVENTO_COLOR[tipo] ?? { bg: '#F3F4F6', text: '#374151', border: '#D1D5DB' }}>
    {TIPO_EVENTO[tipo] ?? tipo}
  </ColorBadge>
);

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// STATUS_EVENTO_COLOR em eventosAssistenciaisService.js; vocabulário em si
// intocado).
const TOM_STATUS_EVENTO = {
  ativo: 'positive',
  suspenso: 'attention',
  concluido: 'info',
  cancelado: 'neutral',
};

// ── Badge de Status ───────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => (
  <Badge tone={TOM_STATUS_EVENTO[status] ?? 'neutral'} className="text-[11px]">
    {STATUS_EVENTO[status] ?? status}
  </Badge>
);

// ── Modal de Criação/Edição ───────────────────────────────────────────────────
const EventoModal = ({ open, onClose, onSuccess, initialData, pacientes, contratos, planos }) => {
  const isEdit = !!initialData;
  const [form, setForm] = useState({
    paciente_id: '', contrato_id: '', plano_id: '', tipo: '',
    titulo: '', descricao: '', frequencia_qtd: '', frequencia_periodo: '',
    profissional_nome: '', valor_sessao: '', data_inicio: '', data_fim: '',
    status: 'ativo', observacoes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(initialData ? {
        paciente_id:       initialData.paciente_id       ?? '',
        contrato_id:       initialData.contrato_id       ?? '',
        plano_id:          initialData.plano_id          ?? '',
        tipo:              initialData.tipo              ?? '',
        titulo:            initialData.titulo            ?? '',
        descricao:         initialData.descricao         ?? '',
        frequencia_qtd:    initialData.frequencia_qtd    ?? '',
        frequencia_periodo:initialData.frequencia_periodo ?? '',
        profissional_nome: initialData.profissional_nome ?? '',
        valor_sessao:      initialData.valor_sessao      ?? '',
        data_inicio:       initialData.data_inicio       ? String(initialData.data_inicio).slice(0, 10) : '',
        data_fim:          initialData.data_fim          ? String(initialData.data_fim).slice(0, 10) : '',
        status:            initialData.status            ?? 'ativo',
        observacoes:       initialData.observacoes       ?? '',
      } : {
        paciente_id: '', contrato_id: '', plano_id: '', tipo: '',
        titulo: '', descricao: '', frequencia_qtd: '', frequencia_periodo: '',
        profissional_nome: '', valor_sessao: '', data_inicio: '', data_fim: '',
        status: 'ativo', observacoes: '',
      });
    }
  }, [open, initialData]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.paciente_id) return toast.error('Selecione o paciente.');
    if (!form.tipo)        return toast.error('Selecione o tipo de evento.');
    if (!form.titulo.trim()) return toast.error('Informe o título.');
    setSaving(true);
    try {
      const payload = {
        ...form,
        frequencia_qtd: form.frequencia_qtd ? Number(form.frequencia_qtd) : null,
        valor_sessao:   form.valor_sessao   ? Number(form.valor_sessao)   : null,
        contrato_id:    form.contrato_id    || null,
        plano_id:       form.plano_id       || null,
        data_fim:       form.data_fim       || null,
      };
      if (isEdit) {
        await atualizarEvento(initialData.id, payload);
        toast.success('Evento atualizado.');
      } else {
        await criarEvento(payload);
        toast.success('Evento criado.');
      }
      onSuccess();
      onClose();
    } catch (e) {
      toast.error(`Erro ao salvar: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseModal
      isOpen={open}
      onClose={onClose}
      title={isEdit ? 'Editar Evento Assistencial' : 'Novo Evento Assistencial'}
      size="lg"
      footer={(
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant="primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Salvando...' : isEdit ? 'Salvar alterações' : 'Criar evento'}
          </Button>
        </>
      )}
    >
      <div className="grid grid-cols-2 gap-4">
        {/* Paciente */}
        <Field label="Paciente *">
          <Select value={form.paciente_id} onChange={v => set('paciente_id', v)} placeholder="Selecione...">
            {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
          </Select>
        </Field>

        {/* Tipo */}
        <Field label="Tipo *">
          <Select value={form.tipo} onChange={v => set('tipo', v)} placeholder="Selecione...">
            {Object.entries(TIPO_EVENTO).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
          </Select>
        </Field>

        {/* Título */}
        <Field label="Título *" className="col-span-2">
          <Input value={form.titulo} onChange={e => set('titulo', e.target.value)} placeholder="Ex: Fisioterapia motora membros inferiores" />
        </Field>

        {/* Contrato */}
        <Field label="Contrato">
          <Select value={form.contrato_id || '__none'} onChange={v => set('contrato_id', v === '__none' ? '' : v)} placeholder="Nenhum">
              <Select.Option value="__none">Nenhum</Select.Option>
              {contratos.map(c => <Select.Option key={c.id} value={c.id}>{c.numero || 'Contrato'} · {c.expand?.paciente_id?.nome || ''}</Select.Option>)}
          </Select>
        </Field>

        {/* Plano */}
        <Field label="PAD">
          <Select value={form.plano_id || '__none'} onChange={v => set('plano_id', v === '__none' ? '' : v)} placeholder="Nenhum">
              <Select.Option value="__none">Nenhum</Select.Option>
              {planos.map(p => <Select.Option key={p.id} value={p.id}>v{p.versao} · {p.expand?.paciente_id?.nome || ''}</Select.Option>)}
          </Select>
        </Field>

        {/* Frequência */}
        <Field label="Frequência (qtd)">
          <Input type="number" min="1" value={form.frequencia_qtd} onChange={e => set('frequencia_qtd', e.target.value)} placeholder="Ex: 2" />
        </Field>
        <Field label="Período">
          <Select value={form.frequencia_periodo || '__none'} onChange={v => set('frequencia_periodo', v === '__none' ? '' : v)} placeholder="Selecione...">
              <Select.Option value="__none">—</Select.Option>
              {Object.entries(FREQUENCIA_PERIODO).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
          </Select>
        </Field>

        {/* Profissional */}
        <Field label="Profissional">
          <Input value={form.profissional_nome} onChange={e => set('profissional_nome', e.target.value)} placeholder="Nome do profissional" />
        </Field>

        {/* Valor sessão */}
        <Field label="Valor por sessão (R$)">
          <Input type="number" step="0.01" min="0" value={form.valor_sessao} onChange={e => set('valor_sessao', e.target.value)} placeholder="0,00" />
        </Field>

        {/* Datas */}
        <Field label="Data Início">
          <DatePicker value={form.data_inicio} onChange={value => set('data_inicio', value)} />
        </Field>
        <Field label="Data Fim (opcional)">
          <DatePicker value={form.data_fim} onChange={value => set('data_fim', value)} />
        </Field>

        {/* Status (só edit) */}
        {isEdit && (
          <Field label="Status">
            <Select value={form.status} onChange={v => set('status', v)}>
              {Object.entries(STATUS_EVENTO).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
            </Select>
          </Field>
        )}

        {/* Descrição */}
        <Field label="Descrição / Detalhamento Clínico" className="col-span-2">
          <Textarea
            value={form.descricao}
            onChange={e => set('descricao', e.target.value)}
            placeholder="Descrição clínica, objetivos, observações gerais..."
          />
        </Field>
      </div>
    </BaseModal>
  );
};

// ── Aba "Prescrições" (evento assistencial = regra recorrente) ────────────────
// TASK-HML-007+: consolidada com AgendaTab (sessões = ocorrências pontuais de
// uma prescrição) em uma única página com abas — eram 2 rotas/itens de menu
// separados (/eventos-assistenciais, /agenda-eventos), fundidos por decisão do
// usuário em 2026-07-07 (ver CHANGELOG_INTERNO.md). Nenhuma mudança de dados:
// as duas telas continuam com seus próprios componentes e services.
const PrescricoesTab = ({ onVerAgenda, abaSwitcher }) => {
  const [searchParams] = useSearchParams();

  const [eventos, setEventos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pacientes, setPacientes] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [planos, setPlanos] = useState([]);

  // Filtros
  const [filPaciente, setFilPaciente] = useState(searchParams.get('paciente_id') || 'todos');
  const [filPlano,    setFilPlano]    = useState(searchParams.get('plano_id')    || 'todos');
  const [filTipo,     setFilTipo]     = useState('todos');
  const [filStatus,   setFilStatus]   = useState('ativo');
  const [busca,       setBusca]       = useState('');

  const [modalOpen,   setModalOpen]   = useState(false);
  const [selected,    setSelected]    = useState(null);
  const [delOpen,     setDelOpen]     = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const searchRef = useRef(null);

  const [sortField, setSortField] = useState('paciente');
  const [sortDir, setSortDir] = useState('asc');

  const hasFilter = filPaciente !== 'todos' || filPlano !== 'todos' || filTipo !== 'todos' || filStatus !== 'ativo' || busca;

  // Carregar lookups
  useEffect(() => {
    const loadLookups = async () => {
      try {
        // A0.3: via services
        const [pacs, cons, pls] = await Promise.all([
          pacientesSvc.listar({ sort: 'nome' }),
          contratosSvc.listar({ expand: 'paciente_id', sort: '-created' }),
          planosSvc.listar({ expand: 'paciente_id', sort: '-created' }),
        ]);
        setPacientes(pacs);
        setContratos(cons);
        setPlanos(pls);
      } catch { /* ignora */ }
    };
    loadLookups();
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchEventos({
        pacienteId: filPaciente,
        planoId:    filPlano,
        tipo:       filTipo,
        status:     filStatus,
        perPage: 200,
      });
      setEventos(result.items);
    } catch (e) {
      toast.error('Erro ao carregar eventos.');
    } finally {
      setLoading(false);
    }
  }, [filPaciente, filPlano, filTipo, filStatus]);

  useEffect(() => { load(); }, [load]);

  const filtrados = eventos.filter(ev => {
    if (!busca) return true;
    const q = busca.toLowerCase();
    return (
      ev.titulo?.toLowerCase().includes(q) ||
      ev.profissional_nome?.toLowerCase().includes(q) ||
      ev.expand?.paciente_id?.nome?.toLowerCase().includes(q)
    );
  });

  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const filtradosOrdenados = useMemo(() => {
    const copy = [...filtrados];
    copy.sort((a, b) => {
      let va, vb;
      if (sortField === 'paciente')      { va = a.expand?.paciente_id?.nome || ''; vb = b.expand?.paciente_id?.nome || ''; }
      else if (sortField === 'tipo')     { va = TIPO_EVENTO[a.tipo] || a.tipo || ''; vb = TIPO_EVENTO[b.tipo] || b.tipo || ''; }
      else if (sortField === 'status')   { va = a.status || ''; vb = b.status || ''; }
      else if (sortField === 'vigencia') { va = a.data_inicio || ''; vb = b.data_inicio || ''; }
      else { va = 0; vb = 0; }
      if (typeof va === 'string') return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      return sortDir === 'asc' ? va - vb : vb - va;
    });
    return copy;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtrados, sortField, sortDir]);

  const limpar = () => {
    setFilPaciente('todos');
    setFilPlano('todos');
    setFilTipo('todos');
    setFilStatus('ativo');
    setBusca('');
  };

  const novo = () => { setSelected(null); setModalOpen(true); };
  const editar = (ev) => { setSelected(ev); setModalOpen(true); };

  const handleAcao = async (fn, ev, msg) => {
    setActionLoading(true);
    try {
      await fn(ev.id);
      toast.success(msg);
      load();
    } catch (e) {
      toast.error(`Erro: ${e.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const confirmDeletar = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await deletarEvento(selected.id);
      toast.success('Evento excluído.');
      setDelOpen(false);
      setSelected(null);
      load();
    } catch (e) {
      toast.error(`Erro ao excluir: ${e.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const filtrosNode = (
    <TableToolbar columns={6}>
      <Field label="Status">
        <Select value={filStatus} onChange={setFilStatus}>
            <Select.Option value="todos">Todos</Select.Option>
            {Object.entries(STATUS_EVENTO).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
        </Select>
      </Field>

      <Field label="Paciente">
        <Select value={filPaciente} onChange={setFilPaciente}>
            <Select.Option value="todos">Todos</Select.Option>
            {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
        </Select>
      </Field>

      <Field label="Tipo">
        <Select value={filTipo} onChange={setFilTipo}>
            <Select.Option value="todos">Todos</Select.Option>
            {Object.entries(TIPO_EVENTO).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
        </Select>
      </Field>

      <Field label="Plano">
        <Select value={filPlano} onChange={setFilPlano}>
            <Select.Option value="todos">Todos</Select.Option>
            {planos.map(p => <Select.Option key={p.id} value={p.id}>v{p.versao} · {p.expand?.paciente_id?.nome || ''}</Select.Option>)}
        </Select>
      </Field>

      <Field label="Buscar">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input ref={searchRef} className="pl-8" placeholder="Título, profissional..." value={busca} onChange={e => setBusca(e.target.value)} />
        </div>
      </Field>
    </TableToolbar>
  );

  return (
    <>
      <PageLayout
        title="Reabilitação"
        icon={Stethoscope}
        subtitle="Prescrições de atendimento especializado vinculadas ao PAD."
        // 2026-07-17 (Fase 1.1 — expansão do Design System homologado): o
        // abaSwitcher (Prescrições/Agenda) é um segmented control — saiu
        // daqui e foi para o slot `filtros` (abaixo do título/ActionBar),
        // junto do resto dos filtros da página, ficando visualmente
        // separado das ações.
        // BUGFIX (2026-08-01) — botão "Atualizar" ficava girando para
        // sempre: o `headerActions` abaixo muda de aparência (disabled +
        // animate-spin) quando `loading` alterna, mas `usePageHeader()` só
        // regrava o cabeçalho persistido quando algo no array de
        // dependências do seu efeito muda (ver doc de `headerActionsVersion`
        // em PageLayout.jsx — "foi exatamente o bug do Dashboard", já
        // corrigido em 2026-07-30 em AgendaEventosPage.jsx/PendenciasPage.jsx
        // /ConferenciaCompetenciaPage.jsx). Esta aba (PrescricoesTab) usava
        // `PageLayout` sem repassar essa prop — corrigido abaixo, mesmo
        // mecanismo já existente, nenhuma lógica nova.
        // DS-022 FASE 1, item 3 (2026-08-03): esta aba também passava
        // `breadcrumbs={[{ label: 'Prescrições' }]}` — um valor sempre
        // constante (nunca mudava por interação nesta tela), então nunca
        // funcionou como gatilho de re-sincronização aqui; removido sem
        // nenhum efeito colateral, junto com a remoção global da prop
        // (achado 3.2, DS022_AUDITORIA.md — sem consumidor visual).
        headerActionsVersion={(loading ? 1 : 0) + (hasFilter ? 2 : 0)}
        headerActions={
          <ActionBar
            secondary={[
              // 2026-07-30 (a pedido do usuário — "filtros do menu Assistência
              // fora do padrão"): "Limpar Filtros" saiu de dentro da grade de
              // filtros (Button solto) e foi para a ActionBar — mesmo padrão
              // já aplicado hoje em Contratos/Leads/Propostas/Anexos/
              // Dashboard/Biblioteca. Nessa mesma mudança o botão passou a
              // ficar sempre visível (não mais condicionado a `hasFilter`),
              // citando o padrão então vigente em `DocumentCenterPage.jsx`.
              //
              // DS-021 (Contextual Actions), FASE 2 (2026-08-03, decisão
              // explícita do Product Owner — "Eventos Assistenciais:
              // padronizar todas as ações contextuais; eliminar diferenças
              // entre abas equivalentes"): reversão deliberada da decisão de
              // 2026-07-30 acima, pelo mesmo motivo e na mesma Wave em que
              // `DocumentCenterPage.jsx` (a referência citada) também foi
              // revertido — ver comentário lá. `hasFilter` já existia nesta
              // aba (usado só para nada, desde 2026-07-30) — reaproveitado
              // aqui, nenhuma variável nova.
              //
              // Padrão escolhido — `disabled`, não ocultação: a aba irmã
              // "Agenda" (`AgendaEventosPage.jsx`, `AgendaTab`) já usa
              // `disabled={!hasFilter}` para o mesmo botão (era o "exemplo
              // positivo de referência" da Auditoria V2, DS-021) — mesma
              // ação, mesma página consolidada (abas Prescrições/Agenda).
              // Igualar aqui a esse padrão já correto, em vez de introduzir
              // um segundo padrão válido (ocultar) dentro da mesma página,
              // é o que de fato elimina a diferença entre as duas abas.
              <SecondaryActionButton key="limpar" icon={FilterX} onClick={limpar} disabled={!hasFilter}>
                Limpar Filtros
              </SecondaryActionButton>,
              /* BTN-STD-001 (2026-08-01): padrão definitivo de "Atualizar" passa
                 a ser o Button oficial do DS (variant="outline") — não mais
                 SecondaryActionButton. */
              <Button key="atualizar" variant="outline" onClick={load} loading={loading} loadingLabel="Atualizando" iconStart={<RefreshCw className="h-4 w-4" />}>
                Atualizar
              </Button>,
            ]}
            primary={
              <PrimaryActionButton icon={Plus} onClick={novo}>Novo Evento</PrimaryActionButton>
            }
          />
        }
        filtros={(
          <div className="space-y-4">
            {abaSwitcher}
            {filtrosNode}
          </div>
        )}
        footer={!loading && (
          <p className="text-[11px] text-muted-foreground">
            {filtrados.length} evento(s) exibido(s)
            {hasFilter ? ' com os filtros aplicados' : ''}.
            Clique no ícone <Calendar className="inline h-3 w-3" /> para ver a agenda de uma prescrição.
          </p>
        )}
      >
        {/* Tabela */}
        {/* DS-017: wrapper padronizado nos tokens do DS Card e wrapper
            manual removido — sem TablePagination ou outro conteúdo
            dividindo a caixa, então BaseTable não-`bare` substitui o
            `<div>` duplicado sem mudança estrutural. */}
        <BaseTable>
          <BaseTable.Header>
            <BaseTable.Row className="bg-muted/50">
              <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('paciente')}>Paciente <SortIcon field="paciente" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
              <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('tipo')}>Tipo <SortIcon field="tipo" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
              <BaseTable.Head>Título</BaseTable.Head>
              <BaseTable.Head>Frequência</BaseTable.Head>
              <BaseTable.Head>Profissional</BaseTable.Head>
              <BaseTable.Head>Valor/Sessão</BaseTable.Head>
              <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('vigencia')}>Vigência <SortIcon field="vigencia" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
              <BaseTable.Head className="cursor-pointer select-none" onClick={() => handleSort('status')}>Status <SortIcon field="status" sortField={sortField} sortDir={sortDir} /></BaseTable.Head>
              <BaseTable.Head className="text-right">Ações</BaseTable.Head>
            </BaseTable.Row>
          </BaseTable.Header>
          <BaseTable.Body>
            {loading ? (
              <TableLoading rows={5} columns={9} cellClassName="h-5 w-full" />
            ) : filtradosOrdenados.length === 0 ? (
              <TableEmptyState
                colSpan={9}
                title={hasFilter ? 'Nenhum evento encontrado com os filtros aplicados.' : 'Nenhum evento cadastrado.'}
              />
            ) : filtradosOrdenados.map(ev => (
              <BaseTable.Row key={ev.id} className="hover:bg-muted/40 transition-colors">
                <BaseTable.Cell className="font-medium whitespace-nowrap">
                  {ev.expand?.paciente_id?.nome || '—'}
                </BaseTable.Cell>
                <BaseTable.Cell><TipoBadge tipo={ev.tipo} /></BaseTable.Cell>
                <BaseTable.Cell className="max-w-[200px]">
                  <span className="block truncate text-sm" title={ev.titulo}>{ev.titulo}</span>
                </BaseTable.Cell>
                <BaseTable.Cell className="text-sm whitespace-nowrap">
                  {formatFrequencia(ev.frequencia_qtd, ev.frequencia_periodo)}
                </BaseTable.Cell>
                <BaseTable.Cell className="text-sm text-muted-foreground">
                  {ev.profissional_nome || '—'}
                </BaseTable.Cell>
                <BaseTable.Cell className="text-sm tabular-nums">
                  {fmtValor(ev.valor_sessao)}
                </BaseTable.Cell>
                <BaseTable.Cell className="text-sm whitespace-nowrap">
                  {fmtData(ev.data_inicio)}{ev.data_fim ? ` – ${fmtData(ev.data_fim)}` : ''}
                </BaseTable.Cell>
                <BaseTable.Cell><StatusBadge status={ev.status} /></BaseTable.Cell>
                <BaseTable.Cell className="text-right">
                  <div className="flex justify-end gap-0.5">
                    <Button
                      variant="ghost" size="icon"
                      title="Ver agenda desta prescrição" aria-label="Ver agenda desta prescrição"
                      onClick={() => onVerAgenda(ev.id)}
                    >
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                    </Button>
                    <Button variant="ghost" size="icon" title="Editar" aria-label="Editar" onClick={() => editar(ev)}>
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                    </Button>
                    {ev.status === 'ativo' && (
                      <Button variant="ghost" size="icon" title="Suspender" aria-label="Suspender" disabled={actionLoading}
                        onClick={() => handleAcao(suspenderEvento, ev, 'Evento suspenso.')}>
                        <PauseCircle className="h-4 w-4 text-amber-500" />
                      </Button>
                    )}
                    {ev.status === 'suspenso' && (
                      <Button variant="ghost" size="icon" title="Reativar" aria-label="Reativar" disabled={actionLoading}
                        onClick={() => handleAcao(reativarEvento, ev, 'Evento reativado.')}>
                        <PlayCircle className="h-4 w-4 text-emerald-600" />
                      </Button>
                    )}
                    {(ev.status === 'ativo' || ev.status === 'suspenso') && (
                      <Button variant="ghost" size="icon" title="Concluir" aria-label="Concluir" disabled={actionLoading}
                        onClick={() => handleAcao(concluirEvento, ev, 'Evento concluído.')}>
                        <CheckCircle2 className="h-4 w-4 text-blue-500" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" title="Excluir" aria-label="Excluir"
                      onClick={() => { setSelected(ev); setDelOpen(true); }}>
                      <Trash2 className="h-4 w-4 text-destructive/70" />
                    </Button>
                  </div>
                </BaseTable.Cell>
              </BaseTable.Row>
            ))}
          </BaseTable.Body>
        </BaseTable>
      </PageLayout>

      {/* Modal criação/edição */}
      <EventoModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelected(null); }}
        onSuccess={load}
        initialData={selected}
        pacientes={pacientes}
        contratos={contratos}
        planos={planos}
      />

      {/* Confirmação de exclusão */}
      <BaseModal
        isOpen={delOpen}
        onClose={() => setDelOpen(false)}
        title="Excluir evento assistencial?"
        footer={(
          <>
            <Button variant="outline" onClick={() => setDelOpen(false)} disabled={actionLoading}>Cancelar</Button>
            <Button variant="danger" onClick={confirmDeletar} disabled={actionLoading}>
              {actionLoading ? 'Excluindo...' : 'Excluir'}
            </Button>
          </>
        )}
      >
        <p className="text-sm text-muted-foreground">
          Esta ação excluirá <strong>{selected?.titulo}</strong> e todas as sessões agendadas vinculadas. Não pode ser desfeita.
        </p>
      </BaseModal>
    </>
  );
};

// ── Container consolidado — abas Prescrições / Agenda (TASK-HML-007+) ─────────
// Rota única `/eventos-assistenciais`. A aba ativa e o evento selecionado
// (quando se navega de uma prescrição para sua agenda) vivem na querystring
// (?aba=agenda&evento_id=...), então o link/atalho continua funcionando via
// URL compartilhável, sem precisar de uma segunda rota.
const EventosAssistenciaisPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const aba = searchParams.get('aba') === 'agenda' ? 'agenda' : 'prescricoes';

  const irParaPrescricoes = () => setSearchParams({ aba: 'prescricoes' });
  const irParaAgenda = (eventoId) => setSearchParams(eventoId ? { aba: 'agenda', evento_id: eventoId } : { aba: 'agenda' });

  // Toggle Prescrições/Agenda — construído uma vez aqui e passado como prop
  // para as duas abas, para não duplicar o estado.
  // 2026-07-17 (Fase 1.1 — expansão do Design System homologado): saiu de
  // headerActions e foi para o slot `filtros` de cada aba, por ser um
  // segmented control (ver PrescricoesTab/AgendaTab). size="sm" removido
  // dos botões — ficavam mais baixos (h-8) que a ActionBar (h-9).
  const abaSwitcher = (
    <div className="flex rounded-lg border overflow-hidden w-fit">
      <Button variant={aba === 'prescricoes' ? 'primary' : 'ghost'} className="rounded-none" onClick={irParaPrescricoes}>
        <Stethoscope className="h-4 w-4" /> Prescrições
      </Button>
      <Button variant={aba === 'agenda' ? 'primary' : 'ghost'} className="rounded-none" onClick={() => irParaAgenda()}>
        <Calendar className="h-4 w-4" /> Agenda
      </Button>
    </div>
  );

  return (
    <>
      <Helmet><title>{aba === 'agenda' ? 'Agenda de Reabilitação' : 'Reabilitação'}</title></Helmet>
      {aba === 'prescricoes'
        ? <PrescricoesTab key="prescricoes" onVerAgenda={irParaAgenda} abaSwitcher={abaSwitcher} />
        : <AgendaTab key="agenda" abaSwitcher={abaSwitcher} />}
    </>
  );
};

export default EventosAssistenciaisPage;
