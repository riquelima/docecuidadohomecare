import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus, RefreshCw, X, Search, Pencil, Trash2, CheckCircle2,
  XCircle, AlertTriangle, Calendar, Clock, FilterX, UserX,
} from 'lucide-react';
import { Card } from '@/design-system/primitives/Card';
import {
  CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO,
} from '@/design-system/primitives/Card/Card.classes.js';
import { ActionBar, PrimaryActionButton } from '@/components/ui/action-bar';
import { TableToolbar } from '@/components/ui/TableToolbar';
import { Badge, Button, Field, Input, Select, Textarea, DatePicker } from '@/design-system';
// TipoBadge (abaixo) usa `ColorBadge` (@/components/ui/color-badge.jsx),
// componente compartilhado com EventosAssistenciaisPage.jsx que ainda
// envolve o Badge legado internamente com hex por tipo (TIPO_EVENTO_COLOR,
// mapa estático fechado). Arquivo fora da lista deste lote — não tocado
// aqui; migração dele é candidata a lote futuro (não Fase 2, pois o mapa é
// estático/fechado, não dinâmico de catálogo — mas está fora do escopo
// desta tarefa mecânica por não constar na lista de arquivos do lote).
import { ColorBadge } from '@/components/ui/color-badge';
import BaseModal from '@/components/BaseModal';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { toast } from 'sonner';
import PageLayout from '@/components/PageLayout';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import {
  TIPO_EVENTO, TIPO_EVENTO_COLOR,
  STATUS_SESSAO, STATUS_SESSAO_COLOR,
  fetchSessoes, agendarSessao, atualizarSessao,
  realizarSessao, cancelarSessao, registrarFalta, deletarSessao,
  fetchEventos,
} from '@/services/eventosAssistenciaisService';

const fmtDataHora = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  return dt.toLocaleDateString('pt-BR') + ' ' + dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};
const fmtValor = (v) => v != null && v !== '' ? `R$ ${Number(v).toFixed(2).replace('.', ',')}` : '—';

// ── Badge Tipo ────────────────────────────────────────────────────────────────
const TipoBadge = ({ tipo }) => (
  <ColorBadge color={TIPO_EVENTO_COLOR[tipo] ?? { bg: '#F3F4F6', text: '#374151', border: '#D1D5DB' }}>
    {TIPO_EVENTO[tipo] ?? tipo}
  </ColorBadge>
);

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// STATUS_SESSAO_COLOR em eventosAssistenciaisService.js; vocabulário em si
// intocado).
const TOM_STATUS_SESSAO = {
  agendado: 'info',
  realizado: 'positive',
  cancelado: 'neutral',
  falta_profissional: 'attention',
  falta_paciente: 'critical',
};

// ── Badge Status ──────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => (
  <Badge tone={TOM_STATUS_SESSAO[status] ?? 'neutral'} className="text-[11px]">
    {STATUS_SESSAO[status] ?? status}
  </Badge>
);

// ── Modal: Agendar / Editar Sessão ────────────────────────────────────────────
const SessaoModal = ({ open, onClose, onSuccess, initialData, eventos, pacientes }) => {
  const isEdit = !!initialData;
  const [form, setForm] = useState({
    evento_id: '', paciente_id: '', data_hora: '', duracao_minutos: '60',
    profissional_nome: '', valor_cobrado: '', observacoes: '',
  });
  const [saving, setSaving] = useState(false);

  // Ao escolher evento, preenche profissional e valor automaticamente
  const onEventoChange = (eventoId) => {
    const ev = eventos.find(e => e.id === eventoId);
    setForm(f => ({
      ...f,
      evento_id:        eventoId,
      paciente_id:      ev?.paciente_id      ?? f.paciente_id,
      profissional_nome:ev?.profissional_nome ?? f.profissional_nome,
      valor_cobrado:    ev?.valor_sessao      != null ? String(ev.valor_sessao) : f.valor_cobrado,
    }));
  };

  useEffect(() => {
    if (open) {
      setForm(initialData ? {
        evento_id:        initialData.evento_id        ?? '',
        paciente_id:      initialData.paciente_id      ?? '',
        data_hora:        initialData.data_hora        ? String(initialData.data_hora).slice(0, 16) : '',
        duracao_minutos:  String(initialData.duracao_minutos ?? 60),
        profissional_nome:initialData.profissional_nome ?? '',
        valor_cobrado:    initialData.valor_cobrado    != null ? String(initialData.valor_cobrado) : '',
        observacoes:      initialData.observacoes      ?? '',
      } : {
        evento_id: '', paciente_id: '', data_hora: '', duracao_minutos: '60',
        profissional_nome: '', valor_cobrado: '', observacoes: '',
      });
    }
  }, [open, initialData]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.evento_id)  return toast.error('Selecione a prescrição (evento).');
    if (!form.data_hora)  return toast.error('Informe a data e hora da sessão.');
    setSaving(true);
    try {
      const payload = {
        ...form,
        duracao_minutos: form.duracao_minutos ? Number(form.duracao_minutos) : null,
        valor_cobrado:   form.valor_cobrado   ? Number(form.valor_cobrado)   : null,
        paciente_id:     form.paciente_id     || null,
      };
      if (isEdit) {
        await atualizarSessao(initialData.id, payload);
        toast.success('Sessão atualizada.');
      } else {
        await agendarSessao(payload);
        toast.success('Sessão agendada.');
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
      title={isEdit ? 'Editar Sessão' : 'Agendar Sessão'}
      footer={(
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant="primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Salvando...' : isEdit ? 'Salvar alterações' : 'Agendar sessão'}
          </Button>
        </>
      )}
    >
      <div className="grid grid-cols-2 gap-4">
        {/* Evento/Prescrição */}
        <Field label="Prescrição (Evento Assistencial) *" className="col-span-2">
          <Select value={form.evento_id} onChange={onEventoChange} placeholder="Selecione...">

              {eventos.map(ev => (
                <Select.Option key={ev.id} value={ev.id}>
                  {TIPO_EVENTO[ev.tipo] ?? ev.tipo} · {ev.titulo} · {ev.expand?.paciente_id?.nome ?? ''}
                </Select.Option>
              ))}
          </Select>
        </Field>

        {/* Data e Hora */}
        <Field label="Data e Hora" required>
          <Input type="datetime-local" value={form.data_hora} onChange={e => set('data_hora', e.target.value)} />
        </Field>

        {/* Duração */}
        <Field label="Duração (min)">
          <Input type="number" min="1" value={form.duracao_minutos} onChange={e => set('duracao_minutos', e.target.value)} placeholder="60" />
        </Field>

        {/* Profissional */}
        <Field label="Profissional">
          <Input value={form.profissional_nome} onChange={e => set('profissional_nome', e.target.value)} placeholder="Nome" />
        </Field>

        {/* Valor */}
        <Field label="Valor cobrado (R$)">
          <Input type="number" step="0.01" min="0" value={form.valor_cobrado} onChange={e => set('valor_cobrado', e.target.value)} placeholder="0,00" />
        </Field>

        {/* Observações */}
        <Field label="Observações" className="col-span-2">
          <Textarea
            value={form.observacoes}
            onChange={e => set('observacoes', e.target.value)}
            placeholder="Evolução, intercorrências..."
          />
        </Field>
      </div>
    </BaseModal>
  );
};

// ── Modal: Realizar / Registrar Falta / Cancelar ──────────────────────────────
const AcaoModal = ({ open, onClose, onSuccess, sessao, acao }) => {
  const [obs, setObs] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (open) setObs(''); }, [open]);

  const ACAO_META = {
    realizar:           { title: 'Marcar como Realizado',       btn: 'Confirmar realização',     color: 'primary' },
    cancelar:           { title: 'Cancelar Sessão',             btn: 'Confirmar cancelamento',    color: 'danger' },
    falta_paciente:     { title: 'Registrar Falta do Paciente', btn: 'Registrar falta',           color: 'danger' },
    falta_profissional: { title: 'Registrar Falta do Profissional', btn: 'Registrar falta',       color: 'danger' },
  };

  const meta = ACAO_META[acao] ?? { title: 'Ação', btn: 'Confirmar', color: 'primary' };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      if (acao === 'realizar')           await realizarSessao(sessao.id, obs);
      else if (acao === 'cancelar')      await cancelarSessao(sessao.id, obs);
      else                               await registrarFalta(sessao.id, acao, obs);
      toast.success('Atualizado com sucesso.');
      onSuccess();
      onClose();
    } catch (e) {
      toast.error(`Erro: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseModal
      isOpen={open}
      onClose={onClose}
      title={meta.title}
      size="sm"
      footer={(
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant={meta.color} onClick={handleConfirm} disabled={saving}>
            {saving ? 'Salvando...' : meta.btn}
          </Button>
        </>
      )}
    >
      <div className="space-y-3">
        {sessao && (
          <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
            <p><span className="font-medium">Sessão:</span> {fmtDataHora(sessao.data_hora)}</p>
            <p><span className="font-medium">Paciente:</span> {sessao.expand?.paciente_id?.nome ?? '—'}</p>
            {sessao.profissional_nome && <p><span className="font-medium">Profissional:</span> {sessao.profissional_nome}</p>}
          </div>
        )}
        <Field label={acao === 'realizar' ? 'Evolução / observações (opcional)' : 'Motivo / observações'}>
          <Textarea
            value={obs}
            onChange={e => setObs(e.target.value)}
            placeholder="Digite aqui..."
          />
        </Field>
      </div>
    </BaseModal>
  );
};

// ── Cards de resumo ───────────────────────────────────────────────────────────
// CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — cada card era só
// número + `color` hex local no valor (violava "o número é sempre preto,
// mesmo em zero/pendente"); sem filete e sem ícone. Alinhado ao mesmo
// dispositivo de `AlertaSummaryCards.jsx`/`PagamentosPage.jsx`: filete + ícone
// tonal usam o MESMO tom (`CARD_ACENTO_TONS`/`CARD_TINT_TONS`), valor sempre
// `text-ds-card-title`.
const ResumoCard = ({ label, value, icon: Icon, tom = CARD_TOM_GENERICO }) => (
  <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[tom]}`}>
    <Card.Body className="flex items-center gap-2.5">
      {Icon && (
        <div className={`p-2 rounded-lg ${CARD_TINT_TONS[tom].bg}`}>
          <Icon className={`h-4 w-4 ${CARD_TINT_TONS[tom].fg}`} />
        </div>
      )}
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold mt-0.5 text-ds-card-title">{value}</p>
      </div>
    </Card.Body>
  </Card>
);

// ── Aba "Agenda" (sessões = ocorrências pontuais de uma prescrição) ───────────
// TASK-HML-007+: consolidada com PrescricoesTab (evento assistencial = regra
// recorrente) em EventosAssistenciaisPage.jsx — ver comentário lá para o
// histórico da decisão. Exportada como named export (sem rota própria).
export const AgendaTab = ({ abaSwitcher }) => {
  const [searchParams] = useSearchParams();

  const [sessoes,  setSessoes]  = useState([]);
  const [eventos,  setEventos]  = useState([]);
  const [pacientes,setPacientes]= useState([]);
  const [loading,  setLoading]  = useState(true);

  // Filtros
  const [filEvento,   setFilEvento]   = useState(searchParams.get('evento_id')   || 'todos');
  const [filPaciente, setFilPaciente] = useState(searchParams.get('paciente_id') || 'todos');
  const [filStatus,   setFilStatus]   = useState('agendado');
  const [filInicio,   setFilInicio]   = useState('');
  const [filFim,      setFilFim]      = useState('');
  const [busca,       setBusca]       = useState('');

  // Modais
  const [modalOpen,  setModalOpen]  = useState(false);
  const [acaoModal,  setAcaoModal]  = useState({ open: false, sessao: null, acao: null });
  const [selected,   setSelected]   = useState(null);
  const [delOpen,    setDelOpen]    = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const hasFilter = filEvento !== 'todos' || filPaciente !== 'todos' || filStatus !== 'agendado' || filInicio || filFim || busca;

  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [evs, pacs] = await Promise.all([
          fetchEventos({ status: 'todos', perPage: 500 }),
          pacientesSvc.listar({ sort: 'nome' }), // A0.3: via service
        ]);
        setEventos(evs.items);
        setPacientes(pacs);
      } catch { /* ignora */ }
    };
    loadLookups();
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchSessoes({
        eventoId:   filEvento,
        pacienteId: filPaciente,
        status:     filStatus,
        dataInicio: filInicio,
        dataFim:    filFim,
        perPage: 200,
      });
      setSessoes(result.items);
    } catch {
      toast.error('Erro ao carregar agenda.');
    } finally {
      setLoading(false);
    }
  }, [filEvento, filPaciente, filStatus, filInicio, filFim]);

  useEffect(() => { load(); }, [load]);

  const filtradas = sessoes.filter(s => {
    if (!busca) return true;
    const q = busca.toLowerCase();
    return (
      s.profissional_nome?.toLowerCase().includes(q) ||
      s.expand?.paciente_id?.nome?.toLowerCase().includes(q) ||
      s.expand?.evento_id?.titulo?.toLowerCase().includes(q)
    );
  });

  // Resumo de contagens
  const counts = sessoes.reduce((acc, s) => {
    acc[s.status] = (acc[s.status] || 0) + 1;
    return acc;
  }, {});

  const limpar = () => {
    setFilEvento('todos'); setFilPaciente('todos');
    setFilStatus('agendado'); setFilInicio(''); setFilFim(''); setBusca('');
  };

  const abrirAcao = (sessao, acao) => setAcaoModal({ open: true, sessao, acao });

  const confirmDeletar = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await deletarSessao(selected.id);
      toast.success('Sessão excluída.');
      setDelOpen(false);
      setSelected(null);
      load();
    } catch (e) {
      toast.error(`Erro: ${e.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // DS-022 FASE 2 (2026-08-03): headerActions extraído para constante local
  // (antes era inline dentro da chamada de usePageHeader()) — mesmo JSX,
  // sem nenhuma mudança de comportamento. `title`/`subtitle`/`icon` viram
  // props de `<PageLayout>` (ver `return` abaixo). `headerActionsVersion`
  // preservado — já corrigia o mesmo "bug do Dashboard" (ver
  // PrescricoesTab, mesmo arquivo, comentário de 2026-08-01) antes desta
  // migração.
  //
  // 2026-07-17 (Fase 1.1 — expansão do Design System homologado): o
  // abaSwitcher (Prescrições/Agenda) é um segmented control — fica numa
  // linha própria, logo abaixo do título (ver corpo da página, dentro de
  // `children`), para ficar visualmente separado da ActionBar. Este
  // conteúdo NÃO usa o slot `filtros` de PageLayout (ao contrário da aba
  // irmã `PrescricoesTab`) — o espaçamento `gap-6` entre os blocos desta
  // aba (abaSwitcher/cards de resumo/filtros/tabela) é diferente do
  // `space-y-4` fixo que o slot `filtros` aplicaria, e o mandato desta Wave
  // exige zero mudança visual; mantido como `children` puro, igual às
  // demais 11 páginas migradas nesta FASE 2.
  const headerActionsNode = (
    <ActionBar
      secondary={
        /* BTN-STD-001 (2026-08-01): padrão definitivo de "Atualizar" passa a
           ser o Button oficial do DS (variant="outline"), igual ao usado em
           Anexos — não mais SecondaryActionButton. */
        <Button
          variant="outline"
          onClick={load}
          loading={loading}
          loadingLabel="Atualizando"
          iconStart={<RefreshCw className="h-4 w-4" />}
        >
          Atualizar
        </Button>
      }
      primary={
        <PrimaryActionButton icon={Plus} onClick={() => { setSelected(null); setModalOpen(true); }}>
          Agendar Sessão
        </PrimaryActionButton>
      }
    />
  );

  return (
    <>
      {/* DS-022 FASE 2 (2026-08-03): migrado de usePageHeader() direto para
          PageLayout — arquitetura oficial única. `p-6` removido do wrapper
          próprio (redundante — PageLayout já aplica `px-6 pt-4 pb-6`);
          `gap-6` preservado (não é redundante — PageLayout não aplica gap
          próprio a `children`). Botão "Limpar Filtros" preservado FORA da
          ActionBar, dentro da grade de filtros — decisão estrutural já
          documentada (`DS021_PHASE2_IMPLEMENTATION_REPORT.md`; ver também
          comentário em PrescricoesTab, mesmo arquivo, que cita esta aba como
          a referência original do padrão `disabled={!hasFilter}`) — fora do
          escopo desta migração alterar isso. */}
      <PageLayout
        title="Agenda de Reabilitação"
        icon={Calendar}
        subtitle="Sessões agendadas de fisioterapia, nutrição, enfermagem e demais especialidades."
        headerActions={headerActionsNode}
        headerActionsVersion={loading ? 1 : 0}
      >
      <div className="flex flex-col gap-6">

        {/* Segmented control — separado da ActionBar (2026-07-17) */}
        <div>{abaSwitcher}</div>

        {/* Cards de resumo */}
        {!loading && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <ResumoCard label="Agendadas"          value={counts.agendado           ?? 0} icon={Calendar}      tom="info" />
            <ResumoCard label="Realizadas"         value={counts.realizado          ?? 0} icon={CheckCircle2}  tom="positive" />
            <ResumoCard label="Canceladas"         value={counts.cancelado          ?? 0} icon={XCircle}       tom={CARD_TOM_GENERICO} />
            <ResumoCard label="Falta Profissional" value={counts.falta_profissional ?? 0} icon={AlertTriangle} tom="attention" />
            <ResumoCard label="Falta Paciente"     value={counts.falta_paciente     ?? 0} icon={UserX}         tom="critical" />
          </div>
        )}

        {/* Filtros */}
        <TableToolbar columns={6}>
          <Field label="Paciente">
            <Select value={filPaciente} onChange={setFilPaciente}>
                <Select.Option value="todos">Todos</Select.Option>
                {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
            </Select>
          </Field>

          <Field label="Prescrição">
            <Select value={filEvento} onChange={setFilEvento}>
                <Select.Option value="todos">Todas</Select.Option>
                {eventos.map(ev => (
                  <Select.Option key={ev.id} value={ev.id}>
                    {TIPO_EVENTO[ev.tipo] ?? ev.tipo} · {ev.titulo}
                  </Select.Option>
                ))}
            </Select>
          </Field>

          <Field label="Status">
            <Select value={filStatus} onChange={setFilStatus}>
                <Select.Option value="todos">Todos</Select.Option>
                {Object.entries(STATUS_SESSAO).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
            </Select>
          </Field>

          <Field label="Data Inicial">
            <DatePicker value={filInicio} onChange={setFilInicio} />
          </Field>

          <Field label="Data Final">
            <DatePicker value={filFim} onChange={setFilFim} />
          </Field>

          <div className="space-y-1.5 flex items-end">
            <Button variant="outline" size="compact" onClick={limpar} disabled={!hasFilter} className="w-full">
              <FilterX className="h-4 w-4" /> Limpar Filtros
            </Button>
          </div>
        </TableToolbar>

        {/* Tabela */}
        {/* DS-017: wrapper padronizado nos tokens do DS Card e wrapper
            manual removido — nenhum outro conteúdo divide a caixa (sem
            TablePagination aqui), então BaseTable não-`bare` (que já traz
            rounded-ds-card/border-ds-card-border/bg-ds-card-bg/overflow-x-auto)
            substitui o `<div>` duplicado sem mudança estrutural. */}
        <BaseTable>
          <BaseTable.Header>
            <BaseTable.Row className="bg-muted/50">
              <BaseTable.Head>Data / Hora</BaseTable.Head>
              <BaseTable.Head>Paciente</BaseTable.Head>
              <BaseTable.Head>Tipo</BaseTable.Head>
              <BaseTable.Head>Prescrição</BaseTable.Head>
              <BaseTable.Head>Profissional</BaseTable.Head>
              <BaseTable.Head className="text-center">Duração</BaseTable.Head>
              <BaseTable.Head>Valor</BaseTable.Head>
              <BaseTable.Head>Status</BaseTable.Head>
              <BaseTable.Head className="text-right">Ações</BaseTable.Head>
            </BaseTable.Row>
          </BaseTable.Header>
          <BaseTable.Body>
            {loading ? (
              <TableLoading rows={6} columns={9} cellClassName="h-5 w-full" />
            ) : filtradas.length === 0 ? (
              <TableEmptyState
                colSpan={9}
                title={hasFilter ? 'Nenhuma sessão encontrada com os filtros aplicados.' : 'Nenhuma sessão agendada.'}
              />
            ) : filtradas.map(s => {
              const ev = s.expand?.evento_id;
              const isAgendado = s.status === 'agendado';
              return (
                <BaseTable.Row key={s.id} className="hover:bg-muted/40 transition-colors">
                  <BaseTable.Cell className="whitespace-nowrap text-sm font-medium">
                    {fmtDataHora(s.data_hora)}
                  </BaseTable.Cell>
                  <BaseTable.Cell className="whitespace-nowrap">
                    {s.expand?.paciente_id?.nome || ev?.expand?.paciente_id?.nome || '—'}
                  </BaseTable.Cell>
                  <BaseTable.Cell>
                    {ev?.tipo ? <TipoBadge tipo={ev.tipo} /> : '—'}
                  </BaseTable.Cell>
                  <BaseTable.Cell className="max-w-[160px]">
                    <span className="block truncate text-sm" title={ev?.titulo}>{ev?.titulo ?? '—'}</span>
                  </BaseTable.Cell>
                  <BaseTable.Cell className="text-sm text-muted-foreground">
                    {s.profissional_nome || '—'}
                  </BaseTable.Cell>
                  <BaseTable.Cell className="text-center text-sm tabular-nums">
                    {s.duracao_minutos ? `${s.duracao_minutos} min` : '—'}
                  </BaseTable.Cell>
                  <BaseTable.Cell className="text-sm tabular-nums">
                    {fmtValor(s.valor_cobrado)}
                  </BaseTable.Cell>
                  <BaseTable.Cell><StatusBadge status={s.status} /></BaseTable.Cell>
                  <BaseTable.Cell className="text-right">
                    <div className="flex justify-end gap-0.5">
                      {isAgendado && (
                        <>
                          <Button variant="ghost" size="icon" title="Marcar como realizado" aria-label="Marcar como realizado"
                            onClick={() => abrirAcao(s, 'realizar')}>
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          </Button>
                          <Button variant="ghost" size="icon" title="Falta do paciente" aria-label="Falta do paciente"
                            onClick={() => abrirAcao(s, 'falta_paciente')}>
                            <AlertTriangle className="h-4 w-4 text-amber-500" />
                          </Button>
                          <Button variant="ghost" size="icon" title="Cancelar" aria-label="Cancelar"
                            onClick={() => abrirAcao(s, 'cancelar')}>
                            <XCircle className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </>
                      )}
                      <Button variant="ghost" size="icon" title="Editar" aria-label="Editar"
                        onClick={() => { setSelected(s); setModalOpen(true); }}>
                        <Pencil className="h-4 w-4 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Excluir" aria-label="Excluir"
                        onClick={() => { setSelected(s); setDelOpen(true); }}>
                        <Trash2 className="h-4 w-4 text-destructive/70" />
                      </Button>
                    </div>
                  </BaseTable.Cell>
                </BaseTable.Row>
              );
            })}
          </BaseTable.Body>
        </BaseTable>

        {!loading && (
          <p className="text-[11px] text-muted-foreground">
            {filtradas.length} sessão(ões) exibida(s){hasFilter ? ' com os filtros aplicados' : ''}.
          </p>
        )}
      </div>
      </PageLayout>

      {/* Modal agendar/editar */}
      <SessaoModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelected(null); }}
        onSuccess={load}
        initialData={selected}
        eventos={eventos}
        pacientes={pacientes}
      />

      {/* Modal ação (realizar / cancelar / falta) */}
      <AcaoModal
        open={acaoModal.open}
        onClose={() => setAcaoModal({ open: false, sessao: null, acao: null })}
        onSuccess={load}
        sessao={acaoModal.sessao}
        acao={acaoModal.acao}
      />

      {/* Confirmação exclusão */}
      <BaseModal
        isOpen={delOpen}
        onClose={() => setDelOpen(false)}
        title="Excluir sessão?"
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
          Sessão de <strong>{fmtDataHora(selected?.data_hora)}</strong> será excluída permanentemente.
        </p>
      </BaseModal>
    </>
  );
};
