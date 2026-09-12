
import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Button, Field, Input, Select, CurrencyInput, DatePicker, Textarea } from '@/design-system';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useDespesas } from '@/hooks/useDespesas';
import { CATEGORIAS_DESPESA, GRUPOS_CATEGORIA } from '@/lib/categoriasDespesa';

// 2026-07-23 (a pedido do usuário — "categoria pouco abrangente, inserir mais
// opções: aluguel, iptu, condomínio, água, luz, internet..."): este modal
// tinha um `CATEGORIAS` local, com só 7 opções, duplicado (e desatualizado)
// em relação a `lib/categoriasDespesa.js` — arquivo já existia com a lista
// completa (17 categorias, agrupadas por Custos Fixos/Pessoal/Operacional/
// Administrativo/Outros) mas nunca tinha sido conectado a nenhuma tela.
// Correção pela causa raiz: remove a duplicata local, usa a fonte única.

const DespesaFormModal = ({ isOpen, onClose, onSuccess, initialData = null, readOnly = false }) => {
  const { saveDespesa } = useDespesas();
  const [formData, setFormData] = useState({
    data: '',
    categoria: '',
    descricao: '',
    valor: '',
    forma_pagamento: '',
    observacoes: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialData && isOpen) {
      setFormData({
        data: initialData.data ? initialData.data.split('T')[0] : '',
        categoria: initialData.categoria || '',
        descricao: initialData.descricao || '',
        valor: initialData.valor?.toString() || '',
        forma_pagamento: initialData.forma_pagamento || '',
        observacoes: initialData.observacoes || ''
      });
    } else if (!isOpen) {
      setFormData({
        data: new Date().toISOString().split('T')[0],
        categoria: '',
        descricao: '',
        valor: '',
        forma_pagamento: '',
        observacoes: ''
      });
    }
  }, [initialData, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.data || !formData.categoria || !formData.descricao.trim() || !formData.valor) {
      toast.error('Preencha todos os campos obrigatórios.');
      return;
    }

    const payload = {
      ...formData,
      valor: parseFloat(formData.valor.toString().replace(',', '.'))
    };

    setLoading(true);
    try {
      await saveDespesa(payload, initialData?.id);
      toast.success(initialData ? 'Despesa atualizada!' : 'Despesa lançada!');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.message || 'Erro ao salvar despesa.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={readOnly ? `Visualizar — ${formData.descricao || ''}` : (initialData ? 'Editar Despesa' : 'Nova Despesa')}
      size="sm"
      loading={loading}
      footer={readOnly ? (
        <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
      ) : (
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-despesa" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </>
      )}
    >
        <form id="form-despesa" onSubmit={handleSubmit} className="space-y-4">
        <fieldset disabled={readOnly} className={readOnly ? 'contents [&_*]:!cursor-default' : 'contents'}>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Data" required>
              <DatePicker id="data" name="data" value={formData.data} onChange={(value) => handleChange({ target: { name: 'data', value } })} />
            </Field>
            <Field label="Categoria" required>
              <Select value={formData.categoria} onChange={(val) => handleSelectChange('categoria', val)} placeholder="Selecione...">

                  {/* `SelectGroup` + `SelectLabel` do legado viram um único
                      `Select.Group label`: o rótulo passa a ser prop, e o
                      grupo ganha `role="group"` com nome acessível. */}
                  {GRUPOS_CATEGORIA.map(grupo => (
                    <Select.Group key={grupo.label} label={grupo.label}>
                      {grupo.keys.map(key => (
                        <Select.Option key={key} value={key}>{CATEGORIAS_DESPESA[key]}</Select.Option>
                      ))}
                    </Select.Group>
                  ))}
              </Select>
            </Field>
          </div>

          <Field label="Descrição" required>
            <Input id="descricao" name="descricao" value={formData.descricao} onChange={handleChange} placeholder="Ex: Compra de luvas e álcool gel" required />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Valor (R$)" required>
              <CurrencyInput name="valor" id="valor" value={formData.valor} onChange={handleChange} placeholder="0.00" />
            </Field>
            <Field label="Forma de Pagamento">
              <Input id="forma_pagamento" name="forma_pagamento" value={formData.forma_pagamento} onChange={handleChange} placeholder="Ex: Pix, Boleto..." />
            </Field>
          </div>

          <Field label="Observações">
            <Textarea id="observacoes" name="observacoes" value={formData.observacoes} onChange={handleChange} placeholder="Informações adicionais..." className="min-h-[80px]" />
          </Field>
        </fieldset>
        </form>
    </BaseModal>
  );
};

export default DespesaFormModal;
