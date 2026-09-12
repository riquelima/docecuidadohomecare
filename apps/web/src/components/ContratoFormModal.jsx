
import React, { useState, useEffect } from 'react';
import BaseModal, { ModalSection, ModalField } from '@/components/BaseModal';
import { Input, Textarea, Button, Select, CurrencyInput, DatePicker } from '@/design-system';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useContratos } from '@/hooks/useContratos';
import { centrosCusto as ccSvc } from '@/services/financeiroService';
import { formatNome, formatCPF } from '@/lib/inputFormatters';

const BASE_CALCULO_LABEL = { valor_fixo: 'Valor Fixo', por_plantao: 'Por Plantão' };
const CICLO_LABEL = { mensal: 'Mensal', quinzenal: 'Quinzenal', semanal: 'Semanal' };
const FORMA_COBRANCA_LABEL = { mensal: 'Mensal', quinzenal: 'Quinzenal', semanal: 'Semanal', diario: 'Diário', avulso: 'Avulso' };

/**
 * ContratoFormModal — TASK-CRM-007. Edição livre de um Contrato em Rascunho
 * (única fase em que isso é permitido — a partir de Enviado, mudanças vão
 * pelo Aditivo depois de Vigente; ver `podeEditar` no ContratoViewModal).
 * Update simples via `atualizarContrato`, sem workflow — em Rascunho o
 * Contrato ainda não gerou nenhum efeito colateral para recalcular.
 *
 * TASK-CRM-008: abrangência ampliada — cobre também os campos
 * operacionais/financeiros que já existem no schema (migration 022) mas até
 * então só eram gravados pelo workflow de conversão, nunca editáveis depois.
 */
const ContratoFormModal = ({ isOpen, onClose, onSuccess, contrato }) => {
  const { loading, atualizarContrato } = useContratos();
  const [centros, setCentros] = useState([]);
  const [formData, setFormData] = useState({
    cliente_pagador: '', vigencia_inicio: '', vigencia_fim: '', centro_custo_id: '', origem: '',
    base_calculo: '', valor_fixo: '', valor_mensal: '', valor_diario: '', ciclo: '', forma_cobranca: '', dia_vencimento: '',
    tipo_servico: '', carga_horaria: '', plantoes_mes: '', profissional_responsavel: '', cpf_responsavel_financeiro: '',
    observacoes: '',
  });

  useEffect(() => {
    if (isOpen) {
      ccSvc.listar({ sort: 'nome' }).then(setCentros).catch(() => setCentros([]));
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && contrato) {
      setFormData({
        cliente_pagador: contrato.cliente_pagador || '',
        vigencia_inicio: contrato.vigencia_inicio || '',
        vigencia_fim: contrato.vigencia_fim || '',
        centro_custo_id: contrato.centro_custo_id || '',
        origem: contrato.origem || '',
        base_calculo: contrato.base_calculo || '',
        valor_fixo: contrato.valor_fixo != null ? String(contrato.valor_fixo) : '',
        valor_mensal: contrato.valor_mensal != null ? String(contrato.valor_mensal) : '',
        valor_diario: contrato.valor_diario != null ? String(contrato.valor_diario) : '',
        ciclo: contrato.ciclo || '',
        forma_cobranca: contrato.forma_cobranca || '',
        dia_vencimento: contrato.dia_vencimento != null ? String(contrato.dia_vencimento) : '',
        tipo_servico: contrato.tipo_servico || '',
        carga_horaria: contrato.carga_horaria || '',
        plantoes_mes: contrato.plantoes_mes != null ? String(contrato.plantoes_mes) : '',
        profissional_responsavel: contrato.profissional_responsavel || '',
        cpf_responsavel_financeiro: contrato.cpf_responsavel_financeiro || '',
        observacoes: contrato.observacoes || '',
      });
    }
  }, [isOpen, contrato]);

  const FORMATTERS_MAP = { cliente_pagador: formatNome, profissional_responsavel: formatNome, cpf_responsavel_financeiro: formatCPF };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const formatter = FORMATTERS_MAP[name];
    setFormData((prev) => ({ ...prev, [name]: formatter ? formatter(value) : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.cliente_pagador || !formData.vigencia_inicio) {
      toast.error('Preencha Cliente/Pagador e Início da Vigência.');
      return;
    }
    try {
      await atualizarContrato(contrato.id, {
        ...formData,
        valor_fixo: formData.valor_fixo ? parseFloat(String(formData.valor_fixo).replace(',', '.')) : null,
        valor_mensal: formData.valor_mensal ? parseFloat(String(formData.valor_mensal).replace(',', '.')) : null,
        valor_diario: formData.valor_diario ? parseFloat(String(formData.valor_diario).replace(',', '.')) : null,
        dia_vencimento: formData.dia_vencimento ? parseInt(formData.dia_vencimento, 10) : null,
        plantoes_mes: formData.plantoes_mes ? parseInt(formData.plantoes_mes, 10) : null,
      });

      // GAP-UI-006 (CICLO 14): "Dia de Vencimento" existe em DOIS lugares.
      // Este formulário grava `contratos.dia_vencimento`, que os geradores de
      // documento imprimem (fatura, contrato, estudo comercial). Mas quem
      // decide a data do Recebimento é `config_faturamento.dia_vencimento`
      // (`_calcularDataVencimento`, competenciaApuracaoService). Sem propagar,
      // o operador preenchia o campo, via "Contrato atualizado" e a apuração
      // continuava sem vencimento — falha silenciosa medida no CICLO 13.
      //
      // A propagação usa a MESMA função oficial da tela de Configuração
      // Financeira (`atualizarContratoCompleto`, hoje com semântica de patch),
      // então nenhum outro campo da config é tocado. Falhar aqui não invalida
      // a edição do contrato, que já foi persistida: avisa e segue.
      if (contrato.paciente_id) {
        try {
          const { comercialEngine } = await import('@/lib/comercialEngine');
          const r = await comercialEngine.atualizarContratoCompleto({
            pacienteId: contrato.paciente_id,
            contrato: {},
            config: { dia_vencimento: formData.dia_vencimento ? parseInt(formData.dia_vencimento, 10) : null },
            origem: 'contrato_form',
          });
          if (!r.ok) {
            toast.warning('Contrato salvo, mas o dia de vencimento não chegou à Configuração Financeira — ajuste por lá para que a apuração o use.');
          }
        } catch {
          toast.warning('Contrato salvo, mas o dia de vencimento não chegou à Configuração Financeira — ajuste por lá para que a apuração o use.');
        }
      }

      toast.success('Contrato atualizado.');
      onSuccess?.();
      onClose();
    } catch (error) {
      toast.error(error.message || 'Erro ao salvar o Contrato.');
    }
  };

  if (!contrato) return null;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Editar Contrato — ${contrato.numero || contrato.id}`}
      size="lg"
      loading={loading}
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-contrato" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </>
      )}
    >
      <form id="form-contrato" onSubmit={handleSubmit} className="space-y-6">
        <ModalSection title="Identificação" cols={2}>
          <ModalField label="Cliente/Pagador" required span={2}>
            <Input id="cliente_pagador" name="cliente_pagador" value={formData.cliente_pagador} onChange={handleChange} />
          </ModalField>
          <ModalField label="Centro de Custo">
            <Select value={formData.centro_custo_id} onChange={(v) => setFormData((prev) => ({ ...prev, centro_custo_id: v }))} placeholder="Selecione...">
                {centros.map((c) => <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>)}
            </Select>
          </ModalField>
          <ModalField label="Origem" hint="Ex: indicação, site, parceria...">
            <Input id="origem" name="origem" value={formData.origem} onChange={handleChange} />
          </ModalField>
        </ModalSection>

        <ModalSection title="Vigência" cols={2}>
          <ModalField label="Início da Vigência" required>
            <DatePicker id="vigencia_inicio" name="vigencia_inicio" value={formData.vigencia_inicio} onChange={(value) => handleChange({ target: { name: 'vigencia_inicio', value } })} />
          </ModalField>
          <ModalField label="Fim da Vigência">
            <DatePicker id="vigencia_fim" name="vigencia_fim" value={formData.vigencia_fim} onChange={(value) => handleChange({ target: { name: 'vigencia_fim', value } })} />
          </ModalField>
        </ModalSection>

        <ModalSection title="Precificação" cols={3}>
          <ModalField label="Base de Cálculo">
            <Select value={formData.base_calculo} onChange={(v) => setFormData((prev) => ({ ...prev, base_calculo: v }))} placeholder="Selecione...">
                {Object.entries(BASE_CALCULO_LABEL).map(([v, label]) => <Select.Option key={v} value={v}>{label}</Select.Option>)}
            </Select>
          </ModalField>
          <ModalField label="Valor Fixo (R$)">
            <CurrencyInput name="valor_fixo" id="valor_fixo" value={formData.valor_fixo} onChange={handleChange} placeholder="0.00" />
          </ModalField>
          <ModalField label="Ciclo">
            <Select value={formData.ciclo} onChange={(v) => setFormData((prev) => ({ ...prev, ciclo: v }))} placeholder="Selecione...">
                {Object.entries(CICLO_LABEL).map(([v, label]) => <Select.Option key={v} value={v}>{label}</Select.Option>)}
            </Select>
          </ModalField>
          <ModalField label="Valor Mensal (R$)">
            <CurrencyInput name="valor_mensal" id="valor_mensal" value={formData.valor_mensal} onChange={handleChange} placeholder="0.00" />
          </ModalField>
          <ModalField label="Valor Diário (R$)">
            <CurrencyInput name="valor_diario" id="valor_diario" value={formData.valor_diario} onChange={handleChange} placeholder="0.00" />
          </ModalField>
          <ModalField label="Forma de Cobrança">
            <Select value={formData.forma_cobranca} onChange={(v) => setFormData((prev) => ({ ...prev, forma_cobranca: v }))} placeholder="Selecione...">
                {Object.entries(FORMA_COBRANCA_LABEL).map(([v, label]) => <Select.Option key={v} value={v}>{label}</Select.Option>)}
            </Select>
          </ModalField>
          <ModalField label="Dia de Vencimento">
            <Input type="number" min="1" max="31" id="dia_vencimento" name="dia_vencimento" value={formData.dia_vencimento} onChange={handleChange} />
          </ModalField>
          <ModalField label="Plantões/Mês">
            <Input type="number" min="0" id="plantoes_mes" name="plantoes_mes" value={formData.plantoes_mes} onChange={handleChange} />
          </ModalField>
        </ModalSection>

        <ModalSection title="Serviço" cols={2}>
          <ModalField label="Tipo de Serviço" span={2}>
            <Input id="tipo_servico" name="tipo_servico" value={formData.tipo_servico} onChange={handleChange} placeholder="Ex: Cuidados domiciliares 12h..." />
          </ModalField>
          <ModalField label="Carga Horária">
            <Input id="carga_horaria" name="carga_horaria" value={formData.carga_horaria} onChange={handleChange} placeholder="Ex: 12h diurno + 12h noturno" />
          </ModalField>
          <ModalField label="Profissional Responsável">
            <Input id="profissional_responsavel" name="profissional_responsavel" value={formData.profissional_responsavel} onChange={handleChange} />
          </ModalField>
          <ModalField label="CPF Responsável Financeiro" span={2}>
            <Input id="cpf_responsavel_financeiro" name="cpf_responsavel_financeiro" value={formData.cpf_responsavel_financeiro} onChange={handleChange} placeholder="000.000.000-00" />
          </ModalField>
        </ModalSection>

        <ModalSection title="Observações" cols={1}>
          <ModalField label="Observações">
            <Textarea id="observacoes" name="observacoes" value={formData.observacoes} onChange={handleChange} className="min-h-[60px]" />
          </ModalField>
        </ModalSection>

        <p className="text-xs text-muted-foreground">
          Edição livre disponível só enquanto o Contrato está em Rascunho. A partir de Enviado, mudanças de valor/escopo passam a exigir um Aditivo Contratual (uma vez Vigente).
        </p>
      </form>
    </BaseModal>
  );
};

export default ContratoFormModal;
