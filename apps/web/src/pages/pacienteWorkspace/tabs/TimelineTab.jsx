/**
 * TimelineTab — histórico completo de eventos do paciente
 * (`timeline_events`, entity_type='paciente'). Itens clicáveis navegam
 * para o módulo relacionado quando reconhecido (ver `../timelineNav.js`).
 *
 * Fase B.1 (homologação — achado #3): `listarPorEntidade` nunca lança por
 * estar vazia — se lançar, é erro real; mostra `ErrorMessage` com retry em
 * vez de "nenhum evento registrado" (achado #4: foco visual adicionado ao
 * item clicável).
 */
import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Skeleton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
import { listarPorEntidade } from '@/services/timelineService'; // A0.3: DAL
import { rotaDoEvento } from '../timelineNav';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import ErrorMessage from '@/components/ErrorMessage';

const TimelineTab = ({ paciente, cached, setCache }) => {
  const navigate = useNavigate();
  const [eventos, setEventos] = useState(cached || null);
  const [loading, setLoading] = useState(!cached);
  const [erro, setErro] = useState(false);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(false);
    try {
      const dados = await listarPorEntidade('paciente', paciente.id, { limite: 100 });
      setEventos(dados);
      setCache(dados);
    } catch (e) {
      console.error('[TimelineTab]', e);
      setErro(true);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paciente.id]);

  useEffect(() => {
    if (cached) return;
    carregar();
  }, [cached, carregar]);

  if (loading) {
    return <div className="space-y-2">{Array(5).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-10 rounded-ds-card" />)}</div>;
  }

  if (erro) {
    return <ErrorMessage message="Não foi possível carregar a timeline deste paciente." onRetry={carregar} />;
  }

  if (!eventos?.length) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        Nenhum evento registrado ainda para este paciente.
      </p>
    );
  }

  return (
    <Card className={`divide-y ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
      {eventos.map((ev) => {
        const rota = rotaDoEvento(ev);
        const Wrapper = rota ? 'button' : 'div';
        return (
          <Wrapper
            key={ev.id}
            type={rota ? 'button' : undefined}
            onClick={rota ? () => navigate(rota) : undefined}
            className={`w-full flex items-start justify-between gap-3 p-3 text-left ${rota ? 'hover:bg-muted/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2' : ''}`}
          >
            <div>
              <p className="text-sm text-foreground">{ev.event_type}</p>
              <p className="text-xs text-muted-foreground">{ev.actor || 'Sistema'}</p>
            </div>
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              {ev.created ? format(new Date(ev.created), "dd/MM/yy 'às' HH:mm", { locale: ptBR }) : ''}
            </span>
          </Wrapper>
        );
      })}
    </Card>
  );
};

export default TimelineTab;
