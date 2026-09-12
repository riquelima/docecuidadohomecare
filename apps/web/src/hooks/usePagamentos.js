
import { useState, useCallback } from 'react';
import { toLocalNoonISO } from '@/lib/dateUtils';
// F1/F1.1 — FinancialEngine: FIN-010, FIN-011 delegados ao motor central
import { calcSaldoPagar, calcStatusPagamento, calcularNovoSaldoPagamento } from '@/services/financialService';
// A0.3: DAL — acesso via services
import { pagamentos as pagSvc, historicoPagamentos as histSvc } from '@/services/financeiroService';
import { uiFeedbackService } from '@/lib/uiFeedbackService';

export const usePagamentos = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // F1: delegates to FinancialEngine.calculator (retrocompatível — assinatura idêntica)
  const calculateStatus = (saldo_pagar, total_pago) =>
    calcStatusPagamento(saldo_pagar, total_pago);

  const calculateSaldoPagar = (total_atendimentos, total_adiantado, total_pago) =>
    calcSaldoPagar(total_atendimentos, total_adiantado, total_pago);

  const fetchPagamentos = useCallback(async (page = 1, filters = {}, sort = '-mes') => {
    setLoading(true);
    setError(null);
    try {
      let filterStr = [];
      
      if (filters.month) {
        filterStr.push(`mes = "${filters.month}"`);
      }
      
      if (filters.cuidadoraId && filters.cuidadoraId !== 'todos') {
        filterStr.push(`cuidadora_id = "${filters.cuidadoraId}"`);
      }
      
      if (filters.search) {
        filterStr.push(`expand.cuidadora_id.nome ~ "${filters.search}"`);
      }

      if (filters.status && filters.status !== 'todos') {
        filterStr.push(`status = "${filters.status}"`);
      }

      // A0.3: via service — já retorna { dados, paginacao }
      return pagSvc.listarPaginado(page, 15, {
        filter: filterStr.join(' && '),
        sort,
        expand: 'cuidadora_id',
      });
    } catch (err) {
      console.error('Error fetching pagamentos:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getPagamentosPendentes = useCallback(async () => {
    try {
      // A0.3: via service
      return pagSvc.contarPendentes();
    } catch (err) {
      console.error('Error fetching pending payments count:', err);
      return 0;
    }
  }, []);

  const recalculateParentPagamento = async (pagamentoId) => {
    try {
      // A0.3: via services
      const pagamento = await pagSvc.buscarPorId(pagamentoId);
      const historico = await histSvc.listarPorPagamento(pagamentoId);

      const novoTotalPago = historico.reduce((sum, item) => sum + (item.valor_pagamento || 0), 0);
      // PAG-SALDO-001 (GL-003 Fase 2A — Opção A, 2026-08-22): o total devido é
      // invariante entre recomputos (saldo_pagar + total_pago não muda, só a
      // distribuição entre os dois campos) e é reconstruído do próprio
      // registro, JAMAIS de total_atendimentos (contagem de turnos, nunca
      // dinheiro — causa raiz confirmada na auditoria PAG-SALDO-001).
      const totalDevido = (pagamento.saldo_pagar || 0) + (pagamento.total_pago || 0);
      const novoSaldo = calcularNovoSaldoPagamento(totalDevido, novoTotalPago);
      const novoStatus = calculateStatus(novoSaldo, novoTotalPago);

      // A0.3: via service
      await pagSvc.atualizar(pagamentoId, {
        total_pago: novoTotalPago,
        saldo_pagar: novoSaldo,
        status: novoStatus,
      });

    } catch (err) {
      console.error('Error recalculating parent pagamento:', err);
      throw err;
    }
  };

  // W1.2: createPagamento via WorkflowEngine.REGISTRO_PAGAMENTO
  const createPagamento = async (data) => {
    setLoading(true);
    setError(null);
    try {
      data.data_pagamento = toLocalNoonISO(data.data_pagamento);

      // HARDENING-FIN-001 (RF-001): o `try/catch` abaixo cobre EXCLUSIVAMENTE
      // a indisponibilidade do próprio mecanismo do workflow (import falhou,
      // motor lançou exceção antes de rodar qualquer etapa) — não o
      // resultado de negócio da validação. `resultadoWfe` fica `null` só
      // nesse caso; se o workflow rodou (mesmo que tenha rejeitado), ele
      // sempre resolve normalmente (nunca lança) com `{ok, ...}`.
      let resultadoWfe = null;
      try {
        const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
        resultadoWfe = await wfe.executar(WORKFLOW_IDS.REGISTRO_PAGAMENTO, {
          pagamento_id:    data.pagamento_id,
          cuidadora_id:    data.cuidadora_id,
          mes:             data.mes,
          valor_pagamento: data.valor_pagamento,
          data_pagamento:  data.data_pagamento,
          observacao:      data.observacao || '',
          _payloadCompleto: data,
        });
      } catch (wfErr) {
        console.warn('[usePagamentos] WFE indisponível:', wfErr.message);
      }

      if (resultadoWfe) {
        if (resultadoWfe.ok) {
          // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
          uiFeedbackService.avisosDeWorkflow(resultadoWfe);
          return resultadoWfe.dados?._historico || resultadoWfe.dados || data;
        }
        // HARDENING-FIN-001 (RF-001): `resultadoWfe.ok === false` aqui
        // significa que o workflow EXECUTOU `validarDadosPagamento` e
        // REJEITOU o pagamento por uma razão de negócio real e já
        // verificada — duplicidade confirmada (já existe historico_pagamentos
        // para o mesmo pagamento_id+mes), valor inválido (ver
        // HARDENING-FIN-002/RF-002) ou campo obrigatório ausente (ver
        // `validarDadosPagamento` em workflowExecutor.js). Antes desta
        // correção, este retorno só gerava um `console.warn` e o código caía
        // no fallback `histSvc.criar(data)` (fail-open) — que não repete
        // NENHUMA validação, reabrindo exatamente a duplicidade que a etapa
        // acabou de detectar e bloquear (duplo clique, nova submissão do
        // mesmo formulário, retry de rede). Uma rejeição de negócio
        // explícita nunca deve cair no caminho de contingência — só a
        // indisponibilidade do próprio mecanismo (resultadoWfe === null,
        // tratado acima) deve.
        const erroMsg = typeof resultadoWfe.erro === 'string'
          ? resultadoWfe.erro
          : (resultadoWfe.erro?.mensagem || 'Não foi possível registrar o pagamento: validação rejeitou os dados.');
        throw new Error(erroMsg);
      }

      // W1.2: fallback direto (fail-open) — SOMENTE quando o mecanismo do
      // workflow está indisponível (resultadoWfe === null, ver catch acima).
      // HARDENING-FIN-001 (RF-001, defesa em profundidade): com o motor de
      // workflow fora do ar, a checagem de duplicidade de
      // `validarDadosPagamento` não roda — replica aqui a MESMA checagem
      // (mesmo `pagamento_id` + `mes` já registrado em
      // `historico_pagamentos`), para que uma indisponibilidade do motor não
      // vire uma segunda via, sem proteção nenhuma, capaz de duplicar
      // pagamento. A0.3: via service.
      const historicoExistente = await histSvc.listarPorPagamento(data.pagamento_id);
      if (historicoExistente.some(h => h.mes === data.mes)) {
        throw new Error(`Pagamento duplicado: já existe histórico para este pagamento na competência ${data.mes}.`);
      }
      const newHistory = await histSvc.criar(data);
      await recalculateParentPagamento(data.pagamento_id);
      const { fe } = await import('@/services/financialService');
      fe.publicarReceitaAtualizada({ tipo: 'PagamentoCriado', pagamento_id: data.pagamento_id, valor: data.valor_pagamento, mes: data.mes }).catch(() => {});
      return newHistory;
    } catch (err) {
      console.error('Error creating payment history:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deletePagamento = async (id, pagamentoId) => {
    setLoading(true);
    setError(null);
    try {
      await histSvc.deletar(id); // A0.3: via service
      await recalculateParentPagamento(pagamentoId);
    } catch (err) {
      console.error('Error deleting payment history:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  /**
   * F1.1 (ETAPA 2+3): Registrar pagamento avulso — persiste e recalcula saldo via FE.
   */
  const registrarPagamentoAvulso = async (pagamentoRecord, valorInformado) => {
    // HARDENING-1 (TAREFA 2): `pagamentoRecord` pode estar desatualizado (veio
    // da lista carregada antes). Trava otimista via `updated` (nativo do
    // PocketBase, sem alteração de schema) — se o registro mudou desde que a
    // lista foi carregada (ex.: outro pagamento avulso registrado nesse
    // meio-tempo, em outra aba ou por clique duplo), falha alto em vez de
    // duplicar/perder valor.
    const atual = await pagSvc.buscarPorId(pagamentoRecord.id);
    if (atual.updated !== pagamentoRecord.updated) {
      throw new Error('Este pagamento foi alterado por outra operação enquanto você registrava. Atualize a lista e tente novamente.');
    }

    // AJUSTE PAGAMENTOS/RECEBIMENTOS (2026-08-29): `valorInformado === null`
    // é o sinal de "campo não editado" (não confundir com valor 0, que é uma
    // edição explícita e chega aqui como número). Nesse caso o valor efetivo
    // é o saldo vigente — lido agora, de `atual` (acabou de ser buscado
    // acima), nunca de um valor potencialmente desatualizado. Isso resolve a
    // regra no momento do submit, e não a partir de um valor congelado no
    // estado inicial do input.
    const valor = valorInformado === null ? (atual.saldo_pagar || 0) : valorInformado;
    if (!valor || valor <= 0) {
      throw new Error('Não há saldo pendente para pagamento.');
    }

    const novoTotalPago = (atual.total_pago || 0) + valor;
    // PAG-SALDO-001 (GL-003 Fase 2A — Opção A, 2026-08-22): saldo decrementado
    // a partir do saldo monetário JÁ persistido no registro (saldo_pagar),
    // JAMAIS de total_atendimentos (contagem de turnos, nunca dinheiro —
    // causa raiz confirmada na auditoria PAG-SALDO-001). Substitui a chamada
    // anterior a calcSaldoPagar(total_atendimentos, ...), que é a fórmula
    // FIN-010 original — ainda correta para a criação do registro em
    // montarPagamentos(), mas nunca deveria ter sido reaplicada aqui.
    const novoSaldo  = calcularNovoSaldoPagamento(atual.saldo_pagar || 0, valor);
    const novoStatus = calcStatusPagamento(novoSaldo, novoTotalPago);

    // A0.3: via services
    await pagSvc.atualizar(pagamentoRecord.id, {
      total_pago:  novoTotalPago,
      saldo_pagar: novoSaldo,
      status:      novoStatus,
    });

    await histSvc.criar({
      pagamento_id:    pagamentoRecord.id,
      cuidadora_id:    pagamentoRecord.cuidadora_id,
      mes:             pagamentoRecord.mes,
      valor_pagamento: valor,
      data_pagamento:  new Date().toISOString(),
    }).catch(() => {});

    // F1.1 (ETAPA 4): publicar PagamentoEfetuado via FinancialEngine → DomainEventBus
    const { fe } = await import('@/services/financialService');
    fe.publicarFluxoAtualizado({
      tipo:         'PagamentoEfetuado',
      pagamento_id: pagamentoRecord.id,
      cuidadora_id: pagamentoRecord.cuidadora_id,
      mes:          pagamentoRecord.mes,
      valor,
      novoTotalPago,
      novoSaldo,
      novoStatus,
    }).catch(() => {});

    return { novoTotalPago, novoSaldo, novoStatus };
  };

  return {
    loading,
    error,
    fetchPagamentos,
    createPagamento,
    deletePagamento,
    getPagamentosPendentes,
    calculateSaldoPagar,
    calculateStatus,
    registrarPagamentoAvulso,
  };
};
