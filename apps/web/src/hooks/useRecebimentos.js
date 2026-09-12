
import { useState } from 'react';
// A0.3: DAL — acesso via services
import { recebimentos as recSvc, historicoRecebimentos as histRecSvc } from '@/services/financeiroService';

export const useRecebimentos = () => {
  const [loading, setLoading] = useState(false);

  const fetchRecebimentos = async (mes, pacienteId = 'todos') => {
    const filter = [
      `mes = "${mes}"`
    ];
    if (pacienteId !== 'todos') filter.push(`paciente_id = "${pacienteId}"`);

    // PERF-009: bounded por mês + paciente; 1 req HTTP. A0.3: via service
    return recSvc.listar(500, {
      filter: filter.join(' && '),
      expand: 'paciente_id',
      sort: '-created',
    });
  };

  const registrarRecebimento = async (id, valorInformado) => {
    // A0.3: via service
    const rec = await recSvc.buscarPorId(id);

    // AJUSTE PAGAMENTOS/RECEBIMENTOS (2026-08-29): `valorInformado === null`
    // é o sinal de "campo não editado" (não confundir com valor 0, que é uma
    // edição explícita e chega aqui como número). Nesse caso o valor efetivo
    // é o saldo vigente — lido agora, de `rec` (acabou de ser buscado
    // acima), nunca de um valor potencialmente desatualizado. Mesma regra de
    // Pagamentos (usePagamentos.registrarPagamentoAvulso).
    const valor = valorInformado === null ? (rec.saldo_receber || 0) : valorInformado;
    if (!valor || valor <= 0) {
      throw new Error('Não há saldo pendente para recebimento.');
    }

    const novoTotal = (rec.total_recebido || 0) + valor;
    const novoSaldo = rec.valor_receber - novoTotal;

    // HARDENING-1 (TAREFA 2): read-modify-write sem trava — sob clique duplo
    // muito rápido ou concorrência entre abas, duas chamadas poderiam somar
    // o mesmo valor duas vezes. Trava otimista usando o campo `updated`
    // (nativo do PocketBase, sem alteração de schema): se o registro mudou
    // entre a leitura e a escrita, falha alto em vez de duplicar o valor.
    const recAtual = await recSvc.buscarPorId(id);
    if (recAtual.updated !== rec.updated) {
      throw new Error('Este recebimento foi alterado por outra operação enquanto você registrava. Atualize a lista e tente novamente.');
    }

    const resultado = await recSvc.atualizar(id, {
      total_recebido: novoTotal,
      saldo_receber: Math.max(0, novoSaldo),
      status: novoSaldo <= 0 ? 'recebido' : 'parcial',
    });

    // SMART HEADER — CORREÇÃO DE ATUALIZAÇÃO FINANCEIRA (2026-08-29): grava
    // o lançamento individual com a data REAL do recebimento — mesma técnica
    // já usada por usePagamentos.registrarPagamentoAvulso (historico_pagamentos/
    // data_pagamento). Sem isso, "Recebido Hoje" (Smart Header) não tinha
    // como distinguir um recebimento de HOJE contra um `recebimentos_clientes`
    // criado em outro dia (causa raiz — ver FinanceiroProvider.js). Mesma
    // política de falha: fire-and-forget (`.catch(() => {})`) — uma falha ao
    // gravar o histórico nunca deve reverter ou bloquear o recebimento em si,
    // que já foi persistido com sucesso acima.
    histRecSvc.criar({
      recebimento_id:    id,
      paciente_id:       rec.paciente_id,
      mes:               rec.mes,
      valor_recebimento: valor,
      data_recebimento:  new Date().toISOString(),
    }).catch(() => {});

    // F1 (ETAPA 5): publicar RecebimentoEfetuado via FinancialEngine → DomainEventBus
    const { fe } = await import('@/services/financialService');
    fe.publicarFluxoAtualizado({
      tipo: 'RecebimentoEfetuado',
      recebimento_id: id,
      paciente_id: rec.paciente_id,
      mes: rec.mes,
      valor,
      novoTotal,
      novoSaldo: Math.max(0, novoSaldo),
    }).catch(() => {}); // fire-and-forget

    return resultado;
  };

  const deleteRecebimento = async (id) => {
    return recSvc.deletar(id); // A0.3: via service
  };

  return { loading, fetchRecebimentos, registrarRecebimento, deleteRecebimento };
};
