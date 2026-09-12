
import { useState, useCallback } from 'react';
import { startOfWeek, endOfWeek, format, getISOWeek } from 'date-fns';
import { toLocalNoonDate, toLocalNoonISO } from '@/lib/dateUtils';
// A0.3: DAL — acesso via service
import * as atendSvc from '@/services/atendimentosService';
// CORREÇÃO 21 (RF-003): guarda de integridade financeira pós-fechamento.
import { verificarBloqueioPorFechamento } from '@/services/competenciaSnapshotService';
import { uiFeedbackService } from '@/lib/uiFeedbackService';

// CORREÇÃO 21 (RF-003) — "Grupo A": campos reais de `atendimentos` (schema
// confirmado por leitura de pb_migrations) que alteram o resultado
// financeiro já congelado (faturamento/pagamento) quando mudam. `estado`
// entra no grupo porque altera elegibilidade em apurações futuras (ex.:
// cancelar um atendimento já faturado). Campos puramente operacionais
// (observacoes_diurno/observacoes_noturno) ficam de fora de propósito —
// são o único "Grupo B" hoje realmente exposto por `AtendimentoFormModal.jsx`.
const RF003_CAMPOS_FINANCEIROS = [
  'data', 'paciente_id',
  'cuidadora_diurno_id', 'cuidadora_noturno_id',
  'tipo_diurno', 'tipo_noturno',
  'cuidadora_diurno_titular_id', 'cuidadora_noturno_titular_id',
  'valor_pago_diurno', 'valor_pago_noturno',
  'faturamento', 'custo_total', 'lucro',
  'estado',
];

// Compara o valor ANTERIOR (persistido) com o NOVO (payload) de um campo do
// Grupo A, tolerante a diferenças de representação que não são uma mudança
// real (null/undefined/'' tratados como equivalentes; números comparados
// com 2 casas decimais para não acusar diferença por arredondamento de
// ponto flutuante; datas comparadas só pela parte de calendário).
function _rf003ValorMudou(campo, anterior, novo) {
  const norm = (v) => (v === undefined || v === null || v === '' ? null : v);
  const a = norm(anterior);
  const n = norm(novo);
  if (a === null && n === null) return false;
  if (a === null || n === null) return true;

  if (campo === 'data') {
    return String(a).slice(0, 10) !== String(n).slice(0, 10);
  }
  if (['valor_pago_diurno', 'valor_pago_noturno', 'faturamento', 'custo_total', 'lucro'].includes(campo)) {
    const numA = Number(a);
    const numN = Number(n);
    if (Number.isNaN(numA) || Number.isNaN(numN)) return String(a) !== String(n);
    return Math.round(numA * 100) !== Math.round(numN * 100);
  }
  return String(a) !== String(n);
}

export const useAtendimentos = () => {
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

  const fetchAtendimentos = useCallback(async (page = 1, filters = {}, sort = '-data') => {
    setLoading(true);
    setError(null);
    try {
      let filterStr = [];
      
      if (filters.startDate) {
        filterStr.push(`data >= "${filters.startDate} 00:00:00"`);
      }
      if (filters.endDate) {
        filterStr.push(`data <= "${filters.endDate} 23:59:59"`);
      }
      if (filters.pacienteId && filters.pacienteId !== 'todos') {
        filterStr.push(`paciente_id = "${filters.pacienteId}"`);
      }
      if (filters.cuidadoraId && filters.cuidadoraId !== 'todos') {
        filterStr.push(`(cuidadora_diurno_id = "${filters.cuidadoraId}" || cuidadora_noturno_id = "${filters.cuidadoraId}")`);
      }
      if (filters.search) {
        filterStr.push(`(paciente_id.nome ~ "${filters.search}" || cuidadora_diurno_id.nome ~ "${filters.search}" || cuidadora_noturno_id.nome ~ "${filters.search}")`);
      }

      // A0.3: via service — já retorna { dados, paginacao }
      return atendSvc.listarPaginado(page, 20, {
        filter: filterStr.join(' && '),
        sort,
        expand: 'paciente_id,cuidadora_diurno_id,cuidadora_noturno_id',
      });
    } catch (err) {
      console.error('Error fetching atendimentos:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const checkDuplicate = async (data, pacienteId) => {
    try {
      const dateObj = toLocalNoonDate(data);
      const dateStr = format(dateObj, 'yyyy-MM-dd');
      
      // A0.3: via service
      return atendSvc.buscarPorDataEPaciente(dateStr, pacienteId);
    } catch (err) {
      console.error('Error checking duplicate:', err);
      return null;
    }
  };

  const saveAtendimento = async (payload, id = null) => {
    setLoading(true);
    setError(null);
    try {
      // Calculate week number
      payload.semana = getWeekNumber(payload.data);

      // Ensure date is properly formatted for PocketBase (UTC)
      payload.data = toLocalNoonISO(payload.data);

      // W1.1: criação de substituição → SOLICITACAO_COBERTURA via WorkflowEngine
      //
      // BUGFIX-003 (07/08/2026): até esta correção, este bloco tratava
      // `wfRes.ok===true` como "o atendimento foi salvo" e retornava sem
      // nunca persistir nada de verdade — comprovado por execução real no
      // CERT-OPS-03C (o workflow SOLICITACAO_COBERTURA só buscava/rankeava
      // candidatas, nunca gravava `atendimentos`). Corrigido junto com o
      // workflow (workflowDefinitions.js/workflowExecutor.js), que agora
      // tem 2 modos definidos pelo PO:
      //   automático  → já vem com `_atendimentoPersistido` preenchido.
      //   assistido   → NÃO persiste ainda; devolve o ranking para a UI
      //                 apresentar e aguardar a escolha, que deve ser
      //                 confirmada via `confirmarSubstituicao()` (exportada
      //                 abaixo) — só essa segunda chamada persiste.
      // Nota de honestidade (CERT-OPS-03C/BUGFIX-003): na UI atual
      // (EscalaPage.jsx), o botão "Substituir" sempre abre o modal sobre um
      // atendimento JÁ existente (`initialData.id` sempre preenchido), então
      // este bloco (`!id`) não é hoje alcançado pelo fluxo real da tela —
      // ele existe para o caso de uma substituição criar um atendimento novo
      // do zero. Corrigido de qualquer forma, por ser o comportamento
      // oficialmente definido pelo PO independentemente de qual UI o aciona.
      const ehSubstituicao = !id && (
        payload.tipo_diurno === 'substituicao' || payload.tipo_noturno === 'substituicao'
      );
      if (ehSubstituicao) {
        const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
        const turno = payload.tipo_diurno === 'substituicao' ? 'diurno'
                    : payload.tipo_noturno === 'substituicao' ? 'noturno'
                    : 'diurno';
        // A cuidadora TITULAR sendo substituída (não a substituta — essa
        // agora é escolhida pelo próprio workflow, automática ou
        // assistidamente, não mais lida direto do formulário).
        const cuidadoraTitularId = turno === 'diurno'
          ? payload.cuidadora_diurno_titular_id
          : payload.cuidadora_noturno_titular_id;

        const wfRes = await wfe.executar(WORKFLOW_IDS.SOLICITACAO_COBERTURA, {
          pacienteId:      payload.paciente_id,
          data:            payload.data,
          turno,
          cuidadoraId:     cuidadoraTitularId || null,
          atendimentoBase: payload,
        });

        if (!wfRes.ok) {
          throw new Error(wfRes.erro?.mensagem || 'Falha ao processar substituição');
        }

        // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
        uiFeedbackService.avisosDeWorkflow(wfRes);
        const contexto = wfRes.dados?.contexto || {};

        if (contexto._atendimentoPersistido) {
          // Modo automático — já persistiu, sem intervenção humana.
          return contexto._atendimentoPersistido;
        }

        if (contexto._modoSubstituicao === 'assistido') {
          // Modo assistido — NADA foi persistido ainda. `candidatas` traz o
          // ranking (mesmo shape de `ce.calcularRanking`: [{cuidadora,
          // score, nivel, justificativa, ...}]); `workflowContexto` deve
          // ser repassado, sem alterações, para `confirmarSubstituicao()`.
          return {
            _precisaConfirmacao: true,
            candidatas: contexto._rankingResult || [],
            workflowContexto: {
              pacienteId: payload.paciente_id,
              data:       payload.data,
              turno,
              cuidadoraId: cuidadoraTitularId || null,
              atendimentoBase: payload,
            },
          };
        }

        // 'sem_candidatas' — nenhuma profissional disponível. Antes desta
        // correção isso caía silenciosamente no create direto (gerando um
        // atendimento sem cuidadora nenhuma, sem avisar ninguém); agora
        // falha de forma explícita.
        throw new Error('Nenhuma profissional disponível para esta substituição.');
      }

      // A0.3: via service
      if (id) {
        // CORREÇÃO 21 (RF-003) — guarda de integridade financeira: só
        // consulta se o atendimento já foi consumido por um fechamento
        // (verificarBloqueioPorFechamento) QUANDO algum campo do Grupo A
        // realmente muda em relação ao que já está persistido — edições
        // puramente operacionais (observações) nunca pagam esse custo nem
        // correm risco de serem bloqueadas por uma falha transitória na
        // consulta (fail-closed só se aplica à zona de risco real).
        const original = await atendSvc.buscarPorId(id);
        const mudouCampoFinanceiro = RF003_CAMPOS_FINANCEIROS.some(
          (campo) => campo in payload && _rf003ValorMudou(campo, original?.[campo], payload[campo])
        );

        if (mudouCampoFinanceiro) {
          const dataParaChecagem = payload.data || original?.data;
          const bloqueio = await verificarBloqueioPorFechamento(id, dataParaChecagem);
          if (bloqueio.bloqueado) {
            throw new Error(
              'Este atendimento já foi incluído no fechamento de uma Competência (Snapshot congelado). ' +
              'Alterações que afetam faturamento/pagamento (profissional, paciente, data, valores, tipo, estado) ' +
              'não são permitidas após o fechamento. Reabra a Competência para editar, ou altere apenas campos ' +
              'operacionais (observações).'
            );
          }
        }

        return await atendSvc.atualizar(id, payload);
      } else {
        return await atendSvc.criar(payload);
      }
    } catch (err) {
      console.error('Error saving atendimento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // BUGFIX-003 (07/08/2026) — 2ª etapa do modo assistido: chamada depois
  // que o usuário escolheu uma candidata do ranking devolvido por
  // `saveAtendimento` (campo `_precisaConfirmacao`). Reexecuta o MESMO
  // workflow (`SOLICITACAO_COBERTURA`) com `candidataEscolhidaId` — as
  // etapas de busca/ranking são puladas (condicao em workflowDefinitions.js)
  // e só a persistência roda.
  const confirmarSubstituicao = async (workflowContexto, candidataEscolhidaId) => {
    setLoading(true);
    setError(null);
    try {
      const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
      const wfRes = await wfe.executar(WORKFLOW_IDS.SOLICITACAO_COBERTURA, {
        ...workflowContexto,
        candidataEscolhidaId,
      });
      if (!wfRes.ok) {
        throw new Error(wfRes.erro?.mensagem || 'Falha ao confirmar substituição');
      }
      // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
      uiFeedbackService.avisosDeWorkflow(wfRes);
      const contexto = wfRes.dados?.contexto || {};
      if (!contexto._atendimentoPersistido) {
        throw new Error('Substituição não foi persistida após a confirmação.');
      }
      return contexto._atendimentoPersistido;
    } catch (err) {
      console.error('Error confirming substituicao:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  /**
   * GAP-ESTADO-001 (CICLO 18) — encerramento manual de um atendimento.
   *
   * O backend já estava completo: `ADR-LIFECYCLE-001` elege
   * `OperationalStateEngine.alterarEstadoAtendimento` como "porta ÚNICA de
   * mutação INDIVIDUAL de estado de um atendimento (cancelamento avulso,
   * ENCERRAMENTO MANUAL)" — literalmente este caso. Ela valida contra o
   * catálogo `estados_atendimento`, bloqueia a reabertura de um `finalizado`
   * (invariante de PO), grava os campos de auditoria e publica
   * `AtendimentoFinalizado`. O que faltava era só o acionador de tela.
   *
   * NÃO passa pelo workflow `ENCERRAMENTO_ATENDIMENTO`: o próprio ADR separa
   * mutação individual (engine) de mutação em lote (workflowExecutor), e este
   * é o caso individual. Nenhuma regra é reimplementada aqui.
   *
   * Diferente de `saveAtendimento`, não chama `verificarBloqueioPorFechamento`
   * (RF-003): aquela guarda protege a EDIÇÃO de campos de um atendimento já
   * congelado num fechamento. Aqui quem decide é o próprio engine, e a
   * invariante que importa — `finalizado` nunca reabre — já é dele.
   *
   * Nunca lança por regra de negócio: devolve `{ permitido, motivo, avisos }`,
   * a mesma convenção do engine.
   */
  const finalizarAtendimento = async (id, { operadorId, motivo } = {}) => {
    setLoading(true);
    setError(null);
    try {
      const { alterarEstadoAtendimento } = await import('@/services/operationalStateService');
      const resultado = await alterarEstadoAtendimento(id, 'finalizado', motivo || 'Encerramento manual pela Escala', operadorId);
      if (!resultado?.permitido) setError(resultado?.motivo || 'Não foi possível finalizar o atendimento.');
      return resultado;
    } catch (err) {
      console.error('Error finalizing atendimento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteAtendimento = async (id) => {
    setLoading(true);
    setError(null);
    try {
      await atendSvc.deletar(id); // A0.3: via service
    } catch (err) {
      console.error('Error deleting atendimento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    fetchAtendimentos,
    saveAtendimento,
    confirmarSubstituicao,
    finalizarAtendimento,
    deleteAtendimento,
    checkDuplicate,
    calculateWeekRange
  };
};
