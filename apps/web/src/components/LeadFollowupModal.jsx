
import React, { useState, useEffect } from 'react';
import BaseModal, { ModalSection } from '@/components/BaseModal';
import { Field, Input, Select, Textarea, DatePicker } from '@/design-system';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { leadService } from '@/services/leadService';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

const TIPOS_FOLLOWUP = { ligacao: 'Ligação', mensagem: 'Mensagem', email: 'E-mail', visita: 'Visita', outro: 'Outro' };

const EMPTY = () => ({ data: new Date().toISOString().slice(0, 10), tipo: '', resultado: '', proximaAcao: '', proximoFollowup: '', status: 'aberto' });

/**
 * LeadFollowupModal — registra um novo Follow-up para um Lead (permite
 * múltiplos, nunca sobrescreve os anteriores — ver leadService.criarFollowup).
 *
 * TASK-CRM-002: migrado para o BaseModal oficial; erro técnico real sempre
 * exibido (nunca escondido atrás de "Erro ao registrar follow-up.").
 */
const LeadFollowupModal = ({ isOpen, onClose, onSuccess, lead }) => {
  const { currentUser } = useAuth();
  const [fd, setFd] = useState(EMPTY());
  const [erro, setErro] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (isOpen) { setFd(EMPTY()); setErro(''); } }, [isOpen]);

  const handleSubmit = async () => {
    if (!fd.tipo) { setErro('Selecione o tipo de follow-up.'); toast.error('Selecione o tipo de follow-up.'); return; }
    setErro('');
    setLoading(true);
    try {
      const resultado = await leadService.criarFollowup(lead.id, fd, currentUser?.email || 'Sistema');
      if (!resultado.ok) {
        console.error('[LeadFollowupModal] leadService retornou erro:', resultado.erro);
        toast.error(resultado.erro?.mensagem || 'Erro ao registrar follow-up.');
        return;
      }
      toast.success('Follow-up registrado!');
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('[LeadFollowupModal] Exceção inesperada ao registrar follow-up:', {
        status: err?.status ?? err?.response?.status, response: err?.response ?? err?.data, stack: err?.stack,
      });
      toast.error(getPbErrorMessage(err, 'Erro ao registrar follow-up.'));
    } finally { setLoading(false); }
  };

  if (!lead) return null;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Novo Follow-up — ${lead.nome}`}
      size="md"
      loading={loading}
      onSubmit={handleSubmit}
      submitLabel="Registrar"
    >
      <ModalSection title="Follow-up" cols={2}>
        <Field label="Data">
          <DatePicker value={fd.data} onChange={value => setFd(p => ({ ...p, data: value }))} />
        </Field>
        <Field label="Tipo" required error={erro || undefined}>
          <Select value={fd.tipo} onChange={v => { setFd(p => ({ ...p, tipo: v })); setErro(''); }} placeholder="Selecione...">
            {Object.entries(TIPOS_FOLLOWUP).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
          </Select>
        </Field>
        <Field label="Resultado" className="sm:col-span-2">
          <Textarea value={fd.resultado} onChange={e => setFd(p => ({ ...p, resultado: e.target.value }))} className="min-h-[70px]" placeholder="O que foi conversado/decidido..." />
        </Field>
        <Field label="Próxima Ação" className="sm:col-span-2">
          <Input value={fd.proximaAcao} onChange={e => setFd(p => ({ ...p, proximaAcao: e.target.value }))} placeholder="Ex: Ligar novamente na quinta" />
        </Field>
        <Field label="Próximo Follow-up">
          <DatePicker value={fd.proximoFollowup} onChange={value => setFd(p => ({ ...p, proximoFollowup: value }))} />
        </Field>
        <Field label="Status Deste Follow-up">
          <Select value={fd.status} onChange={v => setFd(p => ({ ...p, status: v }))}>
            <Select.Option value="aberto">Aberto</Select.Option><Select.Option value="concluido">Concluído</Select.Option><Select.Option value="cancelado">Cancelado</Select.Option>
          </Select>
        </Field>
      </ModalSection>
    </BaseModal>
  );
};

export default LeadFollowupModal;
