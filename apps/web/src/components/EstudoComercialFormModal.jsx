
import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Field, Input, Select, Textarea } from '@/design-system';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { estudoComercialService } from '@/services/estudoComercialService';
import { formatNome, formatTelefone } from '@/lib/inputFormatters';

/**
 * EstudoComercialFormModal — EPIC-CORE-001 (Consolidação da Jornada Comercial).
 *
 * Substitui a criação DIRETA de Paciente a partir do botão "Novo Paciente"
 * (ver PacientesSection.jsx). Em vez de criar um registro de `pacientes`
 * imediatamente (com apenas "nome" obrigatório, sem passar por
 * Proposta/Contrato), este modal abre a jornada comercial oficial pelo seu
 * início real: o Estudo Comercial — núcleo único que concentra Lead,
 * Avaliação Inicial, Plano Assistencial (estudo), Simulações e Pricing antes
 * de qualquer Paciente existir.
 *
 * ESCOPO DELIBERADAMENTE MÍNIMO (aprovado nesta EPIC): apenas identificação
 * inicial (nome de referência, cidade, origem, responsável, observações) —
 * NÃO inclui Avaliação Inicial/Simulações completas, que são objeto de
 * EPIC-CRM-002/EPIC-CRM-003 (ver ROADMAP_CRM.md). Este formulário é o ponto
 * de entrada; a precificação e a publicação como Proposta continuam
 * ocorrendo em `PropostaFormModal` (que já persiste no mesmo Estudo Comercial
 * criado aqui — ver `estudo_comercial_id`).
 *
 * O cadastro definitivo de `pacientes` continua existindo em
 * `PacienteFormModal.jsx`, mas passa a ser alcançado apenas: (a) para EDITAR
 * pacientes já existentes, ou (b) via Workflow oficial `CONVERSAO_PROPOSTA`
 * (única porta de criação de Paciente a partir de uma Proposta aprovada).
 */

const ORIGENS = {
  whatsapp: 'WhatsApp', instagram: 'Instagram', telefone: 'Telefone', google: 'Google',
  site: 'Site', indicacao: 'Indicação', parceiro: 'Parceiro', hospital: 'Hospital',
  medico: 'Médico', manual: 'Manual/Outro',
};

const EMPTY = () => ({
  pacienteNomeReferencia: '', cidade: '', origem: '',
  responsavelNome: '', responsavelTelefone: '', responsavelParentesco: '',
  observacoes: '',
});

const EstudoComercialFormModal = ({ isOpen, onClose, onSuccess }) => {
  const { currentUser } = useAuth();
  const [fd, setFd] = useState(EMPTY());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) setFd(EMPTY());
  }, [isOpen]);

  const handleSubmit = async () => {
    if (!fd.pacienteNomeReferencia.trim()) {
      toast.error('Informe ao menos um nome de referência (paciente/potencial cliente).');
      return;
    }
    setLoading(true);
    try {
      const resultado = await estudoComercialService.criarEstudo({
        pacienteNomeReferencia: fd.pacienteNomeReferencia,
        cidade: fd.cidade,
        origem: fd.origem || 'manual',
        responsavelReferencia: {
          nome: fd.responsavelNome, telefone: fd.responsavelTelefone, parentesco: fd.responsavelParentesco,
        },
        observacoes: fd.observacoes,
        criadoPor: currentUser?.email || 'Sistema',
        responsavelAtual: currentUser?.email || '',
      });
      if (!resultado.ok) {
        toast.error(resultado.erro?.mensagem || 'Erro ao criar Estudo Comercial.');
        return;
      }
      toast.success(`Estudo Comercial ${resultado.dados.numero_estudo} criado. Continue a avaliação/precificação na tela de Propostas.`);
      onSuccess?.(resultado.dados);
      onClose();
    } catch (err) {
      console.error('Erro ao criar Estudo Comercial:', err);
      toast.error('Erro ao criar Estudo Comercial.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Novo Estudo Comercial"
      description="Início da jornada comercial — o cadastro de Paciente só é criado depois do fluxo oficial: Estudo Comercial → Proposta → Conversão."
      size="md"
      loading={loading}
      onSubmit={handleSubmit}
      submitLabel="Criar Estudo Comercial"
    >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nome de Referência (paciente/potencial cliente)" required className="sm:col-span-2">
            <Input
              value={fd.pacienteNomeReferencia}
              onChange={e => setFd(p => ({ ...p, pacienteNomeReferencia: formatNome(e.target.value) }))}
              placeholder="Nome do potencial paciente"
            />
          </Field>
          <Field label="Cidade">
            <Input value={fd.cidade} onChange={e => setFd(p => ({ ...p, cidade: formatNome(e.target.value) }))} placeholder="Cidade" />
          </Field>
          <Field label="Origem">
            <Select value={fd.origem} onChange={v => setFd(p => ({ ...p, origem: v }))} placeholder="Selecione...">
              {Object.entries(ORIGENS).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
            </Select>
          </Field>

          <div className="sm:col-span-2 rounded-lg border bg-muted/20 p-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Responsável (contato)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Nome" className="sm:col-span-2">
                <Input value={fd.responsavelNome} onChange={e => setFd(p => ({ ...p, responsavelNome: formatNome(e.target.value) }))} placeholder="Nome do responsável" />
              </Field>
              <Field label="Telefone">
                <Input value={fd.responsavelTelefone} onChange={e => setFd(p => ({ ...p, responsavelTelefone: formatTelefone(e.target.value) }))} placeholder="(00) 90000-0000" />
              </Field>
              <Field label="Parentesco">
                <Input value={fd.responsavelParentesco} onChange={e => setFd(p => ({ ...p, responsavelParentesco: formatNome(e.target.value) }))} placeholder="Ex: Filho(a), Cônjuge..." />
              </Field>
            </div>
          </div>

          <Field label="Observações" className="sm:col-span-2">
            <Textarea value={fd.observacoes} onChange={e => setFd(p => ({ ...p, observacoes: e.target.value }))} className="min-h-[70px]" placeholder="Contexto inicial do contato..." />
          </Field>
        </div>
    </BaseModal>
  );
};

export default EstudoComercialFormModal;
