
import React, { useState, useEffect } from 'react';
import BaseModal, { ModalField } from '@/components/BaseModal';
import { Button, Input, Select, CurrencyInput, DatePicker, Textarea } from '@/design-system';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAditivos } from '@/hooks/useAditivos';
import { MOTIVO_ADITIVO } from '@/lib/aditivosShared';

/**
 * AditivoFormModal — TASK-CRM-003. Cria um Aditivo Contratual vinculado a um
 * Contrato Vigente (ver docs/documentos/templates/clientes/
 * ADITIVO_CONTRATUAL.md). Só criação — o ciclo de vida (emitido/assinado/
 * vigente/cancelado) é avançado via botões no ContratoViewModal, nunca
 * reaberto aqui.
 */
const AditivoFormModal = ({ isOpen, onClose, onSuccess, contrato }) => {
  const { loading, criarAditivo } = useAditivos();
  const [formData, setFormData] = useState({
    motivo: '', alteracoes: '', valor_novo: '', data_vigencia: '', observacoes: '',
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({ motivo: '', alteracoes: '', valor_novo: '', data_vigencia: '', observacoes: '' });
    }
  }, [isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.motivo || !formData.alteracoes || !formData.data_vigencia) {
      toast.error('Preencha motivo, alterações e data de vigência.');
      return;
    }
    if (formData.motivo === 'reajuste_valor' && !formData.valor_novo) {
      toast.error('Informe o novo valor para o reajuste.');
      return;
    }
    try {
      await criarAditivo(contrato, {
        ...formData,
        valor_novo: formData.valor_novo ? parseFloat(String(formData.valor_novo).replace(',', '.')) : null,
      });
      toast.success('Aditivo criado em Rascunho.');
      onSuccess?.();
      onClose();
    } catch (error) {
      toast.error(error.message || 'Erro ao criar o Aditivo.');
    }
  };

  if (!contrato) return null;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Novo Aditivo — ${contrato.numero || contrato.id}`}
      size="sm"
      loading={loading}
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-aditivo" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Criar Aditivo
          </Button>
        </>
      )}
    >
      <form id="form-aditivo" onSubmit={handleSubmit} className="space-y-4">
        <ModalField label="Motivo" required>
          <Select value={formData.motivo} onChange={(v) => setFormData((prev) => ({ ...prev, motivo: v }))} placeholder="Selecione...">
              {Object.entries(MOTIVO_ADITIVO).map(([v, label]) => <Select.Option key={v} value={v}>{label}</Select.Option>)}
          </Select>
        </ModalField>

        {formData.motivo === 'reajuste_valor' && (
          <div className="grid grid-cols-2 gap-4">
            <ModalField label="Valor Atual (R$)">
              <Input disabled value={contrato.valor_fixo != null ? String(contrato.valor_fixo) : '-'} />
            </ModalField>
            <ModalField label="Novo Valor (R$)" required>
              <CurrencyInput name="valor_novo" id="valor_novo" value={formData.valor_novo} onChange={handleChange} placeholder="0.00" />
            </ModalField>
          </div>
        )}

        <ModalField label="Alterações" required>
          <Textarea id="alteracoes" name="alteracoes" value={formData.alteracoes} onChange={handleChange} placeholder="Descreva exatamente o que muda no contrato..." className="min-h-[80px]" />
        </ModalField>

        <ModalField label="Data de Vigência" required>
          <DatePicker id="data_vigencia" name="data_vigencia" value={formData.data_vigencia} onChange={(value) => handleChange({ target: { name: 'data_vigencia', value } })} />
        </ModalField>

        <ModalField label="Observações">
          <Textarea id="observacoes" name="observacoes" value={formData.observacoes} onChange={handleChange} className="min-h-[60px]" />
        </ModalField>

        <p className="text-xs text-muted-foreground">
          O Aditivo nasce em Rascunho. Avance para Emitido → Assinado → Vigente pelos botões na tela do Contrato — só ao virar Vigente (com motivo de reajuste) o valor do contrato é atualizado.
        </p>
      </form>
    </BaseModal>
  );
};

export default AditivoFormModal;
