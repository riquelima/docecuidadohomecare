import React, { useState, useEffect } from 'react';
import { Loader2, Save, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Skeleton } from '@/design-system';
import SectionCard from '../shared/SectionCard';
import EnumField from '../shared/EnumField';
import GradientFields from '../shared/GradientFields';
import { getSmartHeaderDefaults, setSmartHeaderDefaults } from '@/services/settingsService';
import {
  DEFAULT_PERSONALIZACAO,
  THEME_OPTIONS,
  BACKGROUND_OPTIONS,
  TEXT_COLOR_OPTIONS,
  BORDER_OPTIONS,
  SHADOW_OPTIONS,
  COLOR_MODE_OPTIONS,
  resolverEstiloPainel,
} from '@/lib/smartHeader/PersonalizationRegistry';
import SmartHeaderSettingsModal from '@/components/smart-header/SmartHeaderSettingsModal';

// Rótulos amigáveis dos enums de PersonalizationRegistry.js — este arquivo
// NÃO redeclara as listas de opções (importadas de lá, fonte única), só o
// texto exibido ao admin.
const LABEL = {
  theme:      { automatico: 'Automático', claro: 'Claro', escuro: 'Escuro', sistema: 'Segue o Sistema' },
  background: { heranca: 'Herança', primaria: 'Primária', secundaria: 'Secundária', destaque: 'Destaque', transparente: 'Transparente', gradiente: 'Gradiente' },
  textColor:  { automatico: 'Automático', claro: 'Claro', escuro: 'Escuro' },
  border:     { nenhuma: 'Nenhuma', suave: 'Suave', completa: 'Completa', arredondado: 'Arredondado' },
  shadow:     { nenhuma: 'Nenhuma', leve: 'Leve', media: 'Média', forte: 'Forte' },
  colorMode:  { automatico: 'Automático', tema: 'Tema', personalizado: 'Personalizado' },
};
const toOptions = (ids, dict) => ids.map(id => ({ id, label: dict[id] || id }));

/**
 * SmartHeaderSection.jsx — "Smart Header" (Fase 6, dentro da Fase 4, Tema
 * Global 2.0, 2026-07-25).
 *
 * Decisão JÁ CONFIRMADA com o cliente (não reaberta aqui): o Smart Header
 * mantém seu módulo de comportamento próprio (`SmartHeaderSettingsModal.jsx`,
 * `preferences.smartHeader.*`) 100% intocado. Esta seção é SÓ aparência
 * GLOBAL (nível organização) e é PERSISTIDA SEPARADAMENTE de `theme.*` —
 * NÃO recebe `t`/`set` (o par vindo de ThemeEditorShell para o resto das
 * seções); mantém seu PRÓPRIO estado local (rascunho) e seu PRÓPRIO botão
 * de salvar, porque `organization_settings.smart_header_defaults` não é
 * tocado pelo botão "Salvar tema do sistema" de ConfiguracoesPage.jsx (que
 * só grava `system_settings.default_theme`).
 */
export default function SmartHeaderSection({ disabled = false }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [draft, setDraft]     = useState(DEFAULT_PERSONALIZACAO);
  const [dirty, setDirty]     = useState(false);
  const [modalAberto, setModalAberto] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const saved = await getSmartHeaderDefaults();
        if (alive) setDraft({ ...DEFAULT_PERSONALIZACAO, ...(saved || {}) });
      } catch {
        if (alive) toast.error('Erro ao carregar aparência do Smart Header.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const set = (field, value) => {
    setDraft(prev => ({ ...prev, [field]: value }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setSmartHeaderDefaults(draft);
      setDirty(false);
      toast.success('Aparência do Smart Header salva.');
    } catch (err) {
      toast.error(err?.message || 'Erro ao salvar aparência do Smart Header.');
    } finally {
      setSaving(false);
    }
  };

  const preview = resolverEstiloPainel(draft, {});
  const isBusy = disabled || loading;

  return (
    <fieldset disabled={isBusy} className={`space-y-5 ${isBusy ? 'opacity-60 pointer-events-none' : ''}`}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-muted-foreground max-w-xl">
          Aparência padrão do Smart Header para toda a organização — comportamento (widgets, rotação, mensagens) continua no botão abaixo.
        </p>
        <Button variant="primary" onClick={handleSave} disabled={isBusy || saving || !dirty} size="compact" className="shrink-0">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {dirty ? 'Salvar aparência' : 'Salvo'}
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton delay={0} className="h-4 w-24" /><Skeleton delay={0} className="h-24 w-full" />
        </div>
      ) : (
        <>
          <SectionCard title="Tema e Fundo">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-4">
              <EnumField label="Tema" options={toOptions(THEME_OPTIONS, LABEL.theme)} value={draft.theme} onChange={v => set('theme', v)} cols={2} />
              <EnumField label="Fundo" options={toOptions(BACKGROUND_OPTIONS, LABEL.background)} value={draft.background} onChange={v => set('background', v)} cols={3} />
            </div>
            {draft.background === 'gradiente' && (
              <GradientFields
                from={draft.backgroundGradientFrom}
                to={draft.backgroundGradientTo}
                direction={draft.backgroundGradientDirection}
                onFromChange={hex => set('backgroundGradientFrom', hex)}
                onToChange={hex => set('backgroundGradientTo', hex)}
                onDirectionChange={dir => set('backgroundGradientDirection', dir)}
                disabled={isBusy}
              />
            )}
          </SectionCard>

          <SectionCard title="Texto, Borda e Sombra">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <EnumField label="Cor do Texto" options={toOptions(TEXT_COLOR_OPTIONS, LABEL.textColor)} value={draft.textColor} onChange={v => set('textColor', v)} cols={3} />
              <EnumField label="Borda" options={toOptions(BORDER_OPTIONS, LABEL.border)} value={draft.border} onChange={v => set('border', v)} cols={2} />
              <EnumField label="Sombra" options={toOptions(SHADOW_OPTIONS, LABEL.shadow)} value={draft.shadow} onChange={v => set('shadow', v)} cols={2} />
            </div>
          </SectionCard>

          <SectionCard title="Cor dos Ícones e Separadores">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <EnumField label="Ícones" options={toOptions(COLOR_MODE_OPTIONS, LABEL.colorMode)} value={draft.iconColorMode} onChange={v => set('iconColorMode', v)} cols={3} />
                {draft.iconColorMode === 'personalizado' && (
                  <input
                    type="text"
                    value={draft.iconColorHex}
                    onChange={e => set('iconColorHex', e.target.value)}
                    maxLength={7}
                    placeholder="#RRGGBB"
                    className="mt-2 font-mono text-sm w-28 border border-border rounded-md px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary uppercase"
                  />
                )}
              </div>
              <div>
                <EnumField label="Separadores" options={toOptions(COLOR_MODE_OPTIONS, LABEL.colorMode)} value={draft.separatorColorMode} onChange={v => set('separatorColorMode', v)} cols={3} />
                {draft.separatorColorMode === 'personalizado' && (
                  <input
                    type="text"
                    value={draft.separatorColorHex}
                    onChange={e => set('separatorColorHex', e.target.value)}
                    maxLength={7}
                    placeholder="#RRGGBB"
                    className="mt-2 font-mono text-sm w-28 border border-border rounded-md px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary uppercase"
                  />
                )}
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Tipografia">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">Família</p>
                <input
                  type="text"
                  value={draft.fontFamily}
                  onChange={e => set('fontFamily', e.target.value)}
                  placeholder="Herda do sistema"
                  className="text-sm w-full border border-border rounded-md px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">Peso</p>
                <input
                  type="text"
                  value={draft.fontWeight}
                  onChange={e => set('fontWeight', e.target.value)}
                  placeholder="Ex.: 600"
                  className="text-sm w-full border border-border rounded-md px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">Tamanho</p>
                <input
                  type="text"
                  value={draft.fontSize}
                  onChange={e => set('fontSize', e.target.value)}
                  placeholder="Ex.: 13px"
                  className="text-sm w-full border border-border rounded-md px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Prévia" description="Recalculada a partir do rascunho atual — resolverEstiloPainel(), a mesma função pura usada pelo painel real">
            <div className={preview.wrapperClassName} style={{ ...preview.wrapperStyle, color: preview.textColorOverride || undefined, padding: '10px 14px' }}>
              <span>Exemplo do Smart Header · com widgets · e mensagens</span>
            </div>
          </SectionCard>

          <div className="rounded-xl border bg-muted/20 px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-sm font-medium text-foreground">Comportamento do Smart Header</p>
              <p className="text-xs text-muted-foreground mt-0.5">Widgets, rotação, animação e mensagens personalizadas — mesmo modal usado em "Meu Perfil"</p>
            </div>
            <Button variant="outline" size="compact" onClick={() => setModalAberto(true)} className="shrink-0" disabled={isBusy}>
              <ExternalLink className="h-3.5 w-3.5" /> Abrir Configurações do Smart Header
            </Button>
          </div>
          {modalAberto && (
            <SmartHeaderSettingsModal isOpen={modalAberto} onClose={() => setModalAberto(false)} />
          )}
        </>
      )}
    </fieldset>
  );
}
