import React from 'react';
import { Button } from '@/design-system';
import { cn } from '@/lib/utils';

/**
 * Design System — Action Bar (2026-07-17, a pedido do usuário)
 *
 * Padronização institucional das barras de ação do Salutis Care OS —
 * ver especificação "PADRONIZAÇÃO GLOBAL DA ACTION BAR E HIERARQUIA DOS
 * BOTÕES". Objetivo: uma única composição visual de botões em todas as
 * páginas, sem inventar cor/altura/raio novos.
 *
 * 2026-07-30 (Sprint 1 — Dashboard · UI Polish, itens DASH-01/CMP-01):
 * a implementação interna trocou o `Button` legado (shadcn,
 * `components/ui/button.jsx`) pelo `Button` OFICIAL do Design System
 * (`@/design-system`), eliminando a coexistência de dois sistemas de botão
 * na mesma tela (achado DASH-01 do UI_POLISH_CORRECTIONS_BACKLOG.md — a
 * ActionBar renderizava outline cinza/36px ao lado de botões DS teal/28-32px
 * no Dashboard). A API pública dos 4 exports NÃO mudou: mesmas props
 * (`icon`, `children`, `className`, pass-through de `onClick`/`disabled`/
 * `title`/etc.), mesmos nomes, mesma composição. Mapeamento de papéis:
 *
 *   PrimaryActionButton   — antes variant="default" (legado) →
 *                            agora variant="primary" (DS, teal-700).
 *                            No máximo 1 por página — é a ação principal
 *                            da tela (Novo Lead, Novo Paciente...).
 *   SecondaryActionButton — antes variant="outline" (legado: fundo branco,
 *                            borda cinza) → agora variant="secondary" (DS:
 *                            surface + borda de controle — o MESMO visual
 *                            semântico, agora via tokens --ds-button-*).
 *                            Obs.: o "outline" do DS é teal e tem outro
 *                            papel (ação enfatizada sem preenchimento) —
 *                            não é o equivalente do outline legado.
 *   IconActionButton      — variant="secondary" size="icon" (quadrado, só
 *                            ícone). Sempre passar `title` — além do
 *                            tooltip nativo, ele agora serve de fallback
 *                            para `aria-label` (o Button do DS exige nome
 *                            acessível em size="icon").
 *
 * Altura: os 3 papéis usam o tamanho `default` do DS (h-ds-control, 32px —
 * altura padrão de controle do sistema; antes 36px do legado). Ganhos
 * automáticos herdados do DS: estados `loading`/`loadingLabel` (D11),
 * `disabledReason`, foco por anel de 2px apenas via teclado, movimento
 * reduzido (`prefers-reduced-motion`) e repintura via Tema Global sem
 * rebuild (camada 3 de tokens).
 *
 * ActionBar — container que junta os 3 níveis na ordem institucional
 * (Terciários → Secundários → Primário, sempre alinhados à direita,
 * primário sempre por último) sem o autor da página precisar lembrar a
 * ordem toda vez. Aceita um nó único ou array em cada slot. (Inalterado.)
 *
 * O que NÃO faz parte disso: segmented controls (Lista/Calendário/
 * Cobertura, Kanban/Lista etc.) — são controles de visualização, não
 * ações, e devem ficar visualmente separados da ActionBar (spec, seção
 * "SEGMENTED CONTROLS").
 */

const toArray = (slot) => (slot == null ? [] : Array.isArray(slot) ? slot : [slot]);

export const PrimaryActionButton = React.forwardRef(
  ({ icon: Icon, children, className, ...props }, ref) => (
    <Button
      ref={ref}
      variant="primary"
      iconStart={Icon ? <Icon className="h-4 w-4" /> : undefined}
      className={className}
      {...props}
    >
      {children}
    </Button>
  )
);
PrimaryActionButton.displayName = 'PrimaryActionButton';

export const SecondaryActionButton = React.forwardRef(
  ({ icon: Icon, children, className, size, ...props }, ref) => (
    <Button
      ref={ref}
      variant="secondary"
      size={size}
      iconStart={Icon ? <Icon className="h-4 w-4" /> : undefined}
      className={className}
      {...props}
    >
      {children}
    </Button>
  )
);
SecondaryActionButton.displayName = 'SecondaryActionButton';

export const IconActionButton = React.forwardRef(
  ({ icon: Icon, className, ...props }, ref) => (
    <Button
      ref={ref}
      variant="secondary"
      size="icon"
      className={cn(className)}
      {...props}
      aria-label={props['aria-label'] ?? props.title}
    >
      {Icon && <Icon className="h-4 w-4" />}
    </Button>
  )
);
IconActionButton.displayName = 'IconActionButton';

export const ActionBar = ({ tertiary, secondary, primary, className }) => (
  <div className={cn('flex flex-wrap items-center gap-2', className)}>
    {toArray(tertiary)}
    {toArray(secondary)}
    {primary}
  </div>
);
