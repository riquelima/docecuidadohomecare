
import React from 'react';
import { History } from 'lucide-react';
import { LEAD_PIPELINE_HEX } from '@/lib/statusColors';

/**
 * LeadTimeline — EPIC-CRM-001 ("Melhoria obrigatória #2": Timeline reutilizável).
 *
 * Componente 100% genérico: recebe apenas um array `timeline` no formato
 * único produzido por `timelineShared.criarEntradaTimeline`
 * ({ evento, autor, quando, detalhes }) — o MESMO formato usado hoje por
 * `leads.timeline` e `estudos_comerciais.timeline`. Não importa nada
 * específico de Lead; por isso pode ser reaproveitado, sem alteração,
 * quando Paciente/Contrato/Implantação adotarem o mesmo padrão de timeline
 * (ver docs/crm/anexos/LEAD_TIMELINE.md).
 *
 * @param {{ timeline: {evento:string, autor?:string, quando?:string, detalhes?:object}[], vazio?: string }} props
 */
const LeadTimeline = ({ timeline = [], vazio = 'Nenhum evento registrado ainda.' }) => {
  const itens = Array.isArray(timeline) ? [...timeline].reverse() : [];

  if (itens.length === 0) {
    return <div className="text-center text-muted-foreground py-8 text-sm">{vazio}</div>;
  }

  return (
    <div className="space-y-2">
      {itens.map((item, i) => {
        // Sprint "Padronização Global de Cores" (2026-07-09): quando o evento
        // é uma mudança de status do Lead, o marcador herda automaticamente a
        // cor do status de destino (mesma fonte que o Kanban) — puramente
        // visual, não altera o formato de dado gravado pelos Services.
        const corStatus = item.evento === 'Status alterado' && item.detalhes?.para
          ? LEAD_PIPELINE_HEX[item.detalhes.para]
          : null;
        return (
        <div key={i} className="rounded-lg border bg-card p-3 text-sm flex gap-2">
          {corStatus ? (
            <span className="h-4 w-4 shrink-0 mt-0.5 flex items-center justify-center">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: corStatus }} aria-hidden="true" />
            </span>
          ) : (
            <History className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{item.evento}</span>
              {item.quando && (
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {new Date(item.quando).toLocaleString('pt-BR')}
                </span>
              )}
            </div>
            {item.autor && <p className="text-xs text-muted-foreground">Por: {item.autor}</p>}
            {item.detalhes && Object.keys(item.detalhes).length > 0 && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {Object.entries(item.detalhes).map(([k, v]) => `${k}: ${v ?? '-'}`).join(' · ')}
              </p>
            )}
          </div>
        </div>
        );
      })}
    </div>
  );
};

export default LeadTimeline;
