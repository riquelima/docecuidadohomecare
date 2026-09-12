/**
 * AssistencialTab — histórico de versões do Plano Assistencial do paciente.
 * Reusa integralmente `usePlanoAssistencial` (mesmo hook do módulo
 * Plano Assistencial) e `PlanoFormModal` (já reescrito na Fase A como casca
 * fina sobre `PlanoForm`) — nenhuma lógica nova de negócio criada aqui.
 *
 * Fase B.1 (homologação — achado #3): `fetchPlanos` é uma busca em lista —
 * nunca lança erro por estar vazia, só por falha real (rede/servidor). Por
 * isso o `.catch(() => [])` foi removido daqui: qualquer erro agora sobe
 * para o try/catch, que mostra `ErrorMessage` com retry, em vez de aparecer
 * como "nenhum plano cadastrado".
 */
import React, { useEffect, useState, useCallback } from 'react';
import { Badge, Button, Card, Skeleton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS } from '@/design-system/primitives/Card/Card.classes.js';
import { Plus } from 'lucide-react';
import { usePlanoAssistencial } from '@/hooks/usePlanoAssistencial';
import PlanoFormModal from '@/components/PlanoFormModal';
import { STATUS_PLANO, COMPLEXIDADE } from '@/lib/planoAssistencialShared';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import ErrorMessage from '@/components/ErrorMessage';

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// STATUS_PLANO_COLORS em @/lib/planoAssistencialShared; vocabulário intocado).
const TOM_STATUS_PLANO = {
  rascunho: 'neutral',
  vigente: 'positive',
  substituido: 'attention',
  encerrado: 'neutral',
};

const AssistencialTab = ({ paciente, cached, setCache }) => {
  const { fetchPlanos } = usePlanoAssistencial();
  const [planos, setPlanos] = useState(cached || null);
  const [loading, setLoading] = useState(!cached);
  const [erro, setErro] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selecionado, setSelecionado] = useState(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(false);
    try {
      const dados = await fetchPlanos({ pacienteId: paciente.id });
      const ordenados = [...dados].sort((a, b) => (b.versao || 0) - (a.versao || 0));
      setPlanos(ordenados);
      setCache(ordenados);
    } catch (e) {
      console.error('[AssistencialTab]', e);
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
    return <div className="space-y-2">{Array(3).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-14 rounded-ds-card" />)}</div>;
  }

  if (erro) {
    return <ErrorMessage message="Não foi possível carregar os planos assistenciais deste paciente." onRetry={carregar} />;
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="compact" variant="outline" onClick={() => { setSelecionado(null); setModalOpen(true); }}>
          <Plus className="h-3.5 w-3.5" /> Nova versão
        </Button>
      </div>

      {!planos?.length ? (
        <p className="text-sm text-muted-foreground text-center py-8">Nenhum plano assistencial cadastrado para este paciente.</p>
      ) : (
        <Card className={`divide-y ${CARD_ACENTO} ${CARD_ACENTO_TONS.assistencial}`}>
          {planos.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => { setSelecionado(p); setModalOpen(true); }}
              className="w-full flex items-center justify-between gap-3 p-3 text-left hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <div>
                <p className="text-sm font-medium text-foreground">Versão {p.versao}</p>
                <p className="text-xs text-muted-foreground">
                  {COMPLEXIDADE[p.grau_complexidade] || p.grau_complexidade || '—'}
                  {p.vigencia_inicio ? ` · desde ${format(new Date(p.vigencia_inicio), 'dd/MM/yy', { locale: ptBR })}` : ''}
                </p>
              </div>
              <Badge tone={TOM_STATUS_PLANO[p.status] || 'neutral'}>
                {STATUS_PLANO[p.status] || p.status}
              </Badge>
            </button>
          ))}
        </Card>
      )}

      <PlanoFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={selecionado}
        onSuccess={() => { setModalOpen(false); carregar(); }}
      />
    </div>
  );
};

export default AssistencialTab;
