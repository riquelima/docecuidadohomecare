
import React, { useRef, useState } from 'react';
import BaseModal from '@/components/BaseModal';
import { Button } from '@/design-system';
import { Loader2 } from 'lucide-react';
import PlanoForm from '@/components/forms/PlanoForm';

/**
 * PlanoFormModal.jsx — wrapper fino sobre `PlanoForm` (Fase A,
 * `docs/architecture/JORNADA_PACIENTE.md`).
 *
 * Extração puramente estrutural: toda a lógica/estado/JSX que existia aqui
 * foi movida para `PlanoForm.jsx` sem nenhuma alteração de comportamento,
 * payload ou regra de negócio — este arquivo só resolve o "container"
 * (BaseModal) e repassa `submit`/estado via ref.
 */
const PlanoFormModal = ({ isOpen, onClose, onSuccess, initialData = null, readOnly = false }) => {
  const formRef = useRef(null);
  const [estado, setEstado] = useState({ loading: false, carregando: true, podeSalvar: false });

  const handleSubmit = async () => {
    const ok = await formRef.current?.submit();
    if (ok) { onSuccess?.(); onClose(); }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={readOnly
        ? `Visualizar — ${initialData?.expand?.paciente_id?.nome || 'Programa'} (v${initialData?.versao})`
        : (initialData ? `Editar Programa (v${initialData.versao})` : 'Novo PAD')}
      size="xl"
      loading={estado.loading}
      footer={readOnly ? (
        <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
      ) : (
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={estado.loading}>Cancelar</Button>
          <Button variant="primary" type="button" onClick={handleSubmit} disabled={estado.loading || estado.carregando}>{estado.loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{initialData ? 'Salvar' : 'Criar PAD'}</Button>
        </>
      )}
    >
      <PlanoForm
        ref={formRef}
        isOpen={isOpen}
        initialData={initialData}
        readOnly={readOnly}
        onStateChange={setEstado}
      />
    </BaseModal>
  );
};

export default PlanoFormModal;
