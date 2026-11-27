
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
// BUSCA GLOBAL — FASE FINAL (2026-08-03): suporte aditivo a `?aba=` — as 4
// views abaixo (`viewMode`) não eram navegáveis por URL. Mesmo padrão já
// usado em ConfiguracoesPage.jsx.
import { useSearchParams } from 'react-router-dom';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { useTableSelection, TableSelectionHeaderCell, TableSelectionCell } from '@/components/ui/TableSelection';
import { ClickableRow, TableActions } from '@/components/ui/clickable-row';
import { ActionBar, PrimaryActionButton, SecondaryActionButton, IconActionButton } from '@/components/ui/action-bar';
import { TableToolbar } from '@/components/ui/TableToolbar';
import { Badge, Select, SearchInput, Button, Field, Skeleton, DatePicker, ExportButton } from '@/design-system';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Search, Pencil, Trash2, Plus, FilterX, CalendarPlus, Repeat, CheckSquare, LayoutGrid, List, ChevronLeft, ChevronRight, Maximize2, Minimize2, Sun, Moon, ShieldCheck, Users2, CalendarDays, AlertTriangle, CheckCircle2, ClipboardList, Clock, Percent } from 'lucide-react';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS } from '@/design-system/primitives/Card/Card.classes.js';
import { toast } from 'sonner';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfYear, endOfYear, addDays, subDays, isSameMonth, isToday } from 'date-fns';
// A0.3: DAL — acesso via services
import * as pacientesSvc from '@/services/pacientesService';
import * as cuidadorasSvc from '@/services/cuidadorasService';
import * as atendSvc from '@/services/atendimentosService';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ptBR } from 'date-fns/locale';
import { useAtendimentos } from '@/hooks/useAtendimentos';
import { useAuth } from '@/contexts/AuthContext';
import { podeVerFinanceiro, canDo, MODULES, ACTIONS } from '@/lib/roles';
import { exportToExcel } from '@/lib/ExcelExport';
import AtendimentoFormModal from '@/components/AtendimentoFormModal';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import GerarEscalaModal from '@/components/GerarEscalaModal';
import DiaPacientesModal from '@/components/DiaPacientesModal';
import CoberturaView from '@/components/CoberturaView';
import ProfissionalView from '@/components/ProfissionalView';
import { calcularCobertura, classificarAtendimento, COBERTURA_BADGE_LABELS, HORAS_POR_TURNO } from '@/lib/escalaShared';
import { formatCurrency } from '@/lib/formatters';
import { toLocalNoonDate } from '@/lib/dateUtils';
import { SortIcon } from '@/components/ui/sort-icon';
// UI Polish Program — Fase 1, Wave 1.3 (2026-07-30, C10): paginação manual
// (~55 linhas, idêntica byte a byte em lógica/markup) substituída pelo
// rodapé compartilhado `TablePagination`, já usado em 16 outras telas.
import { TablePagination } from '@/components/ui/TablePagination';
import PageLayout from '@/components/PageLayout';

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
// P4: formatCurrency → @/lib/formatters (formatCurrency)

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// escalaShared.COBERTURA_BADGE_COLORS; vocabulário em si intocado). NOTA: a
// chave "completa" aqui e "coberto" em CoberturaView.jsx nomeiam o mesmo
// conceito com termos diferentes — discrepância pré-existente, fora do
// escopo mecânico da Fase 1.
const TOM_COBERTURA = {
  completa: 'positive',
  parcial: 'attention',
  sem_cobertura: 'critical',
};


// ─── Calendário Mensal ────────────────────────────────────────────────────────
// O PACIENTE é o elemento principal de cada card (conforme solicitado) — cada
// paciente aparece em até 1 linha no card, com o profissional do diurno e do
// noturno embaixo do nome. O grid busca só os campos necessários (sem expand);
// nomes vêm de `pacientes`/`cuidadoras` já carregados em memória, e o clique
// no dia abre o modal com todos os pacientes daquele dia (DiaPacientesModal).
// GO-LIVE-001 (B4-B-001): as 8 classes abaixo eram paleta Tailwind literal
// (bg-blue-100/dark:bg-blue-900 etc.), sem relação com nenhum token do DS.
// O uso aqui — atribuir uma cor por PACIENTE, sem nenhum significado de
// bom/ruim (rotação `CORES[i % CORES.length]` abaixo) — é exatamente o caso
// que a escala categórica de 8 degraus do `Tag` (ADR-DS-003 · DS-006) já
// resolve. Reaproveita os tokens `--ds-tag-N-bg`/`--ds-tag-N-fg` que também
// alimentam `Tag` (design-system/primitives/Badge/Badge.classes.js) — nenhum
// token novo, e o dark mode já é resolvido pelo próprio token (sem variante
// `dark:` manual). Mesmo array, mesmo uso (`CORES[i % CORES.length]`).
const CORES = [
  'bg-ds-tag-1-bg text-ds-tag-1-fg',
  'bg-ds-tag-2-bg text-ds-tag-2-fg',
  'bg-ds-tag-3-bg text-ds-tag-3-fg',
  'bg-ds-tag-4-bg text-ds-tag-4-fg',
  'bg-ds-tag-5-bg text-ds-tag-5-fg',
  'bg-ds-tag-6-bg text-ds-tag-6-fg',
  'bg-ds-tag-7-bg text-ds-tag-7-fg',
  'bg-ds-tag-8-bg text-ds-tag-8-fg',
];

const CalendarioMensal = ({ onEdit, onAdd, onGerar, hideFinanceiro = false }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [atendimentosLeves, setAtendimentosLeves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pacientes, setPacientes] = useState([]);
  const [cuidadoras, setCuidadoras] = useState([]);
  const [pacienteFilter, setPacienteFilter] = useState('todos');
  const [diaModal, setDiaModal] = useState(null); // dateStr
  const [calView, setCalView] = useState('mes'); // 'mes' | 'semana'

  const loadCadastros = async () => {
    try {
      // A0.3: via services — PERF-018: 1 req HTTP cada
      const [p, c] = await Promise.all([
        pacientesSvc.listarAtivos({ sort: 'nome' }),
        cuidadorasSvc.listarAtivas({ sort: 'nome' }),
      ]);
      setPacientes(p);
      setCuidadoras(c);
    } catch (e) { console.error(e); }
  };

  const loadAtendimentos = useCallback(async () => {
    setLoading(true);
    try {
      // O intervalo carregado depende da visão: na semanal busca só a semana
      // (Seg–Dom) que contém currentDate; na mensal, a grade completa do mês.
      const start = calView === 'semana'
        ? startOfWeek(currentDate, { weekStartsOn: 1 })
        : startOfWeek(startOfMonth(currentDate), { weekStartsOn: 0 });
      const end = calView === 'semana'
        ? endOfWeek(currentDate, { weekStartsOn: 1 })
        : endOfWeek(endOfMonth(currentDate), { weekStartsOn: 0 });
      const startStr = format(start, 'yyyy-MM-dd');
      const endStr = format(end, 'yyyy-MM-dd');

      let filter = `data >= "${startStr} 00:00:00" && data <= "${endStr} 23:59:59"`;
      if (pacienteFilter !== 'todos') filter += ` && paciente_id = "${pacienteFilter}"`;

      // PERF-018b: bounded por intervalo. A0.3: via service
      const items = await atendSvc.listar(5000, {
        filter,
        fields: 'id,data,paciente_id,cuidadora_diurno_id,cuidadora_noturno_id,tipo_diurno,tipo_noturno,custo_total,faturamento,lucro',
        sort: 'data',
      });
      setAtendimentosLeves(items);
    } catch (e) {
      toast.error('Erro ao carregar escala.');
    } finally {
      setLoading(false);
    }
  }, [currentDate, pacienteFilter, calView]);

  useEffect(() => { loadCadastros(); }, []);
  useEffect(() => { loadAtendimentos(); }, [loadAtendimentos]);

  // Navegação: anda de mês a mês na visão mensal e de semana em semana na semanal.
  const prevPeriodo = () => setCurrentDate(d => calView === 'semana' ? addDays(d, -7) : new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextPeriodo = () => setCurrentDate(d => calView === 'semana' ? addDays(d, 7) : new Date(d.getFullYear(), d.getMonth() + 1, 1));
  const goToday = () => setCurrentDate(new Date());

  const buildGrid = () => {
    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 0 });
    const days = [];
    let d = start;
    while (d <= end) { days.push(new Date(d)); d = addDays(d, 1); }
    return days;
  };

  const grid = buildGrid();

  // Dias da semana (Seg–Dom) que contém currentDate — para a visão semanal.
  const buildWeek = () => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 });
    const dias = [];
    for (let i = 0; i < 7; i++) dias.push(addDays(start, i));
    return dias;
  };
  const weekDays = buildWeek();
  const labelPeriodo = calView === 'semana'
    ? `${format(weekDays[0], "d 'de' MMM", { locale: ptBR })} – ${format(weekDays[6], "d 'de' MMM yyyy", { locale: ptBR })}`
    : format(currentDate, 'MMMM yyyy', { locale: ptBR });

  const pacientesMap = {};
  pacientes.forEach(p => { pacientesMap[p.id] = p; });
  const cuidadorasMap = {};
  cuidadoras.forEach(c => { cuidadorasMap[c.id] = c; });

  // Agrupa por dia -> lista de atendimentos (1 por paciente, normalmente)
  const porDia = {};
  atendimentosLeves.forEach(a => {
    const key = a.data.substring(0, 10);
    if (!porDia[key]) porDia[key] = [];
    porDia[key].push(a);
  });

  // Resumo do mês — "sem cobertura" agora usa a mesma regra de classificarAtendimento
  // (compara contra a grade do paciente), não mais "ambos os campos vazios".
  const mesAtual = format(currentDate, 'yyyy-MM');
  const doMes = atendimentosLeves.filter(a => a.data?.substring(0, 7) === mesAtual);
  const totalFat = doMes.reduce((s, a) => s + (a.faturamento || 0), 0);
  const totalCusto = doMes.reduce((s, a) => s + (a.custo_total || 0), 0);
  const totalLucro = totalFat - totalCusto;
  const semCobertura = doMes.filter(a => classificarAtendimento(a, pacientesMap[a.paciente_id]).cobertura !== 'completa').length;
  const profissionaisNoMes = new Set();
  doMes.forEach(a => { if (a.cuidadora_diurno_id) profissionaisNoMes.add(a.cuidadora_diurno_id); if (a.cuidadora_noturno_id) profissionaisNoMes.add(a.cuidadora_noturno_id); });

  const pacienteCorMap = {};
  pacientes.forEach((p, i) => { pacienteCorMap[p.id] = CORES[i % CORES.length]; });

  return (
    <div className="space-y-4">
      {/* Navegação + filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={prevPeriodo}><ChevronLeft className="h-5 w-5" /></Button>
          <div className="min-w-[200px] text-center">
            <p className="font-semibold text-foreground capitalize">{labelPeriodo}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={nextPeriodo}><ChevronRight className="h-5 w-5" /></Button>
          <Button variant="outline" size="compact" onClick={goToday} className="text-xs ml-1">Hoje</Button>
        </div>
        <div className="flex items-center gap-2">
          {/* Toggle Mês / Semana */}
          <div className="flex rounded-lg border overflow-hidden">
            <button onClick={() => setCalView('mes')}
              className={`px-3 py-1.5 text-sm transition-colors ${calView === 'mes' ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-muted'}`}>
              Mês
            </button>
            <button onClick={() => setCalView('semana')}
              className={`px-3 py-1.5 text-sm transition-colors ${calView === 'semana' ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-muted'}`}>
              Semana
            </button>
          </div>
          <div className="w-52">
            <Select value={pacienteFilter} onChange={setPacienteFilter} placeholder="Todos os pacientes">
                <Select.Option value="todos">Todos os pacientes</Select.Option>
                {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
            </Select>
          </div>
        </div>
      </div>

      {/* Grid calendário — Semana (Seg–Dom, paciente-centric) */}
      {calView === 'semana' ? (
        <div className="rounded-ds-card border border-ds-card-border overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-7">
            {weekDays.map((day, idx) => {
              const key = format(day, 'yyyy-MM-dd');
              const atendimentosDoDia = porDia[key] || [];
              const hoje = isToday(day);
              return (
                <div key={idx} className={`border-r border-b last:border-r-0 min-h-[280px] flex flex-col ${hoje ? 'bg-primary/5' : 'bg-card'}`}>
                  <div className={`px-2 py-2 text-center border-b ${hoje ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}`}>
                    <p className="text-[11px] font-semibold uppercase capitalize">{format(day, 'EEEE', { locale: ptBR })}</p>
                    <p className="text-sm font-bold">{format(day, 'dd/MM')}</p>
                  </div>
                  <div className="flex-1 p-1.5 space-y-1.5 overflow-y-auto">
                    {loading ? (
                      <Skeleton delay={0} className="h-16 w-full" />
                    ) : (
                      <>
                        {atendimentosDoDia.length === 0 && (
                          <p className="text-[11px] text-muted-foreground/50 text-center pt-3">Sem atendimentos</p>
                        )}
                        {atendimentosDoDia.map(a => {
                          const classif = classificarAtendimento(a, pacientesMap[a.paciente_id]);
                          const nomePaciente = pacientesMap[a.paciente_id]?.nome || 'Paciente';
                          const nomeDiurno = cuidadorasMap[a.cuidadora_diurno_id]?.nome;
                          const nomeNoturno = cuidadorasMap[a.cuidadora_noturno_id]?.nome;
                          return (
                            <button
                              key={a.id}
                              onClick={() => setDiaModal(key)}
                              // GO-LIVE-001 (B4-B-002): 'sem cobertura' usava
                              // paleta Tailwind red-* literal, sem `dark:`
                              // consistente com token; trocado pelos mesmos
                              // tokens semânticos `critical` já usados por
                              // `TOM_COBERTURA`/`Badge` acima neste arquivo.
                              className={`w-full text-left rounded-lg border px-2 py-1.5 text-[11px] hover:opacity-90 transition-opacity ${classif.cobertura !== 'completa' ? 'border-ds-badge-critical-fg bg-ds-badge-critical-bg' : 'border-border bg-muted/30'}`}
                            >
                              <div className="flex items-center justify-between gap-1 mb-1">
                                <span className="font-semibold truncate">{nomePaciente.split(' ').slice(0, 2).join(' ')}</span>
                                <Badge tone={TOM_COBERTURA[classif.cobertura] || 'neutral'} className="text-[9px] px-1 py-0">{COBERTURA_BADGE_LABELS[classif.cobertura]}</Badge>
                              </div>
                              <p className="flex items-center gap-1 opacity-90 truncate">
                                <Sun className="h-2.5 w-2.5 flex-shrink-0 text-amber-500" />
                                {nomeDiurno || (classif.diurnoEsperado ? <span className="text-destructive font-medium">Sem cobertura</span> : '—')}
                              </p>
                              <p className="flex items-center gap-1 opacity-90 truncate">
                                <Moon className="h-2.5 w-2.5 flex-shrink-0 text-blue-500" />
                                {nomeNoturno || (classif.noturnoEsperado ? <span className="text-destructive font-medium">Sem cobertura</span> : '—')}
                              </p>
                            </button>
                          );
                        })}
                        <button
                          onClick={() => onAdd(key)}
                          className="w-full text-[10px] text-muted-foreground hover:text-primary flex items-center justify-center gap-1 py-1 border border-dashed rounded-lg transition-colors"
                        >
                          <Plus className="h-3 w-3" /> Adicionar
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
      <div className="rounded-ds-card border border-ds-card-border overflow-x-auto">
        <div className="min-w-[700px]">
        <div className="grid grid-cols-7 bg-muted/50">
          {DIAS_SEMANA.map(d => (
            <div key={d} className="border-r last:border-r-0 border-b px-2 py-2 text-center text-xs font-semibold text-muted-foreground">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {loading ? (
            Array(35).fill(0).map((_, i) => (
              <div key={i} className="border-r border-b last-of-type:border-r-0 min-h-[110px] p-1.5">
                <Skeleton delay={0} className="h-5 w-5 rounded-full mb-1" />
                <Skeleton delay={0} className="h-5 w-full mb-1" />
                <Skeleton delay={0} className="h-5 w-3/4" />
              </div>
            ))
          ) : (
            grid.map((day, idx) => {
              const key = format(day, 'yyyy-MM-dd');
              const atendimentosDoDia = porDia[key] || [];
              const fora = !isSameMonth(day, currentDate);
              const hoje = isToday(day);

              return (
                <div
                  key={idx}
                  onClick={() => setDiaModal(key)}
                  className={`border-r border-b min-h-[120px] p-1.5 cursor-pointer transition-colors
                    ${fora ? 'bg-muted/10 opacity-40' : 'bg-card hover:bg-muted/10'}
                    ${hoje ? 'ring-2 ring-inset ring-primary/50' : ''}
                  `}
                >
                  {/* Número do dia */}
                  <div className={`text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full mb-1
                    ${hoje ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}
                  `}>
                    {format(day, 'd')}
                  </div>

                  {/* Pacientes do dia — paciente é o elemento principal, com diurno/noturno embaixo */}
                  <div className="space-y-1">
                    {atendimentosDoDia.slice(0, 2).map((a) => {
                      const classif = classificarAtendimento(a, pacientesMap[a.paciente_id]);
                      const nomePaciente = pacientesMap[a.paciente_id]?.nome || 'Paciente';
                      const nomeDiurno = cuidadorasMap[a.cuidadora_diurno_id]?.nome;
                      const nomeNoturno = cuidadorasMap[a.cuidadora_noturno_id]?.nome;

                      return (
                        <div
                          key={a.id}
                          className={`rounded px-1.5 py-1 text-[11px] ${classif.cobertura !== 'completa' ? 'bg-ds-badge-critical-bg' : (pacienteCorMap[a.paciente_id] || CORES[0])}`}
                        >
                          <p className="font-semibold truncate">{nomePaciente.split(' ').slice(0,2).join(' ')}</p>
                          <p className="flex items-center gap-1 opacity-90 truncate">
                            <Sun className="h-2.5 w-2.5 flex-shrink-0" />
                            {nomeDiurno || (classif.diurnoEsperado ? <span className="text-destructive font-medium">Sem cobertura</span> : '—')}
                          </p>
                          <p className="flex items-center gap-1 opacity-90 truncate">
                            <Moon className="h-2.5 w-2.5 flex-shrink-0" />
                            {nomeNoturno || (classif.noturnoEsperado ? <span className="text-destructive font-medium">Sem cobertura</span> : '—')}
                          </p>
                        </div>
                      );
                    })}
                    {atendimentosDoDia.length > 2 && (() => {
                      // UX-002 (UX-P0-04): "+N mais" era sempre neutro — se o
                      // paciente sem cobertura estivesse entre os ocultos (3º
                      // em diante), ficava invisível na visão de calendário
                      // até abrir o dia. Reaproveita a MESMA classificação já
                      // usada nos cards visíveis (classificarAtendimento) —
                      // nenhuma regra nova, só estendida também aos ocultos.
                      const ocultos = atendimentosDoDia.slice(2);
                      const semCoberturaOculto = ocultos.some((a) =>
                        classificarAtendimento(a, pacientesMap[a.paciente_id]).cobertura !== 'completa'
                      );
                      return (
                        <div
                          className={`flex items-center gap-1 text-[10px] pl-1 ${semCoberturaOculto ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}
                        >
                          {semCoberturaOculto && <AlertTriangle className="h-2.5 w-2.5 flex-shrink-0" />}
                          {semCoberturaOculto
                            ? `+${atendimentosDoDia.length - 2} mais — verifique cobertura`
                            : `+${atendimentosDoDia.length - 2} mais`}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })
          )}
        </div>
        </div>
      </div>
      )}

      {/* Resumo do mês */}
      {doMes.length > 0 && !hideFinanceiro && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Atendimentos', value: doMes.length, color: 'text-foreground' },
            { label: 'Profissionais Escalados', value: profissionaisNoMes.size, color: 'text-foreground' },
            { label: 'Sem cobertura', value: semCobertura, color: semCobertura > 0 ? 'text-destructive' : 'text-muted-foreground' },
            { label: 'Faturamento', value: formatCurrency(totalFat), color: 'text-positive' },
            { label: 'Lucro bruto', value: formatCurrency(totalLucro), color: totalLucro >= 0 ? 'text-positive' : 'text-destructive' },
          ].map(item => (
            <div key={item.label} className="rounded-ds-card border border-ds-card-border bg-ds-card-bg p-3">
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className={`text-lg font-bold ${item.color}`}>{item.value}</p>
            </div>
          ))}
        </div>
      )}

      <DiaPacientesModal
        isOpen={!!diaModal}
        onClose={() => setDiaModal(null)}
        dateStr={diaModal}
        onEditAtendimento={(atendimento) => { setDiaModal(null); onEdit(atendimento); }}
        onAddAtendimento={(dateStr) => { setDiaModal(null); onAdd(dateStr); }}
      />
    </div>
  );
};

// ─── EscalaPage ───────────────────────────────────────────────────────────────
const EscalaPage = () => {
  const { fetchAtendimentos, deleteAtendimento, finalizarAtendimento } = useAtendimentos();
  const { role, currentUser } = useAuth();
  // Usa permissions.js (via roles.js) — não compara role diretamente.
  // 'operacional' era um role extinto; a verificação correta é pelo módulo financeiro.
  const hideFinanceiro = !podeVerFinanceiro(role);
  // GAP-ESTADO-001 (CICLO 18): finalizar é escrita operacional. A checagem
  // reusa `canDo` (permissions.js) — nenhuma permissão nova foi criada — e é
  // apenas AFFORDANCE: a autoridade continua sendo o `updateRule` de
  // `atendimentos` (admin/coordenação), comprovado recusando a escrita crua de
  // um perfil `visualizacao`. Esconder o botão evita oferecer ao operador uma
  // ação que o backend recusaria com uma mensagem técnica.
  const podeFinalizar = canDo(role, MODULES.OPERACIONAL, ACTIONS.UPDATE);

  // BUSCA GLOBAL — FASE FINAL (2026-08-03): leitura inicial de `?aba=` +
  // sincronização no clique, mesma lógica já usada em ConfiguracoesPage.jsx.
  const VIEW_MODES = ['tabela', 'mensal', 'cobertura', 'profissional'];
  const [searchParams, setSearchParams] = useSearchParams();
  const abaDaUrl = searchParams.get('aba');
  const [viewMode, setViewModeState] = useState(
    VIEW_MODES.includes(abaDaUrl) ? abaDaUrl : 'tabela',
  );
  useEffect(() => {
    const valido = VIEW_MODES.includes(abaDaUrl);
    const alvo = valido ? abaDaUrl : 'tabela';
    setViewModeState((atual) => (atual === alvo ? atual : alvo));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abaDaUrl]);
  const setViewMode = (id) => {
    setViewModeState(id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('aba', id);
      return next;
    }, { replace: true });
  };
  // 2026-07-17 (a pedido do usuário): a visualização ativa vira um 4º nível
  // no Breadcrumb ("Início › Assistência › Escalas › Cobertura"). Só o
  // rótulo é usado — não afeta a lógica de troca de visualização.
  const VIEW_MODE_LABELS = { tabela: 'Lista', mensal: 'Calendário', cobertura: 'Cobertura', profissional: 'Por Profissional' };
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  // Padrão Oficial de Tabelas (2026-07-12): default alinhado ao centralizado
  // em lib/tableDefaults.js (`escalas: { field: 'data', dir: 'desc' }` —
  // Data DESC, mais recente primeiro). Antes desta correção o default real
  // aqui divergia (Data ASC) do padrão já documentado para o módulo.
  const [sortField, setSortField] = useState('-data');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [pacienteFilter, setPacienteFilter] = useState('todos');
  const [cuidadoraFilter, setCuidadoraFilter] = useState('todos');
  const [pacientes, setPacientes] = useState([]);
  const [cuidadoras, setCuidadoras] = useState([]);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  // GAP-ESTADO-001 (CICLO 18) — encerramento manual do atendimento.
  const [finalizarModalOpen, setFinalizarModalOpen] = useState(false);
  const [finalizarLoading, setFinalizarLoading] = useState(false);
  const [deleteMassaModalOpen, setDeleteMassaModalOpen] = useState(false);
  const [gerarEscalaModalOpen, setGerarEscalaModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [substituicaoTurno, setSubstituicaoTurno] = useState(null);
  const [newDateModal, setNewDateModal] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  // DS-017: seleção em massa migrada para `useTableSelection` (Família
  // Table) — mesmo `Set` de ids, mesma API de fato (o hook foi extraído
  // originalmente A PARTIR deste padrão, ver docblock de TableSelection.jsx),
  // só troca a implementação manual por uma compartilhada. `selectedIds`/
  // `setSelectedIds` continuam expostos com o mesmo nome/contrato, então o
  // resto do arquivo (barra de seleção em massa, exclusão em massa, reset
  // após load) não precisou mudar.
  const { selectedIds, toggle: toggleSelect, toggleAll: toggleSelectAll, setSelectedIds } = useTableSelection(data);
  const [perPage, setPerPage] = useState(100);
  const [focusMode, setFocusMode] = useState(false);
  const [periodoAtivo, setPeriodoAtivo] = useState('');
  // Visualizar (somente leitura, 2026-07-12): mesmo padrão de PacientesTable —
  // clicar na linha abre o mesmo FormModal em modo readOnly, sem risco de alterar dados.
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState(null);

  // Avisa o Layout (App.jsx) para esconder Sidebar/Header
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('dc_focus_mode', { detail: focusMode }));
    return () => window.dispatchEvent(new CustomEvent('dc_focus_mode', { detail: false }));
  }, [focusMode]);

  const toggleFullscreen = () => setFocusMode(v => !v);

  useEffect(() => {
    // A0.3: via services — PERF-018c
    Promise.all([
      pacientesSvc.listarAtivos({ sort: 'nome' }),
      cuidadorasSvc.listarAtivas({ sort: 'nome' }),
    ]).then(([p, c]) => { setPacientes(p); setCuidadoras(c); }).catch(console.error);
  }, []);

  // BUG-023 (2026-07-09): debounce isolado no valor de busca — ver
  // hooks/useDebouncedValue. Elimina o atraso artificial que existia no
  // primeiro carregamento da página (e a cada troca de mês/filtro/página).
  const debouncedSearch = useDebouncedValue(search, 300);

  const loadData = async () => {
    setLoading(true);
    try {
      const filterStr = [];
      if (startDate) filterStr.push(`data >= "${startDate} 00:00:00"`);
      if (endDate) filterStr.push(`data <= "${endDate} 23:59:59"`);
      if (pacienteFilter !== 'todos') filterStr.push(`paciente_id = "${pacienteFilter}"`);
      if (cuidadoraFilter !== 'todos') filterStr.push(`(cuidadora_diurno_id = "${cuidadoraFilter}" || cuidadora_noturno_id = "${cuidadoraFilter}")`);
      if (debouncedSearch) filterStr.push(`(paciente_id.nome ~ "${debouncedSearch}" || cuidadora_diurno_id.nome ~ "${debouncedSearch}" || cuidadora_noturno_id.nome ~ "${debouncedSearch}")`);

      // A0.3: via service — retorna { dados, paginacao }
      const result = await atendSvc.listarPaginado(page, perPage, {
        filter: filterStr.join(' && '),
        sort: sortField,
        expand: 'paciente_id,cuidadora_diurno_id,cuidadora_noturno_id',
      });

      setData(result.dados);
      setTotalPages(result.paginacao.totalPages);
      setSelectedIds(new Set());
    } catch {
      toast.error('Erro ao carregar escala.');
    } finally {
      setLoading(false);
    }
  };

  // BUG-023: fetch dispara direto — o debounce já está isolado em
  // debouncedSearch. Nada atrasa o primeiro carregamento nem mudanças de
  // página/data/filtro/ordenação.
  useEffect(() => {
    if (viewMode !== 'tabela') return;
    loadData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, startDate, endDate, pacienteFilter, cuidadoraFilter, debouncedSearch, sortField, perPage, viewMode]);

  // ── Dashboard da Escala (item 10) ──────────────────────────────────────────
  // Calculado a partir de uma busca leve (sem expand) cobrindo TODO o período
  // filtrado, não só a página atual — senão os indicadores mudariam ao
  // paginar, o que não faz sentido para totais. Quando nenhuma data é
  // escolhida, assume o mês atual (mesmo padrão do Calendário/Cobertura),
  // pra não somar anos de histórico a cada digitação de filtro.
  const [dashboard, setDashboard] = useState({
    totalAtendimentos: 0, totalProfissionais: 0,
    pacientesCobertos: 0, pacientesSemCobertura: 0,
    horasProgramadas: 0, plantoesProgramados: 0,
    slotsLancados: 0, slotsCobertos: 0, slotsDescobertos: 0, coberturaPct: 0,
  });
  const [dashboardRange, setDashboardRange] = useState({ start: '', end: '' });

  const loadDashboard = useCallback(async () => {
    try {
      const rangeStart = startDate || format(startOfMonth(new Date()), 'yyyy-MM-dd');
      const rangeEnd = endDate || format(endOfMonth(new Date()), 'yyyy-MM-dd');
      setDashboardRange({ start: rangeStart, end: rangeEnd });

      const baseFilter = [`data >= "${rangeStart} 00:00:00"`, `data <= "${rangeEnd} 23:59:59"`];
      if (pacienteFilter !== 'todos') baseFilter.push(`paciente_id = "${pacienteFilter}"`);

      // Para contagem de atendimentos/profissionais/plantões/horas, respeita
      // também o filtro de profissional (é "o que está na tela agora").
      const filtroCompleto = [...baseFilter];
      if (cuidadoraFilter !== 'todos') filtroCompleto.push(`(cuidadora_diurno_id = "${cuidadoraFilter}" || cuidadora_noturno_id = "${cuidadoraFilter}")`);

      const precisaFetchSeparado = cuidadoraFilter !== 'todos';
      // PERF-018d: bounded por período. A0.3: via service
      const [leves, levesParaCobertura] = await Promise.all([
        atendSvc.listar(5000, {
          filter: filtroCompleto.join(' && '),
          fields: 'data,paciente_id,cuidadora_diurno_id,cuidadora_noturno_id,espera_diurno,espera_noturno,espera_parcial',
        }),
        precisaFetchSeparado
          ? atendSvc.listar(5000, {
              filter: baseFilter.join(' && '),
              fields: 'paciente_id,data,cuidadora_diurno_id,cuidadora_noturno_id',
            })
          : Promise.resolve(null),
      ]);

      const profissionaisSet = new Set();
      let plantoes = 0;
      leves.forEach(a => {
        if (a.cuidadora_diurno_id) { profissionaisSet.add(a.cuidadora_diurno_id); plantoes++; }
        if (a.cuidadora_noturno_id) { profissionaisSet.add(a.cuidadora_noturno_id); plantoes++; }
      });

      const pacientesParaCobertura = pacienteFilter !== 'todos' ? pacientes.filter(p => p.id === pacienteFilter) : pacientes;
      const atendimentosParaCobertura = precisaFetchSeparado ? levesParaCobertura : leves;
      const cobertura = calcularCobertura(pacientesParaCobertura, atendimentosParaCobertura, rangeStart, rangeEnd);

      // ── PA-3.1.2 — Slots (turnos esperados): lançados / cobertos / descobertos ──
      // Usa a expectativa do próprio atendimento (espera_*); cai na grade do
      // paciente para registros antigos (via classificarAtendimento).
      const pacMap = {}; pacientes.forEach(p => { pacMap[p.id] = p; });
      let slotsLancados = 0, slotsCobertos = 0;
      leves.forEach(a => {
        const c = classificarAtendimento(a, pacMap[a.paciente_id]);
        slotsLancados += (c.diurnoEsperado ? 1 : 0) + (c.noturnoEsperado ? 1 : 0);
        slotsCobertos += (c.diurnoEsperado && c.diurnoCoberto ? 1 : 0) + (c.noturnoEsperado && c.noturnoCoberto ? 1 : 0);
      });
      const slotsDescobertos = slotsLancados - slotsCobertos;
      const coberturaPct = slotsLancados ? Math.round((slotsCobertos / slotsLancados) * 1000) / 10 : 0;

      setDashboard({
        totalAtendimentos: leves.length,
        totalProfissionais: profissionaisSet.size,
        pacientesCobertos: cobertura.filter(c => c.status === 'coberto').length,
        pacientesSemCobertura: cobertura.filter(c => c.status === 'sem_cobertura').length,
        horasProgramadas: plantoes * HORAS_POR_TURNO,
        plantoesProgramados: plantoes,
        slotsLancados, slotsCobertos, slotsDescobertos, coberturaPct,
      });
    } catch (e) {
      console.error('Erro ao calcular dashboard da escala:', e);
    }
  }, [startDate, endDate, pacienteFilter, cuidadoraFilter, pacientes]);

  useEffect(() => {
    if (viewMode !== 'tabela' || pacientes.length === 0) return;
    loadDashboard();
  }, [loadDashboard, viewMode, pacientes.length]);

  const handleSort = (field) => setSortField(prev => prev === field ? `-${field}` : field);
  // Ordenação da Lista é feita no servidor (PocketBase `sort`, convenção "-campo" = desc);
  // aqui só derivamos campo/direção para exibir o SortIcon padrão — não altera a lógica de busca.
  const sortFieldBase = sortField.replace(/^-/, '');
  const sortDir = sortField.startsWith('-') ? 'desc' : 'asc';
  const clearFilters = () => { setSearch(''); setStartDate(''); setEndDate(''); setPacienteFilter('todos'); setCuidadoraFilter('todos'); setPeriodoAtivo(''); setPage(1); };

  // DS-021 (Contextual Actions), FASE 2 — Ação Contextual (Tipo B).
  // Os 6 filtros abaixo pertencem à view "Lista" (`viewMode === 'tabela'`):
  // as views Calendário/Cobertura/Por Profissional têm controles próprios e
  // NÃO são afetadas por `clearFilters`. Por isso a visibilidade do botão
  // combina as duas coisas — há filtro E estamos na view que ele limpa.
  // Regra aprovada em 2026-08-03 e já coberta por
  // `ds021.fase2ComplexScreens.consolidation.test.js`, mas que nunca havia
  // chegado ao código: até BUG-HEADERACTIONS-001 (2026-08-16) o botão
  // aparecia sempre, nas 4 views, mesmo sem nenhum filtro aplicado.
  const temFiltrosAtivos = !!search || !!startDate || !!endDate || pacienteFilter !== 'todos' || cuidadoraFilter !== 'todos' || !!periodoAtivo;

  // Filtros de período (botões da Lista). Ajustam start/endDate no padrão
  // yyyy-MM-dd usado pelo PocketBase. "Personalizado" apenas libera os campos
  // de data manuais já existentes.
  const aplicarPeriodo = (tipo) => {
    const hoje = new Date();
    const f = (d) => format(d, 'yyyy-MM-dd');
    setPeriodoAtivo(tipo);
    setPage(1);
    if (tipo === 'dia') { setStartDate(f(hoje)); setEndDate(f(hoje)); }
    else if (tipo === 'mes') { setStartDate(f(startOfMonth(hoje))); setEndDate(f(endOfMonth(hoje))); }
    else if (tipo === 'ano') { setStartDate(f(startOfYear(hoje))); setEndDate(f(endOfYear(hoje))); }
    else if (tipo === '60') { setStartDate(f(subDays(hoje, 59))); setEndDate(f(hoje)); }
    else if (tipo === '90') { setStartDate(f(subDays(hoje, 89))); setEndDate(f(hoje)); }
    else if (tipo === '120') { setStartDate(f(subDays(hoje, 119))); setEndDate(f(hoje)); }
    // 'personalizado': mantém as datas atuais; o usuário edita nos inputs.
  };

  const PERIODOS_LISTA = [
    { id: 'dia', label: 'Dia' },
    { id: 'mes', label: 'Mês' },
    { id: 'ano', label: 'Ano' },
    { id: '60', label: 'Últimos 60 dias' },
    { id: '90', label: 'Últimos 90 dias' },
    { id: '120', label: 'Últimos 120 dias' },
    { id: 'personalizado', label: 'Personalizado' },
  ];

  const handleExport = async () => {
    try {
      // A0.3: via service
      const full = await atendSvc.listar(500, {
        sort: sortField, expand: 'paciente_id,cuidadora_diurno_id,cuidadora_noturno_id',
      });
      exportToExcel(full, startDate, endDate);
      toast.success('Exportação concluída!');
    } catch { toast.error('Erro ao exportar.'); }
  };

  /**
   * GAP-ESTADO-001 (CICLO 18). Delega ao OperationalStateEngine pelo hook —
   * nenhuma regra é decidida aqui. O engine devolve `{permitido, motivo}` em
   * vez de lançar, então uma recusa de negócio (ex.: já finalizado) vira um
   * aviso legível, e não um "erro" genérico.
   *
   * `finalizarLoading` protege contra duplo clique nos dois lugares: o botão
   * da linha e o do diálogo.
   */
  const confirmFinalizar = async () => {
    if (!selectedItem || finalizarLoading) return;
    setFinalizarLoading(true);
    try {
      const r = await finalizarAtendimento(selectedItem.id, { operadorId: currentUser?.id });
      if (r?.permitido) {
        toast.success('Atendimento finalizado.');
        setFinalizarModalOpen(false);
        loadData();
        loadDashboard();
      } else {
        toast.warning(r?.motivo || 'Não foi possível finalizar este atendimento.');
      }
    } catch (e) {
      toast.error(e?.message || 'Erro ao finalizar o atendimento.');
    } finally {
      setFinalizarLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!selectedItem) return;
    setDeleteLoading(true);
    try {
      await deleteAtendimento(selectedItem.id);
      toast.success('Atendimento excluído.');
      setDeleteModalOpen(false);
      loadData();
      loadDashboard();
    } catch { toast.error('Erro ao excluir.'); }
    finally { setDeleteLoading(false); }
  };

  const confirmDeleteMassa = async () => {
    setDeleteLoading(true);
    try {
      await Promise.all(Array.from(selectedIds).map(id => deleteAtendimento(id)));
      toast.success(`${selectedIds.size} atendimento(s) excluído(s).`);
      setDeleteMassaModalOpen(false);
      setSelectedIds(new Set());
      loadData();
      loadDashboard();
    } catch { toast.error('Erro ao excluir em massa.'); }
    finally { setDeleteLoading(false); }
  };

  const handleEditFromCalendario = (atendimento) => {
    setSelectedItem(atendimento);
    setSubstituicaoTurno(null);
    setNewDateModal(null);
    setFormModalOpen(true);
  };

  const handleAddFromCalendario = (dateStr) => {
    setSelectedItem(null);
    setSubstituicaoTurno(null);
    setNewDateModal(dateStr);
    setFormModalOpen(true);
  };

  // 2026-07-17 (a pedido do usuário — padronização global da Action Bar):
  // o toggle Lista/Calendário/Cobertura/Por Profissional é um segmented
  // control (navegação entre 4 views), não uma ação — a especificação pede
  // que fique visualmente separado da Action Bar. Antes vivia dentro de
  // headerActions (havia um comentário justificando isso); agora virou um
  // bloco próprio (viewToggleNode), renderizado no slot `filtros` do
  // PageLayout, acima dos filtros de período/busca. Mesmo componente,
  // mesmo comportamento — só mudou de lugar visualmente.
  const viewToggleNode = (
    <div className="flex rounded-lg border overflow-hidden w-fit">
      <button onClick={() => setViewMode('tabela')}
        className={`flex items-center gap-1.5 px-3 py-2 text-sm transition-colors ${viewMode==='tabela'?'bg-primary text-primary-foreground':'bg-card text-muted-foreground hover:bg-muted'}`}>
        <List className="h-4 w-4" /> Lista
      </button>
      <button onClick={() => setViewMode('mensal')}
        className={`flex items-center gap-1.5 px-3 py-2 text-sm transition-colors ${viewMode==='mensal'?'bg-primary text-primary-foreground':'bg-card text-muted-foreground hover:bg-muted'}`}>
        <LayoutGrid className="h-4 w-4" /> Calendário
      </button>
      <button onClick={() => setViewMode('cobertura')}
        className={`flex items-center gap-1.5 px-3 py-2 text-sm transition-colors ${viewMode==='cobertura'?'bg-primary text-primary-foreground':'bg-card text-muted-foreground hover:bg-muted'}`}>
        <ShieldCheck className="h-4 w-4" /> Cobertura
      </button>
      <button onClick={() => setViewMode('profissional')}
        className={`flex items-center gap-1.5 px-3 py-2 text-sm transition-colors ${viewMode==='profissional'?'bg-primary text-primary-foreground':'bg-card text-muted-foreground hover:bg-muted'}`}>
        <Users2 className="h-4 w-4" /> Por Profissional
      </button>
    </div>
  );

  // Ações da página (Action Bar institucional): Exportar/Gerar Escala
  // (secundários) → Adicionar Atendimento (primário — antes usava
  // bg-accent hardcoded, agora cor institucional via PrimaryActionButton)
  // → tela inteira (terciário, ícone). A ordem visual (terciário →
  // secundário → primário) é garantida pelo próprio <ActionBar>.
  const headerActionsNode = (
    <ActionBar
      tertiary={
        <IconActionButton
          icon={focusMode ? Minimize2 : Maximize2}
          onClick={toggleFullscreen}
          title={focusMode ? 'Sair da tela inteira' : 'Tela inteira'}
        />
      }
      secondary={[
        // 2026-07-30 (a pedido do usuário — "filtros do menu Assistência
        // fora do padrão"): "Limpar Filtros" saiu de dentro da grade de
        // filtros (Button solto) e foi para a ActionBar — mesmo padrão já
        // aplicado hoje em Contratos/Leads/Propostas/Anexos/Dashboard/
        // Biblioteca.
        // DS-021 FASE 2 / BUG-HEADERACTIONS-001: só na view Lista e só com
        // filtro ativo (ver `temFiltrosAtivos` acima) — antes vazava para
        // Calendário/Cobertura/Por Profissional, onde o clique não teria
        // efeito visível nenhum.
        (viewMode === 'tabela' && temFiltrosAtivos) && (
          <SecondaryActionButton key="limpar" icon={FilterX} onClick={clearFilters}>
            Limpar Filtros
          </SecondaryActionButton>
        ),
        /* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (2026-08-01, a
           pedido do usuário): rótulo genérico "Exportar" (ícone Download)
           trocado por `<ExportButton type="excel">` — o arquivo gerado
           por `handleExport` (`lib/ExcelExport.js`) sempre foi .xlsx; o
           rótulo agora diz o formato real. Comentário fora de chaves de
           propósito: isto é um array JS (`secondary={[...]}`), não filhos
           JSX — um comentário estilo JSX aqui viraria um objeto-comentário
           sem vírgula antes do elemento seguinte, quebrando o parse. */
        <ExportButton key="exportar" type="excel" onClick={handleExport} />,
        <SecondaryActionButton key="gerar-escala" icon={CalendarPlus} onClick={() => setGerarEscalaModalOpen(true)}>
          Gerar Escala
        </SecondaryActionButton>,
      ]}
      primary={
        <PrimaryActionButton
          icon={Plus}
          onClick={() => { setSelectedItem(null); setSubstituicaoTurno(null); setNewDateModal(null); setFormModalOpen(true); }}
        >
          Adicionar Atendimento
        </PrimaryActionButton>
      }
    />
  );

  // Indicadores (dashboard) — só fazem sentido na view Lista; Calendário/Cobertura/
  // Por Profissional têm seus próprios resumos internos.
  // CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — revoga a rodada
  // anterior (SDP-PO-015), que deixava estes 10 cards sem filete por serem
  // "genéricos". O PO corrigiu a diretriz: todo card real leva filete; o que
  // muda por item é a COR (nunca o número, que continua sempre no token
  // principal, `text-ds-kpi-value`, mesmo em zero/crítico/vencido). A
  // maioria é `operacional` (teal — turnos/plantões/horas, "operação ou
  // cobertura" da diretriz); os 4 itens que já tinham sinal de status antes
  // da rodada anterior (cobertos/descobertos/cobertura%/pacientes sem
  // cobertura) voltam a ser DINÂMICOS por limiar — só que agora o sinal mora
  // no filete + ícone, nunca mais no número.
  const tomTurnosDescobertos = dashboard.slotsDescobertos > 0 ? 'attention' : 'positive';
  const tomCobertura = dashboard.coberturaPct >= 90 ? 'positive' : (dashboard.coberturaPct >= 70 ? 'attention' : 'critical');
  const tomPacientesSemCobertura = dashboard.pacientesSemCobertura > 0 ? 'critical' : 'positive';
  const indicadoresNode = (
    <div className="space-y-1.5">
      {/* PA-3.1.2 — Visibilidade de turnos esperados */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Turnos previstos', value: dashboard.slotsLancados, icon: CalendarDays, tom: 'operacional' },
          { label: 'Turnos cobertos', value: dashboard.slotsCobertos, icon: CheckCircle2, tom: 'positive' },
          { label: 'Turnos descobertos', value: dashboard.slotsDescobertos, icon: AlertTriangle, tom: tomTurnosDescobertos },
          { label: 'Cobertura', value: `${dashboard.coberturaPct}%`, icon: Percent, tom: tomCobertura },
        ].map(item => (
          <div key={item.label} className={`rounded-ds-card border border-ds-card-border bg-ds-card-bg p-3 transition-colors motion-reduce:transition-none hover:border-ds-card-interactive-border-hover ${CARD_ACENTO} ${CARD_ACENTO_TONS[item.tom]}`}>
            <div className="flex items-center gap-1.5">
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${CARD_TINT_TONS[item.tom].bg}`}>
                <item.icon className={`h-3 w-3 ${CARD_TINT_TONS[item.tom].fg}`} />
              </span>
              <p className="text-xs text-muted-foreground">{item.label}</p>
            </div>
            <p className="text-2xl font-bold text-ds-kpi-value">{item.value}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total de Atendimentos', value: dashboard.totalAtendimentos, icon: ClipboardList, tom: 'operacional' },
          { label: 'Profissionais Escalados', value: dashboard.totalProfissionais, icon: Users2, tom: 'operacional' },
          { label: 'Pacientes Cobertos', value: dashboard.pacientesCobertos, icon: ShieldCheck, tom: 'positive' },
          { label: 'Pacientes Sem Cobertura', value: dashboard.pacientesSemCobertura, icon: AlertTriangle, tom: tomPacientesSemCobertura },
          { label: 'Horas Programadas', value: `${dashboard.horasProgramadas}h`, icon: Clock, tom: 'operacional' },
          { label: 'Plantões Programados', value: dashboard.plantoesProgramados, icon: CalendarPlus, tom: 'operacional' },
        ].map(item => (
          <div key={item.label} className={`rounded-ds-card border border-ds-card-border bg-ds-card-bg p-3 transition-colors motion-reduce:transition-none hover:border-ds-card-interactive-border-hover ${CARD_ACENTO} ${CARD_ACENTO_TONS[item.tom]}`}>
            <div className="flex items-center gap-1.5">
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${CARD_TINT_TONS[item.tom].bg}`}>
                <item.icon className={`h-3 w-3 ${CARD_TINT_TONS[item.tom].fg}`} />
              </span>
              <p className="text-xs text-muted-foreground">{item.label}</p>
            </div>
            <p className="text-lg font-bold text-ds-kpi-value">{item.value}</p>
          </div>
        ))}
      </div>
      {dashboardRange.start && (
        <p className="text-[11px] text-muted-foreground">
          Calculado para {new Date(`${dashboardRange.start}T12:00:00`).toLocaleDateString('pt-BR')} a {new Date(`${dashboardRange.end}T12:00:00`).toLocaleDateString('pt-BR')}
          {!startDate && !endDate && ' (mês atual — defina um período abaixo para outra janela)'}.
        </p>
      )}
    </div>
  );

  // Filtros — 5 campos reais (Busca, Paciente, Cuidadora, Data Inicial, Data
  // Final) + Limpar Filtros. Não existe um campo "Status" no atendimento
  // (a "Cobertura" exibida na tabela é calculada em memória a partir da
  // grade do paciente e não é filtrável no servidor sem reescrever a
  // paginação — por isso NÃO foi adicionada como filtro, para não fingir uma
  // coluna que o backend não sustenta). Botões de período rápido (Dia/Mês/
  // Ano/60-90-120 dias) continuam acima do grid, como atalho para preencher
  // Data Inicial/Final.
  const filtrosNode = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {PERIODOS_LISTA.map(p => (
          <Button
            key={p.id}
            variant={periodoAtivo === p.id ? 'primary' : 'outline'}
            size="compact"
            className="text-xs"
            onClick={() => aplicarPeriodo(p.id)}
          >
            {p.label}
          </Button>
        ))}
      </div>
      <TableToolbar columns={6}>
        <Field label="Busca">
          {/* Wave 4.5 — o Input legado tinha 36px e ficava 4px mais alto que os
              Selects do DS na mesma fileira. O `SearchInput` já traz o ícone
              dentro da moldura, então some junto o posicionamento absoluto e o
              `pl-9` que disputava padding com o campo. */}
          <SearchInput
            placeholder="Paciente ou profissional..."
            prefix={<Search className="h-4 w-4" />}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </Field>
        <Field label="Paciente">
          <Select value={pacienteFilter} onChange={setPacienteFilter} placeholder="Todos">
              <Select.Option value="todos">Todos</Select.Option>
              {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
          </Select>
        </Field>
        <Field label="Profissional">
          <Select value={cuidadoraFilter} onChange={setCuidadoraFilter} placeholder="Todos">
              <Select.Option value="todos">Todos</Select.Option>
              {cuidadoras.map(c => <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>)}
          </Select>
        </Field>
        <Field label="Data Inicial">
          <DatePicker value={startDate} onChange={value => { setStartDate(value); setPeriodoAtivo('personalizado'); setPage(1); }} />
        </Field>
        <Field label="Data Final">
          <DatePicker value={endDate} onChange={value => { setEndDate(value); setPeriodoAtivo('personalizado'); setPage(1); }} />
        </Field>
      </TableToolbar>
    </div>
  );

  return (
    <>
      <Helmet><title>Escala</title></Helmet>

      <PageLayout
        title="Escala"
        icon={CalendarDays}
        subtitle="Gerencie os atendimentos e acompanhe os resultados financeiros."
        breadcrumbs={VIEW_MODE_LABELS[viewMode] ? [{ label: VIEW_MODE_LABELS[viewMode] }] : null}
        headerActions={headerActionsNode}
        filtros={(
          <div className="space-y-4">
            {viewToggleNode}
            {viewMode === 'tabela' && filtrosNode}
          </div>
        )}
        indicadores={viewMode === 'tabela' ? indicadoresNode : null}
      >
        {/* View Mensal — Calendário */}
        {viewMode === 'mensal' && (
          <CalendarioMensal
            onEdit={handleEditFromCalendario}
            onAdd={handleAddFromCalendario}
            onGerar={() => setGerarEscalaModalOpen(true)}
            hideFinanceiro={hideFinanceiro}
          />
        )}

        {/* View Cobertura — por paciente */}
        {viewMode === 'cobertura' && <CoberturaView />}

        {/* View Por Profissional — agregados do mês */}
        {viewMode === 'profissional' && <ProfissionalView hideFinanceiro={hideFinanceiro} />}

        {/* View Lista — Tabela */}
        {viewMode === 'tabela' && (
          <div className="space-y-4">
            {/* DS-020D: banner de seleção com cor de destaque intencional
                (border-primary/30, bg-primary/5) — não é o Card neutro
                institucional, então só raio e sombra migraram aqui. */}
            {selectedIds.size > 0 && (
              <div className="flex items-center justify-between rounded-ds-card border border-primary/30 bg-primary/5 px-4 py-3">
                <div className="flex items-center gap-3">
                  <CheckSquare className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium text-foreground">
                    {selectedIds.size} atendimento{selectedIds.size !== 1 ? 's' : ''} selecionado{selectedIds.size !== 1 ? 's' : ''}
                  </span>
                  <Button variant="ghost" size="compact" className="text-xs text-muted-foreground" onClick={() => setSelectedIds(new Set())}>
                    Limpar seleção
                  </Button>
                </div>
                <Button variant="danger" size="compact" onClick={() => setDeleteMassaModalOpen(true)}>
                  <Trash2 className="h-4 w-4" /> Excluir {selectedIds.size} registro{selectedIds.size !== 1 ? 's' : ''}
                </Button>
              </div>
            )}

            {/* DS-017: wrapper padronizado nos tokens do DS Card. `bare`
                mantido — a TablePagination continua dentro da mesma caixa
                (mesma regra já aplicada em Despesas/Adiantamentos/
                Competencias/Alertas). O scroller com `maxHeight` fica
                mantido manualmente pelo mesmo motivo: `BaseTable
                stickyHeader` (não-`bare`) geraria SEU PRÓPRIO wrapper
                externo, que empurraria a paginação para fora da caixa — por
                isso a formalização do cabeçalho fixo vem só de
                `BaseTable.Header sticky`, que por design não tem
                acoplamento com o wrapper externo (ver docblock de
                BaseTable.jsx) e funciona independente do `bare`. Mesmo
                valor de `maxHeight` que já era usado aqui manualmente —
                é o mesmo valor que virou o default de `BaseTable`
                (extraído deste arquivo, ver docblock). */}
            <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
              <div className="overflow-auto" style={{ maxHeight: 'calc(100vh - 380px)' }}>
                <BaseTable bare>
                  <BaseTable.Header sticky>
                    <BaseTable.Row className="bg-muted/50">
                      <TableSelectionHeaderCell
                        className="bg-muted/50"
                        checked={data.length > 0 && selectedIds.size === data.length}
                        onCheckedChange={toggleSelectAll}
                      />
                      <BaseTable.Head className="w-10 text-muted-foreground bg-muted/50">#</BaseTable.Head>
                      <BaseTable.Head className="cursor-pointer whitespace-nowrap bg-muted/50" onClick={() => handleSort('data')}>Data <SortIcon field="data" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                      <BaseTable.Head className="cursor-pointer whitespace-nowrap bg-muted/50" onClick={() => handleSort('paciente_id.nome')}>Paciente <SortIcon field="paciente_id.nome" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                      <BaseTable.Head className="cursor-pointer whitespace-nowrap bg-muted/50" onClick={() => handleSort('cuidadora_diurno_id.nome')}>Profissional Diurno <SortIcon field="cuidadora_diurno_id.nome" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                      <BaseTable.Head className="cursor-pointer whitespace-nowrap bg-muted/50" onClick={() => handleSort('cuidadora_noturno_id.nome')}>Profissional Noturno <SortIcon field="cuidadora_noturno_id.nome" sortField={sortFieldBase} sortDir={sortDir} /></BaseTable.Head>
                      <BaseTable.Head className="whitespace-nowrap bg-muted/50">Cobertura</BaseTable.Head>
                      <BaseTable.Head className="whitespace-nowrap bg-muted/50">Status</BaseTable.Head>
                      <BaseTable.Head className="text-right bg-muted/50">Ações</BaseTable.Head>
                    </BaseTable.Row>
                  </BaseTable.Header>
                  <BaseTable.Body>
                    {loading ? (
                      <TableLoading rows={5} columns={9} cellClassName="h-5 w-full" />
                    ) : data.length === 0 ? (
                      <TableEmptyState colSpan={9} title="Nenhum atendimento encontrado com os filtros atuais." />
                    ) : (
                      data.map((row, idx) => {
                        const classif = classificarAtendimento(row, row.expand?.paciente_id);
                        const numero = (page - 1) * perPage + idx + 1;
                        const renderProfissional = (turno, nome, esperado) => (
                          <div className="flex items-center gap-1.5">
                            {nome ? (
                              <span>{nome}</span>
                            ) : esperado ? (
                              <span className="text-destructive font-medium text-xs">Sem cobertura</span>
                            ) : (
                              <span className="text-muted-foreground/50">—</span>
                            )}
                            {esperado && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); setSelectedItem(row); setSubstituicaoTurno(turno); setNewDateModal(null); setFormModalOpen(true); }}
                                      className="text-muted-foreground/60 hover:text-primary transition-colors"
                                    >
                                      <Repeat className="h-3.5 w-3.5" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>{nome ? `Substituir ${turno}` : `Atribuir ${turno}`}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        );
                        return (
                          <ClickableRow
                            key={row.id}
                            record={row}
                            onView={(row) => { setViewItem(row); setViewModalOpen(true); }}
                            className={`hover:bg-muted/40 transition-colors ${selectedIds.has(row.id) ? 'bg-primary/5' : ''} ${classif.cobertura === 'sem_cobertura' ? 'bg-ds-badge-critical-bg' : ''}`}
                          >
                            <TableSelectionCell checked={selectedIds.has(row.id)} onCheckedChange={() => toggleSelect(row.id)} />
                            <BaseTable.Cell className="text-xs text-muted-foreground">{numero}</BaseTable.Cell>
                            <BaseTable.Cell className="font-medium whitespace-nowrap">{row.data ? new Date(row.data).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '-'}</BaseTable.Cell>
                            <BaseTable.Cell className="font-medium">{row.expand?.paciente_id?.nome || '-'}</BaseTable.Cell>
                            <BaseTable.Cell>{renderProfissional('diurno', row.expand?.cuidadora_diurno_id?.nome, classif.diurnoEsperado)}</BaseTable.Cell>
                            <BaseTable.Cell>{renderProfissional('noturno', row.expand?.cuidadora_noturno_id?.nome, classif.noturnoEsperado)}</BaseTable.Cell>
                            <BaseTable.Cell>
                              <Badge tone={TOM_COBERTURA[classif.cobertura] || 'neutral'} className="text-[11px]">
                                {COBERTURA_BADGE_LABELS[classif.cobertura]}
                              </Badge>
                            </BaseTable.Cell>
                            <BaseTable.Cell className="text-sm">
                              <Badge tone={classif.cobertura !== 'completa' ? 'critical' : 'neutral'} className="text-[11px] font-medium">
                                {classif.status}
                              </Badge>
                            </BaseTable.Cell>
                            <TableActions>
                              <div className="flex justify-end gap-1">
                                {/* GAP-ESTADO-001 (CICLO 18): encerramento manual.
                                    Só aparece onde faz sentido operacionalmente —
                                    `finalizado` é terminal (o engine bloqueia a
                                    reabertura) e um `cancelado` não foi realizado.
                                    Ocultar não é a proteção: quem decide é o
                                    `updateRule` de `atendimentos` (admin/coordenação)
                                    e o próprio OperationalStateEngine. */}
                                {podeFinalizar && !['finalizado', 'cancelado'].includes(row.estado || 'previsto') && (
                                  <Button
                                    variant="ghost" size="icon"
                                    title="Finalizar atendimento"
                                    aria-label={`Finalizar atendimento de ${row.expand?.paciente_id?.nome || 'paciente'}`}
                                    disabled={finalizarLoading}
                                    onClick={() => { setSelectedItem(row); setFinalizarModalOpen(true); }}
                                  >
                                    <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                                  </Button>
                                )}
                                <Button variant="ghost" size="icon" onClick={() => { setSelectedItem(row); setSubstituicaoTurno(null); setNewDateModal(null); setFormModalOpen(true); }}>
                                  <Pencil className="h-4 w-4 text-muted-foreground" />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => { setSelectedItem(row); setDeleteModalOpen(true); }}>
                                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                                </Button>
                              </div>
                            </TableActions>
                          </ClickableRow>
                        );
                      })
                    )}
                  </BaseTable.Body>
                </BaseTable>
              </div>
              <TablePagination
                page={page}
                totalPages={totalPages}
                setPage={setPage}
                loading={loading}
                perPage={perPage}
                setPerPage={setPerPage}
                perPageOptions={[20, 50, 100, 500]}
              />
            </div>
          </div>
        )}
      </PageLayout>

      {/* ── Modais (compartilhados por Lista e Calendário) ─────────────────── */}
      <AtendimentoFormModal
        isOpen={formModalOpen}
        onClose={() => { setFormModalOpen(false); setNewDateModal(null); setSubstituicaoTurno(null); }}
        onSuccess={() => { loadData(); loadDashboard(); }}
        initialData={
          selectedItem
            || (newDateModal
              ? { data: newDateModal + 'T12:00:00.000Z', paciente_id: '', cuidadora_diurno_id: '', cuidadora_noturno_id: '' }
              : null)
        }
        substituicaoTurno={substituicaoTurno}
      />

      <AtendimentoFormModal
        isOpen={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        initialData={viewItem}
        readOnly
      />

      <GerarEscalaModal
        isOpen={gerarEscalaModalOpen}
        onClose={() => setGerarEscalaModalOpen(false)}
        onSuccess={() => { loadData(); loadDashboard(); }}
      />

      <BaseConfirmDialog
        isOpen={finalizarModalOpen}
        onClose={() => setFinalizarModalOpen(false)}
        onConfirm={confirmFinalizar}
        loading={finalizarLoading}
        title="Finalizar atendimento"
        confirmLabel="Finalizar"
        loadingLabel="Finalizando..."
        description={selectedItem
          ? `Confirmar que o atendimento de ${selectedItem.expand?.paciente_id?.nome || 'paciente'} em ${format(toLocalNoonDate(selectedItem.data), 'dd/MM/yyyy')} foi realizado e está encerrado? Um atendimento finalizado não pode ser reaberto.`
          : ''}
      />

      <BaseConfirmDialog
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        loading={deleteLoading}
        title="Excluir atendimento"
        description="Tem certeza que deseja excluir este atendimento? Esta ação não pode ser desfeita."
      />

      <BaseConfirmDialog
        isOpen={deleteMassaModalOpen}
        onClose={() => setDeleteMassaModalOpen(false)}
        onConfirm={confirmDeleteMassa}
        loading={deleteLoading}
        title="Excluir atendimentos selecionados"
        description={`Tem certeza que deseja excluir ${selectedIds.size} atendimento(s)? Esta ação não pode ser desfeita.`}
      />
    </>
  );
};

export default EscalaPage;
