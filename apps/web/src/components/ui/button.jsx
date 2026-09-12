import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  // BRAND-003 (Fase 2, H2): `rounded-[var(--button-radius,…)]` (Tema Global
  // 2.0 legado) trocado por `rounded-ds-button` — mesma classe que o Button
  // oficial do DS usa (`Button.classes.js`, BASE) — já ligada à Camada 3
  // (`--ds-button-radius`), que a ponte `bridge.js` (D26) alimenta a partir
  // do campo `radiusButtons` do Tema Global. Zero perda de customização.
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-ds-button text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // BRAND-003 (Fase 2, H2): as variantes com uso real confirmado em
        // tela (default/outline/ghost — ver PacienteAnexosSection.jsx,
        // AnexoViewer.jsx, DocumentCenterAnexosPage.jsx — `HomePage.jsx`,
        // consumidor citado originalmente aqui, foi removido na wave
        // CONSOLIDATION-001/2026-08-02 por ser código morto sem rota)
        // trocam `var(--button-{variante}-{prop})` (variável "Tema Global
        // 2.0" legada, paralela) por `var(--ds-button-{variante}-{prop})` —
        // a MESMA ponte (`bridge.js`, D26) que já alimenta o Button oficial
        // do Design System a partir dos campos `btnPrimaryBg`/
        // `btnOutlineBg`/`btnGhostBg`/etc. do Tema Global. Nenhuma
        // capacidade de customização é perdida — só passa a vir pelo
        // caminho oficial em vez de uma segunda variável paralela.
        // `destructive` migra para `--ds-button-danger-*` pelo mesmo motivo
        // (D27: campo semântico de erro, sem campo novo).
        default:
          "bg-[var(--ds-button-primary-bg)] text-[var(--ds-button-primary-text)] border-[color:var(--ds-button-primary-border)] shadow hover:bg-[var(--ds-button-primary-hover)] active:bg-[var(--ds-button-primary-active)] disabled:bg-[var(--ds-button-primary-disabled)]",
        destructive:
          "bg-[var(--ds-button-danger-bg)] text-[var(--ds-button-danger-text)] border-[color:var(--ds-button-danger-border)] shadow-sm hover:bg-[var(--ds-button-danger-hover)] active:bg-[var(--ds-button-danger-active)] disabled:bg-[var(--ds-button-danger-disabled)]",
        success:
          "bg-[var(--ds-button-success-bg)] text-[var(--ds-button-success-text)] border-[color:var(--ds-button-success-border)] shadow-sm hover:bg-[var(--ds-button-success-hover)] active:bg-[var(--ds-button-success-active)] disabled:bg-[var(--ds-button-success-disabled)]",
        // `warning`/`info`/`link` não têm variante equivalente no Button
        // oficial do DS (que só tem primary/secondary/outline/ghost/danger/
        // success) e não têm nenhum uso real confirmado em tela — mantidas
        // como estavam (tokens de tema base já existentes, não hex), sem
        // criar variante nova (fora do mandato desta Wave).
        warning:
          "bg-warning text-warning-foreground shadow-sm hover:bg-warning/90",
        info:
          "bg-info text-info-foreground shadow-sm hover:bg-info/90",
        outline:
          "border bg-[var(--ds-button-outline-bg)] text-[var(--ds-button-outline-text)] border-[color:var(--ds-button-outline-border)] shadow-sm hover:bg-[var(--ds-button-outline-hover)] hover:text-accent-foreground active:bg-[var(--ds-button-outline-active)] disabled:bg-[var(--ds-button-outline-disabled)]",
        secondary:
          "bg-[var(--ds-button-secondary-bg)] text-[var(--ds-button-secondary-text)] border-[color:var(--ds-button-secondary-border)] shadow-sm hover:bg-[var(--ds-button-secondary-hover)] active:bg-[var(--ds-button-secondary-active)] disabled:bg-[var(--ds-button-secondary-disabled)]",
        ghost:
          "bg-[var(--ds-button-ghost-bg)] text-[var(--ds-button-ghost-text)] border-[color:var(--ds-button-ghost-border)] hover:bg-[var(--ds-button-ghost-hover)] hover:text-accent-foreground active:bg-[var(--ds-button-ghost-active)] disabled:bg-[var(--ds-button-ghost-disabled)]",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        // BRAND-003 (Fase 2, H2): alturas literais (h-9/h-8/h-10/h-9 w-9)
        // trocadas pela escala oficial de controle (tokens.css §15) — a
        // MESMA escala que o Button do DS usa.
        default: "h-[var(--ds-size-control)] px-4 py-2",
        sm: "h-[var(--ds-size-control-compact)] px-3 text-xs",
        lg: "h-[var(--ds-size-control-touch)] px-8",
        icon: "h-[var(--ds-size-control)] w-[var(--ds-size-control)]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button"
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props} />
  );
})
Button.displayName = "Button"

export { Button, buttonVariants }