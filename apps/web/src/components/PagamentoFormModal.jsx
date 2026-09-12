
import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
// UI Polish Program — Fase 1, Wave 1.2 (2026-07-30): alinhado a DespesaFormModal.jsx
// (A6) — `Label`/divs manuais + `Textarea` legado (deep import) substituídos por
// `Field`/`Textarea` oficiais do Design System (barril único).
import { Button, Field, Select, CurrencyInput, DatePicker, Textarea } from '@/design-system';
import { Loader2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { usePagamentos } from '@/hooks/usePagamentos';
import { formatCurrency } from '@/lib/formatters';

// P4 → @/lib/formatters

const PagamentoFormModal = ({ isOpen, onClose, onSuccess, parentPagamento = null }) => {
  const { createPagamento } = usePagamentos();
  
  const [formData, setFormData] = useState({
    data_pagamento: '',
    valor_pagamento: '',
    metodo_pagamento: '',
    observacoes: ''
  });
  
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        data_pagamento: new Date().toISOString().split('T')[0],
        valor_pagamento: '',
        metodo_pagamento: '',
        observacoes: ''
      });
    }
  }, [isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!parentPagamento) return;

    const valor = parseFloat(formData.valor_pagamento.replace(',', '.') || 0);
    
    if (!formData.data_pagamento || !formData.metodo_pagamento) {
      toast.error('Preencha todos os campos obrigatórios.');
      return;
    }
    
    if (isNaN(valor) || valor <= 0) {
      toast.error('O valor do pagamento deve ser maior que zero.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        pagamento_id: parentPagamento.id,
        cuidadora_id: parentPagamento.cuidadora_id,
        mes: parentPagamento.mes,
        valor_pagamento: valor,
        data_pagamento: formData.data_pagamento,
        metodo_pagamento: formData.metodo_pagamento,
        observacoes: formData.observacoes
      };

      await createPagamento(payload);
      toast.success('Pagamento registrado com sucesso!');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.message || 'Erro ao registrar pagamento.');
    } finally {
      setLoading(false);
    }
  };

  const saldoPagar = parentPagamento ? (parentPagamento.saldo_pagar || 0) : 0;
  const valorInput = parseFloat(formData.valor_pagamento.replace(',', '.') || 0);
  const exceedsSaldo = valorInput > saldoPagar;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Registrar Pagamento"
      size="md"
      loading={loading}
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-pagamento" disabled={loading || saldoPagar <= 0}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Registrar Pagamento
          </Button>
        </>
      )}
    >
        {parentPagamento && (
          <div className="rounded-xl border bg-muted/30 p-4 mb-2 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Profissional</p>
              <p className="font-medium text-foreground">{parentPagamento.expand?.cuidadora_id?.nome}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Mês Referência</p>
              <p className="font-medium text-foreground">{parentPagamento.mes}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Saldo a Pagar</p>
              <p className="font-bold text-destructive">{formatCurrency(saldoPagar)}</p>
            </div>
          </div>
        )}

        <form id="form-pagamento" onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Valor a Pagar (R$)" required>
              <CurrencyInput name="valor_pagamento" id="valor_pagamento" value={formData.valor_pagamento} onChange={handleChange} placeholder="0.00" />
              {exceedsSaldo && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-500 mt-1">
                  <AlertTriangle className="h-3 w-3" />
                  O valor excede o saldo pendente.
                </p>
              )}
            </Field>

            <Field label="Data do Pagamento" required>
              <DatePicker
                id="data_pagamento"
                name="data_pagamento"
                value={formData.data_pagamento}
                onChange={(value) => handleChange({ target: { name: 'data_pagamento', value } })}
              />
            </Field>
          </div>

          <Field label="Método de Pagamento" required>
            <Select value={formData.metodo_pagamento} onChange={(val) => handleSelectChange('metodo_pagamento', val)} placeholder="Selecione...">
                <Select.Option value="Dinheiro">Dinheiro</Select.Option>
                <Select.Option value="Transferência">Transferência / PIX</Select.Option>
                <Select.Option value="Cheque">Cheque</Select.Option>
                <Select.Option value="Cartão">Cartão</Select.Option>
            </Select>
          </Field>

          <Field label="Observações">
            <Textarea
              id="observacoes"
              name="observacoes"
              value={formData.observacoes}
              onChange={handleChange}
              placeholder="Comprovantes, detalhes da transação..."
              maxLength={500}
              className="min-h-[80px]"
            />
          </Field>

        </form>
    </BaseModal>
  );
};

export default PagamentoFormModal;
