/**
 * ComercialTab — histórico comercial/contratual do paciente. Reusa
 * integralmente `ContratoDocumentosSection` (já usado antes em
 * `PacienteDetalheModal`, mesma DAL via `useContratoDocumentos`) — nenhuma
 * lógica de contrato duplicada aqui, apenas um resumo leve de status acima.
 *
 * Pendência documentada (não implementada nesta fase): não existe hoje um
 * vínculo direto Paciente → Lead/Estudo Comercial (o encadeamento
 * Lead → EC → Proposta termina no Contrato, que carrega `paciente_id`).
 * Uma consulta ao histórico de Lead/Simulações a partir do paciente exigiria
 * navegar contrato → estudo_comercial_id → lead, o que não está exposto
 * hoje em nenhum service de forma direta. Ficou fora do escopo desta fase
 * por não ser "aproveitamento de serviço já existente" — feito assim de
 * propósito para não inventar acoplamento nesta fase.
 *
 * Fase B.1 (homologação — achado #3): `contratosSvc.listar` nunca lança
 * por estar vazia — se lançar, é erro real; mostra `ErrorMessage` com
 * retry em vez de "nenhum contrato vinculado".
 *
 * Fase C (auditoria Fonte Oficial — correção isolada, 2026-07-14): esta aba
 * lia `c.numero_contrato` e `c.inicio_vigencia`, campos que nunca existiram
 * na collection `contratos` (os reais são `numero` e `vigencia_inicio` —
 * mesmo engano já documentado como BUG-022 em `workflowExecutor.js`, migration
 * 056). O vocabulário de `STATUS_LABEL`/`STATUS_COLOR` também estava
 * desatualizado (`revisao`/`assinatura`/`cancelado` nunca existiram; o real,
 * desde a migration 056, é rascunho/enviado/assinado/vigente/suspenso/
 * encerrado). Corrigido para os nomes e vocabulário reais — sem mudança de
 * comportamento além de exibir o número e o rótulo de status corretos.
 */
import React, { useEffect, useState, useCallback } from 'react';
import { Badge, Card, Skeleton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS } from '@/design-system/primitives/Card/Card.classes.js';
import { contratos as contratosSvc } from '@/services/contratosService'; // A0.3: DAL
import ContratoDocumentosSection from '@/components/ContratoDocumentosSection';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import ErrorMessage from '@/components/ErrorMessage';

const STATUS_LABEL = { rascunho: 'Rascunho', enviado: 'Enviado', assinado: 'Assinado', vigente: 'Vigente', suspenso: 'Suspenso', encerrado: 'Encerrado' };
// Wave 6 Fase 1 — tom preserva a cor JÁ ATUAL deste vocabulário LOCAL (nota:
// diverge de STATUS_CONTRATO_COLORS de @/lib/contratosShared, usado por
// ContratoViewModal/ContratosPage — inconsistência pré-existente entre os
// dois vocabulários, não introduzida por esta migração; ver relatório).
const TOM_STATUS_CONTRATO = {
  vigente: 'positive',
  rascunho: 'neutral',
  enviado: 'info',
  assinado: 'info',
  suspenso: 'attention',
  encerrado: 'neutral',
};

const ComercialTab = ({ paciente, cached, setCache }) => {
  const [contratos, setContratos] = useState(cached || null);
  const [loading, setLoading] = useState(!cached);
  const [erro, setErro] = useState(false);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(false);
    try {
      const dados = await contratosSvc.listar({ filter: `paciente_id = "${paciente.id}"`, sort: '-created' });
      setContratos(dados);
      setCache(dados);
    } catch (e) {
      console.error('[ComercialTab]', e);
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

  if (erro) {
    return <ErrorMessage message="Não foi possível carregar os contratos deste paciente." onRetry={carregar} />;
  }

  return (
    <div className="space-y-4">
      {loading ? (
        <Skeleton delay={0} className="h-16 w-full rounded-ds-card" />
      ) : contratos?.length ? (
        <Card className={`divide-y ${CARD_ACENTO} ${CARD_ACENTO_TONS.documento}`}>
          {contratos.map((c) => (
            <div key={c.id} className="flex items-center justify-between p-3">
              <div>
                <p className="text-sm font-medium text-foreground">{c.numero || c.id}</p>
                <p className="text-xs text-muted-foreground">
                  {c.vigencia_inicio ? `Vigência desde ${format(new Date(c.vigencia_inicio), 'dd/MM/yyyy', { locale: ptBR })}` : 'Vigência não definida'}
                </p>
              </div>
              <Badge tone={TOM_STATUS_CONTRATO[c.status] || 'neutral'}>{STATUS_LABEL[c.status] || c.status}</Badge>
            </div>
          ))}
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-4">Nenhum contrato vinculado a este paciente.</p>
      )}

      <ContratoDocumentosSection paciente={paciente} />
    </div>
  );
};

export default ComercialTab;
