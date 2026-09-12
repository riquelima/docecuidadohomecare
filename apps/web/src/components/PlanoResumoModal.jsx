
import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Badge, Button, Skeleton } from '@/design-system';
import { Sun, Moon, Stethoscope, Package, CheckCircle2 } from 'lucide-react';
import { usePlanoAssistencial } from '@/hooks/usePlanoAssistencial';
import {
  STATUS_PLANO, COMPLEXIDADE, CRITICIDADE, PRIORIDADE, REQUISITOS,
  MODALIDADES, SERVICOS, RECURSOS, PERFIL_PROFISSIONAL, FREQUENCIA, TURNO,
} from '@/lib/planoAssistencialShared';

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// STATUS_PLANO_COLORS em @/lib/planoAssistencialShared; vocabulário intocado).
const TOM_STATUS_PLANO = {
  rascunho: 'neutral',
  vigente: 'positive',
  substituido: 'attention',
  encerrado: 'neutral',
};

const fmtData = (d) => d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';
const freqTxt = (it) => {
  if (!it.frequencia) return '';
  if (it.frequencia === 'a_cada_x_dias') return `a cada ${it.intervalo_dias || '?'} dias`;
  if (it.frequencia === 'personalizada') return (Array.isArray(it.dias_semana) && it.dias_semana.length) ? it.dias_semana.join('/') : 'personalizada';
  return FREQUENCIA[it.frequencia] || it.frequencia;
};

const PlanoResumoModal = ({ isOpen, onClose, plano, onEdit }) => {
  const { fetchItens } = usePlanoAssistencial();
  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen || !plano?.id) return;
    setLoading(true);
    fetchItens(plano.id).then(setItens).catch(() => setItens([])).finally(() => setLoading(false));
  }, [isOpen, plano?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!plano) return null;
  const modalidades = itens.filter(i => i.natureza === 'modalidade_assistencial');
  const servicos = itens.filter(i => i.natureza === 'servico_assistencial');
  const recursos = itens.filter(i => i.natureza === 'recurso_material');
  const reqs = Array.isArray(plano.requisitos_assistenciais) ? plano.requisitos_assistenciais : [];

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={(
        <span className="flex items-center gap-2">
          {plano.expand?.paciente_id?.nome || 'Paciente'} — Plano v{plano.versao}
          <Badge tone={TOM_STATUS_PLANO[plano.status] || 'neutral'}>{STATUS_PLANO[plano.status] || plano.status}</Badge>
        </span>
      )}
      size="lg"
      footer={(
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          {onEdit && <Button variant="primary" onClick={() => onEdit(plano)}>Editar plano</Button>}
        </>
      )}
    >
        <div className="space-y-4">
          <div className="text-xs text-muted-foreground">
            Contrato {plano.expand?.contrato_id?.numero || '—'} · Vigência {fmtData(plano.vigencia_inicio)} – {plano.vigencia_fim ? fmtData(plano.vigencia_fim) : 'aberta'}
          </div>

          {/* Camada clínica */}
          <div className="flex flex-wrap gap-2">
            {plano.grau_complexidade && <Badge tone="neutral">Complexidade: <strong className="ml-1">{COMPLEXIDADE[plano.grau_complexidade]}</strong></Badge>}
            {plano.criticidade && <Badge tone="neutral">Criticidade: <strong className="ml-1">{CRITICIDADE[plano.criticidade]}</strong></Badge>}
            {plano.prioridade && <Badge tone="neutral">Prioridade: <strong className="ml-1">{PRIORIDADE[plano.prioridade]}</strong></Badge>}
          </div>
          {reqs.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {reqs.map(r => <Badge key={r} tone="info">{REQUISITOS[r] || r}</Badge>)}
            </div>
          )}

          {loading ? <Skeleton delay={0} className="h-32 w-full" /> : (
            <div className="space-y-3">
              <Secao titulo="Modalidades" icon={<Sun className="h-4 w-4 text-amber-500" />} vazio={modalidades.length === 0}>
                {modalidades.map(it => (
                  <Linha key={it.id} principal={MODALIDADES[it.modalidade] || it.modalidade || 'Modalidade'}
                    detalhe={[it.turno && (TURNO[it.turno] || it.turno), it.perfil_profissional_requerido && PERFIL_PROFISSIONAL[it.perfil_profissional_requerido], freqTxt(it), it.quantidade_profissionais && `${it.quantidade_profissionais} prof.`].filter(Boolean).join(' · ')} />
                ))}
              </Secao>
              <Secao titulo="Serviços" icon={<Stethoscope className="h-4 w-4 text-blue-500" />} vazio={servicos.length === 0}>
                {servicos.map(it => (
                  <Linha key={it.id} principal={SERVICOS[it.servico] || it.servico || 'Serviço'}
                    detalhe={[it.perfil_profissional_requerido && PERFIL_PROFISSIONAL[it.perfil_profissional_requerido], freqTxt(it)].filter(Boolean).join(' · ')} />
                ))}
              </Secao>
              <Secao titulo="Recursos" icon={<Package className="h-4 w-4 text-emerald-600" />} vazio={recursos.length === 0}>
                {recursos.map(it => (
                  <Linha key={it.id} principal={`${RECURSOS[it.recurso] || it.recurso || 'Recurso'}${it.descricao ? `: ${it.descricao}` : ''}`} detalhe="" />
                ))}
              </Secao>
            </div>
          )}
        </div>
    </BaseModal>
  );
};

const Secao = ({ titulo, icon, vazio, children }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5 mb-1">{icon} {titulo}</p>
    {vazio ? <p className="text-xs text-muted-foreground/60 pl-5">—</p> : <div className="space-y-1 pl-5">{children}</div>}
  </div>
);

const Linha = ({ principal, detalhe }) => (
  <div className="flex items-start gap-1.5 text-sm">
    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
    <span><span className="font-medium">{principal}</span>{detalhe && <span className="text-muted-foreground"> · {detalhe}</span>}</span>
  </div>
);

export default PlanoResumoModal;
