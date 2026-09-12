
import { useState, useCallback } from 'react';
// A0.3: DAL — acesso via services
import { reajustes as reajSvc } from '@/services/contratosService';
import * as pacientesSvc from '@/services/pacientesService';
import { uiFeedbackService } from '@/lib/uiFeedbackService';

export const useReajustes = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchReajustes = useCallback(async (page = 1, filters = {}, sort = '-data_reajuste') => {
    setLoading(true);
    setError(null);
    try {
      let filterStr = [];

      if (filters.pacienteId && filters.pacienteId !== 'todos') {
        filterStr.push(`paciente_id = "${filters.pacienteId}"`);
      }

      // A0.3: via service — já retorna { dados, paginacao }
      return reajSvc.listarPaginado(page, 15, {
        filter: filterStr.join(' && '),
        sort,
        expand: 'paciente_id',
      });
    } catch (err) {
      console.error('Error fetching reajustes:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const saveReajuste = async (payload, id = null) => {
    setLoading(true);
    setError(null);
    try {
      // W1.1: criação de reajuste → REAJUSTE_CONTRATUAL via WorkflowEngine
      // O WFE persiste o reajuste E atualiza o valor_diario do paciente atomicamente
      if (!id) {
        try {
          const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
          // CERT-FIN-001 (investigado — NÃO é defeito): este chamador envia
          // `valorNovo`, enquanto os 4 handlers do workflow leem
          // `ctx.novoValor`. Suspeita inicial de bug real (payload gravado
          // como null/NaN), mas `workflowContext.js` (construtor do contexto
          // usado por TODO chamador de `executar()`) já normaliza ambas as
          // grafias há tempo: `novoValor: dados.novoValor ?? dados.valorNovo
          // ?? null` — mesmo padrão de tolerância de nomes já documentado
          // ali para outros campos (BUGFIX-002/BUGFIX-003). Confirmado via
          // teste real (`cert-fin-001.real.test.js`, Processo 10) que o
          // reajuste é persistido e `pacientes.valor_diario` é atualizado
          // corretamente com a grafia `valorNovo` tal como está aqui. Mantida
          // a chave original — nenhuma alteração necessária.
          const wfRes = await wfe.executar(WORKFLOW_IDS.REAJUSTE_CONTRATUAL, {
            pacienteId:    payload.paciente_id,
            reajuste:      payload,
            valorAnterior: payload.valor_anterior,
            valorNovo:     payload.valor_novo,
            dataReajuste:  payload.data_reajuste,
            motivo:        payload.motivo || '',
          });
          if (wfRes.ok) {
            // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos —
            // a operação concluiu, mas alguma consequência pode não ter acontecido.
            uiFeedbackService.avisosDeWorkflow(wfRes);
            return wfRes.dados?.reajuste || payload;
          }
          // WFE falhou: aviso e fall-through para create direto
          console.warn('[useReajustes] WFE falhou, usando create direto:', wfRes.erro?.mensagem);
        } catch (wfErr) {
          console.warn('[useReajustes] WFE indisponível:', wfErr.message);
        }
      }

      // Fallback (update ou WFE indisponível) — A0.3: via services
      let result;
      if (id) {
        result = await reajSvc.atualizar(id, payload);
      } else {
        result = await reajSvc.criar(payload);
      }

      // Atualiza o valor diário vigente do paciente para refletir o novo valor
      if (payload.paciente_id && payload.valor_novo != null) {
        await pacientesSvc.atualizar(payload.paciente_id, { valor_diario: payload.valor_novo });
      }

      return result;
    } catch (err) {
      console.error('Error saving reajuste:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteReajuste = async (id) => {
    setLoading(true);
    setError(null);
    try {
      await reajSvc.deletar(id); // A0.3: via service
    } catch (err) {
      console.error('Error deleting reajuste:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    fetchReajustes,
    saveReajuste,
    deleteReajuste
  };
};
