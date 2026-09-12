
import React from 'react';
import BaseModal from '@/components/BaseModal';
import { Button } from '@/design-system';
import { Loader2, ArrowRightCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useConverterProposta } from '@/hooks/useConverterProposta';

/**
 * PropostaConverterModal — TASK-HML-007+ (pendência #26, Automação de Contrato).
 *
 * BUG-022: esta tela pedia dados de Paciente e Config de Faturamento e dizia
 * "Paciente, contrato e regra de faturamento criados!" — mas o workflow por
 * baixo (CONVERSAO_PROPOSTA, ADR-D032) já havia sido reescrito para criar SÓ
 * o Contrato em Rascunho, então esses campos nunca eram de fato usados e a
 * mensagem de sucesso mentia. Simplificado: este modal agora só confirma a
 * criação do Contrato Rascunho. Cliente + Paciente + Plano Assistencial
 * nascem depois, automaticamente, quando o Contrato é Ativado (botão
 * "Ativar" na tela de Contratos → WF-021 ATIVACAO_CONTRATO), puxando os
 * dados direto do Lead/Estudo Comercial — sem formulário adicional.
 */
const PropostaConverterModal = ({ isOpen, onClose, proposta, onSuccess }) => {
  const { loading, converter } = useConverterProposta();

  if (!proposta) return null;

  const handleConverter = async () => {
    try {
      await converter(proposta);
      toast.success('Proposta convertida! Contrato criado em Rascunho.');
      onSuccess?.();
      onClose();
    } catch (e) {
      toast.error(e.message || 'Erro ao converter. Nada foi gravado (rollback aplicado).');
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={(
        <span className="flex items-center gap-2"><ArrowRightCircle className="h-5 w-5" /> Converter em Contrato</span>
      )}
      description={`Confirma a conversão da proposta ${proposta.numero_proposta || ''} em Contrato?`}
      size="md"
      loading={loading}
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="button" onClick={handleConverter} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}<ArrowRightCircle className="h-4 w-4" /> Converter
          </Button>
        </>
      )}
    >
      <div className="space-y-3">
        <div className="rounded-lg border p-3 space-y-1 text-sm">
          <p><span className="text-muted-foreground">Cliente/Paciente:</span> {proposta.cliente || proposta.paciente || '-'}</p>
          <p><span className="text-muted-foreground">Valor mensal:</span> {proposta.valor_mensal ? proposta.valor_mensal : '-'}</p>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Ao confirmar: cria o Contrato com status <strong>Rascunho</strong> e marca a proposta como Convertida.
          Paciente, Cliente, PAD e o congelamento do Lead só acontecem depois,
          quando o contrato for <strong>Ativado</strong> na tela de Contratos (após Enviado/Assinado).
          Se algo falhar, nada é gravado.
        </p>
      </div>
    </BaseModal>
  );
};

export default PropostaConverterModal;
