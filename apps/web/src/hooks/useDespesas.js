
import { useState, useCallback } from 'react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
// A0.3: DAL — acesso via service
import { despesas as despSvc } from '@/services/financeiroService';

export const useDespesas = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchDespesas = useCallback(async (page = 1, filters = {}, sort = '-data', perPage = 20) => {
    setLoading(true);
    setError(null);
    try {
      let filterStr = [];

      if (filters.month) {
        const [year, month] = filters.month.split('-');
        const startDate = new Date(year, parseInt(month) - 1, 1);
        const endDate = endOfMonth(startDate);
        filterStr.push(`data >= "${format(startDate, 'yyyy-MM-dd')} 00:00:00" && data <= "${format(endDate, 'yyyy-MM-dd')} 23:59:59"`);
      }

      if (filters.categoria && filters.categoria !== 'todos') {
        filterStr.push(`categoria = "${filters.categoria}"`);
      }

      if (filters.search) {
        filterStr.push(`descricao ~ "${filters.search}"`);
      }

      // A0.3: via service — já retorna { dados, paginacao }
      return despSvc.listarPaginado(page, perPage, {
        filter: filterStr.join(' && '),
        sort,
      });
    } catch (err) {
      console.error('Error fetching despesas:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getDespesasPeriodo = useCallback(async (startDate, endDate) => {
    try {
      // A0.3: via service (P-004: bounded por período)
      return despSvc.listarPorPeriodo(
        format(startDate, 'yyyy-MM-dd'),
        format(endDate, 'yyyy-MM-dd')
      );
    } catch (err) {
      console.error('Error fetching despesas periodo:', err);
      return [];
    }
  }, []);

  const saveDespesa = async (payload, id = null) => {
    setLoading(true);
    setError(null);
    try {
      // A0.3: via service
      if (id) {
        return await despSvc.atualizar(id, payload);
      } else {
        return await despSvc.criar(payload);
      }
    } catch (err) {
      console.error('Error saving despesa:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteDespesa = async (id) => {
    setLoading(true);
    setError(null);
    try {
      await despSvc.deletar(id); // A0.3: via service
    } catch (err) {
      console.error('Error deleting despesa:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    fetchDespesas,
    getDespesasPeriodo,
    saveDespesa,
    deleteDespesa
  };
};
