import React, { useState, useEffect } from 'react';
import { RotateCcw, Info } from 'lucide-react';
import { PREFERENCE_DEFAULTS, BRANDING_THEME_FIELDS } from '@/lib/configurationEngine';
import { THEME_FIELD_APPLIERS } from '@/lib/themeLivePreview';

import BrandingSection from './sections/BrandingSection';
import ButtonsSection from './sections/ButtonsSection';
import InputsSection from './sections/InputsSection';
import TablesSection from './sections/TablesSection';
import BadgesSection from './sections/BadgesSection';
import SmartHeaderSection from './sections/SmartHeaderSection';
import AdvancedSection from './sections/AdvancedSection';

/**
 * ThemeEditorShell.jsx
 *
 * Fase 4 — "Reorganização do ThemeEditor" (Tema Global 2.0, 2026-07-25).
 * Substitui components/ThemeEditor.jsx (removido nesta fase — único call
 * site confirmado por grep: ConfiguracoesPage.jsx → AbaConfigSistema).
 *
 * Reorganiza a tela POR ESTRUTURA DA INTERFACE (Sidebar → Header → Botões →
 * Cards → Inputs → Tabelas → Badges → Smart Header → Avançado) em vez de
 * por tipo de propriedade (cores/tipografia/sombras), via navegação lateral
 * sticky + estado de "seção ativa" (só uma seção renderizada por vez).
 *
 * Contrato de props IDÊNTICO ao ThemeEditor.jsx original — nenhum call
 * site precisa mudar além do caminho de import:
 *   mode/theme/onChange/livePreview/disabled/showResetButton
 *
 * Extensão desta fase (documentada em BrandingSection.jsx): `company`/
 * `onCompanyChange`/`onSaveCompany`/`companySaving`/`companyLoading` — só
 * repassados à BrandingSection, que absorveu o card "Identidade da
 * Empresa". O estado em si permanece no CALLER (ConfiguracoesPage.jsx),
 * porque as logos de `company` também alimentam
 * `SystemThemePreview` (fora deste componente) — ver comentário completo
 * em BrandingSection.jsx.
 */

const MODE_COPY = {
  system: {
    label: 'Sistema',
    banner: 'Esta é a identidade visual oficial da empresa — vale para toda a plataforma. "Personalizar" não sobrescreve mais branding, só preferências de conforto pessoal.',
  },
  company: {
    label: 'Empresa',
    banner: 'Identidade visual desta organização — sobrescreve o padrão do Sistema quando definida.',
  },
};

// BRAND-001 (2026-08-01) — seções cujos campos pintam fundo/gradiente/estado
// de Sidebar ou Header (exatamente as que o modo Institucional passa a
// controlar sozinho, via SYSTEM_THEME/AppShell — ver designTokens.js). A
// seção "branding" (Identidade do Chrome + Identidade da Empresa + Paleta
// global) continua sempre ativa nos dois modos.
// SDP-PO-013 rodada 20 (decisão do PO): o tema LEGADO foi eliminado — o
// chrome (Sidebar/Header) é sempre a identidade Institucional fixa. As 5
// seções de cor/gradiente de Sidebar/Header (que só tinham efeito no
// Legado — o antigo INERT_UNDER_INSTITUCIONAL) saíram da navegação; as
// personalizações que permanecem valem no tema Institucional.
const NAV_SECTIONS = [
  { id: 'branding',      label: 'Identidade da Empresa',    Component: BrandingSection },
  { id: 'buttons',       label: 'Botões',                    Component: ButtonsSection },
  // DS-020D (2026-07-31): seção "Cards" removida da interface — decisão do
  // Product Owner (relatório DS-020D). O componente `CardsSection.jsx`
  // continua existindo em disco (não deletado), assim como os campos
  // `cardBg`/`cardHeaderBg`/`cardFooterBg`/`radiusCards`/`cardShadow` em
  // `configurationEngine.js` — só a oferta ao usuário nesta navegação foi
  // retirada, exatamente como instruído ("apenas retirar a seção da
  // interface"). Nenhum dado salvo é afetado.
  { id: 'inputs',        label: 'Campos de Formulário',      Component: InputsSection },
  { id: 'tables',        label: 'Tabelas',                   Component: TablesSection },
  { id: 'badges',        label: 'Badges',                    Component: BadgesSection },
  { id: 'smartHeader',   label: 'Smart Header',              Component: SmartHeaderSection },
  { id: 'advanced',      label: 'Avançado',                  Component: AdvancedSection },
];

// Defaults de `company` — permitem montar <ThemeEditorShell> sem os props
// de Identidade (ex.: testes que não exercitam BrandingSection, ou um
// futuro caller que ainda não tenha esse fluxo pronto) sem quebrar
// BrandingSection.jsx, que é a seção ATIVA por padrão (primeira da
// navegação). Mesmo espírito de robustez de `theme || PREFERENCE_DEFAULTS.
// theme` logo abaixo — nunca lança por falta de prop opcional.
const EMPTY_COMPANY = { name: '', logo: '', trade_name: '', logoCompact: '', logoSidebar: '', favicon: '' };

export default function ThemeEditorShell({
  theme,
  onChange,
  mode = 'system',
  livePreview = false,
  disabled = false,
  showResetButton = true,
  company = EMPTY_COMPANY,
  onCompanyChange = () => {},
  onSaveCompany = () => {},
  companySaving = false,
  companyLoading = false,
  // BUSCA GLOBAL — FASE FINAL (2026-08-03): permite abrir o editor já na
  // seção esperada (ex.: vindo de um resultado da Busca Global para
  // /configuracoes?aba=config_sistema&secao=sidebarMenu). Único call site
  // confirmado por grep é ConfiguracoesPage.jsx → AbaConfigSistema; prop
  // aditiva e opcional, não afeta nenhum outro consumidor.
  initialSectionId,
}) {
  const t = theme || PREFERENCE_DEFAULTS.theme;
  const copy = MODE_COPY[mode] || MODE_COPY.system;
  const [activeSectionId, setActiveSectionId] = useState(() =>
    NAV_SECTIONS.some((s) => s.id === initialSectionId) ? initialSectionId : NAV_SECTIONS[0].id
  );

  // BUSCA GLOBAL — FASE FINAL: resincroniza caso `initialSectionId` mude
  // externamente (ex.: novo clique num resultado da Busca Global enquanto
  // este editor já está montado, sem haver remount de AbaConfigSistema).
  useEffect(() => {
    if (initialSectionId && NAV_SECTIONS.some((s) => s.id === initialSectionId)) {
      setActiveSectionId((atual) => (atual === initialSectionId ? atual : initialSectionId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSectionId]);

  /** Propaga a mudança ao caller e, se `livePreview`, aplica ao vivo no DOM/localStorage. */
  const set = (field, value) => {
    onChange?.(field, value);
    if (livePreview) THEME_FIELD_APPLIERS[field]?.(value);
  };

  // Restaura TODOS os campos de BRANDING_THEME_FIELDS (fonte única,
  // importada de configurationEngine.js — não uma lista local desatualizada
  // como no ThemeEditor.jsx original, que só cobria ~30 dos ~111 campos de
  // branding hoje existentes). Cada ColorField/EnumField/RadiusField
  // resincroniza seu próprio buffer reativamente a partir do novo valor de
  // `t[field]` assim que o caller propagar o `theme` atualizado — não há
  // buffer central para resetar manualmente nesta versão (ver ColorField.jsx).
  const handleReset = () => {
    BRANDING_THEME_FIELDS.forEach(field => set(field, PREFERENCE_DEFAULTS.theme[field]));
  };

  const ActiveComponent = NAV_SECTIONS.find(s => s.id === activeSectionId)?.Component || BrandingSection;
  const sectionProps = activeSectionId === 'smartHeader'
    ? { disabled }
    : {
        t,
        set,
        disabled,
        ...(activeSectionId === 'branding'
          ? { company, onCompanyChange, onSaveCompany, companySaving, companyLoading }
          : {}),
      };

  return (
    <fieldset disabled={disabled} className={`space-y-4 ${disabled ? 'opacity-60 pointer-events-none' : ''}`}>
      <div className="flex items-start gap-2 rounded-lg border bg-muted/20 px-3.5 py-2.5">
        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">{copy.banner}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[220px,1fr] gap-5 items-start">
        <nav className="lg:sticky lg:top-4 space-y-1 rounded-xl border bg-card shadow-sm p-2">
          {NAV_SECTIONS.map(section => (
            <button
              key={section.id}
              type="button"
              onClick={() => setActiveSectionId(section.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                activeSectionId === section.id
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
              }`}
            >
              {section.label}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          <ActiveComponent {...sectionProps} />
        </div>
      </div>

      {showResetButton && (
        <div className="flex items-center justify-end pt-1">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restaurar padrão do sistema
          </button>
        </div>
      )}
    </fieldset>
  );
}
