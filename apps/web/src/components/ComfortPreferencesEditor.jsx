import React from 'react';
import { Sun, Moon, Zap, ZapOff } from 'lucide-react';
import { PREFERENCE_DEFAULTS } from '@/lib/configurationEngine';
import { THEME_FIELD_APPLIERS } from '@/lib/themeLivePreview';
// Fase 4 — Tema Global 2.0 (2026-07-25): ThemeEditor.jsx foi reorganizado em
// components/theme-editor/ — SectionCard/OptionButton agora vêm do barrel novo.
import { SectionCard, OptionButton } from '@/components/theme-editor';

/**
 * ComfortPreferencesEditor.jsx
 *
 * Componente ÚNICO e reutilizável de edição de CONFORTO PESSOAL — preferências
 * de experiência individual, sem qualquer relação com a identidade visual da
 * empresa (branding).
 *
 * CRIADO (2026-07-24 — "Refatoração da Personalização: Branding, Tema Global
 * e Preferências do Usuário", Etapa 8). Antes desta refatoração, estes 4
 * controles (Modo, Escala da Interface, Formato dos Botões, Animações)
 * viviam dentro de `ThemeEditor.jsx` e podiam ser salvos em qualquer um dos
 * 3 níveis da hierarquia antiga — o que permitia que o tema Individual
 * mascarasse por completo qualquer alteração de branding feita em "Sistema"
 * (bug raiz confirmado em produção). A partir de agora:
 *   • Branding (cor primária/cabeçalho/sidebar/tipografia institucional/
 *     arredondamento/sombra) é EXCLUSIVO do nível Sistema/Empresa — ver
 *     `ThemeEditor.jsx`.
 *   • Conforto pessoal (Modo claro/escuro, Escala da Interface, Formato dos
 *     Botões, Animações) é EXCLUSIVO do nível Usuário — este arquivo é o
 *     único lugar autorizado a editar esses 4 campos.
 *
 * Uso oficial (ver ConfiguracoesPage.jsx — AbaPersonalizar):
 *   <ComfortPreferencesEditor theme={preferences.theme} onChange={handleThemeFieldChange} />
 *
 * Sempre aplica a mudança IMEDIATAMENTE no DOM/localStorage do navegador
 * atual via `lib/themeLivePreview.js` (livePreview não é opcional aqui —
 * conforto pessoal é, por definição, sempre "ao vivo" para quem está
 * editando; diferente de branding, não existe cenário onde afetaria outra
 * pessoa).
 *
 * NÃO inclui (propositalmente, ver nota de decisão no delivery report):
 *   • Densidade (Confortável/Compacta) — não existe sistema de espaçamento
 *     denso/confortável implementado no CSS ainda; adicionar o controle
 *     agora criaria uma "configuração morta" (persistida, sem efeito visual).
 *   • Sidebar recolhida por padrão — `Sidebar.jsx` não lê
 *     `preferences.sidebar.collapsed` (bug pré-existente, não introduzido
 *     nem corrigido nesta refatoração); mesma razão acima.
 * Ambos precisam de uma feature visual real antes de ganhar um toggle aqui.
 *
 * ─── PROTEÇÃO ARQUITETURAL ──────────────────────────────────────────────
 * Este componente é o ÚNICO lugar autorizado a renderizar controles de
 * CONFORTO PESSOAL no Salutis Care OS. Não duplicar em nenhuma outra tela.
 * Controles de BRANDING vivem em ThemeEditor.jsx, não aqui.
 */

const MODE_OPTIONS = [
  { id: 'light', label: 'Claro', icon: Sun },
  { id: 'dark',  label: 'Escuro', icon: Moon },
];

const FONT_SIZE_OPTIONS = [
  { id: 'sm', label: 'Pequena', sample: 'text-xs' },
  { id: 'md', label: 'Média',   sample: 'text-sm' },
  { id: 'lg', label: 'Grande',  sample: 'text-base' },
];

const BTN_STYLE_OPTIONS = [
  { id: 'solid',   label: 'Preenchido', className: 'text-white' },
  { id: 'soft',    label: 'Suave',       className: 'bg-primary/10 text-primary' },
  { id: 'outline', label: 'Contorno',    className: 'border-2 border-primary text-primary bg-transparent' },
];

export default function ComfortPreferencesEditor({
  theme,
  onChange,
  disabled = false,
}) {
  const t = theme || PREFERENCE_DEFAULTS.theme;

  /** Propaga a mudança ao caller e aplica ao vivo no DOM/localStorage. */
  const set = (field, value) => {
    onChange?.(field, value);
    THEME_FIELD_APPLIERS[field]?.(value);
  };

  const animationsOn = t.animationsEnabled !== false;

  return (
    <fieldset disabled={disabled} className={`space-y-5 ${disabled ? 'opacity-60 pointer-events-none' : ''}`}>

      {/* ── Modo ─────────────────────────────────────────────────────────── */}
      <SectionCard title="Modo" description="Aparência clara ou escura da interface">
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          {MODE_OPTIONS.map(m => {
            const Icon = m.icon;
            return (
              <OptionButton key={m.id} active={t.mode === m.id} onClick={() => set('mode', m.id)}>
                <Icon className="h-5 w-5" />
                <span>{m.label}</span>
              </OptionButton>
            );
          })}
        </div>
      </SectionCard>

      {/* ── Escala da Interface ──────────────────────────────────────────── */}
      <SectionCard title="Escala da Interface" description="Tamanho do texto em todo o sistema">
        <div className="grid grid-cols-3 gap-3 max-w-md">
          {FONT_SIZE_OPTIONS.map(f => (
            <OptionButton key={f.id} active={t.fontSize === f.id} onClick={() => set('fontSize', f.id)}>
              <span className={`font-semibold ${f.sample}`}>Aa</span>
              <span>{f.label}</span>
            </OptionButton>
          ))}
        </div>
      </SectionCard>

      {/* ── Formato dos Botões ───────────────────────────────────────────── */}
      <SectionCard title="Formato dos Botões" description="Estilo visual dos botões de ação">
        <div className="grid grid-cols-3 gap-3 max-w-md">
          {BTN_STYLE_OPTIONS.map(b => (
            <OptionButton key={b.id} active={t.btnStyle === b.id} onClick={() => set('btnStyle', b.id)}>
              <span
                className={`h-7 w-full rounded-md flex items-center justify-center text-[11px] font-semibold ${b.className}`}
                style={b.id === 'solid' ? { background: `hsl(${t.primary})` } : undefined}
              >
                Botão
              </span>
              <span>{b.label}</span>
            </OptionButton>
          ))}
        </div>
      </SectionCard>

      {/* ── Animações ────────────────────────────────────────────────────── */}
      <SectionCard title="Animações" description="Transições e efeitos de movimento da interface">
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <OptionButton active={animationsOn} onClick={() => set('animationsEnabled', true)}>
            <Zap className="h-5 w-5" />
            <span>Ativadas</span>
          </OptionButton>
          <OptionButton active={!animationsOn} onClick={() => set('animationsEnabled', false)}>
            <ZapOff className="h-5 w-5" />
            <span>Desativadas</span>
          </OptionButton>
        </div>
      </SectionCard>

    </fieldset>
  );
}
