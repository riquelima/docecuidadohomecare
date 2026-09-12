import React from 'react';
// Wave 2 — Button do Design System. O `Loader2` manual saiu: `loading` +
// `loadingLabel` fazem o mesmo e ainda anunciam o progresso.
import { Button } from '@/design-system';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

/**
 * WizardFooter — Voltar / Próximo / Salvar / Cancelar. Puramente visual;
 * toda a decisão de "qual botão mostrar" (`isLast`, `submissionMode`) já
 * vem resolvida do `useWizardValidation` via `WizardLayout`.
 */
const WizardFooter = ({
  variant,
  onCancel,
  onBack,
  onNext,
  onSubmit,
  backDisabled,
  showNext,
  showSubmit,
  busy,
  nextLabel,
  submitLabel,
  cancelLabel,
  backLabel,
  // 'default' do legado corresponde a 'primary' no Design System.
  nextVariant = 'primary',
}) => (
  <div className="flex w-full items-center justify-between gap-2">
    <div>
      {variant === 'modal' && (
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </Button>
      )}
    </div>
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={onBack}
        disabled={busy || backDisabled}
        iconStart={<ArrowLeft className="h-4 w-4" />}
      >
        {backLabel}
      </Button>
      {showNext && (
        <Button
          type="button"
          variant={nextVariant}
          onClick={onNext}
          loading={busy}
          loadingLabel="Avançando"
          iconStart={<ArrowRight className="h-4 w-4" />}
        >
          {nextLabel}
        </Button>
      )}
      {showSubmit && (
        <Button
          type="button"
          variant="primary"
          onClick={onSubmit}
          loading={busy}
          loadingLabel="Salvando"
          iconStart={<Check className="h-4 w-4" />}
        >
          {submitLabel}
        </Button>
      )}
    </div>
  </div>
);

export default WizardFooter;
