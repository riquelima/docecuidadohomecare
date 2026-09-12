
import { useState } from 'react';
// A0.3: DAL — acesso via service (ADR-D017: hook nunca acessa pb.collection direto)
import { aditivos as aditivosSvc, contratos as contratosSvc } from '@/services/contratosService';

/**
 * useAditivos — TASK-CRM-003 (Aditivo Contratual, Fluxo 001 pós-Contrato).
 *
 * Um Aditivo só existe vinculado a um Contrato Vigente (formaliza mudança de
 * escopo/valor ou reajuste, preservando o histórico do contrato original —
 * ver docs/crm/anexos/ADITIVO_CONTRATUAL.md).
 *
 * Ciclo de vida (mesmo padrão do Contrato): rascunho → emitido → assinado →
 * vigente, ou cancelado a qualquer momento antes de vigente.
 *
 * "vigente" NUNCA é um update simples: se `motivo === 'reajuste_valor'`,
 * ativar o aditivo também aplica `valor_novo` em `contratos.valor_fixo` — é
 * o efeito colateral real de um reajuste contratual. Ver `ativarAditivo`.
 */
export const useAditivos = () => {
  const [loading, setLoading] = useState(false);

  const fetchAditivos = async (contratoId) => aditivosSvc.listarPorContrato(contratoId);

  // Numeração própria (ADR-D030, mesmo padrão de Proposta/Contrato):
  // AD-DDMMAAAA-NNN, sequencial diário. GO-LIVE-BLOCKER-CRM-001: lógica
  // movida para `contratosService.aditivos.proximoNumero` — fonte única,
  // agora também reaproveitada pelo gatilho automático de Aditivo do
  // CRM-001/G13 (`usePlanoAssistencial.garantirUmaVigente`).
  const proximoNumero = () => aditivosSvc.proximoNumero();

  const criarAditivo = async (contrato, dados) => {
    setLoading(true);
    try {
      const numero = await proximoNumero();
      return await aditivosSvc.criar({
        contrato_id: contrato.id,
        numero,
        motivo: dados.motivo,
        alteracoes: dados.alteracoes,
        valor_anterior: dados.motivo === 'reajuste_valor' ? (contrato.valor_fixo ?? null) : null,
        valor_novo: dados.motivo === 'reajuste_valor' ? dados.valor_novo : null,
        data_vigencia: dados.data_vigencia,
        observacoes: dados.observacoes || '',
        status: 'rascunho',
        origem: 'manual',
      });
    } finally { setLoading(false); }
  };

  // Transição manual simples (rascunho→emitido, emitido→assinado) — só muda
  // o campo status, nenhum efeito colateral.
  const avancarStatus = async (id, novoStatus) => {
    setLoading(true);
    try { return await aditivosSvc.atualizar(id, { status: novoStatus }); }
    finally { setLoading(false); }
  };

  // Ativação (→ Vigente): se o motivo for reajuste de valor, aplica
  // valor_novo em contratos.valor_fixo — o Aditivo só existe para formalizar
  // essa mudança, então "ativar" é quando ela passa a valer de fato.
  const ativarAditivo = async (aditivo) => {
    setLoading(true);
    try {
      if (aditivo.motivo === 'reajuste_valor' && aditivo.valor_novo != null) {
        await contratosSvc.atualizar(aditivo.contrato_id, { valor_fixo: aditivo.valor_novo });
      }
      return await aditivosSvc.atualizar(aditivo.id, { status: 'vigente' });
    } finally { setLoading(false); }
  };

  const cancelarAditivo = async (id) => {
    setLoading(true);
    try { return await aditivosSvc.atualizar(id, { status: 'cancelado' }); }
    finally { setLoading(false); }
  };

  const deleteAditivo = async (id) => {
    setLoading(true);
    try { return await aditivosSvc.deletar(id); }
    finally { setLoading(false); }
  };

  return { loading, fetchAditivos, criarAditivo, avancarStatus, ativarAditivo, cancelarAditivo, deleteAditivo };
};
