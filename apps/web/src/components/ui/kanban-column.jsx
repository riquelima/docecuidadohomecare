import React from 'react';
// GO-LIVE-001 (B4-E-002): Badge legado (components/ui/badge, prop `variant`,
// CVA com `shadow`) trocado por Counter do Design System — é exatamente o
// caso de uso do componente ("contagem em navegação", Badge.jsx §Counter),
// sem sombra (Cap. 5) e com o mesmo `tone` vocabulário do resto do DS.
import { Counter } from '@/design-system';
import { COLORS } from '@/lib/designTokens';

/**
 * KanbanColumn — "moldura" de uma coluna de Kanban (cabeçalho com título +
 * contador, corpo com estado vazio), compartilhada entre Leads, Propostas e
 * Contratos (o único módulo com visão Kanban hoje).
 *
 * Extraído em 2026-07 — as três páginas tinham exatamente o mesmo markup de
 * coluna, só trocando o conteúdo de cada card (que continua 100% específico
 * de cada módulo e é passado como `children`).
 *
 * TASK-CRM-004: suporte a arrastar-e-soltar via HTML5 drag nativo (sem nova
 * dependência) — 100% opt-in via `onDropCard`. Sem essa prop, o componente
 * continua puramente visual como antes (Leads/Contratos não pediram isso).
 * A página consumidora é quem decide se cada card é `draggable` e o que
 * `onDragStart` grava em `dataTransfer` — este componente só recebe de volta
 * o id solto aqui e repassa pra página decidir a transição de status.
 *
 * @param {string} title
 * @param {number} count
 * @param {string} [emptyLabel] — texto exibido quando a coluna está vazia (ex.: "Nenhum Lead")
 * @param {string} [color] — cor do status (hex, de @/lib/statusColors) — vira o marcador antes do título
 * @param {(id: string) => void} [onDropCard] — chamado com o id (texto solto via dataTransfer) quando um card é largado nesta coluna
 * @param {React.ReactNode} children — os cards da coluna
 */
export const KanbanColumn = ({ title, count, emptyLabel = 'Nenhum item', color, onDropCard, children }) => (
  <div className="min-w-0">
    <div className="rounded-t-xl border border-b-0 bg-muted/40 px-2 py-1.5 flex items-center justify-between">
      <span className="flex items-center gap-1.5 min-w-0 text-xs font-semibold truncate">
        <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: color || COLORS.neutral[400] }} aria-hidden="true" />
        <span className="truncate">{title}</span>
      </span>
      <Counter value={count} tone="neutral" className="shrink-0" />
    </div>
    <div
      className="rounded-b-xl border bg-card/50 p-1.5 space-y-1.5 min-h-[90px]"
      onDragOver={onDropCard ? (e) => e.preventDefault() : undefined}
      onDrop={onDropCard ? (e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('text/plain');
        if (id) onDropCard(id);
      } : undefined}
    >
      {count === 0 && <p className="text-center text-[11px] text-muted-foreground py-3">{emptyLabel}</p>}
      {children}
    </div>
  </div>
);

export default KanbanColumn;
