import React from 'react';
import { Progress } from '@/components/ui/progress';

/**
 * WizardProgress — linha "Etapa X de Y — Rótulo" + barra de progresso.
 * Peça puramente visual, sem estado próprio — recebe tudo pronto do
 * `useWizardValidation` via `WizardLayout`.
 */
const WizardProgress = ({ activeStep, total, label, progresso }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs text-muted-foreground">
      <span>Etapa {activeStep + 1} de {total}{label ? ` — ${label}` : ''}</span>
      <span>{progresso}%</span>
    </div>
    <Progress value={progresso} />
  </div>
);

export default WizardProgress;
