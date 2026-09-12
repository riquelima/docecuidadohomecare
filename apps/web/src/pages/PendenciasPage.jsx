import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardCheck, RefreshCw, Plus, Filter, FilterX, Search, ChevronDown, ExternalLink,
  AlertCircle, AlertTriangle, Info, CheckCircle2, XCircle, Clock, RotateCcw,
  ChevronRight, ChevronUp, Loader2, User, Calendar, Tag as TagIcon,
} from 'lucide-react';
import { ActionBar, PrimaryActionButton, SecondaryActionButton } from '@/components/ui/action-bar';
import { Button, Field, Input, Select, Badge, Tag, mapaDeCategorias, Textarea, Card } from '@/design-system';
// PADRONIZAÇÃO DOS CARDS DE CONTAGEM (2026-08-17, 2 rodadas):
// 1ª rodada — os 4 cards de severidade e o card "Total ativo" usavam um
// `CountCard` local, artesanal, reimplementando visual já resolvido pela
// biblioteca única de KPI Cards (`components/kpi/index.js`); migrado para
// `OperationalKPICard` para eliminar a duplicação.
// 2ª rodada — a 1ª rodada tinha herdado `font-ds-mono` do `BaseKPICard`
// (então "oficial" desde GO-LIVE-001/BRAND-003). O PO comparou a tela de
// Leads (fonte padrão, `IndicatorCard`) com as 8 telas financeiras (mono) e
// decidiu padronizar TODO o sistema pelo formato de Leads — `font-ds-mono`
// foi removido de `Card.classes.js` (KPI_VALOR) e `BaseKPICard.jsx`; esta
// página não precisou de nenhuma mudança adicional (herda automaticamente).
import { OperationalKPICard } from '@/components/kpi';
import BaseModal from '@/components/BaseModal';
import { BaseTable } from '@/components/ui/BaseTable';
// GO-LIVE-001 (B4-C-018 / B4-F-003): rodapé de paginação e estados de
// loading/vazio artesanais trocados pelos componentes compartilhados já
// usados por 8 outras telas financeiras irmãs (Pagamentos/Recebimentos/
// Competências/FluxoCaixa/Despesas/Adiantamentos/Historico/Contratos).
import { TablePagination } from '@/components/ui/TablePagination';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import PageLayout from '@/components/PageLayout';

import {
  fetchPendencias,
  contarPorSeveridade,
  atualizarStatus,
  gerarPendenciasDeFindings,
  criarPendenciaManual,
  atualizarResponsavel,
  SEVERIDADE_META,
  STATUS_META,
  CATEGORIA_META_PEND,
  TRANSICOES_PERMITIDAS,
} from '@/services/pendenciasService';
import { runHealthCheck } from '@/services/systemHealthService';

// ── Ícones por severidade ─────────────────────────────────────────────────────
const SEV_ICONS = {
  critica: AlertCircle,
  alta:    AlertTriangle,
  media:   Info,
  baixa:   Info,
};

// ── Label do botão de transição ───────────────────────────────────────────────
const TRANSICAO_LABEL = {
  em_andamento: 'Iniciar',
  resolvida:    'Resolver',
  ignorada:     'Ignorar',
  aberta:       'Reabrir',
};
const TRANSICAO_ICON = {
  em_andamento: Loader2,
  resolvida:    CheckCircle2,
  ignorada:     XCircle,
  aberta:       RotateCcw,
};

// ── Badge de severidade ───────────────────────────────────────────────────────
// BRAND-003 (Fase 1, P0 "Pendências"): trocado o <span> com meta.badgeCls
// (Tailwind solto, paleta paralela em pendenciasService.js) por Badge do DS
// com `tone` — vocabulário fechado do ADR-DS-003. Severidade É um estado
// (quanto pior, mais crítico), então `tone` é o qualificador correto (ao
// contrário de categoria, que classifica grupo — ver CategoriaBadge abaixo).
const SEVERIDADE_TONE = {
  critica: 'critical',
  alta: 'attention',
  media: 'info',
  baixa: 'neutral',
};
const SeveridadeBadge = ({ sev, small = false }) => {
  const meta = SEVERIDADE_META[sev] ?? SEVERIDADE_META.baixa;
  const Icon = SEV_ICONS[sev] ?? Info;
  return (
    <Badge tone={SEVERIDADE_TONE[sev] ?? 'neutral'} icon={<Icon className={small ? 'h-2.5 w-2.5' : 'h-3 w-3'} />}>
      {meta.label}
    </Badge>
  );
};

// ── Badge de status ───────────────────────────────────────────────────────────
// Tom por status (Fase 1 mecânica — vocabulário fechado local, não o DS
// StatusBadge/badgeVocabulary: essa migração é Fase 2, pendente de validação
// de negócio). `small` deixou de alterar a tipografia: Badge do DS tem
// tamanho fixo (Cap. 7) — simplificação aceita desta fase.
const STATUS_TONE = {
  aberta:       'critical',
  em_andamento: 'attention',
  resolvida:    'positive',
  ignorada:     'neutral',
};

const StatusBadge = ({ status, small: _small = false }) => {
  const meta = STATUS_META[status] ?? STATUS_META.aberta;
  const tone = STATUS_TONE[status] ?? STATUS_TONE.aberta;
  return <Badge tone={tone}>{meta.label}</Badge>;
};

// ── Badge de categoria ────────────────────────────────────────────────────────
// BRAND-003 (Fase 1, P0 "Pendências"): categoria CLASSIFICA (a que grupo a
// pendência pertence), não qualifica um estado — por isso usa `Tag`, não
// `Badge` (ADR-DS-003: pintar "Financeiro" com um tone afirmaria que o
// grupo é bom/ruim, o que não é verdade). Mesmo padrão já usado em
// CuidadorasTable.jsx/ProfissionalView.jsx para casos análogos.
const CATEGORIA_TAGS = mapaDeCategorias(Object.keys(CATEGORIA_META_PEND));
const CategoriaBadge = ({ cat }) => {
  const meta = CATEGORIA_META_PEND[cat] ?? { label: cat };
  return <Tag category={CATEGORIA_TAGS[cat] ?? 1}>{meta.label}</Tag>;
};

// ── Card de contagem por severidade ──────────────────────────────────────────
// PADRONIZAÇÃO DOS CARDS DE CONTAGEM (2026-08-17): antes um `CountCard`
// artesanal (ver histórico da correção de 2026-08-16 — filete lateral +
// ícone tingido, mesmo dispositivo de `AlertaSummaryCards.jsx`), agora
// `OperationalKPICard` — mesma linguagem visual de filete/ícone que já
// tinha, mas reaproveitando o card oficial da biblioteca (`components/kpi`)
// em vez de reimplementá-la localmente. Severidade mapeada para o
// vocabulário de `status` do `BaseKPICard`
// (success/warning/danger/info/neutral) — `critica`→danger, `alta`→warning;
// `media`/`baixa` continuam sem tom de severidade próprio e caem no accent
// padrão do domínio Operacional (`DOMAIN_PALETTES.operacional`, que já É
// `COLORS.info` — mesma cor que tinham antes via `CARD_TOM_GENERICO`).
const SEVERIDADE_STATUS = {
  critica: 'danger',
  alta: 'warning',
};

// ── Modal de detalhes e workflow de uma pendência ─────────────────────────────
const DetalheModal = ({ pendencia, onClose, onStatusChange }) => {
  const navigate = useNavigate();
  const [novoStatus, setNovoStatus] = useState('');
  const [observacao, setObservacao] = useState('');
  const [responsavel, setResponsavel] = useState(pendencia?.responsavel || '');
  const [saving, setSaving] = useState(false);

  if (!pendencia) return null;

  const historico = (() => {
    const raw = pendencia.historico_status;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    try { return JSON.parse(raw); } catch { return []; }
  })();

  const transitoesDisponiveis = TRANSICOES_PERMITIDAS[pendencia.status] ?? [];

  const aplicarTransicao = async (status) => {
    setSaving(true);
    try {
      await atualizarStatus(pendencia.id, status, observacao, 'Usuário');
      toast.success(`Pendência ${STATUS_META[status]?.label ?? status}.`);
      onStatusChange?.();
      onClose();
    } catch (e) {
      toast.error(e.message || 'Erro ao atualizar status.');
    } finally {
      setSaving(false);
    }
  };

  const salvarResponsavel = async () => {
    if (responsavel === pendencia.responsavel) return;
    try {
      await atualizarResponsavel(pendencia.id, responsavel);
      toast.success('Responsável atualizado.');
    } catch {
      toast.error('Erro ao atualizar responsável.');
    }
  };

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      size="lg"
      headerExtra={(
        <div className="flex items-start gap-3">
          <SeveridadeBadge sev={pendencia.severidade} />
          <StatusBadge status={pendencia.status} />
          <CategoriaBadge cat={pendencia.categoria} />
        </div>
      )}
      title={pendencia.titulo}
      hideFooter={transitoesDisponiveis.length === 0}
      footer={transitoesDisponiveis.length > 0 ? (
        <div className="w-full space-y-3">
          <Field label="Observação (opcional)">
            <Input
              value={observacao}
              onChange={e => setObservacao(e.target.value)}
              placeholder="Descreva o que foi feito ou por que está ignorando..."
              className="mt-1 h-8 text-sm"
            />
          </Field>
          <div className="flex gap-2 flex-wrap">
            {transitoesDisponiveis.map(st => {
              const Icon = TRANSICAO_ICON[st] ?? ChevronRight;
              const meta = STATUS_META[st] ?? {};
              return (
                <Button
                  key={st}
                  size="compact"
                  disabled={saving}
                  onClick={() => aplicarTransicao(st)}
                  className="text-xs"
                  variant={st === 'resolvida' ? 'success' : st === 'ignorada' ? 'ghost' : 'outline'}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {TRANSICAO_LABEL[st] ?? st}
                </Button>
              );
            })}
          </div>
        </div>
      ) : undefined}
    >
          {/* Descrição */}
          {pendencia.descricao && (
            <div className="rounded-lg bg-muted/30 px-4 py-3 text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
              {pendencia.descricao}
            </div>
          )}

          {/* Meta info */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <span className="text-muted-foreground font-medium uppercase tracking-wider">Origem</span>
              <p className="font-medium text-foreground capitalize">{pendencia.origem}</p>
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground font-medium uppercase tracking-wider">Registros afetados</span>
              <p className="font-medium text-foreground">{pendencia.count_afetados || '—'}</p>
            </div>
            <div className="space-y-1">
              <span className="text-muted-foreground font-medium uppercase tracking-wider">Criada em</span>
              <p className="font-medium text-foreground">
                {pendencia.created ? new Date(pendencia.created).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
              </p>
            </div>
            {pendencia.data_resolucao && (
              <div className="space-y-1">
                <span className="text-muted-foreground font-medium uppercase tracking-wider">Resolvida em</span>
                <p className="font-medium text-foreground">
                  {new Date(pendencia.data_resolucao).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                </p>
              </div>
            )}
          </div>

          {/* Responsável editável */}
          <Field label="Responsável">
            <div className="flex gap-2 mt-1">
              <Input
                value={responsavel}
                onChange={e => setResponsavel(e.target.value)}
                placeholder="Nome ou função responsável pela resolução"
                className="h-8 text-sm"
              />
              <Button size="compact" variant="outline" className="text-xs" onClick={salvarResponsavel}>
                Salvar
              </Button>
            </div>
          </Field>

          {/* Botão de módulo */}
          {pendencia.rota && (
            <Button
              variant="outline"
              size="compact"
              className="w-full justify-start text-sm"
              onClick={() => { navigate(pendencia.rota); onClose(); }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {pendencia.rota_label || 'Ir ao módulo de correção'}
            </Button>
          )}

          {/* Histórico de status */}
          {historico.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                Histórico
              </p>
              <div className="space-y-2">
                {[...historico].reverse().map((h, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs">
                    {/* BRAND-003 (Fase 1, P0 "Pendências"): removido o círculo
                        de avatar com hex de STATUS_META (bg/color) — era um
                        badge duplicado do StatusBadge já renderizado logo
                        abaixo, na mesma linha ("eliminar badges duplicados"). */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={h.status} small />
                        <span className="text-muted-foreground">
                          {h.data ? new Date(h.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                        {h.autor && <span className="text-muted-foreground">por {h.autor}</span>}
                      </div>
                      {h.observacao && (
                        <p className="mt-0.5 text-muted-foreground">{h.observacao}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
    </BaseModal>
  );
};

// ── Modal de nova pendência manual ────────────────────────────────────────────
const NovaPendenciaModal = ({ onClose, onCreated }) => {
  const [form, setForm] = useState({
    titulo: '', descricao: '', categoria: 'operacional', severidade: 'media',
    rota: '', rota_label: '', responsavel: '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const salvar = async () => {
    if (!form.titulo.trim()) { toast.error('Título obrigatório.'); return; }
    setSaving(true);
    try {
      await criarPendenciaManual(form, 'Usuário');
      toast.success('Pendência criada.');
      onCreated?.();
      onClose();
    } catch (e) {
      toast.error(e.message || 'Erro ao criar pendência.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Nova Pendência Manual"
      footer={(
        <>
          <Button variant="ghost" size="compact" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" size="compact" onClick={salvar} disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            Criar Pendência
          </Button>
        </>
      )}
    >
        <div className="space-y-3">
          <Field label="Título *">
            <Input value={form.titulo} onChange={e => set('titulo', e.target.value)} className="mt-1 h-8 text-sm" placeholder="Título da pendência" />
          </Field>
          <Field label="Descrição">
            <Textarea
              value={form.descricao}
              onChange={e => set('descricao', e.target.value)}
              className="mt-1 resize-none"
              rows={3}
              placeholder="Descreva o problema ou ação necessária..."
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Categoria">
              <Select value={form.categoria} onChange={v => set('categoria', v)} className="mt-1">

                  {Object.entries(CATEGORIA_META_PEND).map(([k, v]) => (
                    <Select.Option key={k} value={k}>{v.label}</Select.Option>
                  ))}
              </Select>
            </Field>
            <Field label="Severidade">
              <Select value={form.severidade} onChange={v => set('severidade', v)} className="mt-1">

                  {Object.entries(SEVERIDADE_META).map(([k, v]) => (
                    <Select.Option key={k} value={k}>{v.label}</Select.Option>
                  ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Rota de Correção">
              <Input value={form.rota} onChange={e => set('rota', e.target.value)} className="mt-1 h-8 text-sm" placeholder="/pacientes" />
            </Field>
            <Field label="Label do Botão">
              <Input value={form.rota_label} onChange={e => set('rota_label', e.target.value)} className="mt-1 h-8 text-sm" placeholder="Ver Pacientes" />
            </Field>
          </div>
          <Field label="Responsável">
            <Input value={form.responsavel} onChange={e => set('responsavel', e.target.value)} className="mt-1 h-8 text-sm" placeholder="Nome ou função" />
          </Field>
        </div>
    </BaseModal>
  );
};

// ── Linha da tabela ───────────────────────────────────────────────────────────
const PendenciaRow = ({ p, onSelect, onStatusChange }) => {
  const navigate = useNavigate();
  const transitoesRapidas = (TRANSICOES_PERMITIDAS[p.status] ?? []).filter(s => s !== 'aberta').slice(0, 2);
  const [saving, setSaving] = useState(false);

  const aplicarRapido = async (e, st) => {
    e.stopPropagation();
    setSaving(true);
    try {
      await atualizarStatus(p.id, st, '', 'Usuário');
      toast.success(`Pendência ${STATUS_META[st]?.label ?? st}.`);
      onStatusChange?.();
    } catch (err) {
      toast.error(err.message || 'Erro ao atualizar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseTable.Row
      className="hover:bg-muted/40 transition-colors cursor-pointer"
      onClick={() => onSelect(p)}
    >
      <BaseTable.Cell className="px-3 py-2.5 w-24">
        <SeveridadeBadge sev={p.severidade} small />
      </BaseTable.Cell>
      <BaseTable.Cell className="px-3 py-2.5 w-24">
        <StatusBadge status={p.status} small />
      </BaseTable.Cell>
      <BaseTable.Cell className="px-3 py-2.5 w-24">
        <CategoriaBadge cat={p.categoria} />
      </BaseTable.Cell>
      <BaseTable.Cell className="px-3 py-2.5 min-w-0">
        <p className="text-sm font-medium text-foreground truncate max-w-xs">{p.titulo}</p>
        {p.count_afetados > 0 && (
          <p className="text-[10px] text-muted-foreground mt-0.5">{p.count_afetados} registro(s) afetado(s)</p>
        )}
      </BaseTable.Cell>
      <BaseTable.Cell className="px-3 py-2.5 w-32 text-xs text-muted-foreground">
        {p.responsavel || <span className="opacity-40">—</span>}
      </BaseTable.Cell>
      <BaseTable.Cell className="px-3 py-2.5 w-28 text-xs text-muted-foreground tabular-nums">
        {p.created ? new Date(p.created).toLocaleDateString('pt-BR') : '—'}
      </BaseTable.Cell>
      <BaseTable.Cell className="px-3 py-2.5 w-36" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-1">
          {p.rota && (
            <Button
              variant="ghost"
              size="compact"
              className="w-6 p-0"
              title="Ir ao módulo"
              onClick={e => { e.stopPropagation(); navigate(p.rota); }}
            >
              <ExternalLink className="h-3 w-3" />
            </Button>
          )}
          {transitoesRapidas.map(st => {
            const Icon = TRANSICAO_ICON[st] ?? ChevronRight;
            return (
              <Button
                key={st}
                variant={st === 'resolvida' ? 'success' : st === 'ignorada' ? 'danger' : 'ghost'}
                size="compact"
                className="text-[10px]"
                disabled={saving}
                title={TRANSICAO_LABEL[st]}
                onClick={e => aplicarRapido(e, st)}
              >
                <Icon className="h-3 w-3" />
                {TRANSICAO_LABEL[st]}
              </Button>
            );
          })}
        </div>
      </BaseTable.Cell>
    </BaseTable.Row>
  );
};

// GO-LIVE-001 (B4-F-003): TableSkeleton artesanal removido — loading agora
// usa TableLoading do Design System (ver corpo da tabela, mais abaixo).

// ══════════════════════════════════════════════════════════════════════════════
// PÁGINA PRINCIPAL
// ══════════════════════════════════════════════════════════════════════════════
const PendenciasPage = () => {
  const navigate = useNavigate();

  // ── Estado de dados ──────────────────────────────────────────────────────
  const [pendencias, setPendencias] = useState([]);
  const [counts, setCounts] = useState({ critica: 0, alta: 0, media: 0, baixa: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // ── Filtros ──────────────────────────────────────────────────────────────
  const [filtros, setFiltros] = useState({
    status: 'ativos',
    categoria: 'todos',
    severidade: 'todos',
    responsavel: '',
    search: '',
    page: 1,
    pageSize: 20,
    sort: '-created',
  });
  const [severidadeFiltroAtiva, setSeveridadeFiltroAtiva] = useState('');

  // ── Modais ───────────────────────────────────────────────────────────────
  const [detalheAberto, setDetalheAberto] = useState(null);
  const [novaAberta, setNovaAberta] = useState(false);

  // ── Loading de ações ─────────────────────────────────────────────────────
  const [gerando, setGerando] = useState(false);

  // ── Debounce de search ───────────────────────────────────────────────────
  const searchTimer = useRef(null);

  // ── Carregamento de dados ────────────────────────────────────────────────
  const carregar = useCallback(async (f = filtros) => {
    setLoading(true);
    try {
      const [result, c] = await Promise.all([
        fetchPendencias(f),
        contarPorSeveridade(),
      ]);
      setPendencias(result.items);
      setTotalPages(result.totalPages);
      setTotalItems(result.totalItems);
      setCounts(c);
    } catch (e) {
      console.error('[PendenciasPage] carregar:', e);
    } finally {
      setLoading(false);
    }
  }, [filtros]);

  useEffect(() => { carregar(); }, []);

  // ── Aplicar filtro ────────────────────────────────────────────────────────
  const aplicarFiltro = useCallback((updates) => {
    setFiltros(prev => {
      const novo = { ...prev, ...updates, page: 1 };
      carregar(novo);
      return novo;
    });
  }, [carregar]);

  // ── Clique nos cards de severidade (filtro rápido) ────────────────────────
  const toggleSeveridade = (sev) => {
    if (severidadeFiltroAtiva === sev) {
      setSeveridadeFiltroAtiva('');
      aplicarFiltro({ severidade: 'todos' });
    } else {
      setSeveridadeFiltroAtiva(sev);
      aplicarFiltro({ severidade: sev });
    }
  };

  // ── Gerar pendências da auditoria ─────────────────────────────────────────
  const gerarPendencias = async () => {
    setGerando(true);
    try {
      toast.info('Executando auditoria de integridade...');
      const findings = await runHealthCheck();
      if (findings.length === 0) {
        toast.success('Nenhuma inconsistência encontrada. Sistema íntegro!');
        return;
      }
      const { criadas, ignoradas, erros } = await gerarPendenciasDeFindings(findings, 'Auditoria Automática');
      const msg = [];
      if (criadas > 0) msg.push(`${criadas} pendência(s) criada(s)`);
      if (ignoradas > 0) msg.push(`${ignoradas} já existia(m)`);
      if (erros > 0) msg.push(`${erros} erro(s)`);
      toast.success(msg.join(' · ') || 'Concluído.');
      await carregar(filtros);
    } catch (e) {
      toast.error('Erro ao gerar pendências: ' + (e.message || ''));
    } finally {
      setGerando(false);
    }
  };

  // ── Paginação ─────────────────────────────────────────────────────────────
  const irParaPagina = (p) => {
    const novo = { ...filtros, page: p };
    setFiltros(novo);
    carregar(novo);
  };

  // ── Resetar filtros ───────────────────────────────────────────────────────
  const resetarFiltros = () => {
    setSeveridadeFiltroAtiva('');
    const base = { status: 'ativos', categoria: 'todos', severidade: 'todos', responsavel: '', search: '', page: 1, pageSize: 20, sort: '-created' };
    setFiltros(base);
    carregar(base);
  };

  const temFiltrosAtivos = filtros.status !== 'ativos' || filtros.categoria !== 'todos' ||
    filtros.severidade !== 'todos' || filtros.responsavel || filtros.search;

  // ────────────────────────────────────────────────────────────────────────────
  // 2026-07-17 (Fase 1.1 — expansão do Design System homologado): os
  // botões usavam h-8/text-xs próprios — menores que o padrão (h-9) do
  // resto do sistema. Removido para herdar a altura/padding padrão.
  // BUG-HEADERACTIONS-001 (2026-08-16, corrigido em 11 telas na época — ver
  // `pages/__tests__/limparFiltros.acaoContextual.test.jsx`): "Limpar
  // Filtros" é uma Ação Contextual (Tipo B) e vive no `ActionBar` do
  // cabeçalho, como `SecondaryActionButton`, só quando `temFiltrosAtivos` —
  // nunca como link solto dentro da grade de filtros. Esta página tinha
  // ironicamente inspirado o padrão (`temFiltrosAtivos &&`, citado por nome
  // em `ContratosPage.jsx`) mas nunca foi ela mesma migrada para o
  // `ActionBar` (2026-08-23, achado do usuário comparando com Alertas).
  // `secondary` aceita array — some com "Nova Pendência" mesmo slot.
  const headerActionsNode = (
    <ActionBar
      secondary={[
        temFiltrosAtivos && (
          <SecondaryActionButton key="limpar-filtros" icon={FilterX} onClick={resetarFiltros}>
            Limpar Filtros
          </SecondaryActionButton>
        ),
        <SecondaryActionButton key="nova-pendencia" icon={Plus} onClick={() => setNovaAberta(true)}>
          Nova Pendência
        </SecondaryActionButton>,
      ]}
      primary={
        <PrimaryActionButton onClick={gerarPendencias} disabled={gerando}>
          {gerando
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : <RefreshCw className="h-4 w-4" />
          }
          {gerando ? 'Gerando...' : 'Gerar Pendências'}
        </PrimaryActionButton>
      }
    />
  );

  return (
    <>
      <Helmet><title>Pendências Operacionais</title></Helmet>
      {/* DS-022 FASE 2 (2026-08-03): wrapper próprio (`p-6 max-w-6xl
          mx-auto`) migrado para PageLayout — mesmo padrão oficial já usado
          nas demais páginas. Já tinha ActionBar + headerActionsVersion
          corretos — só o wrapper mudou.
          CORREÇÃO 1 (mesma Wave, achado do screenshot QA): `p-6` e
          `max-w-6xl` estavam no MESMO elemento — com `box-sizing:
          border-box`, `max-w-6xl` limita a largura TOTAL do box incluindo
          o padding. Ter removido o `p-6` inteiro (por parecer redundante
          com o `px-6` de PageLayout) deixou a tabela/cards ~48px mais
          largos que antes — regressão real, distinta da padronização de
          espaçamento vertical já aprovada pelo PO.
          CORREÇÃO 2 (mesma Wave, achado do re-screenshot em viewport
          Tablet): a correção 1 (`px-6` de volta neste elemento) só produz
          posição pixel-idêntica quando `max-w-6xl` está de fato ativo
          (largura do container > 1152px, caso do Desktop) — a
          centralização via `mx-auto` absorve simetricamente o padding
          duplicado (o `px-6` de PageLayout + o `px-6` próprio) só quando
          há espaço sobrando para centralizar. Em Tablet (container <
          1152px) `max-w-6xl` não limita nada, o box já ocupa 100% da
          largura disponível e `mx-auto` vira no-op — nesse caso o `px-6`
          próprio voltou a somar com o `px-6` de PageLayout, recuando os
          cards de KPI/filtros 24px A MAIS do que antes. Fix definitivo: em
          vez de padding próprio, usar `max-w-[1104px]` (= 1152-48, a
          largura útil exata de antes) SEM padding extra — o `px-6` de
          PageLayout já fornece sozinho o recuo de 24px que o `p-6`
          original fornecia, e a álgebra da centralização com `mx-auto`
          fecha exatamente tanto com quanto sem `max-w-6xl` ativo,
          reproduzindo posição E largura idênticas a antes em Desktop e
          Tablet — confirmado via screenshot pixel a pixel nos dois
          viewports. */}
      <PageLayout
        title="Pendências Operacionais"
        icon={ClipboardCheck}
        subtitle="Central de gestão de problemas operacionais identificados pela auditoria ou inseridos manualmente."
        headerActions={headerActionsNode}
        headerActionsVersion={gerando ? 1 : 0}
      >
      <div className="max-w-[1104px] mx-auto">


      {/* ── Cards de contagem (clicáveis para filtro) ── */}
      <div className="grid grid-cols-5 gap-3 mb-6">
        {(['critica', 'alta', 'media', 'baixa']).map(sev => (
          <OperationalKPICard
            key={sev}
            title={(SEVERIDADE_META[sev] ?? SEVERIDADE_META.baixa).label}
            value={counts[sev]}
            icon={SEV_ICONS[sev] ?? Info}
            status={SEVERIDADE_STATUS[sev]}
            onClick={() => toggleSeveridade(sev)}
            className={severidadeFiltroAtiva === sev ? 'ring-2 ring-ds-card-interactive-ring' : ''}
          />
        ))}
        {/* Card genérico/administrativo (total, sem categoria de severidade
            própria) — mesmo card oficial dos 4 acima, sem `status` (cai no
            accent padrão do domínio Operacional). */}
        <OperationalKPICard title="Total ativo" value={counts.total} icon={ClipboardCheck} />
      </div>

      {/* ── Filtros ── */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {/* Status */}
        <div className="w-36">
          <Select value={filtros.status} onChange={v => aplicarFiltro({ status: v })} placeholder="Status">
              <Select.Option value="ativos">Ativos (aberta + and.)</Select.Option>
              <Select.Option value="todos">Todos os status</Select.Option>
              <Select.Option value="aberta">Aberta</Select.Option>
              <Select.Option value="em_andamento">Em andamento</Select.Option>
              <Select.Option value="resolvida">Resolvida</Select.Option>
              <Select.Option value="ignorada">Ignorada</Select.Option>
          </Select>
        </div>

        {/* Categoria */}
        <div className="w-32">
          <Select value={filtros.categoria} onChange={v => aplicarFiltro({ categoria: v })} placeholder="Categoria">
              <Select.Option value="todos">Todas</Select.Option>
              {Object.entries(CATEGORIA_META_PEND).map(([k, v]) => (
                <Select.Option key={k} value={k}>{v.label}</Select.Option>
              ))}
          </Select>
        </div>

        {/* Severidade */}
        <div className="w-32">
          <Select value={filtros.severidade} onChange={v => { setSeveridadeFiltroAtiva(v !== 'todos' ? v : ''); aplicarFiltro({ severidade: v }); }} placeholder="Severidade">
              <Select.Option value="todos">Todas</Select.Option>
              {Object.entries(SEVERIDADE_META).map(([k, v]) => (
                <Select.Option key={k} value={k}>{v.label}</Select.Option>
              ))}
          </Select>
        </div>

        {/* Busca textual */}
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={filtros.search}
            onChange={e => {
              const v = e.target.value;
              setFiltros(f => ({ ...f, search: v }));
              clearTimeout(searchTimer.current);
              searchTimer.current = setTimeout(() => aplicarFiltro({ search: v }), 400);
            }}
            placeholder="Buscar pendências..."
            className="pl-8 h-8 text-xs"
          />
        </div>

        {/* Ordenação */}
        <div className="w-40">
          <Select value={filtros.sort} onChange={v => aplicarFiltro({ sort: v })}>
              <Select.Option value="-created">Mais recentes</Select.Option>
              <Select.Option value="created">Mais antigas</Select.Option>
              <Select.Option value="severidade">Severidade A-Z</Select.Option>
              <Select.Option value="-severidade">Severidade Z-A</Select.Option>
              <Select.Option value="status">Status</Select.Option>
          </Select>
        </div>

        {/* Atalho: Saúde do Sistema */}
        <Button
          variant="ghost"
          size="compact"
          className="text-xs ml-auto text-muted-foreground"
          onClick={() => navigate('/saude-sistema')}
        >
          Ver Saúde do Sistema
          <ChevronRight className="h-3 w-3" />
        </Button>
      </div>

      {/* ── Tabela ──
          GO-LIVE-001 (B4-F-003): loading/vazio eram blocos artesanais
          (TableSkeleton com animate-pulse próprio, <div> de vazio solto) que
          escondiam a tabela inteira — trocados por TableLoading/
          TableEmptyState do Design System, renderizados DENTRO do
          BaseTable.Body (mesmo padrão de Pagamentos/Recebimentos/Escala),
          com o cabeçalho agora sempre visível. */}
      {!loading && (
        <p className="text-xs text-muted-foreground mb-2">{totalItems} pendência(s)</p>
      )}
      <Card className="border overflow-hidden">
        <div className="overflow-x-auto">
          <BaseTable bare>
            <BaseTable.Header>
              <BaseTable.Row className="bg-muted/40">
                <BaseTable.Head className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider w-24">Sev.</BaseTable.Head>
                <BaseTable.Head className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider w-28">Status</BaseTable.Head>
                <BaseTable.Head className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider w-24">Categoria</BaseTable.Head>
                <BaseTable.Head className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Título</BaseTable.Head>
                <BaseTable.Head className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider w-32">Responsável</BaseTable.Head>
                <BaseTable.Head className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider w-28">Criada em</BaseTable.Head>
                <BaseTable.Head className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider w-36">Ações</BaseTable.Head>
              </BaseTable.Row>
            </BaseTable.Header>
            <BaseTable.Body>
              {loading ? (
                <TableLoading rows={5} columns={7} />
              ) : pendencias.length === 0 ? (
                <TableEmptyState
                  colSpan={7}
                  icon={<CheckCircle2 />}
                  tone="positive"
                  title={temFiltrosAtivos ? 'Nenhuma pendência encontrada com esses filtros.' : 'Nenhuma pendência ativa'}
                  description={!temFiltrosAtivos ? 'Clique em "Gerar Pendências" para importar inconsistências da auditoria.' : undefined}
                />
              ) : (
                pendencias.map(p => (
                  <PendenciaRow
                    key={p.id}
                    p={p}
                    onSelect={setDetalheAberto}
                    onStatusChange={() => carregar(filtros)}
                  />
                ))
              )}
            </BaseTable.Body>
          </BaseTable>
        </div>

        {/* Paginação — GO-LIVE-001 (B4-C-018): rodapé "Anterior/Próxima" sem
            numeração trocado pelo TablePagination compartilhado (já usado
            por 8 telas financeiras irmãs). `setPage` adapta o valor/updater
            para `irParaPagina(numero)`, que já existia e não foi alterado. */}
        {totalPages > 1 && (
          <TablePagination
            page={filtros.page}
            totalPages={totalPages}
            setPage={(updater) => irParaPagina(typeof updater === 'function' ? updater(filtros.page) : updater)}
            loading={loading}
          />
        )}
      </Card>

      {/* ── Nota de futuros check groups ── */}
      <div className="mt-6 rounded-lg border border-dashed border-border px-5 py-4">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          Fontes futuras de pendências automáticas
        </p>
        <div className="flex flex-wrap gap-2">
          {['Financeiro — fechamento mensal', 'Escalas — cobertura faltante', 'Documentos — vencimentos', 'IA — qualidade de dados'].map(l => (
            <span key={l} className="text-[11px] rounded-full px-3 py-1 bg-muted text-muted-foreground border border-border">{l}</span>
          ))}
        </div>
      </div>

      {/* ── Modais ── */}
      {detalheAberto && (
        <DetalheModal
          pendencia={detalheAberto}
          onClose={() => setDetalheAberto(null)}
          onStatusChange={() => carregar(filtros)}
        />
      )}
      {novaAberta && (
        <NovaPendenciaModal
          onClose={() => setNovaAberta(false)}
          onCreated={() => carregar(filtros)}
        />
      )}
      </div>
      </PageLayout>
    </>
  );
};

export default PendenciasPage;
