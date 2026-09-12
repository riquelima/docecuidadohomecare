/**
 * useAsyncAction.js — TASK-CRM-003 (Melhoria Obrigatória #1).
 *
 * Hook compartilhado para eliminar a duplicação de `loading`/try-catch/toast
 * que existia repetida em praticamente todo *Modal.jsx e *Table.jsx do
 * sistema (cada um com seu próprio `setSaving(true)/catch(e)/toast.error(e.message)`).
 *
 * Funciona com os DOIS formatos de retorno hoje presentes no código (ver
 * decisão registrada em TASK-CRM-003/PARTE 3 — a migração de todos os
 * Services para o envelope estrito `{ok,dados|erro}` é uma EPIC futura,
 * domínio por domínio; não faz sentido este hook exigir um formato só):
 *
 *   1. Serviços já no padrão novo (`leadService`, `estudoComercialService`
 *      parcialmente) — retornam `{ ok:true, dados }` ou `{ ok:false, erro }`.
 *   2. Serviços legados — retornam o registro direto em caso de sucesso, ou
 *      LANÇAM uma exceção em caso de erro (`escalasService`, `pacientesService`,
 *      etc.).
 *
 * Em ambos os casos, `useAsyncAction` garante: nenhuma exceção crua chega ao
 * usuário (sempre convertida via `getPbErrorMessage`/`uiFeedbackService`),
 * `loading` sempre é ligado/desligado corretamente, e sucesso/erro sempre
 * disparam o toast padronizado (`uiFeedbackService`) — nunca `toast.*` direto.
 *
 * Uso típico dentro de um Modal/Table:
 *
 *   const { run, loading } = useAsyncAction();
 *   const handleSave = () => run(
 *     () => escalasService.turnos.criar(payload),
 *     { successMessage: 'Turno criado!', onSuccess: () => { invalidarCache(); onSaved(); } },
 *   );
 */
import { useCallback, useRef, useState } from 'react';
import { uiFeedbackService } from '@/lib/uiFeedbackService';

export function useAsyncAction() {
  const [loading, setLoading] = useState(false);
  const montadoRef = useRef(true);

  const run = useCallback(async (fn, opcoes = {}) => {
    const {
      successMessage,
      errorMessage = 'Erro ao processar a solicitação.',
      onSuccess,
      onError,
      silencioso = false, // não dispara toast de sucesso (útil para ações de leitura/refresh)
    } = opcoes;

    setLoading(true);
    try {
      const resultado = await fn();

      // Formato novo: envelope { ok, dados|erro }
      if (resultado && typeof resultado === 'object' && 'ok' in resultado) {
        if (!resultado.ok) {
          uiFeedbackService.erroDeResultado(resultado, errorMessage);
          onError?.(resultado.erro);
          return resultado;
        }
        if (!silencioso && successMessage) uiFeedbackService.sucesso(successMessage);
        onSuccess?.(resultado.dados);
        return resultado;
      }

      // Formato legado: retorno direto = sucesso
      if (!silencioso && successMessage) uiFeedbackService.sucesso(successMessage);
      onSuccess?.(resultado);
      return { ok: true, dados: resultado };
    } catch (err) {
      console.error('[useAsyncAction]', err);
      uiFeedbackService.erroDeExcecao(err, errorMessage);
      onError?.(err);
      return { ok: false, erro: { mensagem: errorMessage, original: err } };
    } finally {
      if (montadoRef.current) setLoading(false);
    }
  }, []);

  return { run, loading };
}

export default useAsyncAction;
