
import { useState, useCallback } from 'react';
// A0.3: DAL — acesso via service
import * as alertasSvc from '@/services/alertasService';

export const useAlertas = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchAlertas = useCallback(async (page = 1, filters = {}, sort = '-created', perPage = 20) => {
    setLoading(true);
    setError(null);
    try {
      let filterStr = [];
      
      if (filters.tipo && filters.tipo !== 'todos') {
        filterStr.push(`tipo = "${filters.tipo}"`);
      }
      
      if (filters.status && filters.status !== 'todos') {
        filterStr.push(`status = "${filters.status}"`);
      }

      if (filters.startDate) {
        filterStr.push(`created >= "${filters.startDate} 00:00:00"`);
      }
      
      if (filters.endDate) {
        filterStr.push(`created <= "${filters.endDate} 23:59:59"`);
      }

      if (filters.search) {
        filterStr.push(`descricao ~ "${filters.search}"`);
      }

      // A0.3: via service — já retorna { dados, paginacao }
      return alertasSvc.listarPaginado(page, perPage, {
        filter: filterStr.join(' && '),
        sort,
      });
    } catch (err) {
      console.error('Error fetching alertas:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getAlertasCount = useCallback(async () => {
    // GL-002-R1 (GL002-ALT-004): contagem PRECISA por `totalItems` (uma
    // consulta count-only por tipo) em vez de contar em memória a lista
    // `listarAtivos` truncada em 500 — que subcontava silenciosamente acima
    // de 500 ativos (homologação: 4.358 ativos exibiam números derivados de
    // no máximo 500). Todos os tipos reais do select `alertas.tipo`.
    const TIPOS_ALERTA = [
      'pagamento_cuidadora',
      'recebimento_cliente',
      'adiantamento',
      'margem_baixa',
      'documento_vencido',
      'documento_a_vencer',
      'escala_sem_cobertura',
      'escala_conflito_cuidadora',
      'despesa_recorrente',
    ];
    try {
      return await alertasSvc.contarAtivosPorTipo(TIPOS_ALERTA);
    } catch (err) {
      console.error('Error fetching alerts count:', err);
      return Object.fromEntries(TIPOS_ALERTA.map((t) => [t, 0]));
    }
  }, []);

  const updateAlertStatus = async (id, status) => {
    setLoading(true);
    setError(null);
    try {
      // A0.3: via service
      const result = await alertasSvc.atualizarStatus(id, status);
      return result;
    } catch (err) {
      console.error('Error updating alert status:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteAlerta = async (id) => {
    setLoading(true);
    setError(null);
    try {
      await alertasSvc.deletar(id); // A0.3: via service
    } catch (err) {
      console.error('Error deleting alert:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    fetchAlertas,
    getAlertasCount,
    updateAlertStatus,
    deleteAlerta
  };
};
