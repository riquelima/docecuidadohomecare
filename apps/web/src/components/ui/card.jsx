import * as React from "react"

// CORREÇÃO (2026-08-16, Padronização Global de Cards, rodada 2 — achado em
// validação real de tela, não em teste): este componente usava `cn()`
// (`@/lib/utils`, `tailwind-merge` NU, sem o `extendTailwindMerge` de
// `design-system/tokens/cx.js`) para mesclar `className`. `cn()` não conhece
// a escala customizada `ds-accent`/`ds-card-accent-*` (E-02) — quando um
// consumidor passa `border-l-ds-accent` (LARGURA do filete, 3px) junto com
// `border-l-ds-card-accent-*` (COR do filete), `cn()` classifica os dois no
// mesmo grupo de conflito e descarta a LARGURA, sobrando só a cor: o filete
// renderiza com 1px (o `border` genérico da linha abaixo), não 3px. Achado ao
// comparar screenshots reais: `IndicatorCard` (único consumidor vivo deste
// `Card`, usado por Leads/Propostas/Contratos) tinha filete visivelmente mais
// fino que o mesmo filete em páginas que usam o `Card` nativo do Design
// System (`design-system/primitives/Card`, que já mescla via `cx()`). Mesma
// causa raiz documentada no cabeçalho de `design-system/tokens/cx.js` — só
// que lá o `cx()` correto já existia; aqui, este arquivo nunca foi migrado
// para usá-lo. `cx()` é um superconjunto de `cn()` (mesmo `twMerge`, só com
// mais grupos de classe reconhecidos) — trocar não muda nenhum outro
// comportamento de merge já existente.
import { cx as cn } from "@/design-system/tokens/cx.js"

// DS-020D (2026-07-31) — Padronização Institucional dos Cards, Wave 2. Este
// era o único ponto do app que ainda tinha sombra sempre-ligada (`shadow`
// fixo, nunca condicional) e radius/bg via variáveis "Tema Global 2.0"
// (`--card-radius`/`--card-bg`) — a mesma dupla que o mecanismo de
// personalização em Configurações → Tema Global → Cards controlava
// (`cardBg`/`radiusCards`). Essa seção do Theme Editor foi removida da
// interface nesta Wave (decisão do Product Owner — ver relatório DS-020D),
// exatamente porque ela permitia recriar a divergência que a DS-020C já
// tinha proibido ("não manter dois estilos coexistindo"). Sem a seção viva,
// `--card-radius`/`--card-bg` nunca mais são setadas em runtime — então
// apontar para o token único do Design System (`--ds-card-*`, Camada 3,
// congelado por ADR-DS-001) é a fonte institucional correta agora, não uma
// segunda fonte concorrente. `text-card-foreground` (legado) virou
// `text-ds-card-text` pelo mesmo motivo — é a mesma família de token.
// Mudança visual real e aceita (raio 0.75rem→4px, sem sombra) — mesmo tipo
// de decisão já aprovada na DS-020A.1/DS-020C, ver relatório DS-020D §7.
const Card = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "rounded-ds-card border border-ds-card-border bg-ds-card-bg text-ds-card-text",
      className
    )}
    {...props} />
))
Card.displayName = "Card"

// CardHeader nunca teve bg próprio (transparente, deixava o bg do Card raiz
// aparecer por trás). Fundo do Cabeçalho (`--card-header-bg`) era outro
// campo da seção "Cards" removida do Theme Editor nesta Wave — fallback
// `transparent` continua correto como único comportamento possível agora.
const CardHeader = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6 bg-[var(--card-header-bg,transparent)]", className)}
    {...props} />
))
CardHeader.displayName = "CardHeader"

const CardTitle = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("font-semibold leading-none tracking-tight", className)}
    {...props} />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props} />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
))
CardContent.displayName = "CardContent"

// Tema Global 2.0 — Fase 2 (2026-07-25): mesmo raciocínio de CardHeader
// acima — sem bg próprio hoje, fallback `transparent` preserva o visual.
const CardFooter = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0 bg-[var(--card-footer-bg,transparent)]", className)}
    {...props} />
))
CardFooter.displayName = "CardFooter"

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent }