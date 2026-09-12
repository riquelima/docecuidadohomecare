import React, { useState, useEffect, useCallback } from 'react';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { Button, Tag, mapaDeCategorias, Skeleton } from '@/design-system';
import { ArrowUpDown, ChevronLeft, ChevronRight, Users, CalendarCheck2, Clock } from 'lucide-react';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS } from '@/design-system/primitives/Card/Card.classes.js';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import * as atendSvc from '@/services/atendimentosService'; // A0.3: DAL
import { CLASSIFICACAO_ESCALA_OPTIONS, custoCuidadora, HORAS_POR_TURNO } from '@/lib/escalaShared';
import { formatCurrency } from '@/lib/formatters';

// P4: formatCurrency → @/lib/formatters (formatCurrency)

// Wave 6 Fase 1 — swap mecânico p/ DS Tag: Profissão/Classificação é um
// conjunto categórico fechado e não-semântico (não diz nada sobre o ESTADO
// do profissional), então vira Tag/mapaDeCategorias em vez de Badge com cor
// livre. A cor específica muda para a escala própria do Tag (DS-006) — não é
// mais a mesma cor legada de CLASSIFICACAO_ESCALA_COLORS, por design do
// componente.
const CLASSIFICACAO_ESCALA_TAGS = mapaDeCategorias(CLASSIFICACAO_ESCALA_OPTIONS);

const ProfissionalView = ({ hideFinanceiro = false }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [linhas, setLinhas] = useState([]);
  const [sortField, setSortField] = useState('nome');
  const [sortDir, setSortDir] = useState('asc');

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const start = startOfMonth(currentDate);
      const end = endOfMonth(currentDate);
      const startStr = format(start, 'yyyy-MM-dd');
      const endStr = format(end, 'yyyy-MM-dd');

      // PERF-037/037b. A0.3: via services
      const [cuidadoras, atendimentos] = await Promise.all([
        cuidadorasSvc.listarAtivas({ sort: 'nome' }),
        atendSvc.listar(5000, {
          filter: `data >= "${startStr} 00:00:00" && data <= "${endStr} 23:59:59"`,
          fields: 'data,paciente_id,cuidadora_diurno_id,cuidadora_noturno_id,valor_pago_diurno,valor_pago_noturno',
        }),
      ]);

      const agregados = {};
      cuidadoras.forEach(c => {
        agregados[c.id] = {
          cuidadora: c,
          diasTrabalhados: new Set(),
          // Sets por turno garantem contagem única de plantões
          // mesmo que a cuidadora apareça em vários registros do mesmo dia
          plantoesDiurno: new Set(),
          plantoesNoturno: new Set(),
          pacientes: new Set(),
          valorPrevisto: 0,
        };
      });

      atendimentos.forEach(a => {
        const diaStr = a.data.substring(0, 10);

        if (a.cuidadora_diurno_id && agregados[a.cuidadora_diurno_id]) {
          const ag = agregados[a.cuidadora_diurno_id];
          ag.diasTrabalhados.add(diaStr);
          // Valor e contagem: acumula só na primeira vez que esse dia/turno aparece
          const isDiurnoNovo = !ag.plantoesDiurno.has(diaStr);
          ag.plantoesDiurno.add(diaStr);
          if (a.paciente_id) ag.pacientes.add(a.paciente_id);
          if (isDiurnoNovo) {
            ag.valorPrevisto += a.valor_pago_diurno > 0 ? a.valor_pago_diurno : custoCuidadora(ag.cuidadora);
          }
        }
        if (a.cuidadora_noturno_id && agregados[a.cuidadora_noturno_id]) {
          const ag = agregados[a.cuidadora_noturno_id];
          ag.diasTrabalhados.add(diaStr);
          const isNoturnoNovo = !ag.plantoesNoturno.has(diaStr);
          ag.plantoesNoturno.add(diaStr);
          if (a.paciente_id) ag.pacientes.add(a.paciente_id);
          if (isNoturnoNovo) {
            ag.valorPrevisto += a.valor_pago_noturno > 0 ? a.valor_pago_noturno : custoCuidadora(ag.cuidadora);
          }
        }
      });

      const resultado = Object.values(agregados).map(ag => {
        const plantoes = ag.plantoesDiurno.size + ag.plantoesNoturno.size;
        return {
          id: ag.cuidadora.id,
          nome: ag.cuidadora.nome,
          profissao: ag.cuidadora.classificacao_escala || ag.cuidadora.profissao || '-',
          diasTrabalhados: ag.diasTrabalhados.size,
          horasTrabalhadas: plantoes * HORAS_POR_TURNO,
          plantoes,
          pacientesAtendidos: ag.pacientes.size,
          valorPrevisto: ag.valorPrevisto,
        };
      });

      setLinhas(resultado);
    } catch (e) {
      console.error('Erro ao agregar por profissional:', e);
    } finally {
      setLoading(false);
    }
  }, [currentDate]);

  useEffect(() => { carregar(); }, [carregar]);

  const prevMonth = () => setCurrentDate(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const linhasOrdenadas = [...linhas].sort((a, b) => {
    const va = a[sortField], vb = b[sortField];
    const cmp = typeof va === 'string' ? va.localeCompare(vb) : va - vb;
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const totalPlantoes = linhas.reduce((s, l) => s + l.plantoes, 0);
  const totalHoras = linhas.reduce((s, l) => s + l.horasTrabalhadas, 0);

  const Th = ({ field, children, className = '' }) => (
    <BaseTable.Head className={`cursor-pointer whitespace-nowrap ${className}`} onClick={() => handleSort(field)}>
      <div className="flex items-center gap-1">{children} <ArrowUpDown className={`h-3 w-3 ${sortField === field ? 'text-primary' : 'text-muted-foreground/50'}`} /></div>
    </BaseTable.Head>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={prevMonth}><ChevronLeft className="h-5 w-5" /></Button>
        <div className="min-w-[160px] text-center">
          <p className="font-semibold text-foreground capitalize">{format(currentDate, 'MMMM yyyy', { locale: ptBR })}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={nextMonth}><ChevronRight className="h-5 w-5" /></Button>
      </div>

      {/* CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16): os 3 cards
          não tinham ícone nem filete. Categoria = "operação/cobertura"
          (escala/plantão/carga horária de profissionais) — tom `operacional`
          (teal institucional, novo nesta correção), o mesmo nos três por
          serem a mesma família de métrica (regra "cards equivalentes usam a
          mesma taxonomia"). */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className={`rounded-ds-card border border-ds-card-border bg-ds-card-bg p-3 transition-colors motion-reduce:transition-none hover:border-ds-card-interactive-border-hover ${CARD_ACENTO} ${CARD_ACENTO_TONS.operacional}`}>
          <div className="flex items-center gap-1.5">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${CARD_TINT_TONS.operacional.bg}`}>
              <Users className={`h-3.5 w-3.5 ${CARD_TINT_TONS.operacional.fg}`} />
            </span>
            <p className="text-xs text-muted-foreground">Profissionais Escalados</p>
          </div>
          <p className="text-lg font-bold text-ds-kpi-value">{loading ? <Skeleton delay={0} className="h-5 w-8" /> : linhas.filter(l => l.plantoes > 0).length}</p>
        </div>
        <div className={`rounded-ds-card border border-ds-card-border bg-ds-card-bg p-3 transition-colors motion-reduce:transition-none hover:border-ds-card-interactive-border-hover ${CARD_ACENTO} ${CARD_ACENTO_TONS.operacional}`}>
          <div className="flex items-center gap-1.5">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${CARD_TINT_TONS.operacional.bg}`}>
              <CalendarCheck2 className={`h-3.5 w-3.5 ${CARD_TINT_TONS.operacional.fg}`} />
            </span>
            <p className="text-xs text-muted-foreground">Total de Plantões</p>
          </div>
          <p className="text-lg font-bold text-ds-kpi-value">{loading ? <Skeleton delay={0} className="h-5 w-8" /> : totalPlantoes}</p>
        </div>
        <div className={`rounded-ds-card border border-ds-card-border bg-ds-card-bg p-3 transition-colors motion-reduce:transition-none hover:border-ds-card-interactive-border-hover ${CARD_ACENTO} ${CARD_ACENTO_TONS.operacional}`}>
          <div className="flex items-center gap-1.5">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${CARD_TINT_TONS.operacional.bg}`}>
              <Clock className={`h-3.5 w-3.5 ${CARD_TINT_TONS.operacional.fg}`} />
            </span>
            <p className="text-xs text-muted-foreground">Total de Horas</p>
          </div>
          <p className="text-lg font-bold text-ds-kpi-value">{loading ? <Skeleton delay={0} className="h-5 w-8" /> : totalHoras}h</p>
        </div>
      </div>

      {/* Wave 4 (DS-019) — BaseTable substitui Table/TableHeader/TableBody/
          TableRow/TableHead/TableCell; wrappers manuais removidos (a tabela
          é o único conteúdo da caixa). Loading (grade homogênea) migrado
          para TableLoading. O ícone de ordenação próprio (`ArrowUpDown`, em
          vez de `SortIcon`) é uma duplicação já registrada na auditoria —
          não corrigida aqui por estar fora do escopo mecânico desta wave
          (não altera comportamento nem regra de negócio). */}
      <BaseTable>
        <BaseTable.Header>
          <BaseTable.Row className="bg-muted/50">
            <Th field="nome">Profissional</Th>
            <BaseTable.Head>Profissão / Classificação</BaseTable.Head>
            <Th field="diasTrabalhados" className="text-right">Dias Trabalhados</Th>
            <Th field="horasTrabalhadas" className="text-right">Horas Trabalhadas</Th>
            <Th field="plantoes" className="text-right">Plantões</Th>
            <Th field="pacientesAtendidos" className="text-right">Pacientes Atendidos</Th>
            {!hideFinanceiro && <Th field="valorPrevisto" className="text-right">Valor Previsto</Th>}
          </BaseTable.Row>
        </BaseTable.Header>
        <BaseTable.Body>
          {loading ? (
            <TableLoading rows={6} columns={hideFinanceiro ? 6 : 7} cellClassName="h-5 w-full" />
          ) : linhasOrdenadas.length === 0 ? (
            <TableEmptyState colSpan={7} title="Nenhum profissional ativo encontrado." />
          ) : (
            linhasOrdenadas.map(l => (
              <BaseTable.Row key={l.id} className={`hover:bg-muted/40 transition-colors ${l.plantoes === 0 ? 'opacity-50' : ''}`}>
                <BaseTable.Cell className="font-medium">{l.nome}</BaseTable.Cell>
                <BaseTable.Cell>
                  <Tag category={CLASSIFICACAO_ESCALA_TAGS[l.profissao] ?? 1}>{l.profissao}</Tag>
                </BaseTable.Cell>
                <BaseTable.Cell className="text-right">{l.diasTrabalhados}</BaseTable.Cell>
                <BaseTable.Cell className="text-right">{l.horasTrabalhadas}h</BaseTable.Cell>
                <BaseTable.Cell className="text-right">{l.plantoes}</BaseTable.Cell>
                <BaseTable.Cell className="text-right">{l.pacientesAtendidos}</BaseTable.Cell>
                {!hideFinanceiro && <BaseTable.Cell className="text-right font-medium">{formatCurrency(l.valorPrevisto)}</BaseTable.Cell>}
              </BaseTable.Row>
            ))
          )}
        </BaseTable.Body>
      </BaseTable>
      <p className="text-xs text-muted-foreground">Horas estimadas com base em plantões de {HORAS_POR_TURNO}h (padrão 12x36). Valor previsto usa o valor pago registrado na substituição quando houver, senão o custo padrão do profissional.</p>
    </div>
  );
};

export default ProfissionalView;
