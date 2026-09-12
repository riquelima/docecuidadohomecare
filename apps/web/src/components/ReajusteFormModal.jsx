
import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Label } from '@/components/ui/label';
import { Button, Select, CurrencyInput, DatePicker } from '@/design-system';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { useReajustes } from '@/hooks/useReajustes';

const ReajusteFormModal = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  const { saveReajuste } = useReajustes();
  const [pacientes, setPacientes] = useState([]);
  const [formData, setFormData] = useState({
    paciente_id: '',
    data_reajuste: '',
    valor_anterior: '',
    valor_novo: '',
    observacoes: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchPacientes = async () => {
      if (!isOpen) return;
      try {
        // PERF-039. A0.3: via service
        const result = await pacientesSvc.listar({ sort: 'nome' });
        setPacientes(result);
      } catch (error) {
        toast.error('Erro ao carregar pacientes.');
      }
    };
    fetchPacientes();
  }, [isOpen]);

  useEffect(() => {
    if (initialData && isOpen) {
      setFormData({
        paciente_id: initialData.paciente_id || '',
        data_reajuste: initialData.data_reajuste ? initialData.data_reajuste.split('T')[0] : '',
        valor_anterior: initialData.valor_anterior?.toString() || '',
        valor_novo: initialData.valor_novo?.toString() || '',
        observacoes: initialData.observacoes || ''
      });
    } else if (!isOpen) {
      setFormData({ paciente_id: '', data_reajuste: new Date().toISOString().split('T')[0], valor_anterior: '', valor_novo: '', observacoes: '' });
    }
  }, [initialData, isOpen]);

  const handlePacienteChange = async (val) => {
    setFormData(prev => ({ ...prev, paciente_id: val }));
    if (!initialData) {
      try {
        // A0.3: via service
        const paciente = await pacientesSvc.buscarPorId(val);
        setFormData(prev => ({ ...prev, paciente_id: val, valor_anterior: paciente.valor_diario?.toString() || '0' }));
      } catch (e) { /* noop */ }
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.paciente_id || !formData.data_reajuste || !formData.valor_novo) {
      toast.error('Preencha todos os campos obrigatórios.');
      return;
    }

    const payload = {
      ...formData,
      valor_anterior: parseFloat((formData.valor_anterior || '0').toString().replace(',', '.')),
      valor_novo: parseFloat(formData.valor_novo.toString().replace(',', '.'))
    };

    setLoading(true);
    try {
      await saveReajuste(payload, initialData?.id);
      toast.success(initialData ? 'Reajuste atualizado!' : 'Reajuste lançado! Valor diário do paciente atualizado.');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.message || 'Erro ao salvar reajuste.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Editar Reajuste' : 'Novo Reajuste de Contrato'}
      size="sm"
      loading={loading}
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-reajuste" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </>
      )}
    >
        <form id="form-reajuste" onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="paciente_id">Paciente <span className="text-destructive">*</span></Label>
            <Select value={formData.paciente_id} onChange={handlePacienteChange} placeholder="Selecione...">
                {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="data_reajuste">Data do Reajuste <span className="text-destructive">*</span></Label>
            <DatePicker id="data_reajuste" name="data_reajuste" value={formData.data_reajuste} onChange={(value) => handleChange({ target: { name: 'data_reajuste', value } })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="valor_anterior">Valor Diário Anterior (R$)</Label>
              <CurrencyInput name="valor_anterior" id="valor_anterior" value={formData.valor_anterior} onChange={handleChange} placeholder="0.00" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="valor_novo">Novo Valor Diário (R$) <span className="text-destructive">*</span></Label>
              <CurrencyInput name="valor_novo" id="valor_novo" value={formData.valor_novo} onChange={handleChange} placeholder="0.00" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea id="observacoes" name="observacoes" value={formData.observacoes} onChange={handleChange} placeholder="Motivo do reajuste..." className="min-h-[80px]" />
          </div>

          <p className="text-xs text-muted-foreground">
            Ao salvar, o valor diário do paciente será atualizado automaticamente para o novo valor.
          </p>

        </form>
    </BaseModal>
  );
};

export default ReajusteFormModal;
