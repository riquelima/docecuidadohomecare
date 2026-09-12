
import React, { useState } from 'react';
import BaseModal from '@/components/BaseModal';
import { Button } from '@/design-system';
import { AlertTriangle, PlayCircle, XCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

/**
 * PropostaWorkflowRecoveryDialog.jsx — TASK-HML-007 (DEC-005/ADR-D033 —
 * Workflow por Estados substitui rollback).
 *
 * Recuperação de um workflow de versionamento incompleto (proposta com
 * status `processando_versionamento`) — NUNCA automática/silenciosa. O
 * usuário decide explicitamente: retomar do ponto em que parou, ou cancelar
 * (remove a versão nunca finalizada e destrava a versão anterior).
 */
const PropostaWorkflowRecoveryDialog = ({ isOpen, onClose, proposta, onContinuar, onCancelar, onResolvido }) => {
  const [loading, setLoading] = useState(null); // 'continuar' | 'cancelar' | null

  if (!proposta) return null;

  const continuar = async () => {
    setLoading('continuar');
    try {
      const res = await onContinuar(proposta.id);
      if (res?.workflowFinalizado) {
        toast.success(`Versionamento concluído — V${res.proposta.versao} está pronta.`);
      } else {
        toast.warning(`Processamento avançou, mas ainda não concluiu (${res?.erro || 'verifique os logs'}). Você pode tentar novamente.`);
      }
      onResolvido?.();
      onClose();
    } catch (e) {
      toast.error(e.message || 'Falha ao continuar o processamento.');
    } finally { setLoading(null); }
  };

  const cancelar = async () => {
    setLoading('cancelar');
    try {
      const res = await onCancelar(proposta.id);
      if (res?.cancelado) toast.success('Versionamento cancelado — a versão anterior foi destravada.');
      onResolvido?.();
      onClose();
    } catch (e) {
      toast.error(e.message || 'Falha ao cancelar o versionamento.');
    } finally { setLoading(null); }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Workflow de versionamento incompleto"
      size="sm"
      hideFooter
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-orange-200 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-900/40 p-3">
          <AlertTriangle className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
          <div className="text-sm text-orange-900 dark:text-orange-200">
            <p className="font-medium">A proposta {proposta.numero_proposta} (V{proposta.versao}) ficou parada no meio da criação de uma nova versão.</p>
            {proposta.workflow_etapa && <p className="mt-1 text-xs">Última etapa: <span className="font-mono">{proposta.workflow_etapa}</span></p>}
            {proposta.workflow_erro && <p className="mt-1 text-xs">Motivo: {proposta.workflow_erro}</p>}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">Nenhuma alteração foi perdida — o sistema nunca apaga um registro por causa de uma falha. Escolha como prosseguir:</p>
        <div className="grid grid-cols-1 gap-2">
          <Button variant="primary" onClick={continuar} disabled={!!loading} className="justify-start">
            {loading === 'continuar' ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
            Continuar processamento
          </Button>
          <Button onClick={cancelar} disabled={!!loading} variant="outline" className="justify-start text-destructive hover:text-destructive">
            {loading === 'cancelar' ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
            Cancelar versionamento
          </Button>
        </div>
      </div>
    </BaseModal>
  );
};

export default PropostaWorkflowRecoveryDialog;
