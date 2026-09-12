import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * WizardNavigation — indicador de etapas em formato de "pills" clicáveis.
 * Só permite clicar em etapas já visitadas (`i <= maxVisited`) — nunca
 * pula adiante de uma etapa com validação pendente (regra do ADR-011).
 */
const WizardNavigation = ({ steps, activeStep, maxVisited, onStepClick }) => (
  <div className="flex flex-wrap gap-1.5 pt-1">
    {steps.map((s, i) => {
      const visitada = i <= maxVisited;
      const ativa = i === activeStep;
      const concluida = i < activeStep;
      const Icon = s.icon;
      return (
        <button
          key={s.key}
          type="button"
          disabled={!visitada}
          onClick={() => onStepClick(i)}
          className={cn(
            'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
            ativa && 'border-primary bg-primary/10 text-primary',
            !ativa && concluida && 'border-accent/30 bg-accent/10 text-accent-foreground',
            !ativa && !concluida && visitada && 'border-border text-foreground hover:bg-muted/50',
            !visitada && 'border-transparent text-muted-foreground/50 cursor-not-allowed',
          )}
        >
          {concluida ? <Check className="h-3 w-3" /> : Icon ? <Icon className="h-3 w-3" /> : <span>{i + 1}</span>}
          {s.label}
        </button>
      );
    })}
  </div>
);

export default WizardNavigation;
