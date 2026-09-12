
import { useState, useCallback } from 'react';
import { format, subMonths, startOfMonth, endOfMonth, parseISO } from 'date-fns';
// A0.3: DAL — acesso via service
import * as atendSvc from '@/services/atendimentosService';
import { ptBR } from 'date-fns/locale';
// F1/F1.1 — FinancialEngine: cálculos delegados ao motor central
import {
  calcReceitaBruta,
  calcCustoTotalAtendimentos,
  calcMargemBruta,
  calcLucroLiquido,
  calcMargemMensalPercent,
  calcMargemPorPaciente,
  calcMargemPorCuidadora,
  calcImpostosEstimados,
} from '@/services/financialService';

export const useFinancialAnalysis = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchAtendimentosFiltered = useCallback(async (selectedMonth) => {
    setLoading(true);
    setError(null);
    try {
      // Base date calculations
      const [year, month] = selectedMonth.split('-');
      const currentMonthDate = new Date(year, parseInt(month) - 1, 1);
      
      // Calculate 6 months window for charts
      const sixMonthsAgo = subMonths(currentMonthDate, 5); // 5 months ago + current month = 6
      const startDate = startOfMonth(sixMonthsAgo);
      const endDate = endOfMonth(currentMonthDate);

      const filterStr = `data >= "${format(startDate, 'yyyy-MM-dd')} 00:00:00" && data <= "${format(endDate, 'yyyy-MM-dd')} 23:59:59"`;

      // PERF-045: 6 meses com filtro; 1 req HTTP. A0.3: via service
      const records = await atendSvc.listar(30000, {
        filter: filterStr,
        expand: 'paciente_id,cuidadora_diurno_id,cuidadora_noturno_id',
      });

      return { records, currentMonthDate };
    } catch (err) {
      console.error('Error fetching financial data:', err);
      setError(err.message);
      return { records: [], currentMonthDate: new Date() };
    } finally {
      setLoading(false);
    }
  }, []);

  const calculateKPIs = (data, despesasTotal = 0) => {
    // F1: FIN-001, FIN-002, FIN-003, FIN-004, FIN-005, FIN-006 → FinancialEngine.calculator
    const receitaBruta        = calcReceitaBruta(data);
    const custoTotal          = calcCustoTotalAtendimentos(data);
    const margem              = calcMargemBruta(receitaBruta, custoTotal);
    const lucro               = calcLucroLiquido(margem.valor, despesasTotal, receitaBruta);

    return {
      receitaBruta,
      custoTotal,
      margemBruta:          margem.valor,
      margemBrutaPercent:   margem.percentual,
      despesasTotal,
      lucroLiquido:         lucro.valor,
      lucroLiquidoPercent:  lucro.percentual,
    };
  };

  const getMonthlyData = (allData, currentMonthDate) => {
    const monthlyMap = new Map();
    
    // Initialize map for last 6 months to ensure zeros are present
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(currentMonthDate, i);
      const key = format(d, 'yyyy-MM');
      const label = format(d, 'MMM', { locale: ptBR });
      monthlyMap.set(key, { monthKey: key, month: label.charAt(0).toUpperCase() + label.slice(1), receita: 0, custo: 0 });
    }

    allData.forEach(item => {
      const d = parseISO(item.data);
      const key = format(d, 'yyyy-MM');
      if (monthlyMap.has(key)) {
        const current = monthlyMap.get(key);
        current.receita += (item.faturamento || 0);
        current.custo += (item.custo_total || 0);
      }
    });

    return Array.from(monthlyMap.values()).map(m => {
      // F1.1: FIN-003, FIN-032 → calcMargemBruta / calcMargemMensalPercent
      const margemObj    = calcMargemBruta(m.receita, m.custo);
      const margem       = margemObj.valor;
      const margemPercent = calcMargemMensalPercent(m.receita, m.custo);
      return { ...m, margem, margemPercent, lucro: margem };
    });
  };

  const getPatientAnalysis = (currentMonthData) => {
    const map = new Map();

    currentMonthData.forEach(item => {
      if (!item.expand?.paciente_id) return;
      const p = item.expand.paciente_id;
      
      if (!map.has(p.id)) {
        map.set(p.id, { id: p.id, nome: p.nome, totalAtendimentos: 0, faturamento: 0, custo: 0 });
      }
      
      const current = map.get(p.id);
      current.totalAtendimentos += 1;
      current.faturamento += (item.faturamento || 0);
      current.custo += (item.custo_total || 0);
    });

    return Array.from(map.values()).map(p => {
      // F1: FIN-029 → FinancialEngine.calculator
      const r = calcMargemPorPaciente(p.faturamento, p.custo);
      return { ...p, ...r };
    });
  };

  const getCaregiverAnalysis = (currentMonthData) => {
    const map = new Map();

    // C-02 fix (Sprint 7): usa os valores snapshotados no atendimento (valor_pago_diurno /
    // valor_pago_noturno) em vez dos valores atuais do cadastro da cuidadora.
    // Isso garante que reajustes futuros não distorçam o histórico financeiro.
    const addCaregiver = (cuidadora, custoSnapshot, item) => {
      if (!cuidadora) return;

      if (!map.has(cuidadora.id)) {
        map.set(cuidadora.id, { id: cuidadora.id, nome: cuidadora.nome, totalAtendimentos: 0, custo: 0, faturamentoGerado: 0 });
      }

      const current = map.get(cuidadora.id);
      current.totalAtendimentos += 1;
      current.custo += (custoSnapshot || 0);

      // Distribui faturamento proporcionalmente entre as cuidadoras do atendimento.
      const divisor = (item.cuidadora_diurno_id && item.cuidadora_noturno_id) ? 2 : 1;
      current.faturamentoGerado += ((item.faturamento || 0) / divisor);
    };

    currentMonthData.forEach(item => {
      addCaregiver(item.expand?.cuidadora_diurno_id,  item.valor_pago_diurno,  item);
      addCaregiver(item.expand?.cuidadora_noturno_id, item.valor_pago_noturno, item);
    });

    return Array.from(map.values()).map(c => {
      // F1: FIN-030, FIN-031 → FinancialEngine.calculator
      const r = calcMargemPorCuidadora(c.faturamentoGerado, c.custo);
      return { ...c, ...r };
    });
  };

  const getCostDistribution = (kpiData, aliquotaImposto = null) => {
    // F1: FIN-028 → FinancialEngine.calculator (alíquota configurável, fallback 15%)
    const impostos = calcImpostosEstimados(kpiData.receitaBruta, aliquotaImposto);
    return [
      { name: 'Custo com Profissionais', value: kpiData.custoTotal, fill: '#B45C5C' },
      { name: `Impostos/Taxas (Est. ${impostos.aliquota}%)`, value: impostos.valor, fill: '#9ca3af' },
    ];
  };

  return {
    loading,
    error,
    fetchAtendimentosFiltered,
    calculateKPIs,
    getMonthlyData,
    getPatientAnalysis,
    getCaregiverAnalysis,
    getCostDistribution,
  };
};

export default useFinancialAnalysis;
