/**
 * Alert — família 9 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Fase Feedback (construção) · `API_REFERENCE.md` §9 · E-02.
 *
 * Objetivo: mensagem inline que precisa de atenção — falha ao carregar,
 * validação rejeitada, aviso operacional. Mesmo filete de acento lateral de
 * 3px que `WarningCard` (família Cards) já usa — E-02, ratificada desde
 * 27/07/2026 (Fase 5.2). Sem ícone colorido: o filete já qualifica o tom, o
 * texto informa o que aconteceu — mesma regra do `WarningCard`
 * ("nenhum ícone gigante: o filete já qualifica").
 *
 * `role="alert"` (não `role="status"`, ao contrário do `WarningCard`):
 * preserva o comportamento do `Alert` legado (`@/components/ui/alert`, que
 * também usa `role="alert"`) — uma região viva ASSERTIVA, apropriada para
 * falha/erro que interrompe. `WarningCard` é `role="status"` porque é um
 * aviso inline não-bloqueante (uma nota de rodapé de card, não uma falha).
 *
 * Composição (mesma convenção de `Card`/`Dialog`): forma composta
 * (`Alert.Title`/`Alert.Description`) e nomes soltos (`AlertTitle`/
 * `AlertDescription`) são o MESMO componente.
 *
 * DS-020G (2026-08-01) — Consolidação de Alert Cards/Estados Visuais (Wave
 * 5): `tone` ganhou `positive`/`info`, além dos `attention`/`critical` que
 * já existiam — os 4 estados semânticos universais do produto agora têm
 * filete próprio aqui. Nenhum token novo, nenhum hex novo: os 2 tons
 * adicionados reaproveitam exatamente os mesmos `--ds-semantic-positive-fg`/
 * `-info-fg` que `Badge`/`Field`/`Empty` já usam desde a Fase Feedback —
 * só faltava o Card/Alert alcançá-los (ver `Card.classes.js`). Evolução
 * aditiva: `tone` continua opcional, default `attention` inalterado, nenhum
 * consumidor existente muda de aparência.
 */
import { forwardRef } from 'react';
import { ALERT_ACENTO, ALERT_ACENTO_TONS, ALERT_BASE, cx } from './Alert.classes.js';

/**
 * @type {React.ForwardRefExoticComponent<import('./Alert.types').AlertProps>}
 */
const Alert = forwardRef(function Alert({ tone = 'attention', className, children, ...rest }, ref) {
  return (
    <div
      {...rest}
      ref={ref}
      role="alert"
      className={cx(ALERT_BASE, ALERT_ACENTO, ALERT_ACENTO_TONS[tone], className)}
    >
      {children}
    </div>
  );
});

const Title = forwardRef(function AlertTitle({ className, children, ...rest }, ref) {
  return (
    <strong {...rest} ref={ref} className={className}>
      {children}
    </strong>
  );
});

const Description = forwardRef(function AlertDescription({ className, children, ...rest }, ref) {
  return (
    <p {...rest} ref={ref} className={className}>
      {children}
    </p>
  );
});

Alert.Title = Title;
Alert.Description = Description;

export { Alert, Title as AlertTitle, Description as AlertDescription };
export default Alert;
