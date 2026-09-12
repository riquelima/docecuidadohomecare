
import React, { useState, useEffect, useCallback } from 'react';
import BaseModal from '@/components/BaseModal';
import { Button, Field, Select, CurrencyInput, DatePicker } from '@/design-system';
import { Loader2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import { useAdiantamentos } from '@/hooks/useAdiantamentos';
import { formatCurrency } from '@/lib/formatters';

const AdiantamentoFormModal = ({ isOpen, onClose, onSuccess, initialData = null, readOnly = false }) => {
  const { saveAdiantamento, checkDuplicate, calculateSalarioAtendimentos } = useAdiantamentos();
  
  const [formData, setFormData] = useState({
    data: '',
    cuidadora_id: '',
    valor_adiantamento: ''
  });
  
  const [cuidadoras, setCuidadoras] = useState([]);
  const [salarioAtendimentos, setSalarioAtendimentos] = useState(0);
  const [aReceber, setAReceber] = useState(0);
  
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    const fetchCuidadoras = async () => {
      if (!isOpen) return;
      try {
        // PERF-032. A0.3: via service
        const result = await cuidadorasSvc.listarAtivas({ sort: 'nome' });
        setCuidadoras(result);
      } catch (error) {
        toast.error('Erro ao carregar profissionais.');
      }
    };
    fetchCuidadoras();
  }, [isOpen]);

  useEffect(() => {
    if (initialData && isOpen) {
      const dateObj = new Date(initialData.data);
      const formattedDate = dateObj.toISOString().split('T')[0];
      
      setFormData({
        data: formattedDate,
        cuidadora_id: initialData.cuidadora_id || '',
        valor_adiantamento: initialData.valor_adiantamento?.toString() || ''
      });
      setSalarioAtendimentos(initialData.salario_atendimentos || 0);
    } else if (!isOpen) {
      setFormData({
        data: new Date().toISOString().split('T')[0],
        cuidadora_id: '',
        valor_adiantamento: ''
      });
      setSalarioAtendimentos(0);
      setAReceber(0);
    }
  }, [initialData, isOpen]);

  // Recalculate salary when data or cuidadora changes
  useEffect(() => {
    const calcSalary = async () => {
      if (!formData.data || !formData.cuidadora_id) {
        if (!initialData) setSalarioAtendimentos(0);
        return;
      }
      
      setCalculating(true);
      const salary = await calculateSalarioAtendimentos(formData.cuidadora_id, formData.data);
      setSalarioAtendimentos(salary);
      setCalculating(false);
    };

    // Debounce slightly to avoid rapid requests while typing date
    const timeout = setTimeout(calcSalary, 300);
    return () => clearTimeout(timeout);
  }, [formData.data, formData.cuidadora_id, calculateSalarioAtendimentos, initialData]);

  // Update a_receber based on values
  useEffect(() => {
    const valor = parseFloat(formData.valor_adiantamento.replace(',', '.') || 0);
    setAReceber(salarioAtendimentos - valor);
  }, [salarioAtendimentos, formData.valor_adiantamento]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const valor = parseFloat(formData.valor_adiantamento.replace(',', '.') || 0);
    
    if (!formData.data || !formData.cuidadora_id) {
      toast.error('Data e Profissional são obrigatórios.');
      return;
    }
    
    if (isNaN(valor) || valor <= 0) {
      toast.error('O valor do adiantamento deve ser maior que zero.');
      return;
    }

    setLoading(true);
    try {
      // Check duplicate only for new records or if cuidadora/data changed
      if (!initialData || initialData.cuidadora_id !== formData.cuidadora_id || initialData.data.split('T')[0] !== formData.data) {
        const duplicate = await checkDuplicate(formData.cuidadora_id, formData.data);
        if (duplicate && duplicate.id !== initialData?.id) {
          toast.error('Este profissional já possui um adiantamento registrado nesta semana.');
          setLoading(false);
          return;
        }
      }

      const payload = {
        data: formData.data,
        cuidadora_id: formData.cuidadora_id,
        valor_adiantamento: valor,
        salario_atendimentos: salarioAtendimentos,
        a_receber: aReceber
      };

      await saveAdiantamento(payload, initialData?.id);
      toast.success(initialData ? 'Adiantamento atualizado!' : 'Adiantamento lançado!');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.message || 'Erro ao salvar adiantamento.');
    } finally {
      setLoading(false);
    }
  };

  
  
  const showWarning = parseFloat(formData.valor_adiantamento.replace(',', '.') || 0) > salarioAtendimentos;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={readOnly ? `Visualizar — ${cuidadoras.find(c => c.id === formData.cuidadora_id)?.nome || ''}` : (initialData ? 'Editar Adiantamento' : 'Lançar Adiantamento')}
      size="sm"
      loading={loading}
      footer={readOnly ? (
        <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
      ) : (
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-adiantamento" disabled={loading || calculating}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </>
      )}
    >
        <form id="form-adiantamento" onSubmit={handleSubmit} className="space-y-5">
        <fieldset disabled={readOnly} className={readOnly ? 'contents [&_*]:!cursor-default' : 'contents'}>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Data" required>
              <DatePicker
                id="data"
                name="data"
                value={formData.data}
                onChange={(value) => handleChange({ target: { name: 'data', value } })}
              />
            </Field>

            <Field label="Profissional" required>
              <Select value={formData.cuidadora_id} onChange={(val) => handleSelectChange('cuidadora_id', val)} placeholder="Selecione...">

                  {cuidadoras.map(c => (
                    <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>
                  ))}
              </Select>
            </Field>
          </div>

          <Field label="Valor do Adiantamento (R$)" required>
            <CurrencyInput name="valor_adiantamento" id="valor_adiantamento" value={formData.valor_adiantamento} onChange={handleChange} placeholder="0.00" />
            {showWarning && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-500 mt-1">
                <AlertTriangle className="h-3 w-3" />
                O valor do adiantamento é maior que o salário calculado.
              </p>
            )}
          </Field>

          <div className="rounded-xl border bg-muted/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Salário na semana (Atendimentos):</span>
              <span className="font-medium text-foreground">
                {calculating ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : formatCurrency(salarioAtendimentos)}
              </span>
            </div>
            
            <div className="flex items-center justify-between border-t border-border/50 pt-3">
              <span className="text-sm font-medium text-foreground">A Receber após adiantamento:</span>
              <span className={`font-bold ${aReceber >= 0 ? 'text-positive' : 'text-negative'}`}>
                {calculating ? '-' : formatCurrency(aReceber)}
              </span>
            </div>
          </div>
        </fieldset>
        </form>
    </BaseModal>
  );
};

export default AdiantamentoFormModal;
