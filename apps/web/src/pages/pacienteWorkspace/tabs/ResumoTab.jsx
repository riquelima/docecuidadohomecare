/**
 * ResumoTab — primeira aba do Workspace do Paciente (substitui a antiga aba
 * "Dados"). Diretriz da Fase B: "deve priorizar performance e apresentar
 * rapidamente os dados essenciais do paciente, KPIs, alertas e atividade
 * recente." Os KPIs/Alertas/Atividade recente já vêm prontos da página
 * (WorkspaceKpiStrip/WorkspaceSidebar) — esta aba só complementa com um
 * resumo operacional leve: escala vigente, plano assistencial vigente e
 * últimos atendimentos. Buscas em paralelo, com limites pequenos.
 *
 * Fase B.1 (homologação — achado #3): erro de rede agora é distinto de
 * "sem dados". `escalasPadrao.buscarPorPaciente` usa `seNaoEncontrado`
 * (404 do PocketBase = "sem escala configurada ainda", comportamento já
 * existente preservado); as duas listas (`planosSvc.listar`/`atendSvc.listar`)
 * nunca lançam 404 por estarem vazias — se lançarem, é erro real, e sobe
 * para o try/catch externo, que mostra `ErrorMessage` com retry.
 */
import React, { useEffect, useState, useCallback } from 'react';
import { Badge, Card, Skeleton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS } from '@/design-system/primitives/Card/Card.classes.js';
import { CalendarCog, ClipboardList, History } from 'lucide-react';
import { escalasPadrao } from '@/services/escalasService'; // A0.3: DAL
import { planos as planosSvc } from '@/services/contratosService'; // A0.3: DAL
import * as atendSvc from '@/services/atendimentosService'; // A0.3: DAL
import { TIPOS_ATENDIMENTO } from '@/lib/modalidadeAtendimento';
import { STATUS_PLANO } from '@/lib/planoAssistencialShared';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import ErrorMessage from '@/components/ErrorMessage';
import { seNaoEncontrado } from '../apiErrors';

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// STATUS_PLANO_COLORS em @/lib/planoAssistencialShared; vocabulário intocado).
const TOM_STATUS_PLANO = {
  rascunho: 'neutral',
  vigente: 'positive',
  substituido: 'attention',
  encerrado: 'neutral',
};

const ResumoTab = ({ paciente, cached, setCache }) => {
  const [dados, setDados] = useState(cached || null);
  const [loading, setLoading] = useState(!cached);
  const [erro, setErro] = useState(false);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(false);
    try {
      const [escala, planosVigentes, ultimosAtendimentos] = await Promise.all([
        escalasPadrao.buscarPorPaciente(paciente.id).catch(seNaoEncontrado(null)),
        planosSvc.listar({ filter: `paciente_id = "${paciente.id}" && status = "vigente"`, sort: '-versao' }),
        atendSvc.listar(5, { filter: `paciente_id = "${paciente.id}"`, sort: '-data' }),
      ]);
      const resultado = { escala, plano: planosVigentes?.[0] || null, ultimosAtendimentos };
      setDados(resultado);
      setCache(resultado);
    } catch (e) {
      console.error('[ResumoTab]', e);
      setErro(true);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paciente.id]);

  useEffect(() => {
    if (cached) return; // já carregado nesta sessão do Workspace
    carregar();
  }, [cached, carregar]);

  if (loading) {
    return (
      <div className="grid gap-3 sm:grid-cols-3">
        {Array(3).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-32 rounded-ds-card" />)}
      </div>
    );
  }

  if (erro) {
    return <ErrorMessage message="Não foi possível carregar o resumo deste paciente." onRetry={carregar} />;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Card className={`p-4 space-y-2 ${CARD_ACENTO} ${CARD_ACENTO_TONS.operacional}`}>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <CalendarCog className="h-4 w-4" />
          <span className="text-xs font-medium">Escala Padrão</span>
        </div>
        {dados?.escala ? (
          <>
            <p className="text-sm font-medium text-foreground">
              {TIPOS_ATENDIMENTO[paciente.tipo_atendimento] || paciente.tipo_atendimento || 'Modalidade não definida'}
            </p>
            <p className="text-xs text-muted-foreground">Configurada e ativa</p>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">Nenhuma escala padrão configurada ainda.</p>
        )}
      </Card>

      <Card className={`p-4 space-y-2 ${CARD_ACENTO} ${CARD_ACENTO_TONS.assistencial}`}>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <ClipboardList className="h-4 w-4" />
          <span className="text-xs font-medium">Plano Assistencial</span>
        </div>
        {dados?.plano ? (
          <>
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-foreground">Versão {dados.plano.versao}</p>
              <Badge tone={TOM_STATUS_PLANO[dados.plano.status] || 'neutral'}>
                {STATUS_PLANO[dados.plano.status] || dados.plano.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Complexidade: {dados.plano.complexidade || '—'}
            </p>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">Nenhum plano assistencial vigente.</p>
        )}
      </Card>

      <Card className={`p-4 space-y-2 ${CARD_ACENTO} ${CARD_ACENTO_TONS.operacional}`}>
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <History className="h-4 w-4" />
          <span className="text-xs font-medium">Últimos Atendimentos</span>
        </div>
        {dados?.ultimosAtendimentos?.length ? (
          <ul className="space-y-1">
            {dados.ultimosAtendimentos.map((a) => (
              <li key={a.id} className="text-xs text-muted-foreground flex justify-between">
                <span>{format(new Date(a.data), 'dd/MM/yy', { locale: ptBR })}</span>
                <span>{a.cuidadora_diurno_id || a.cuidadora_noturno_id ? 'Coberto' : 'Sem cobertura'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">Nenhum atendimento recente.</p>
        )}
      </Card>
    </div>
  );
};

export default ResumoTab;
