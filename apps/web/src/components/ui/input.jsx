import * as React from "react"

import { cn } from "@/lib/utils"

// Tema Global 2.0 — Fase 2 (2026-07-25): `rounded-md` virou `var(--input-
// radius, …)` (mesmo fallback que `rounded-md` já resolvia). `bg-transparent`
// virou `var(--input-bg, transparent)`; cor de texto (antes implícita/
// herdada) virou `var(--input-text, inherit)`; `placeholder:text-muted-
// foreground` virou `placeholder:text-[var(--input-placeholder-color, …)]`;
// disabled ganhou bg/text próprios com fallback igual ao estado normal
// (o dimming continua vindo só de `disabled:opacity-50`, como antes). O
// `border-color` no foco (`input:focus-visible` em index.css) foi
// atualizado separadamente para ler `--input-focus-border-color`. Zero
// mudança visual sem override do admin em Tema Global.
const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-9 w-full rounded-[var(--input-radius,calc(var(--radius)_-_2px))] border border-input bg-[var(--input-bg,transparent)] px-3 py-1 text-base text-[var(--input-text,inherit)] shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-[var(--input-placeholder-color,hsl(var(--muted-foreground)))] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[var(--input-disabled-bg,var(--input-bg,transparent))] disabled:text-[var(--input-disabled-text,inherit)] md:text-sm",
        className
      )}
      ref={ref}
      {...props} />
  );
})
Input.displayName = "Input"

export { Input }