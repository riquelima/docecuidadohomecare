"use client"

import * as React from "react"
import * as ProgressPrimitive from "@radix-ui/react-progress"

import { cn } from "@/lib/utils"

/**
 * ACAD-QA-002 (2026-08-28) — `value` era desestruturado e NUNCA repassado ao
 * `ProgressPrimitive.Root`. A barra era desenhada só pelo `transform` inline,
 * então o Radix ficava em `data-state="indeterminate"`, sem `aria-valuenow` nem
 * `aria-valuetext`: um leitor de tela ouvia "barra de progresso" sem número.
 *
 * Correção mínima e aditiva: repassar `value` (e `max`, que o Radix usa para
 * calcular a porcentagem). Nada visual muda — o indicador continua posicionado
 * pelo mesmo `transform`; `value` ausente ou nulo segue indeterminado, como
 * antes. Consumidores existentes (`WizardProgress`) não precisam de alteração.
 */
const Progress = React.forwardRef(({ className, value, max = 100, ...props }, ref) => (
  <ProgressPrimitive.Root
    ref={ref}
    value={value ?? null}
    max={max}
    className={cn(
      "relative h-2 w-full overflow-hidden rounded-full bg-primary/20",
      className
    )}
    {...props}>
    <ProgressPrimitive.Indicator
      className="h-full w-full flex-1 bg-primary transition-all"
      style={{ transform: `translateX(-${100 - (value || 0)}%)` }} />
  </ProgressPrimitive.Root>
))
Progress.displayName = ProgressPrimitive.Root.displayName

export { Progress }