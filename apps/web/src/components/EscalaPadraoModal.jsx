
import React, { useRef, useState } from 'react';
import BaseModal from '@/components/BaseModal';
import EscalaPadraoForm from '@/components/forms/EscalaPadraoForm';

/**
 * EscalaPadraoModal.jsx — wrapper fino sobre `EscalaPadraoForm` (Fase A,
 * `docs/architecture/JORNADA_PACIENTE.md`).
 *
 * Extração puramente estrutural: toda a lógica/estado/JSX que existia aqui
 * foi movida para `EscalaPadraoForm.jsx` sem nenhuma alteração de
 * comportamento, payload ou regra de negócio — este arquivo só resolve o
 * "container" (BaseModal) e repassa `submit`/estado via ref, exatamente como
 * o `handleSubmit`/`submitDisabled` originais funcionavam.
 *
 * @param {boolean} isOpen
 * @param {Function} onClose
 * @param {object} paciente
 */
const EscalaPadraoModal = ({ isOpen, onClose, paciente }) => {
  const formRef = useRef(null);
  const [estado, setEstado] = useState({ loading: false, saving: false, podeSalvar: false });

  const handleSubmit = async () => {
    const ok = await formRef.current?.submit();
    if (ok) onClose?.();
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Escala Padrão — ${paciente?.nome || ''}`}
      description={'Defina como os profissionais serão distribuídos. Esta configuração é usada pelo "Gerar Escala".'}
      size="lg"
      loading={estado.saving}
      onSubmit={handleSubmit}
      submitLabel="Salvar Escala Padrão"
      submitDisabled={estado.saving || estado.loading || !estado.podeSalvar}
    >
      <EscalaPadraoForm
        ref={formRef}
        paciente={paciente}
        isOpen={isOpen}
        onStateChange={setEstado}
      />
    </BaseModal>
  );
};

export default EscalaPadraoModal;
