import React from 'react';
// Wave 2 — Button do Design System.
import { Button } from '@/design-system';
import { X } from 'lucide-react';

/**
 * WizardHeader — cabeçalho fixo do variant `fullscreen` (o variant `modal`
 * usa o header nativo do `BaseModal`, que já cobre o mesmo contrato de
 * "altura fixa, nunca rola"). Extraído do `VisitaTecnicaWizard.jsx`
 * original, generalizado para qualquer wizard em tela cheia.
 */
const WizardHeader = ({ title, description, badge, onClose, cancelLabel = 'Cancelar' }) => (
  <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b px-4 sm:px-8 py-3 flex items-center justify-between">
    <div>
      <p className="text-sm font-semibold">{title}</p>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </div>
    <div className="flex items-center gap-3">
      {badge}
      {/* `title` virou `aria-label`: o botão de ícone precisa de nome
          acessível de verdade, e o DS exige isso por contrato. */}
      <Button variant="ghost" size="icon" onClick={onClose} aria-label={cancelLabel}>
        <X className="h-4 w-4" />
      </Button>
    </div>
  </div>
);

export default WizardHeader;
