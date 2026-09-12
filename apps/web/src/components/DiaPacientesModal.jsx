import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Badge, Button, Skeleton } from '@/design-system';
import { Plus, Sun, Moon } from 'lucide-react';
import { toast } from 'sonner';
import * as atendSvc from '@/services/atendimentosService'; // A0.3: DAL
import { classificarAtendimento, COBERTURA_BADGE_LABELS } from '@/lib/escalaShared';

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// COBERTURA_BADGE_COLORS em escalaShared.js; vocabulário em si intocado).
// NOTA: a chave "completa" aqui (escalaShared.COBERTURA_BADGE_COLORS) e
// "coberto" em CoberturaView.jsx nomeiam o mesmo conceito com termos
// diferentes — discrepância pré-existente, fora do escopo mecânico da Fase 1.
const TOM_COBERTURA = {
  completa: 'positive',
  parcial: 'attention',
  sem_cobertura: 'critical',
};

/**
 * Modal acionado ao clicar num dia do Calendário. Lista TODOS os pacientes
 * daquele dia (paciente é o elemento principal, conforme pedido) com quem
 * está no diurno/noturno, o indicador de cobertura e observações.
 * Busca sob demanda — só quando aberto — mantendo o calendário leve.
 */
const DiaPacientesModal = ({ isOpen, onClose, dateStr, onEditAtendimento, onAddAtendimento }) => {
  const [loading, setLoading] = useState(true);
  const [linhas, setLinhas] = useState([]);

  useEffect(() => {
    if (!isOpen || !dateStr) return;
    setLoading(true);
    // PERF-049. A0.3: via service
    atendSvc.listar(500, {
      filter: `data >= "${dateStr} 00:00:00" && data <= "${dateStr} 23:59:59"`,
      expand: 'paciente_id,cuidadora_diurno_id,cuidadora_noturno_id',
      sort: 'paciente_id.nome',
    })
      .then(res => {
        const result = res.map(a => {
          const classificacao = classificarAtendimento(a, a.expand?.paciente_id);
          return { atendimento: a, paciente: a.expand?.paciente_id?.nome || 'Paciente', ...classificacao };
        });
        result.sort((x, y) => x.paciente.localeCompare(y.paciente));
        setLinhas(result);
      })
      .catch((err) => {
        // C-03 fix (Sprint 7): nunca ocultar exceções — exibe toast e registra para debug.
        console.error('[DiaPacientesModal] Erro ao carregar atendimentos:', err);
        toast.error('Erro ao carregar atendimentos do dia. Tente novamente.');
        setLinhas([]);
      })
      .finally(() => setLoading(false));
  }, [isOpen, dateStr]);

  const dataFormatada = dateStr ? new Date(`${dateStr}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }) : '';

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={<span className="capitalize">{dataFormatada}</span>}
      size="lg"
      footer={(
        <div className="flex w-full items-center justify-between">
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          {/* UI Polish Program — Fase 1, Wave 1.2 (2026-07-30, A12): removido override
              manual de cor (`bg-accent hover:bg-accent/90 text-accent-foreground`) —
              `variant="primary"` já aplica o token oficial de ação primária. */}
          <Button variant="primary" onClick={() => onAddAtendimento?.(dateStr)}>
            <Plus className="h-4 w-4" /> Adicionar Atendimento
          </Button>
        </div>
      )}
    >
        <div className="space-y-2">
          {loading ? (
            Array(3).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-20 w-full rounded-lg" />)
          ) : linhas.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Nenhum atendimento registrado para este dia.</p>
          ) : (
            linhas.map(l => {
              const obs = [l.atendimento.observacoes_diurno && `D: ${l.atendimento.observacoes_diurno}`, l.atendimento.observacoes_noturno && `N: ${l.atendimento.observacoes_noturno}`].filter(Boolean);
              return (
                <button
                  key={l.atendimento.id}
                  onClick={() => onEditAtendimento?.(l.atendimento)}
                  className="w-full rounded-lg border bg-card hover:bg-muted/40 transition-colors px-3 py-2.5 text-left"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <p className="text-sm font-semibold text-foreground">{l.paciente}</p>
                    <Badge tone={TOM_COBERTURA[l.cobertura] || 'neutral'} className="text-[11px]">{COBERTURA_BADGE_LABELS[l.cobertura]}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Sun className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                      {l.atendimento.expand?.cuidadora_diurno_id?.nome || (l.diurnoEsperado ? <span className="text-destructive">Sem cobertura</span> : '—')}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Moon className="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
                      {l.atendimento.expand?.cuidadora_noturno_id?.nome || (l.noturnoEsperado ? <span className="text-destructive">Sem cobertura</span> : '—')}
                    </div>
                  </div>
                  {obs.length > 0 && (
                    <p className="text-[11px] text-muted-foreground mt-1.5 italic truncate">{obs.join(' · ')}</p>
                  )}
                </button>
              );
            })
          )}
        </div>
    </BaseModal>
  );
};

export default DiaPacientesModal;
