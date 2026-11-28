import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { Badge, Button, Select, Skeleton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
import { ChevronLeft, ChevronRight, CheckCircle2, AlertTriangle, XCircle, HelpCircle } from 'lucide-react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
// SYNC HARDENING (Night Shift, 27/08/2026) — achado investigado (CHECKPOINT-08
// documentou 'Cannot read properties of undefined (reading 'preprocessor')'
// como bug FUNCIONAL pré-existente; causa raiz real, confirmada nesta missão
// lendo node_modules/date-fns/format.js:392 (`locale.localize.preprocessor`):
// NÃO é um bug de produção — é um artefato do MOCK de teste
// (`vi.mock('date-fns/locale', () => ({ ptBR: {} }))`, necessário para evitar o
// hang de transformar o barrel gigante `date-fns/locale` inteiro em ambiente de
// teste). Correção de causa raiz: importar o subpath individual
// `date-fns/locale/pt-BR` (bem menor, mesmo objeto `ptBR` real, sem o barrel) em
// vez do barrel `date-fns/locale` — resolve os DOIS problemas ao mesmo tempo (o
// hang de transform E o erro de render), e elimina a necessidade do mock
// incompleto no teste (ver CoberturaView.realtime.test.jsx).
import { ptBR } from 'date-fns/locale/pt-BR';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import * as atendSvc from '@/services/atendimentosService'; // A0.3: DAL
import { calcularCobertura } from '@/lib/escalaShared';
// FASE 5 — REALTIME FOUNDATION (integração mínima Escalas/Cobertura,
// Night Shift 26/08/2026). Auditoria de código (não suposição) confirmou:
//   - `atendimentos` é a collection real dos plantões (Cuidadora+Data+
//     Turno) — `escalas_padrao` é só o PADRÃO/template recorrente, não o
//     registro do plantão em si (ver atendimentosService.js/escalasService.js).
//   - Toda escrita real em `atendimentos` passa por `workflowExecutor.js`
//     (geração de escala, cobertura/substituição, cancelamento, alta/óbito)
//     — nenhuma UI escreve direto nesta collection.
//   - Regra de API real (pb_migrations/1782000002_019_rbac_roles_and_rules.js):
//     list/view = admin|coordenacao|financeiro|enfermagem|comercial|rh|
//     visualizacao (NÃO inclui 'cuidador'); write = admin|coordenacao.
//     A rota `/escala` no frontend (lib/roles.js) já é mais restritiva
//     (admin|coordenacao apenas) — discrepância pré-existente, documentada
//     em CHECKPOINT-05, fora do escopo desta integração (diretiva #19).
import { useRealtimeSubscription } from '@/hooks/useRealtimeSubscription';
import { createSequenceGuard } from '@/lib/realtimeFoundation/sequenceGuard';
import { logInfo, logAviso } from '@/lib/realtimeFoundation/logger';

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual das
// classNames abaixo; vocabulário em si intocado). NOTA: a chave "coberto"
// aqui e "completa" em escalaShared.js nomeiam o mesmo conceito com termos
// diferentes — discrepância pré-existente, fora do escopo mecânico da Fase 1.
const STATUS_CONFIG = {
  coberto:        { label: 'Coberto',              icon: CheckCircle2,  tone: 'positive' },
  parcial:        { label: 'Parcialmente Coberto',  icon: AlertTriangle, tone: 'attention' },
  sem_cobertura:  { label: 'Sem Cobertura',         icon: XCircle,       tone: 'critical' },
  sem_config:     { label: 'Sem Configuração',      icon: HelpCircle,    tone: 'neutral' },
};

// FASE 5 — burst de eventos Realtime da MESMA rajada (ex.: geração de
// escala cria dezenas de `atendimentos` em sequência — um evento por
// registro) são coalescidos numa única busca. Isto NÃO é o hack proibido
// pela diretiva #15 (setTimeout/polling para MASCARAR falha de sync) — é
// debounce de um sinal Realtime já recebido de verdade, evitando N buscas
// completas redundantes disparadas por UMA mudança real de dados.
const DEBOUNCE_REFETCH_MS = 400;

const CoberturaView = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [linhas, setLinhas] = useState([]);
  const [statusFilter, setStatusFilter] = useState('todos');

  // FASE 5 — guard de sequência (política POC4, `sequenceGuard.js`): uma
  // instância por componente, nunca compartilhada. Garante que uma
  // resposta MAIS ANTIGA de `carregar()` nunca sobrescreva uma MAIS NOVA
  // quando duas chamadas se sobrepõem (ex.: troca de mês + evento
  // Realtime quase simultâneos) — sem isso, "último a terminar vence" em
  // vez de "último a começar vence", violando a diretiva #9 (PocketBase =
  // fonte de verdade; nunca aplicar resposta obsoleta por cima do estado
  // atual).
  const guardRef = useRef(createSequenceGuard());

  const carregar = useCallback(async () => {
    const geracao = guardRef.current.next();
    setLoading(true);
    try {
      const start = startOfMonth(currentDate);
      const end = endOfMonth(currentDate);
      const startStr = format(start, 'yyyy-MM-dd');
      const endStr = format(end, 'yyyy-MM-dd');

      // PERF-033/033b. A0.3: via services
      const [pacientes, atendimentos] = await Promise.all([
        pacientesSvc.listarAtivos({ sort: 'nome' }),
        atendSvc.listar(5000, {
          filter: `data >= "${startStr} 00:00:00" && data <= "${endStr} 23:59:59"`,
          fields: 'paciente_id,data,cuidadora_diurno_id,cuidadora_noturno_id',
        }),
      ]);

      // FASE 5: se uma chamada MAIS NOVA a `carregar()` já começou entre o
      // disparo desta busca e sua resposta, esta resposta está obsoleta —
      // descarta sem tocar no estado. A versão mais recente já está a
      // caminho (ou já aplicou seu próprio resultado).
      if (!guardRef.current.isCurrent(geracao)) return;

      const resultado = calcularCobertura(pacientes, atendimentos, startStr, endStr);
      resultado.sort((a, b) => a.paciente.nome.localeCompare(b.paciente.nome));
      setLinhas(resultado);
      // Observabilidade (diretiva #12): confirma que o refetch pós-evento
      // Realtime de fato concluiu e atualizou a UI — só a CONTAGEM de
      // linhas, nunca dados de paciente/cuidadora.
      logInfo('Cobertura recarregada', { linhas: resultado.length });
    } catch (e) {
      if (!guardRef.current.isCurrent(geracao)) return; // resposta obsoleta — outra já está em voo/concluída
      console.error('Erro ao calcular cobertura:', e);
      logAviso('Falha ao recarregar cobertura', { erro: e?.message });
    } finally {
      if (guardRef.current.isCurrent(geracao)) setLoading(false);
    }
  }, [currentDate]);

  useEffect(() => { carregar(); }, [carregar]);

  // FASE 5 — REALTIME FOUNDATION: assina a collection `atendimentos`
  // (fonte real dos plantões). O payload do evento (`action`/`record`)
  // NUNCA é lido nem usado como estado — serve só de SINAL para refazer a
  // busca do zero no PocketBase, que continua sendo a única fonte de
  // verdade (diretiva #9). Cobre create/update/delete de qualquer
  // atendimento: geração de escala (`publicarEventosGeracao`), cobertura/
  // substituição (`publicarResultadoCobertura`) e cancelamento avulso ou
  // por alta/óbito/suspensão (`OperationalStateEngine`/`publicarEventosAlta`
  // e afins) — todos os três caminhos reais de mutação identificados na
  // auditoria de `workflowExecutor.js`.
  //
  // SYNC HARDENING (Night Shift, 27/08/2026) — achado novo (SYNC-HARDENING-01
  // §2/§3): esta página nunca assinava `pacientes`, apesar de
  // `pacientesSvc.listarAtivos()` (a base do cálculo de cobertura acima)
  // depender diretamente dela — confirmado em código: os handlers de ciclo de
  // vida de `workflowEngine/workflowExecutor.js` gravam
  // `pb.collection('pacientes').update({ status })` para alta/óbito/suspensão/
  // internação/reativação. Sem esta assinatura, uma mudança de estado do
  // paciente não convergia em tempo real nesta página.
  //
  // CORREÇÃO DE FATO (C23): este comentário atribuía a escrita a
  // `operationalStateEngine/validator.js`. Isso é falso — `alterarEstadoPaciente`
  // grava `estado_operacional` (não `status`) e não tem NENHUM chamador em
  // produção. A necessidade da assinatura permanece; só a justificativa estava
  // errada, e apontava para um motor que nunca escreveu nada aqui (mesmo gap corrigido,
  // no mesmo commit, em `CoverageProvider.js` do Smart Header). Handler
  // compartilhado + timer de debounce compartilhado — uma rajada em
  // qualquer uma das duas coleções gera no máximo 1 refetch, nunca 2
  // (evita duplicação, ver diretiva #11 da missão).
  const refetchTimeoutRef = useRef(null);

  const agendarRefetchCobertura = useCallback((origem) => {
    logInfo('Evento Realtime recebido — refetch de cobertura agendado', {
      consumidor: 'CoberturaView',
      origem,
    });
    if (refetchTimeoutRef.current) clearTimeout(refetchTimeoutRef.current);
    refetchTimeoutRef.current = setTimeout(() => {
      refetchTimeoutRef.current = null;
      carregar();
    }, DEBOUNCE_REFETCH_MS);
  }, [carregar]);

  useRealtimeSubscription('atendimentos', '*', () => agendarRefetchCobertura('atendimentos'));
  useRealtimeSubscription('pacientes', '*', () => agendarRefetchCobertura('pacientes'));

  // Limpa o timer de debounce pendente no unmount — evita `setLinhas()`
  // após desmontagem e um timer órfão chamando `carregar()` de um
  // componente que já saiu de tela.
  useEffect(() => () => {
    if (refetchTimeoutRef.current) {
      clearTimeout(refetchTimeoutRef.current);
      refetchTimeoutRef.current = null;
    }
  }, []);

  const prevMonth = () => setCurrentDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  const visiveis = statusFilter === 'todos' ? linhas : linhas.filter(l => l.status === statusFilter);

  const totais = linhas.reduce((acc, l) => { acc[l.status] = (acc[l.status] || 0) + 1; return acc; }, {});

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={prevMonth}><ChevronLeft className="h-5 w-5" /></Button>
          <div className="min-w-[160px] text-center">
            <p className="font-semibold text-foreground capitalize">{format(currentDate, 'MMMM yyyy', { locale: ptBR })}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={nextMonth}><ChevronRight className="h-5 w-5" /></Button>
        </div>
        <div className="w-56">
          <Select value={statusFilter} onChange={setStatusFilter}>
              <Select.Option value="todos">Todos os pacientes</Select.Option>
              {Object.entries(STATUS_CONFIG).map(([k, c]) => <Select.Option key={k} value={k}>{c.label}</Select.Option>)}
          </Select>
        </div>
      </div>

      {/* CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16): card de
          contagem clicável — precisa de filete + ícone na cor do filete
          (regras 2/4/5). `c.tone` já é o vocabulário certo (positive/
          attention/critical); "neutral" (Sem Configuração) não é uma chave
          de `CARD_ACENTO_TONS` — cai no padrão institucional genérico
          (`CARD_TOM_GENERICO`, = info/azul), não fica sem filete. */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(STATUS_CONFIG).map(([k, c]) => {
          const Icon = c.icon;
          const tom = CARD_ACENTO_TONS[c.tone] ? c.tone : CARD_TOM_GENERICO;
          const tinta = CARD_TINT_TONS[tom];
          return (
            <button key={k} onClick={() => setStatusFilter(statusFilter === k ? 'todos' : k)}
              className={`rounded-ds-card border border-ds-card-border bg-ds-card-bg p-3 text-left transition-colors motion-reduce:transition-none hover:border-ds-card-interactive-border-hover ${CARD_ACENTO} ${CARD_ACENTO_TONS[tom]} ${statusFilter === k ? 'ring-2 ring-primary' : ''}`}>
              <div className={`flex items-center gap-1.5 text-xs text-muted-foreground`}>
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${tinta.bg}`}>
                  <Icon className={`h-3.5 w-3.5 ${tinta.fg}`} />
                </span>
                {c.label}
              </div>
              <span className="block text-lg font-bold text-ds-kpi-value">{loading ? <Skeleton delay={0} className="h-5 w-8" /> : (totais[k] || 0)}</span>
            </button>
          );
        })}
      </div>

      {/* Wave 4 (DS-019) — BaseTable substitui Table/TableHeader/TableBody/
          TableRow/TableHead/TableCell; wrapper manual removido (a tabela é
          o único conteúdo da caixa). Loading migrado para TableLoading com
          columnClassNames — preserva as 3 formas de skeleton por coluna. */}
      <BaseTable>
        <BaseTable.Header>
          <BaseTable.Row className="bg-muted/50">
            <BaseTable.Head>Paciente</BaseTable.Head>
            <BaseTable.Head>Cobertura</BaseTable.Head>
            <BaseTable.Head className="text-right">Turnos Cobertos / Esperados no Mês</BaseTable.Head>
          </BaseTable.Row>
        </BaseTable.Header>
        <BaseTable.Body>
          {loading ? (
            <TableLoading rows={6} columns={3} columnClassNames={['h-5 w-40', 'h-6 w-28 rounded-full', 'h-5 w-16 ml-auto']} />
          ) : visiveis.length === 0 ? (
            <TableEmptyState colSpan={3} title="Nenhum paciente encontrado para este filtro." />
          ) : (
            visiveis.map(l => {
              const c = STATUS_CONFIG[l.status];
              const Icon = c.icon;
              return (
                <BaseTable.Row key={l.paciente.id} className="hover:bg-muted/40 transition-colors">
                  <BaseTable.Cell className="font-medium">{l.paciente.nome}</BaseTable.Cell>
                  <BaseTable.Cell>
                    <Badge tone={c.tone} icon={<Icon className="h-3 w-3" />}>{c.label}</Badge>
                  </BaseTable.Cell>
                  <BaseTable.Cell className="text-right text-muted-foreground">
                    {l.status === 'sem_config' ? '—' : `${l.cobertos} / ${l.esperados}`}
                  </BaseTable.Cell>
                </BaseTable.Row>
              );
            })
          )}
        </BaseTable.Body>
      </BaseTable>
    </div>
  );
};

export default CoberturaView;
