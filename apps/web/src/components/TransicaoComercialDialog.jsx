
import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Label } from '@/components/ui/label';
import { Badge, Button, Field, Input, Select } from '@/design-system';
import { Loader2, Send, CheckCircle2, Star } from 'lucide-react';
import { CANAIS_ENVIO_PROPOSTA, FORMAS_ACEITE_PROPOSTA, TIPO_PRECIFICACAO_PROPOSTA, formatBRL } from '@/lib/propostasShared';
import { CANAIS_ENVIO_CONTRATO, FORMAS_ASSINATURA_CONTRATO } from '@/lib/contratosShared';
// E1 — escolha do CENÁRIO VENCEDOR no aceite (homologação E0): seleção
// VISUAL por cards (nunca <Select> — o operador vê jornada/valor/BASE/★,
// mesma linguagem da CenariosSection), abrindo NEUTRA (R4.3: nada
// pré-selecionado — nem o favorito; ★ aparece só como informação).
import { listarCenarios, encontrarCenarioBase, normalizarStatusCenario, STATUS_CENARIO } from '@/services/cenarioService';
import { SELO_ESTADO } from '@/components/CenariosSection';

/**
 * TransicaoComercialDialog — Consolidação Comercial (achado C3).
 *
 * Diálogo ÚNICO de captura do contexto de uma transição comercial auditável:
 *   - proposta_envio      → canal_envio                      (mig 093)
 *   - proposta_aceite     → forma_aceite + aceite_por        (mig 093)
 *   - contrato_envio      → canal_envio                      (mig 094)
 *   - contrato_assinatura → forma_assinatura + assinado_por  (mig 094)
 *
 * Este componente NÃO grava nada — apenas coleta e devolve `extras` via
 * `onConfirm(extras)`. Quem grava é sempre o caminho já sancionado
 * (`propostaVersioningService` via usePropostas / `useContratos.avancarStatus`),
 * que também aplica o carimbo automático (data/quem/origem) pela regra pura
 * de `propostasShared`/`contratosShared` — nenhuma lógica de negócio aqui.
 *
 * O carimbo mínimo é gravado mesmo se o operador pular os campos (são
 * opcionais) — a transição nunca fica bloqueada por falta de contexto.
 */

const CONFIG_TIPO = {
  proposta_envio: {
    titulo: 'Registrar envio da Proposta',
    descricao: 'A proposta será marcada como Enviada. Informe o canal para completar o registro de auditoria (data e responsável são gravados automaticamente).',
    icone: Send,
    campoSelect: { name: 'canal_envio', label: 'Canal de envio', opcoes: CANAIS_ENVIO_PROPOSTA },
    campoTexto: null,
    confirmLabel: 'Marcar como Enviada',
  },
  proposta_aceite: {
    titulo: 'Registrar aceite da Proposta',
    descricao: 'A proposta será marcada como Aprovada. Informe como e por quem foi aceita (data é gravada automaticamente).',
    icone: CheckCircle2,
    campoSelect: { name: 'forma_aceite', label: 'Forma de aceite', opcoes: FORMAS_ACEITE_PROPOSTA },
    campoTexto: { name: 'aceite_por', label: 'Aceito por', placeholder: 'Nome de quem aceitou (cliente/responsável)' },
    confirmLabel: 'Marcar como Aprovada',
  },
  contrato_envio: {
    titulo: 'Registrar envio do Contrato',
    descricao: 'O contrato será marcado como Enviado. Informe o canal para completar o registro de auditoria (data e responsável são gravados automaticamente).',
    icone: Send,
    campoSelect: { name: 'canal_envio', label: 'Canal de envio', opcoes: CANAIS_ENVIO_CONTRATO },
    campoTexto: null,
    confirmLabel: 'Marcar como Enviado',
  },
  contrato_assinatura: {
    titulo: 'Registrar assinatura do Contrato',
    descricao: 'O contrato será marcado como Assinado. Informe como e por quem foi assinado (data é gravada automaticamente).',
    icone: CheckCircle2,
    campoSelect: { name: 'forma_assinatura', label: 'Forma de assinatura', opcoes: FORMAS_ASSINATURA_CONTRATO },
    campoTexto: { name: 'assinado_por', label: 'Assinado por', placeholder: 'Nome de quem assinou (cliente/responsável)' },
    confirmLabel: 'Marcar como Assinado',
  },
};

const TransicaoComercialDialog = ({ isOpen, onClose, tipo, entidadeLabel, proposta = null, loading = false, onConfirm }) => {
  const [valores, setValores] = useState({});
  // E1 — cenários da proposta (aceite): lista para escolha do vencedor.
  const [cenariosAceite, setCenariosAceite] = useState([]);
  const [cenarioEscolhidoId, setCenarioEscolhidoId] = useState(null); // NEUTRO (R4.3)

  // Limpa os campos a cada abertura — o diálogo é reutilizado entre registros.
  useEffect(() => { if (isOpen) { setValores({}); setCenarioEscolhidoId(null); setCenariosAceite([]); } }, [isOpen]);

  // E1: no aceite, carrega os cenários do EC da proposta (não-arquivados).
  useEffect(() => {
    if (!isOpen || tipo !== 'proposta_aceite' || !proposta?.estudo_comercial_id) return;
    listarCenarios(proposta.estudo_comercial_id)
      .then((lista) => setCenariosAceite((lista || []).filter((c) => normalizarStatusCenario(c.status) !== STATUS_CENARIO.ARQUIVADO)))
      .catch(() => setCenariosAceite([]));
  }, [isOpen, tipo, proposta?.estudo_comercial_id]);

  const cfg = CONFIG_TIPO[tipo];
  if (!cfg) return null;
  const Icone = cfg.icone;

  const exigeEscolhaDeCenario = tipo === 'proposta_aceite' && cenariosAceite.length > 0;
  const baseAceite = exigeEscolhaDeCenario ? encontrarCenarioBase(cenariosAceite) : null;

  const handleConfirm = () => {
    // Só devolve o que foi preenchido — o carimbo automático completa o resto.
    const extras = {};
    if (cfg.campoSelect && valores[cfg.campoSelect.name]) extras[cfg.campoSelect.name] = valores[cfg.campoSelect.name];
    if (cfg.campoTexto && valores[cfg.campoTexto.name]?.trim()) extras[cfg.campoTexto.name] = valores[cfg.campoTexto.name].trim();
    // E1: a ESCOLHA do vencedor viaja como campo real da proposta
    // (simulacao_id, relation maxSelect:1) pelo MESMO caminho sancionado C3.
    // O espelhamento definitivo (campos flat + itens + arquivamento dos
    // demais) é aplicado pela fase E2 no propostaVersioningService.
    if (exigeEscolhaDeCenario && cenarioEscolhidoId) extras.simulacao_id = cenarioEscolhidoId;
    onConfirm(extras);
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={<span className="flex items-center gap-2"><Icone className="h-5 w-5" /> {cfg.titulo}</span>}
      description={entidadeLabel ? `${entidadeLabel} — ${cfg.descricao}` : cfg.descricao}
      size="md"
      loading={loading}
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary"
            type="button"
            onClick={handleConfirm}
            disabled={loading || (exigeEscolhaDeCenario && !cenarioEscolhidoId)}
            title={exigeEscolhaDeCenario && !cenarioEscolhidoId ? 'Escolha o cenário que o cliente aprovou.' : undefined}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}{cfg.confirmLabel}
          </Button>
        </>
      )}
    >
      <div className="space-y-3">
        {/* E1 — escolha do cenário vencedor por CARDS (nunca select) */}
        {exigeEscolhaDeCenario && (
          <div className="space-y-1.5">
            {/* 2026-07-30 (Frente 2/3 — eliminação de legado): mantido como
                <Label> legado, DELIBERADAMENTE — este é o rótulo de um grupo
                de cards clicáveis (fieldset), não de um único controle
                bindável; `Field` clona props num único filho (Input/Select)
                para ligar `htmlFor`, o que não se aplica aqui. Ver auditoria
                de Frente 3 (Design System) — não é oversight. */}
            <Label className="text-xs font-semibold">Qual cenário o cliente aprovou? <span className="text-destructive">*</span></Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {cenariosAceite.map((c) => {
                const escolhido = cenarioEscolhidoId === c.id;
                const ehBase = baseAceite && baseAceite.id === c.id;
                const selo = SELO_ESTADO[normalizarStatusCenario(c.status)] || SELO_ESTADO[STATUS_CENARIO.RASCUNHO];
                const valor = c.resultado_pricing?.valorMensal;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCenarioEscolhidoId(escolhido ? null : c.id)}
                    className={`text-left rounded-lg border p-2.5 transition-colors ${escolhido ? 'border-emerald-600 ring-2 ring-emerald-600/25 bg-emerald-50/50' : 'bg-card hover:border-accent'}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${escolhido ? 'border-emerald-600 bg-emerald-600' : 'border-muted-foreground/40'}`} />
                        {ehBase && <Badge tone="neutral" className="shrink-0">BASE</Badge>}
                        <span className="text-[11px] font-mono font-semibold truncate">{c.codigo || '—'}</span>
                      </span>
                      <span className="flex items-center gap-1 shrink-0">
                        {c.favorito && <Star className="h-3 w-3 fill-amber-400 text-amber-400" title="Favorito — só preferência do operador; não pré-seleciona (R4.3)." />}
                        <span className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0 text-[10px] ${selo.badge}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${selo.dot}`} /> {selo.label}
                        </span>
                      </span>
                    </div>
                    <p className="text-sm font-medium truncate mt-0.5">{c.titulo || 'Cenário'}</p>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="text-[11px] text-muted-foreground truncate">{TIPO_PRECIFICACAO_PROPOSTA[c.tipo_precificacao] || c.tipo_atendimento || '—'}</span>
                      <span className="text-sm font-semibold tabular-nums">{valor != null ? `${formatBRL(valor)}/mês` : '—'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-muted-foreground">A escolha fica registrada na proposta com a auditoria do aceite. Os demais cenários serão preservados como histórico.</p>
          </div>
        )}
        <Field label={<>{cfg.campoSelect.label} <span className="text-muted-foreground">(opcional)</span></>}>
          <Select value={valores[cfg.campoSelect.name] || ''} onChange={(v) => setValores((s) => ({ ...s, [cfg.campoSelect.name]: v }))} placeholder="Selecionar...">
              {Object.entries(cfg.campoSelect.opcoes).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
          </Select>
        </Field>
        {cfg.campoTexto && (
          <Field label={<>{cfg.campoTexto.label} <span className="text-muted-foreground">(opcional)</span></>}>
            <Input
              value={valores[cfg.campoTexto.name] || ''}
              onChange={(e) => setValores((s) => ({ ...s, [cfg.campoTexto.name]: e.target.value }))}
              placeholder={cfg.campoTexto.placeholder}
            />
          </Field>
        )}
        <p className="text-[11px] text-muted-foreground">
          Data/hora, responsável pela ação e origem (manual) são registrados automaticamente. Este registro não pode ser alterado depois.
        </p>
      </div>
    </BaseModal>
  );
};

export default TransicaoComercialDialog;
