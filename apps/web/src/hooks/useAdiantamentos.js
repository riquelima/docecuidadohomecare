
import { useState, useCallback } from 'react';
import { startOfWeek, endOfWeek, format, getISOWeek, startOfMonth, endOfMonth } from 'date-fns';
import { toLocalNoonDate, toLocalNoonISO } from '@/lib/dateUtils';
// F1 — FinancialEngine: FIN-026, FIN-027 delegados ao motor central
import { calcAReceberAdiantamento, calcSalarioPorShifts } from '@/services/financialService';
// A0.3: DAL — acesso via services
import * as cuidadorasSvc from '@/services/cuidadorasService';
import { adiantamentos as adiantSvc, recebimentos as recSvc } from '@/services/financeiroService';
import * as atendSvc from '@/services/atendimentosService';

export const useAdiantamentos = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const calculateWeekRange = (dateString) => {
    if (!dateString) return '';
    const date = toLocalNoonDate(dateString);
    const start = startOfWeek(date, { weekStartsOn: 1 });
    const end = endOfWeek(date, { weekStartsOn: 1 });
    return `${format(start, 'dd/MM')} - ${format(end, 'dd/MM')}`;
  };

  const getWeekNumber = (dateString) => {
    if (!dateString) return 0;
    const date = toLocalNoonDate(dateString);
    return getISOWeek(date);
  };

  const calculateSalarioAtendimentos = async (cuidadoraId, dateString) => {
    if (!cuidadoraId || !dateString) return 0;
    
    try {
      const date = toLocalNoonDate(dateString);
      const start = startOfWeek(date, { weekStartsOn: 1 });
      const end = endOfWeek(date, { weekStartsOn: 1 });
      
      const startStr = format(start, 'yyyy-MM-dd');
      const endStr = format(end, 'yyyy-MM-dd');

      // A0.3: via services (DAL)
      const cuidadora = await cuidadorasSvc.buscarPorId(cuidadoraId);
      const valorDiario = cuidadora.valor_diario || 0;

      // PERF-043: bounded por semana + cuidadora; getList(1, 200) = 1 req HTTP.
      const atendimentos = await atendSvc.listar(200, {
        filter: `data >= "${startStr} 00:00:00" && data <= "${endStr} 23:59:59" && (cuidadora_diurno_id = "${cuidadoraId}" || cuidadora_noturno_id = "${cuidadoraId}")`,
      });

      // BUG-004 / INV-005: fonte única da verdade = snapshot financeiro já
      // persistido no atendimento (valor_pago_diurno/valor_pago_noturno),
      // mesmo padrão já usado em ProfissionalView.jsx. O valor "ao vivo" da
      // cuidadora (valorDiario) só é usado como fallback, por registro, quando
      // o atendimento não tiver snapshot válido (compatibilidade com dados legados).
      let total = 0;
      atendimentos.forEach(at => {
        if (at.cuidadora_diurno_id === cuidadoraId) {
          total += at.valor_pago_diurno > 0
            ? at.valor_pago_diurno
            : calcSalarioPorShifts(1, valorDiario); // fallback legado — F1: FIN-027
        }
        if (at.cuidadora_noturno_id === cuidadoraId) {
          total += at.valor_pago_noturno > 0
            ? at.valor_pago_noturno
            : calcSalarioPorShifts(1, valorDiario); // fallback legado — F1: FIN-027
        }
      });

      return total;
    } catch (err) {
      console.error('Error calculating salary:', err);
      return 0;
    }
  };

  const fetchAdiantamentos = useCallback(async (page = 1, filters = {}, sort = '-data', perPage = 20) => {
    setLoading(true);
    setError(null);
    try {
      let filterStr = [];
      
      if (filters.month) {
        // month is 'yyyy-MM'
        const [year, month] = filters.month.split('-');
        const startDate = new Date(year, parseInt(month) - 1, 1);
        const endDate = endOfMonth(startDate);
        filterStr.push(`data >= "${format(startDate, 'yyyy-MM-dd')} 00:00:00" && data <= "${format(endDate, 'yyyy-MM-dd')} 23:59:59"`);
      }
      
      if (filters.cuidadoraId && filters.cuidadoraId !== 'todos') {
        filterStr.push(`cuidadora_id = "${filters.cuidadoraId}"`);
      }
      
      if (filters.search) {
        filterStr.push(`expand.cuidadora_id.nome ~ "${filters.search}"`);
      }

      // Status filter implementation
      if (filters.status === 'com_adiantamento') {
        filterStr.push(`valor_adiantamento > 0`);
      } else if (filters.status === 'sem_adiantamento') {
        filterStr.push(`valor_adiantamento = 0`);
      }

      // A0.3: via financeiroService.adiantamentos
      const result = await adiantSvc.listarPaginado(page, perPage, {
        filter: filterStr.join(' && '),
        sort: sort,
        expand: 'cuidadora_id',
      });

      // Service já retorna { dados, paginacao } — enriquecer dados com semana_str
      const dados = result.dados.map(item => ({
        ...item,
        semana_str: calculateWeekRange(item.data)
      }));

      return { dados, paginacao: result.paginacao };
    } catch (err) {
      console.error('Error fetching adiantamentos:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getAdiantamentosCurrentMonth = useCallback(async () => {
    try {
      const now = new Date();
      const start = startOfMonth(now);
      const end = endOfMonth(now);
      
      const filterStr = `data >= "${format(start, 'yyyy-MM-dd')} 00:00:00" && data <= "${format(end, 'yyyy-MM-dd')} 23:59:59"`;
      
      // A0.3: contar via service
      const now2 = new Date();
      return adiantSvc.contarNoPeriodo(
        format(startOfMonth(now2), 'yyyy-MM-dd'),
        format(endOfMonth(now2), 'yyyy-MM-dd')
      );
    } catch (err) {
      console.error('Error fetching current month count:', err);
      return 0;
    }
  }, []);

  const checkDuplicate = async (cuidadoraId, dateString) => {
    try {
      const date = toLocalNoonDate(dateString);
      const start = startOfWeek(date, { weekStartsOn: 1 });
      const end = endOfWeek(date, { weekStartsOn: 1 });
      // A0.3: via service
      return adiantSvc.buscarDuplicado(
        cuidadoraId,
        format(start, 'yyyy-MM-dd'),
        format(end, 'yyyy-MM-dd')
      );
    } catch (err) {
      console.error('Error checking duplicate:', err);
      return null;
    }
  };

  const saveAdiantamento = async (payload, id = null) => {
    setLoading(true);
    setError(null);
    try {
      payload.semana = getWeekNumber(payload.data);
      payload.data = toLocalNoonISO(payload.data);

      // F1: FIN-026 → calcAReceberAdiantamento via FinancialEngine
      payload.a_receber = calcAReceberAdiantamento(payload.salario_atendimentos, payload.valor_adiantamento);

      // A0.3: via service
      if (id) {
        return await adiantSvc.atualizar(id, payload);
      } else {
        return await adiantSvc.criar(payload);
      }
    } catch (err) {
      console.error('Error saving adiantamento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteAdiantamento = async (id) => {
    setLoading(true);
    setError(null);
    try {
      await adiantSvc.deletar(id); // A0.3: via service
    } catch (err) {
      console.error('Error deleting adiantamento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    fetchAdiantamentos,
    saveAdiantamento,
    deleteAdiantamento,
    checkDuplicate,
    calculateSalarioAtendimentos,
    getAdiantamentosCurrentMonth,
    calculateWeekRange
  };
};
