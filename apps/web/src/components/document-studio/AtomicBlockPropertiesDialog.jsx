/**
 * document-studio/AtomicBlockPropertiesDialog.jsx — EPIC-021, Document
 * Studio, Estágio 2. Editor de propriedades de UM bloco atômico (os 15
 * tipos sem correspondência de edição — ADR-004). Formulário dedicado para
 * os tipos mais comuns (Field/Badge/Callout/Divider) e um editor JSON
 * (mesmo padrão "JSON avançado" já usado em `DocumentStudioPage.jsx` para o
 * contexto de geração) como via universal para os demais — garante
 * editabilidade completa dos 15 tipos sem precisar reimplementar aqui as
 * regras de `validarNo` (a validação real continua sendo só do Engine, via
 * `projecaoParaArvore`/`validar`, fail-closed, no momento de salvar).
 */
import React, { useMemo, useState } from 'react';
import BaseModal from '@/components/BaseModal';
// 2026-07-30 (Migração DS — domínio Documentos, Etapa 1/4): `Label` legado
// removido — os 4 rótulos deste arquivo são 1 rótulo : 1 `Select`, um por
// Quick Form (Campo/Badge/Callout/Divisor). Nenhuma lógica de
// `handleSalvar`/validação do motor foi alterada.
import { Field, Input, Select, Textarea, Alert, AlertDescription } from '@/design-system';
import { AlertTriangle } from 'lucide-react';
import { TIPOS_DADO, TONS_BADGE, TIPOS_CALLOUT } from '@/lib/sdp';
import { ATOMIC_TYPE_META } from './sdpTiptapExtensions.jsx';

function CampoQuickForm({ props, onChange }) {
  return (
    <div className="space-y-3">
      <Field label="Rótulo">
        <Input value={props.rotulo ?? ''} onChange={(e) => onChange({ ...props, rotulo: e.target.value })} />
      </Field>
      <Field label="Tipo de Dado">
        <Select value={props.tipoDado ?? 'texto'} onChange={(v) => onChange({ ...props, tipoDado: v })}>
          {TIPOS_DADO.map((t) => <Select.Option key={t} value={t}>{t}</Select.Option>)}
        </Select>
      </Field>
    </div>
  );
}

function BadgeQuickForm({ props, onChange }) {
  return (
    <div className="space-y-3">
      <Field label="Texto">
        <Input value={props.texto ?? ''} onChange={(e) => onChange({ ...props, texto: e.target.value })} />
      </Field>
      <Field label="Tom">
        <Select value={props.tom ?? 'neutro'} onChange={(v) => onChange({ ...props, tom: v })}>
          {TONS_BADGE.map((t) => <Select.Option key={t} value={t}>{t}</Select.Option>)}
        </Select>
      </Field>
    </div>
  );
}

function CalloutQuickForm({ props, onChange }) {
  return (
    <div className="space-y-3">
      <Field label="Tipo">
        <Select value={props.tipo ?? 'info'} onChange={(v) => onChange({ ...props, tipo: v })}>
          {TIPOS_CALLOUT.map((t) => <Select.Option key={t} value={t}>{t}</Select.Option>)}
        </Select>
      </Field>
      <Field label="Conteúdo">
        <Textarea rows={3} value={typeof props.conteudo === 'string' ? props.conteudo : ''} onChange={(e) => onChange({ ...props, conteudo: e.target.value })} />
      </Field>
    </div>
  );
}

function DividerQuickForm({ props, onChange }) {
  return (
    <Field label="Variante">
      <Select value={props.variante ?? 'padrao'} onChange={(v) => onChange({ ...props, variante: v })}>
          <Select.Option value="padrao">padrão</Select.Option>
          <Select.Option value="sutil">sutil</Select.Option>
      </Select>
    </Field>
  );
}

const QUICK_FORMS = { Field: CampoQuickForm, Badge: BadgeQuickForm, Callout: CalloutQuickForm, Divider: DividerQuickForm };

export default function AtomicBlockPropertiesDialog({ sdpTipo, sdpProps, onClose, onSalvar }) {
  const meta = ATOMIC_TYPE_META[sdpTipo];
  const QuickForm = QUICK_FORMS[sdpTipo];
  const [modoJson, setModoJson] = useState(!QuickForm);
  const [propsForm, setPropsForm] = useState(sdpProps ?? {});
  const [jsonTexto, setJsonTexto] = useState(() => JSON.stringify(sdpProps ?? {}, null, 2));
  const [erroJson, setErroJson] = useState(null);

  const exemploChaves = useMemo(() => Object.keys(meta?.defaultProps ?? {}), [meta]);

  function handleSalvar() {
    if (modoJson) {
      try {
        const parsed = JSON.parse(jsonTexto || '{}');
        setErroJson(null);
        onSalvar(parsed);
      } catch (e) {
        setErroJson('JSON inválido: ' + e.message);
      }
      return;
    }
    onSalvar(propsForm);
  }

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={`Propriedades — ${meta?.rotulo ?? sdpTipo}`}
      description="A validação completa (campos obrigatórios, domínios fechados) roda ao salvar o template inteiro — este painel só edita os dados do bloco."
      size="md"
      onSubmit={handleSalvar}
      submitLabel="Aplicar"
    >
      <div className="space-y-3">
        {QuickForm && (
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer select-none">
            <input type="checkbox" checked={modoJson} onChange={(e) => setModoJson(e.target.checked)} />
            JSON avançado
          </label>
        )}

        {modoJson ? (
          <div className="space-y-1.5">
            {exemploChaves.length > 0 && (
              <p className="text-[11px] text-muted-foreground">Chaves esperadas para {sdpTipo}: {exemploChaves.join(', ')}</p>
            )}
            <Textarea className="font-mono text-xs" rows={10} value={jsonTexto} onChange={(e) => setJsonTexto(e.target.value)} />
            {erroJson && (
              <Alert tone="critical">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-xs">{erroJson}</AlertDescription>
              </Alert>
            )}
          </div>
        ) : (
          <QuickForm props={propsForm} onChange={setPropsForm} />
        )}
      </div>
    </BaseModal>
  );
}
