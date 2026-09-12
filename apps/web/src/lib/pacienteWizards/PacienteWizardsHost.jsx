
import React, { useState, useEffect } from 'react';
import WizardConfiguracaoOperacional from '@/components/WizardConfiguracaoOperacional';
import { _subscribe } from './store';

/**
 * PacienteWizardsHost.jsx — monta-se UMA VEZ na raiz do app (ver `App.jsx`,
 * ao lado de `<Toaster/>`). Escuta `abrirConfiguracaoOperacional(...)` (ou
 * qualquer outro wizard de paciente futuro) e renderiza o wizard correto.
 *
 * Isso é o que permite que a ação "Configurar Atendimento" seja disparada
 * de qualquer lugar (Tela 360°, Dashboard, Workflow, futura ISA) sem que
 * cada chamador precise montar/desmontar o próprio `WizardConfiguracaoOperacional`
 * — só este host o faz, uma vez.
 */
const PacienteWizardsHost = () => {
  const [pedido, setPedido] = useState(null); // { tipo, paciente, onSuccess }

  useEffect(() => {
    return _subscribe((tipo, payload) => {
      setPedido({ tipo, ...payload });
    });
  }, []);

  const fechar = () => setPedido(null);

  if (!pedido) return null;

  if (pedido.tipo === 'configuracao-operacional') {
    return (
      <WizardConfiguracaoOperacional
        isOpen
        paciente={pedido.paciente}
        onClose={fechar}
        onSuccess={() => { pedido.onSuccess?.(); fechar(); }}
      />
    );
  }

  return null;
};

export default PacienteWizardsHost;
