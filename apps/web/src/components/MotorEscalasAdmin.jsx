/**
 * MotorEscalasAdmin.jsx
 *
 * Interface administrativa do Motor de Escalas Configurável.
 * Integrado como aba "Motor de Escalas" na ConfiguracoesPage.
 *
 * Catálogo oficial único de Tipo de Atendimento (operacional — TASK-OPS-001A):
 * não confundir com tipo_precificacao do Pricing Engine (comercial, ADR-D002).
 * Os dois vocabulários são independentes por decisão arquitetural; uma futura
 * "Configuração Comercial" (ver docs/architecture/ADR_INDEX.md, ADR-D018)
 * fará a ponte entre eles quando necessário.
 *
 * 4 seções (tabs):
 *   1. Tipos de Atendimento — catálogo oficial (Diurno Todos os Dias, Seg-Sex, etc.)
 *   2. Turnos               — catálogo de turnos (Diurno 12h, Noturno 12h, etc.)
 *   3. Tipos de Escala      — catálogo de escalas (12x36, 24x24, Fixo, etc.)
 *   4. Regras               — regras que vinculam TA × TE × Turnos
 *
 * Após qualquer mutação, invalida o cache do EscalaEngine para que todos os
 * componentes da aplicação carreguem os dados atualizados na próxima resolução.
 */

import React, { useState, useEffect, useCallback } from 'react';
// 2026-07-30 (Migração DS — domínio Escalas, Etapa 7/7, módulos 1-4): 6 dos 12
// `Label` legados (1 rótulo : 1 controle, em TurnoFormModal/TipoEscalaFormModal/
// RegraFormModal) migrados para `Field`. Os 6 restantes ficam DELIBERADAMENTE
// em `Label` — 3 são cabeçalho de grupo de botões ("Dias da Semana", "Turnos
// Associados", "Turnos"; Tipo C, mesmo gap de `EscalaPadraoForm.jsx`) e 3 são
// rótulo de checkbox ("Ativo", "Permite Personalização da Grade", "Cobertura
// Obrigatória"; mantidos sem classificação por decisão explícita do Product
// Owner nesta etapa). Nenhuma lógica do motor, catálogo ou regra de geração
// de escala foi alterada.
import { Label } from '@/components/ui/label';
import BaseModal from '@/components/BaseModal';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
// UI Polish Program — Fase 1, Wave 1.2 (2026-07-30, A2): `<input type="checkbox">`
// nativo substituído por `Checkbox` oficial do Design System — autorização
// explícita do PO nesta Wave (item A2 cita literalmente este arquivo); não
// reabre o congelamento do MotorEscalasAdmin referente ao programa de
// Migração DS (Label→Field), já encerrado e distinto desta iniciativa.
import { Badge, Button, Checkbox, Select, Field, Input, Textarea, DatePicker } from '@/design-system';
import { Loader2, Plus, Pencil, Trash2, RefreshCw, AlertTriangle, ChevronUp, ChevronDown } from 'lucide-react';
import { uiFeedbackService } from '@/lib/uiFeedbackService';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import pb from '@/lib/pocketbaseClient'; // EXEMPT A0.3: delete genérico — pb.collection(deletando.collection) dinâmico em runtime
import * as escalasService from '@/services/escalasService'; // A0.3: DAL
import {
  invalidarCache,
  validarTipoAtendimento,
  validarTurno,
  validarTipoEscala,
  validarRegraEscala,
  // M2: error codes + formatter
  formatarMensagemErro,
} from '@/services/escalaEngineService';

// ── Constantes de lookup ───────────────────────────────────────────────────────
const DIAS_OPTIONS = [
  { key: 'seg', label: 'Segunda' }, { key: 'ter', label: 'Terça' },
  { key: 'qua', label: 'Quarta'  }, { key: 'qui', label: 'Quinta' },
  { key: 'sex', label: 'Sexta'   }, { key: 'sab', label: 'Sábado' },
  { key: 'dom', label: 'Domingo' },
];
const TIPO_TURNO_OPTIONS = ['diurno', 'noturno', 'integral', 'personalizado'];
const REPETICAO_OPTIONS   = ['rotativo', 'fixo', '24x24', '24x48', '5x2', '6x1', 'personalizado'];

// ── Helpers ───────────────────────────────────────────────────────────────────
// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual do
// ternário: emerald/Ativo → positive, secondary/Inativo → neutral).
const statusBadge = (ativo) => ativo
  ? <Badge tone="positive" className="text-xs">Ativo</Badge>
  : <Badge tone="neutral" className="text-xs">Inativo</Badge>;

// M2: renderiza erros estruturados (objeto com codigo/titulo/sugestao) ou strings legadas
const errosAlert = (erros) => erros.length === 0 ? null : (
  <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive space-y-1">
    {erros.map((e, i) => {
      const isObj = e && typeof e === 'object';
      return (
        <div key={i} className="space-y-0.5">
          <p className="font-medium">
            {isObj ? `[${e.codigo}] ${e.titulo}` : `• ${e}`}
          </p>
          {isObj && e.descricao && (
            <p className="text-xs text-destructive/80">{e.descricao}</p>
          )}
          {isObj && e.sugestao && (
            <p className="text-xs text-muted-foreground">→ {e.sugestao}</p>
          )}
        </div>
      );
    })}
  </div>
);

// Renderiza avisos estruturados
const avisosAlert = (avisos) => avisos.length === 0 ? null : (
  <div className="rounded-md border border-amber-400/40 bg-amber-50/60 dark:bg-amber-900/10 p-3 text-sm text-amber-800 dark:text-amber-300 space-y-1">
    {avisos.map((a, i) => {
      const isObj = a && typeof a === 'object';
      return (
        <div key={i} className="space-y-0.5">
          <p className="font-medium">⚠ {isObj ? `[${a.codigo}] ${a.titulo}` : a}</p>
          {isObj && a.sugestao && (
            <p className="text-xs opacity-80">→ {a.sugestao}</p>
          )}
        </div>
      );
    })}
  </div>
);

// ── Linha genérica de catálogo ────────────────────────────────────────────────
// TASK-OPS-001A: linha 2 opcional (rodape) — usada para metadados de auditoria
// (contagem de uso, última alteração, responsável) sem poluir a linha principal.
const LinhaRegistro = ({ rec, onEdit, onDelete, onMoverCima, onMoverBaixo, extra, rodape }) => (
  <div className="flex items-center gap-3 px-3 py-2 border-b last:border-0 hover:bg-muted/30 transition-colors">
    {rec.cor && <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: rec.cor }} />}
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-medium text-sm">{rec.nome}</span>
        <code className="text-xs bg-muted px-1 rounded">{rec.codigo}</code>
        {statusBadge(rec.ativo)}
        {extra?.(rec)}
      </div>
      {rec.descricao && <p className="text-xs text-muted-foreground mt-0.5 truncate">{rec.descricao}</p>}
      {rodape && <p className="text-[11px] text-muted-foreground/80 mt-1">{rodape(rec)}</p>}
    </div>
    <div className="flex items-center gap-1 flex-shrink-0">
      {onMoverCima  && <Button size="icon" variant="ghost" onClick={onMoverCima}><ChevronUp className="h-3.5 w-3.5"/></Button>}
      {onMoverBaixo && <Button size="icon" variant="ghost" onClick={onMoverBaixo}><ChevronDown className="h-3.5 w-3.5"/></Button>}
      <Button size="icon" variant="ghost" onClick={() => onEdit(rec)}><Pencil className="h-3.5 w-3.5"/></Button>
      <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => onDelete(rec)}><Trash2 className="h-3.5 w-3.5"/></Button>
    </div>
  </div>
);

// Formata data ISO (campo nativo `updated` do PocketBase) para pt-BR curto.
const formatarData = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return '—'; }
};

// ── CamposComuns — campos que toda collection de config tem ───────────────────
const CamposComuns = ({ fd, set }) => (
  <>
    <div className="grid grid-cols-2 gap-3">
      <Field label="Nome" required>
        <Input value={fd.nome} onChange={e => set(p => ({ ...p, nome: e.target.value }))} placeholder="Nome exibido" />
      </Field>
      <Field label="Código" required>
        <Input value={fd.codigo} onChange={e => set(p => ({ ...p, codigo: e.target.value.replace(/\s/g,'_').toLowerCase() }))} placeholder="snake_case" className="font-mono" />
      </Field>
    </div>
    <Field label="Descrição">
      <Textarea value={fd.descricao} onChange={e => set(p => ({ ...p, descricao: e.target.value }))} rows={2} placeholder="Descrição opcional" />
    </Field>
    <div className="grid grid-cols-3 gap-3">
      <Field label="Cor (hex)">
        <div className="flex gap-2 items-center">
          <Input value={fd.cor} onChange={e => set(p => ({ ...p, cor: e.target.value }))} placeholder="#F59E0B" className="font-mono" />
          {fd.cor && <div className="w-7 h-7 rounded border flex-shrink-0" style={{ background: fd.cor }} />}
        </div>
      </Field>
      <Field label="Ícone">
        <Input value={fd.icone} onChange={e => set(p => ({ ...p, icone: e.target.value }))} placeholder="Sun, Moon..." />
      </Field>
      <Field label="Ordem">
        <Input type="number" value={fd.ordem} onChange={e => set(p => ({ ...p, ordem: Number(e.target.value) }))} min={0} />
      </Field>
    </div>
    <div className="flex items-center gap-2">
      <Checkbox id="ativo-cb" checked={!!fd.ativo} onCheckedChange={(checked) => set(p => ({ ...p, ativo: checked }))} />
      <Label htmlFor="ativo-cb" className="cursor-pointer">Ativo</Label>
    </div>
    <Field label="Observações">
      <Textarea value={fd.observacoes} onChange={e => set(p => ({ ...p, observacoes: e.target.value }))} rows={1} placeholder="Observações internas" />
    </Field>
  </>
);

// ═══════════════════════════════════════════════════════════════════════════════
// ABA 1 — TURNOS
// ═══════════════════════════════════════════════════════════════════════════════
const EMPTY_TURNO = { nome:'', codigo:'', descricao:'', ativo:true, ordem:99, cor:'', icone:'', observacoes:'', tipo:'diurno', hora_inicio:'07:00', hora_fim:'19:00', duracao_horas:12 };

const TurnoFormModal = ({ open, onClose, onSaved, initial }) => {
  const [fd, setFd]           = useState(EMPTY_TURNO);
  const [erros, setErros]     = useState([]);
  const [avisos, setAvisos]   = useState([]);
  const { run, loading: saving } = useAsyncAction();

  useEffect(() => {
    if (open) { setFd(initial ? { ...EMPTY_TURNO, ...initial } : EMPTY_TURNO); setErros([]); setAvisos([]); }
  }, [open, initial]);

  const handleSave = () => {
    const v = validarTurno(fd);
    setAvisos(v.avisos || []);
    if (!v.valido) { setErros(v.erros); return; }
    setErros([]);
    const payload = { nome: fd.nome, codigo: fd.codigo, descricao: fd.descricao, ativo: fd.ativo, ordem: fd.ordem, cor: fd.cor, icone: fd.icone, observacoes: fd.observacoes, tipo: fd.tipo, hora_inicio: fd.hora_inicio, hora_fim: fd.hora_fim, duracao_horas: Number(fd.duracao_horas) };
    run(
      // A0.3: via service
      () => (initial?.id ? escalasService.turnos.atualizar(initial.id, payload) : escalasService.turnos.criar(payload)),
      {
        successMessage: initial?.id ? 'Turno atualizado!' : 'Turno criado!',
        errorMessage: 'Erro ao salvar turno.',
        onSuccess: () => { invalidarCache(); onSaved(); },
      },
    );
  };

  return (
    <BaseModal
      isOpen={open}
      onClose={onClose}
      title={initial?.id ? 'Editar Turno' : 'Novo Turno'}
      description="Configure um turno do Motor de Escalas."
      size="md"
      loading={saving}
      onSubmit={handleSave}
      submitLabel="Salvar"
    >
      <div className="space-y-4">
        {errosAlert(erros)}
        {avisosAlert(avisos)}
        <CamposComuns fd={fd} set={setFd} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tipo de Turno">
            <Select value={fd.tipo} onChange={v => setFd(p => ({ ...p, tipo: v }))}>
              {TIPO_TURNO_OPTIONS.map(t => <Select.Option key={t} value={t}>{t}</Select.Option>)}
            </Select>
          </Field>
          <Field label="Duração (horas)">
            <Input type="number" value={fd.duracao_horas} onChange={e => setFd(p => ({ ...p, duracao_horas: Number(e.target.value) }))} min={0} max={24} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hora Início">
            <Input value={fd.hora_inicio} onChange={e => setFd(p => ({ ...p, hora_inicio: e.target.value }))} placeholder="07:00" />
          </Field>
          <Field label="Hora Fim">
            <Input value={fd.hora_fim} onChange={e => setFd(p => ({ ...p, hora_fim: e.target.value }))} placeholder="19:00" />
          </Field>
        </div>
      </div>
    </BaseModal>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ABA 2 — TIPOS DE ATENDIMENTO
// ═══════════════════════════════════════════════════════════════════════════════
const EMPTY_TA = { nome:'', codigo:'', descricao:'', ativo:true, ordem:99, cor:'', icone:'', observacoes:'', dias_semana:[], turnos_ids:[], permite_personalizacao:false };

const TipoAtendFormModal = ({ open, onClose, onSaved, initial, todosOsTurnos }) => {
  const [fd, setFd]           = useState(EMPTY_TA);
  const [erros, setErros]     = useState([]);
  const [avisos, setAvisos]   = useState([]);
  const { run, loading: saving } = useAsyncAction();

  useEffect(() => {
    if (open) {
      const dias = initial?.dias_semana ? (Array.isArray(initial.dias_semana) ? initial.dias_semana : []) : [];
      setFd(initial ? { ...EMPTY_TA, ...initial, dias_semana: dias, turnos_ids: initial.turnos_ids || [] } : EMPTY_TA);
      setErros([]); setAvisos([]);
    }
  }, [open, initial]);

  const toggleDia = (key) => setFd(p => {
    const dias = p.dias_semana.includes(key) ? p.dias_semana.filter(d => d !== key) : [...p.dias_semana, key];
    return { ...p, dias_semana: dias };
  });

  const toggleTurno = (id) => setFd(p => {
    const ids = p.turnos_ids.includes(id) ? p.turnos_ids.filter(t => t !== id) : [...p.turnos_ids, id];
    return { ...p, turnos_ids: ids };
  });

  const handleSave = () => {
    const v = validarTipoAtendimento(fd);
    setAvisos(v.avisos || []);
    if (!v.valido) { setErros(v.erros); return; }
    setErros([]);
    // TASK-OPS-001A: rastreabilidade — registra quem fez a última alteração
    const usuarioAtual = pb.authStore.model?.name || pb.authStore.model?.email || 'sistema';
    const payload = { nome: fd.nome, codigo: fd.codigo, descricao: fd.descricao, ativo: fd.ativo, ordem: fd.ordem, cor: fd.cor, icone: fd.icone, observacoes: fd.observacoes, dias_semana: fd.dias_semana, turnos_ids: fd.turnos_ids, permite_personalizacao: !!fd.permite_personalizacao, atualizado_por: usuarioAtual };
    run(
      // A0.3: via service
      () => (initial?.id ? escalasService.tiposAtendimento.atualizar(initial.id, payload) : escalasService.tiposAtendimento.criar(payload)),
      {
        successMessage: initial?.id ? 'Tipo de atendimento atualizado!' : 'Tipo de atendimento criado!',
        errorMessage: 'Erro ao salvar tipo de atendimento.',
        onSuccess: () => { invalidarCache(); onSaved(); },
      },
    );
  };

  return (
    <BaseModal
      isOpen={open}
      onClose={onClose}
      title={initial?.id ? 'Editar Tipo de Atendimento' : 'Novo Tipo de Atendimento'}
      description="Configure um tipo de atendimento do catálogo."
      size="lg"
      loading={saving}
      onSubmit={handleSave}
      submitLabel="Salvar"
    >
      <div className="space-y-4">
        {errosAlert(erros)}
        {avisosAlert(avisos)}
        <CamposComuns fd={fd} set={setFd} />
        {/* Dias da semana */}
        <div className="space-y-2">
          <Label>Dias da Semana</Label>
          <div className="flex flex-wrap gap-2">
            {DIAS_OPTIONS.map(d => (
              <button key={d.key} type="button" onClick={() => toggleDia(d.key)}
                className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${fd.dias_semana.includes(d.key) ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}>
                {d.label}
              </button>
            ))}
          </div>
        </div>
        {/* Turnos associados */}
        {todosOsTurnos.length > 0 && (
          <div className="space-y-2">
            <Label>Turnos Associados</Label>
            <div className="flex flex-wrap gap-2">
              {todosOsTurnos.map(t => (
                <button key={t.id} type="button" onClick={() => toggleTurno(t.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${fd.turnos_ids.includes(t.id) ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}>
                  {t.nome}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Checkbox id="permite-cb" checked={!!fd.permite_personalizacao} onCheckedChange={(checked) => setFd(p => ({ ...p, permite_personalizacao: checked }))} />
          <Label htmlFor="permite-cb" className="cursor-pointer">Permite Personalização da Grade</Label>
        </div>
      </div>
    </BaseModal>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ABA 3 — TIPOS DE ESCALA
// ═══════════════════════════════════════════════════════════════════════════════
const EMPTY_TE = { nome:'', codigo:'', descricao:'', ativo:true, ordem:99, cor:'', icone:'', observacoes:'', repeticao:'rotativo', dias_trabalho:1, dias_descanso:1, horas_turno:12, versao:'1.0', vigencia_inicio:'', vigencia_fim:'' };

const TipoEscalaFormModal = ({ open, onClose, onSaved, initial }) => {
  const [fd, setFd]           = useState(EMPTY_TE);
  const [erros, setErros]     = useState([]);
  const [avisos, setAvisos]   = useState([]);
  const { run, loading: saving } = useAsyncAction();

  useEffect(() => {
    if (open) { setFd(initial ? { ...EMPTY_TE, ...initial } : EMPTY_TE); setErros([]); setAvisos([]); }
  }, [open, initial]);

  const handleSave = () => {
    const v = validarTipoEscala(fd);
    setAvisos(v.avisos || []);
    if (!v.valido) { setErros(v.erros); return; }
    setErros([]);
    const payload = { nome: fd.nome, codigo: fd.codigo, descricao: fd.descricao, ativo: fd.ativo, ordem: fd.ordem, cor: fd.cor, icone: fd.icone, observacoes: fd.observacoes, repeticao: fd.repeticao, dias_trabalho: Number(fd.dias_trabalho), dias_descanso: Number(fd.dias_descanso), horas_turno: Number(fd.horas_turno), versao: fd.versao, vigencia_inicio: fd.vigencia_inicio || null, vigencia_fim: fd.vigencia_fim || null };
    run(
      // A0.3: via service
      () => (initial?.id ? escalasService.tiposEscala.atualizar(initial.id, payload) : escalasService.tiposEscala.criar(payload)),
      {
        successMessage: initial?.id ? 'Tipo de escala atualizado!' : 'Tipo de escala criado!',
        errorMessage: 'Erro ao salvar tipo de escala.',
        onSuccess: () => { invalidarCache(); onSaved(); },
      },
    );
  };

  return (
    <BaseModal
      isOpen={open}
      onClose={onClose}
      title={initial?.id ? 'Editar Tipo de Escala' : 'Novo Tipo de Escala'}
      size="md"
      loading={saving}
      onSubmit={handleSave}
      submitLabel="Salvar"
    >
      <div className="space-y-4">
        {errosAlert(erros)}
        {avisosAlert(avisos)}
        <CamposComuns fd={fd} set={setFd} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tipo de Repetição">
            <Select value={fd.repeticao} onChange={v => setFd(p => ({ ...p, repeticao: v }))}>
              {REPETICAO_OPTIONS.map(r => <Select.Option key={r} value={r}>{r}</Select.Option>)}
            </Select>
          </Field>
          <Field label="Horas por Turno">
            <Input type="number" value={fd.horas_turno} onChange={e => setFd(p => ({ ...p, horas_turno: Number(e.target.value) }))} min={0} max={24} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Dias de Trabalho">
            <Input type="number" value={fd.dias_trabalho} onChange={e => setFd(p => ({ ...p, dias_trabalho: Number(e.target.value) }))} min={0} />
          </Field>
          <Field label="Dias de Descanso">
            <Input type="number" value={fd.dias_descanso} onChange={e => setFd(p => ({ ...p, dias_descanso: Number(e.target.value) }))} min={0} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vigência Início">
            <DatePicker value={fd.vigencia_inicio} onChange={value => setFd(p => ({ ...p, vigencia_inicio: value }))} />
          </Field>
          <Field label="Vigência Fim">
            <DatePicker value={fd.vigencia_fim} onChange={value => setFd(p => ({ ...p, vigencia_fim: value }))} />
          </Field>
        </div>
      </div>
    </BaseModal>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ABA 4 — REGRAS DE ESCALA
// ═══════════════════════════════════════════════════════════════════════════════
const EMPTY_RE = { nome:'', codigo:'', descricao:'', ativo:true, ordem:10, cor:'', icone:'', observacoes:'', tipo_atendimento_id:'', tipo_escala_id:'', turnos_ids:[], dias_semana:[], min_profissionais:1, max_profissionais:4, cobertura_obrigatoria:true, prioridade:10, versao:'1.0', vigencia_inicio:'', vigencia_fim:'' };

const RegraFormModal = ({ open, onClose, onSaved, initial, tiposAtend, tiposEscala, todosTurnos }) => {
  const [fd, setFd]           = useState(EMPTY_RE);
  const [erros, setErros]     = useState([]);
  const [avisos, setAvisos]   = useState([]);
  const { run, loading: saving } = useAsyncAction();

  useEffect(() => {
    if (open) {
      setFd(initial ? { ...EMPTY_RE, ...initial, turnos_ids: initial.turnos_ids || [], dias_semana: initial.dias_semana || [] } : EMPTY_RE);
      setErros([]); setAvisos([]);
    }
  }, [open, initial]);

  const toggleTurno = (id) => setFd(p => {
    const ids = p.turnos_ids.includes(id) ? p.turnos_ids.filter(t => t !== id) : [...p.turnos_ids, id];
    return { ...p, turnos_ids: ids };
  });

  const handleSave = () => {
    const v = validarRegraEscala(fd);
    setAvisos(v.avisos || []);
    if (!v.valido) { setErros(v.erros); return; }
    setErros([]);
    const payload = { nome: fd.nome, codigo: fd.codigo, descricao: fd.descricao, ativo: fd.ativo, ordem: fd.ordem, cor: fd.cor, icone: fd.icone, observacoes: fd.observacoes, tipo_atendimento_id: fd.tipo_atendimento_id, tipo_escala_id: fd.tipo_escala_id, turnos_ids: fd.turnos_ids, dias_semana: fd.dias_semana, min_profissionais: Number(fd.min_profissionais), max_profissionais: Number(fd.max_profissionais), cobertura_obrigatoria: !!fd.cobertura_obrigatoria, prioridade: Number(fd.prioridade), versao: fd.versao, vigencia_inicio: fd.vigencia_inicio || null, vigencia_fim: fd.vigencia_fim || null };
    run(
      // A0.3: via service
      () => (initial?.id ? escalasService.regrasEscala.atualizar(initial.id, payload) : escalasService.regrasEscala.criar(payload)),
      {
        successMessage: initial?.id ? 'Regra atualizada!' : 'Regra criada!',
        errorMessage: 'Erro ao salvar regra.',
        onSuccess: () => { invalidarCache(); onSaved(); },
      },
    );
  };

  return (
    <BaseModal
      isOpen={open}
      onClose={onClose}
      title={initial?.id ? 'Editar Regra' : 'Nova Regra de Escala'}
      description="Regras vinculam Tipo de Atendimento × Tipo de Escala × Turnos."
      size="lg"
      loading={saving}
      onSubmit={handleSave}
      submitLabel="Salvar"
    >
      <div className="space-y-4">
        {errosAlert(erros)}
        {avisosAlert(avisos)}
        <CamposComuns fd={fd} set={setFd} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tipo de Atendimento *">
            <Select value={fd.tipo_atendimento_id} onChange={v => setFd(p => ({ ...p, tipo_atendimento_id: v }))} placeholder="Selecione...">
              {tiposAtend.map(t => <Select.Option key={t.id} value={t.id}>{t.nome}</Select.Option>)}
            </Select>
          </Field>
          <Field label="Tipo de Escala *">
            <Select value={fd.tipo_escala_id} onChange={v => setFd(p => ({ ...p, tipo_escala_id: v }))} placeholder="Selecione...">
              {tiposEscala.map(t => <Select.Option key={t.id} value={t.id}>{t.nome}</Select.Option>)}
            </Select>
          </Field>
        </div>
        {todosTurnos.length > 0 && (
          <div className="space-y-2">
            <Label>Turnos</Label>
            <div className="flex flex-wrap gap-2">
              {todosTurnos.map(t => (
                <button key={t.id} type="button" onClick={() => toggleTurno(t.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${fd.turnos_ids.includes(t.id) ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}>
                  {t.nome}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <Field label="Mín. Profissionais">
            <Input type="number" value={fd.min_profissionais} onChange={e => setFd(p => ({ ...p, min_profissionais: Number(e.target.value) }))} min={0} />
          </Field>
          <Field label="Máx. Profissionais">
            <Input type="number" value={fd.max_profissionais} onChange={e => setFd(p => ({ ...p, max_profissionais: Number(e.target.value) }))} min={0} />
          </Field>
          <Field label="Prioridade">
            <Input type="number" value={fd.prioridade} onChange={e => setFd(p => ({ ...p, prioridade: Number(e.target.value) }))} min={0} />
          </Field>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="cob-cb" checked={!!fd.cobertura_obrigatoria} onCheckedChange={(checked) => setFd(p => ({ ...p, cobertura_obrigatoria: checked }))} />
          <Label htmlFor="cob-cb" className="cursor-pointer">Cobertura Obrigatória</Label>
        </div>
      </div>
    </BaseModal>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENTE PRINCIPAL — AbaMotorEscalas
// ═══════════════════════════════════════════════════════════════════════════════
const ABAS_MOTOR = [
  { id: 'tipos_atendimento', label: 'Tipos de Atendimento' },
  { id: 'turnos',            label: 'Turnos'               },
  { id: 'tipos_escala',      label: 'Tipos de Escala'      },
  { id: 'regras',            label: 'Regras'               },
];

// BUSCA GLOBAL — FASE FINAL (2026-08-03): permite abrir esta aba já na
// sub-aba esperada (ex.: vindo de um resultado da Busca Global para
// /configuracoes?aba=motor_escalas&secao=turnos). Prop opcional e aditiva
// — quem não passar `initialAba` mantém o comportamento de sempre.
export const AbaMotorEscalas = ({ onAbaMotorChange, initialAba } = {}) => {
  const [abaMotor, setAbaMotor] = useState(() =>
    ABAS_MOTOR.some((a) => a.id === initialAba) ? initialAba : 'tipos_atendimento'
  );
  const [loading,  setLoading]  = useState(false);

  // 2026-07-17 (a pedido do usuário): avisa o pai (ConfiguracoesPage) qual
  // sub-aba está ativa aqui dentro, pra virar um 5º nível no Breadcrumb
  // ("Início › Administração › Configurações › Motor de Escalas › Tipos de
  // Atendimento"). Prop opcional — quem não passar `onAbaMotorChange`
  // (ex.: usos futuros deste componente fora de Configurações) não é afetado.
  useEffect(() => {
    onAbaMotorChange?.(ABAS_MOTOR.find(a => a.id === abaMotor)?.label ?? null);
  }, [abaMotor, onAbaMotorChange]);

  // BUSCA GLOBAL — FASE FINAL: resincroniza caso `initialAba` mude
  // externamente (ex.: novo clique num resultado da Busca Global enquanto
  // este componente já está montado).
  useEffect(() => {
    if (initialAba && ABAS_MOTOR.some((a) => a.id === initialAba)) {
      setAbaMotor((atual) => (atual === initialAba ? atual : initialAba));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAba]);

  // Dados de cada collection
  const [turnos,         setTurnos]         = useState([]);
  const [tiposAtend,     setTiposAtend]     = useState([]);
  const [tiposEscala,    setTiposEscala]    = useState([]);
  const [regras,         setRegras]         = useState([]);
  // TASK-OPS-001A: contagem oficial de pacientes por código de tipo_atendimento
  const [pacientesPorTipo, setPacientesPorTipo] = useState({});

  // Estado do modal ativo
  const [modal, setModal] = useState({ tipo: null, rec: null });
  // Confirmação de exclusão
  const [deletando, setDeletando] = useState(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      // A0.3: via services — listaLimitada retorna Record[] direto
      const [rt, rta, rte, rre] = await Promise.all([
        escalasService.turnos.listar({ sort: 'ordem,nome' }).catch(() => []),
        escalasService.tiposAtendimento.listar({ sort: 'ordem,nome' }).catch(() => []),
        escalasService.tiposEscala.listar({ sort: 'ordem,nome' }).catch(() => []),
        escalasService.regrasEscala.listar({ sort: 'prioridade,nome' }).catch(() => []),
      ]);
      setTurnos(rt);
      setTiposAtend(rta);
      setTiposEscala(rte);
      setRegras(rre);

      // TASK-OPS-001A: quantidade de pacientes por tipo_atendimento (dado oficial —
      // único campo, sem catálogo paralelo). EXEMPT A0.3: leitura agregada pontual,
      // não é um DAL de domínio novo.
      try {
        const pacs = await pb.collection('pacientes').getFullList({
          fields: 'tipo_atendimento', $autoCancel: false,
        });
        const contagem = {};
        pacs.forEach(p => {
          if (!p.tipo_atendimento) return;
          contagem[p.tipo_atendimento] = (contagem[p.tipo_atendimento] || 0) + 1;
        });
        setPacientesPorTipo(contagem);
      } catch (e) {
        setPacientesPorTipo({});
      }
    } catch (e) {
      uiFeedbackService.erro('Erro ao carregar catálogos do Motor de Escalas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  const handleSaved = () => { setModal({ tipo: null, rec: null }); invalidarCache(); carregar(); };

  const { run: runDelete, loading: excluindo } = useAsyncAction();
  const confirmarDelete = () => {
    if (!deletando) return;
    runDelete(
      // EXEMPT A0.3: collection name is runtime-dynamic (deletando.collection)
      // Cannot be moved to a typed service without changing the data model.
      () => pb.collection(deletando.collection).delete(deletando.rec.id, { $autoCancel: false }),
      {
        successMessage: `"${deletando.rec.nome}" excluído.`,
        errorMessage: 'Erro ao excluir.',
        onSuccess: () => { invalidarCache(); carregar(); setDeletando(null); },
        onError: () => setDeletando(null),
      },
    );
  };

  const resolverNome = (id, lista) => lista.find(x => x.id === id)?.nome ?? id;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {/* Aviso operacional */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 p-3 flex gap-3 text-sm text-amber-800 dark:text-amber-300">
        <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
        <div>
          <strong>Catálogo oficial do Motor de Escalas.</strong> Alterações afetam a geração de escalas de <em>todos</em> os pacientes que usam o tipo modificado. Proceda com cuidado.
          Este é o único vocabulário de Tipo de Atendimento do sistema (TASK-OPS-001A) — não existe catálogo paralelo nem tipos legados.
        </div>
      </div>

      {/* Tabs internas */}
      <div className="flex rounded-lg border overflow-hidden w-fit">
        {ABAS_MOTOR.map(a => (
          <button key={a.id} onClick={() => setAbaMotor(a.id)}
            className={`px-4 py-1.5 text-sm font-medium transition-colors ${abaMotor === a.id ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-muted'}`}>
            {a.label}
          </button>
        ))}
        <button onClick={carregar} className="px-3 py-1.5 bg-card text-muted-foreground hover:bg-muted transition-colors border-l">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && <div className="flex items-center gap-2 text-sm text-muted-foreground py-4"><Loader2 className="h-4 w-4 animate-spin" /> Carregando...</div>}

      {/* ── ABA: TURNOS ────────────────────────────────────────────────────── */}
      {!loading && abaMotor === 'turnos' && (
        <div className="rounded-lg border bg-card">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <div>
              <h3 className="font-semibold text-sm">Turnos</h3>
              <p className="text-xs text-muted-foreground">{turnos.length} registro(s)</p>
            </div>
            <Button variant="primary" size="compact" onClick={() => setModal({ tipo: 'turno', rec: null })}><Plus className="h-4 w-4 mr-1" /> Novo Turno</Button>
          </div>
          <div>
            {turnos.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum turno cadastrado.</p>}
            {turnos.map(t => (
              <LinhaRegistro key={t.id} rec={t}
                onEdit={(r) => setModal({ tipo: 'turno', rec: r })}
                onDelete={(r) => setDeletando({ collection: 'turnos', rec: r })}
                extra={r => <span className="text-xs text-muted-foreground">{r.hora_inicio && r.hora_fim ? `${r.hora_inicio}–${r.hora_fim}` : ''} {r.duracao_horas ? `• ${r.duracao_horas}h` : ''}</span>}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── ABA: TIPOS DE ATENDIMENTO ──────────────────────────────────────── */}
      {!loading && abaMotor === 'tipos_atendimento' && (
        <div className="rounded-lg border bg-card">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <div>
              <h3 className="font-semibold text-sm">Tipos de Atendimento</h3>
              <p className="text-xs text-muted-foreground">{tiposAtend.length} registro(s)</p>
            </div>
            <Button variant="primary" size="compact" onClick={() => setModal({ tipo: 'ta', rec: null })}><Plus className="h-4 w-4 mr-1" /> Novo Tipo</Button>
          </div>
          <div>
            {tiposAtend.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum tipo cadastrado.</p>}
            {tiposAtend.map(t => (
              <LinhaRegistro key={t.id} rec={t}
                onEdit={(r) => setModal({ tipo: 'ta', rec: r })}
                onDelete={(r) => setDeletando({ collection: 'tipos_atendimento', rec: r })}
                extra={r => {
                  const dias = Array.isArray(r.dias_semana) ? r.dias_semana : [];
                  return dias.length > 0 ? <span className="text-xs text-muted-foreground">{dias.join(', ')}</span> : null;
                }}
                rodape={r => {
                  const qtdPacientes = pacientesPorTipo[r.codigo] || 0;
                  const responsavel = r.atualizado_por || r.criado_por || '—';
                  return `${qtdPacientes} paciente(s) usando este tipo · Planos assistenciais: não vinculável (vocabulário próprio, ver Arquitetura Evolutiva) · Última alteração: ${formatarData(r.updated)} · Responsável: ${responsavel}`;
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── ABA: TIPOS DE ESCALA ───────────────────────────────────────────── */}
      {!loading && abaMotor === 'tipos_escala' && (
        <div className="rounded-lg border bg-card">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <div>
              <h3 className="font-semibold text-sm">Tipos de Escala</h3>
              <p className="text-xs text-muted-foreground">{tiposEscala.length} registro(s)</p>
            </div>
            <Button variant="primary" size="compact" onClick={() => setModal({ tipo: 'te', rec: null })}><Plus className="h-4 w-4 mr-1" /> Novo Tipo</Button>
          </div>
          <div>
            {tiposEscala.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum tipo cadastrado.</p>}
            {tiposEscala.map(t => (
              <LinhaRegistro key={t.id} rec={t}
                onEdit={(r) => setModal({ tipo: 'te', rec: r })}
                onDelete={(r) => setDeletando({ collection: 'tipos_escala', rec: r })}
                extra={r => <span className="text-xs text-muted-foreground">{r.repeticao} • {r.dias_trabalho}x{r.dias_descanso} • {r.horas_turno}h</span>}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── ABA: REGRAS ────────────────────────────────────────────────────── */}
      {!loading && abaMotor === 'regras' && (
        <div className="rounded-lg border bg-card">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <div>
              <h3 className="font-semibold text-sm">Regras de Escala</h3>
              <p className="text-xs text-muted-foreground">{regras.length} regra(s) • ordenadas por prioridade</p>
            </div>
            <Button variant="primary" size="compact" onClick={() => setModal({ tipo: 're', rec: null })}><Plus className="h-4 w-4 mr-1" /> Nova Regra</Button>
          </div>
          <div>
            {regras.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhuma regra cadastrada.</p>}
            {regras.map(r => (
              <LinhaRegistro key={r.id} rec={r}
                onEdit={(rec) => setModal({ tipo: 're', rec })}
                onDelete={(rec) => setDeletando({ collection: 'regras_escala', rec })}
                extra={rec => (
                  <span className="text-xs text-muted-foreground">
                    {resolverNome(rec.tipo_atendimento_id, tiposAtend)} → {resolverNome(rec.tipo_escala_id, tiposEscala)}
                    {' '}• prio {rec.prioridade}
                  </span>
                )}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Modais de formulário ─────────────────────────────────────────────── */}
      <TurnoFormModal
        open={modal.tipo === 'turno'} onClose={() => setModal({ tipo: null, rec: null })}
        onSaved={handleSaved} initial={modal.rec}
      />
      <TipoAtendFormModal
        open={modal.tipo === 'ta'} onClose={() => setModal({ tipo: null, rec: null })}
        onSaved={handleSaved} initial={modal.rec} todosOsTurnos={turnos}
      />
      <TipoEscalaFormModal
        open={modal.tipo === 'te'} onClose={() => setModal({ tipo: null, rec: null })}
        onSaved={handleSaved} initial={modal.rec}
      />
      <RegraFormModal
        open={modal.tipo === 're'} onClose={() => setModal({ tipo: null, rec: null })}
        onSaved={handleSaved} initial={modal.rec}
        tiposAtend={tiposAtend} tiposEscala={tiposEscala} todosTurnos={turnos}
      />

      {/* ── Confirmação de exclusão ─────────────────────────────────────────── */}
      <BaseConfirmDialog
        isOpen={!!deletando}
        onClose={() => setDeletando(null)}
        onConfirm={confirmarDelete}
        title="Confirmar Exclusão"
        description={`Excluir "${deletando?.rec?.nome}"? Esta ação não pode ser desfeita e pode afetar escalas existentes.`}
        confirmLabel="Excluir"
        variant="destructive"
        loading={excluindo}
      />
    </div>
  );
};

export default AbaMotorEscalas;
