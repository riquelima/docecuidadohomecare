/**
 * OperacionalTab — escala padrão vigente + atendimentos recentes do
 * paciente. Reusa `EscalaPadraoModal` (casca fina sobre `EscalaPadraoForm`,
 * Fase A) para editar a escala — nenhuma lógica de escala duplicada aqui.
 *
 * Fase B.1 (homologação — achado #3): `escalasPadrao.buscarPorPaciente`
 * usa `seNaoEncontrado` (404 = "sem escala ainda", esperado); a lista de
 * atendimentos nunca lança por estar vazia — se lançar, é erro real e
 * mostra `ErrorMessage` com retry, em vez de "nenhum atendimento".
 */
import React, { useEffect, useState, useCallback } from 'react';
import { Button, Card, Skeleton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS } from '@/design-system/primitives/Card/Card.classes.js';
import { CalendarCog } from 'lucide-react';
import { escalasPadrao } from '@/services/escalasService'; // A0.3: DAL
import * as atendSvc from '@/services/atendimentosService'; // A0.3: DAL
import EscalaPadraoModal from '@/components/EscalaPadraoModal';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import ErrorMessage from '@/components/ErrorMessage';
import { seNaoEncontrado } from '../apiErrors';

const OperacionalTab = ({ paciente, cached, setCache }) => {
  const [dados, setDados] = useState(cached || null);
  const [loading, setLoading] = useState(!cached);
  const [erro, setErro] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(false);
    try {
      const [escala, atendimentos] = await Promise.all([
        escalasPadrao.buscarPorPaciente(paciente.id).catch(seNaoEncontrado(null)),
        atendSvc.listar(10, { filter: `paciente_id = "${paciente.id}"`, sort: '-data', expand: 'cuidadora_diurno_id,cuidadora_noturno_id' }),
      ]);
      const resultado = { escala, atendimentos };
      setDados(resultado);
      setCache(resultado);
    } catch (e) {
      console.error('[OperacionalTab]', e);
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
    return <div className="space-y-2">{Array(4).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-12 rounded-ds-card" />)}</div>;
  }

  if (erro) {
    return <ErrorMessage message="Não foi possível carregar os dados operacionais deste paciente." onRetry={carregar} />;
  }

  return (
    <div className="space-y-4">
      <Card className={`p-4 flex-row items-center justify-between ${CARD_ACENTO} ${CARD_ACENTO_TONS.operacional}`}>
        <div>
          <p className="text-sm font-medium text-foreground">Escala Padrão</p>
          <p className="text-xs text-muted-foreground">
            {dados?.escala ? 'Configurada — equipe diurno/noturno definida' : 'Nenhuma escala padrão configurada'}
          </p>
        </div>
        <Button size="compact" variant="outline" onClick={() => setModalOpen(true)}>
          <CalendarCog className="h-3.5 w-3.5" /> Configurar
        </Button>
      </Card>

      <Card className={`p-4 ${CARD_ACENTO} ${CARD_ACENTO_TONS.operacional}`}>
        <p className="text-sm font-medium text-foreground mb-2">Atendimentos Recentes</p>
        {dados?.atendimentos?.length ? (
          <div className="divide-y">
            {dados.atendimentos.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2 text-sm">
                <span className="text-muted-foreground">{format(new Date(a.data), "dd 'de' MMMM", { locale: ptBR })}</span>
                <span className={a.cuidadora_diurno_id || a.cuidadora_noturno_id ? 'text-ds-badge-positive-fg' : 'text-destructive'}>
                  {a.cuidadora_diurno_id || a.cuidadora_noturno_id ? 'Coberto' : 'Sem cobertura'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Nenhum atendimento registrado ainda.</p>
        )}
      </Card>

      <EscalaPadraoModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        paciente={paciente}
      />
    </div>
  );
};

export default OperacionalTab;
