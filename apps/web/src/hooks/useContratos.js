
import { useState } from 'react';
// A0.3: DAL — acesso via service (ADR-D017: hook nunca acessa pb.collection direto)
import { contratos as contratosSvc } from '@/services/contratosService';
// C3 (Consolidação Comercial): regra pura do carimbo de envio/assinatura
// (migration 094) — fonte única em contratosShared, aplicada só aqui.
import { montarAuditoriaTransicaoContrato } from '@/lib/contratosShared';
import { uiFeedbackService } from '@/lib/uiFeedbackService';

/**
 * useContratos — TASK-HML-007+ (pendência #26/#29: Automação de Contrato +
 * página de Contratos).
 *
 * Leitura/listagem + exclusão + transições de status:
 * - rascunho→enviado, enviado→assinado: apenas um `update` simples (sem
 *   efeitos colaterais) via `avancarStatus`.
 * - →vigente: NUNCA é um update simples — sempre passa pelo WorkflowEngine
 *   (WF-021 ATIVACAO_CONTRATO), que cria Cliente + Paciente + Plano
 *   Assistencial e só então congela o Lead (DEC-006/ADR-D034). Ver
 *   `ativarContrato`.
 */
export const useContratos = () => {
  const [loading, setLoading] = useState(false);

  const fetchContratos = async (filters = {}) => {
    const f = [];
    // BUGFIX (2026-08-23, achado do usuário — card "Enviado/Assinado" clicava
    // mas não filtrava): o card combinado somava DOIS status, e um único
    // `status = "X"` não representava a combinação. Corrigido nesse mesmo
    // dia trocando o card combinado por 2 cards individuais ("Enviado" e
    // "Assinado", ver `indicadoresContratos`) — cada um já é comparação
    // exata, então o sentinel que existia aqui (`'enviado_assinado'` → OR)
    // não é mais necessário.
    if (filters.status && filters.status !== 'todos') f.push(`status = "${filters.status}"`);
    if (filters.cliente) f.push(`cliente_pagador ~ "${filters.cliente}"`);
    if (filters.numero) f.push(`numero ~ "${filters.numero}"`);
    if (filters.paciente) f.push(`paciente_id.nome ~ "${filters.paciente}"`);
    // 2026-08-23 (a pedido do usuário): o antigo filtro avulso "Vigência Até"
    // (`vigencia_inicio <=`) foi substituído por um filtro de PERÍODO com
    // presets (ver hooks/usePeriodoFiltro.js) — Contratos não tem um campo
    // dedicado de "quando mudou de status", então filtra por `updated`
    // (mesma aproximação aceita pelo usuário para Propostas).
    if (filters.periodoInicio) f.push(`updated >= "${filters.periodoInicio} 00:00:00"`);
    if (filters.periodoFim) f.push(`updated <= "${filters.periodoFim} 23:59:59"`);
    // expand paciente_id/proposta_id/estudo_comercial_id — TASK-CRM-007:
    // Rastreabilidade precisa dos números amigáveis (numero_proposta,
    // numero_estudo) sem N+1; lead_id continua fora (é texto, não relation —
    // resolvido à parte via leadService no ContratoViewModal).
    return contratosSvc.listar({ filter: f.join(' && '), expand: 'paciente_id,proposta_id,estudo_comercial_id' });
  };

  const deleteContrato = async (id) => {
    setLoading(true);
    try { return await contratosSvc.deletar(id); }
    finally { setLoading(false); }
  };

  // Transição manual simples (rascunho→enviado, enviado→assinado).
  // C3 (Consolidação Comercial): além do status, grava o carimbo de
  // auditoria de envio/assinatura (mig 094) — data/quem/origem automáticos;
  // canal/forma/assinado_por vêm de `extras` (diálogo de transição).
  // Aceita o objeto do contrato OU só o id (retrocompatível): com o objeto,
  // o carimbo idempotente é calculado sem busca extra; só com id, busca o
  // registro fresco antes (nunca carimba às cegas).
  const avancarStatus = async (contratoOuId, novoStatus, extras = {}, operadorId = 'Sistema') => {
    setLoading(true);
    try {
      const contratoAtual = typeof contratoOuId === 'object' && contratoOuId !== null
        ? contratoOuId
        : await contratosSvc.buscarPorId(contratoOuId);
      const carimbo = montarAuditoriaTransicaoContrato(contratoAtual, novoStatus, operadorId, extras);
      return await contratosSvc.atualizar(contratoAtual.id, { status: novoStatus, ...carimbo });
    } finally { setLoading(false); }
  };

  // Ativação (→ Vigente): dispara o WF-021, que cria Cliente + Paciente +
  // Plano Assistencial + Config Faturamento e congela o Lead vinculado.
  const ativarContrato = async (contratoId) => {
    setLoading(true);
    try {
      const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
      const resultado = await wfe.executar(WORKFLOW_IDS.ATIVACAO_CONTRATO, { contratoId });
      // BUG (mesmo padrão de useConverterProposta.js): resultadoErro() do
      // WorkflowEngine grava `erro` como STRING, não `{mensagem}` — corrigido
      // para não esconder o motivo real de uma falha de ativação atrás de
      // um texto genérico.
      if (!resultado.ok) throw new Error(resultado.erro || 'Falha ao ativar o contrato.');
      // GAP-WF-001 (CICLO 21) — quem chama `wfe.executar` emite os avisos.
      // A ativação conclui mesmo quando alguma consequência não aconteceu
      // (config de faturamento sem dia de vencimento, Lead que não pôde ser
      // congelado, documento do contrato não gerado). Sem esta linha o
      // operador veria só "Contrato ativado!".
      uiFeedbackService.avisosDeWorkflow(resultado);
      return resultado.dados;
    } finally { setLoading(false); }
  };

  // Edição livre (só permitida em Rascunho — ver `podeEditar` no
  // ContratoViewModal). Update simples, sem workflow: em Rascunho o Contrato
  // ainda não gerou nenhum efeito colateral (Cliente/Paciente só nascem na
  // Ativação), então não há nada para recalcular/propagar.
  const atualizarContrato = async (id, payload) => {
    setLoading(true);
    try { return await contratosSvc.atualizar(id, payload); }
    finally { setLoading(false); }
  };

  return { loading, fetchContratos, deleteContrato, avancarStatus, ativarContrato, atualizarContrato };
};
