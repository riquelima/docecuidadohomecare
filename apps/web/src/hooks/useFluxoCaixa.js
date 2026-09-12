
import { useState, useCallback } from 'react';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
// F1 — FinancialEngine: FIN-018 a FIN-024 delegados ao motor central
import { calcFluxoCaixaMes } from '@/services/financialService';
// A0.3: DAL — acesso via services
import { recebimentos as recSvc, pagamentos as pagSvc, adiantamentos as adiantSvc, despesas as despSvc } from '@/services/financeiroService';

export const useFluxoCaixa = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Returns monthly consolidated cash flow for the last N months (default 6)
  //
  // TASK-FIN-026: eliminada a dependência estrutural do campo legado `mes`
  // ("MM/yyyy", texto livre). Recebimentos/Pagamentos agora são buscados por
  // uma janela de DATA REAL (`data_criacao`, autodate presente em 100% dos
  // registros, novos e legados) — exatamente o mesmo padrão que já era usado
  // aqui para adiantamentos/despesas (filtrar por `data`, depois agrupar em
  // memória por mês). `mesKey`/`mesLabel` continuam existindo, mas agora são
  // apenas uma CHAVE DE AGRUPAMENTO DE EXIBIÇÃO derivada da data real —
  // nunca mais um predicado de consulta contra uma coluna armazenada.
  // Nenhum atendimento, competência ou snapshot é consultado aqui (nem era,
  // antes desta tarefa) — Fluxo de Caixa depende exclusivamente de
  // recebimentos_clientes/pagamentos_cuidadoras/adiantamentos/despesas.
  const getFluxoCaixaMensal = useCallback(async (monthsBack = 6) => {
    setLoading(true);
    setError(null);
    try {
      const now = new Date();
      const months = [];
      for (let i = monthsBack - 1; i >= 0; i--) {
        const d = subMonths(now, i);
        months.push({
          key: format(d, 'MM/yyyy'),
          label: format(d, 'MMM/yy', { locale: ptBR }),
          date: d
        });
      }

      const startDate = startOfMonth(months[0].date);
      const endDate = endOfMonth(months[months.length - 1].date);
      const startStr = format(startDate, 'yyyy-MM-dd');
      const endStr = format(endDate, 'yyyy-MM-dd');

      // TASK-FIN-026: janela de data real (data_criacao) — substitui o antigo
      // filtro por `mes = "MM/yyyy"`. Mesmo formato de filtro já usado abaixo
      // para adiantamentos/despesas, agora uniforme para as 4 fontes.
      const periodoFilter = `data_criacao >= "${startStr} 00:00:00" && data_criacao <= "${endStr} 23:59:59"`;
      // PERF-008: 1 req HTTP por query; bounded por período. A0.3: via services
      const [recebimentos, pagamentos, adiantamentos, despesas] = await Promise.all([
        recSvc.listar(1000, { filter: periodoFilter }),
        pagSvc.listar(1000, { filter: periodoFilter }),
        adiantSvc.listar(500, { filter: `data >= "${startStr} 00:00:00" && data <= "${endStr} 23:59:59"` }),
        despSvc.listarPorPeriodo(startStr, endStr),
      ]);

      // F1: FIN-018 a FIN-024 → FinancialEngine.calculator (calcFluxoCaixaMes)
      // Campos reais: total_recebido = valor já recebido | valor_receber = valor faturado/previsto
      // TASK-FIN-026: agrupamento por mês agora feito 100% em memória, a
      // partir da data real de cada registro — igual ao que já era feito
      // para adiantamentos/despesas (nunca mais via `r.mes === mesKey`).
      const result = months.map(m => {
        const recebimentosMes = recebimentos.filter(
          r => format(new Date(r.data_criacao), 'MM/yyyy') === m.key
        );
        const pagamentosMes = pagamentos.filter(
          p => format(new Date(p.data_criacao), 'MM/yyyy') === m.key
        );
        const adiantamentosMes = adiantamentos.filter(
          a => format(new Date(a.data), 'MM/yyyy') === m.key
        );
        const despesasMes = despesas.filter(
          d => format(new Date(d.data), 'MM/yyyy') === m.key
        );
        return calcFluxoCaixaMes(recebimentosMes, pagamentosMes, adiantamentosMes, despesasMes, m.key, m.label);
      });

      // PERF-008b: pendências totais em aberto — bounded por registros não quitados. A0.3: via services
      // GL-003 Onda 8: `&& vigente = true` — evita somar, nos totais "a
      // receber"/"a pagar" em aberto, uma versão de Recebimento/Pagamento já
      // superseded por uma reabertura+refechamento da Competência (achado
      // real do GL-003 Onda 7). Não altera o agrupamento mensal histórico
      // logo abaixo (`periodoFilter`), que continua fora deste escopo.
      const [pendentesReceber, pendentesPagar] = await Promise.all([
        recSvc.listar(1000, { filter: 'status != "recebido" && vigente = true', fields: 'saldo_receber' }),
        pagSvc.listar(1000, { filter: 'status != "pago" && vigente = true', fields: 'saldo_pagar' }),
      ]);
      const totalAReceber = pendentesReceber.reduce((sum, r) => sum + (r.saldo_receber || 0), 0);
      const totalAPagar = pendentesPagar.reduce((sum, p) => sum + (p.saldo_pagar || 0), 0);

      return { mensal: result, totalAReceber, totalAPagar };
    } catch (err) {
      console.error('Error calculating fluxo de caixa:', err);
      setError(err.message);
      return { mensal: [], totalAReceber: 0, totalAPagar: 0 };
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, error, getFluxoCaixaMensal };
};
