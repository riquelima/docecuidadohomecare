import React from 'react';
import { PREFERENCE_DEFAULTS } from '@/lib/configurationEngine';
import PreviewSidebar from './PreviewSidebar';
import PreviewHeader from './PreviewHeader';
import PreviewContent from './PreviewContent';

/**
 * SystemThemePreview.jsx
 *
 * Prévia ISOLADA do Tema Global — Etapa 7 (Refatoração da Personalização,
 * 2026-07-24), dividida em `components/theme-editor/preview/` na Fase 5
 * ("Expansão do SystemThemePreview", Tema Global 2.0, 2026-07-25).
 *
 * O QUE É: uma miniatura autocontida de Sidebar + Header + Cards + Botões +
 * Inputs + Tabela + Badges + Tipografia que reflete AO VIVO qualquer
 * alteração feita em "Sistema → Tema Global", sem exigir clique em
 * "Salvar". Composer público — só monta `PreviewSidebar`/`PreviewHeader`/
 * `PreviewContent` (recortes visuais, ver cada arquivo) a partir do MESMO
 * `theme` recebido.
 *
 * O QUE NÃO É — e por que isso importa (diretriz explícita do usuário,
 * 2026-07-24, reafirmada na Fase 5): este componente e os 3 sub-componentes
 * de `preview/` NUNCA escrevem em `document.documentElement` nem em CSS
 * custom properties globais (`--primary`, `--sidebar-bg`, `--button-*`,
 * `--card-*`, `--input-*`, `--table-*` etc.), nunca chamam
 * `THEME_FIELD_APPLIERS`/`applyThemeToDom`/localStorage `dc_*`. Todo o
 * visual vem de ESTILOS INLINE calculados aqui dentro (e em cada
 * sub-componente), a partir do `theme` recebido via prop (o rascunho local
 * de AbaConfigSistema — `systemTheme`, ainda não salvo). Ou seja: só este
 * pequeno cartão na tela muda enquanto o admin edita; a Sidebar/Header/
 * Botões/Cards/Inputs/Tabelas/Badges REAIS da aplicação (e a tela de
 * qualquer outro usuário) permanecem exatamente como estavam até "Salvar"
 * ser clicado — exatamente o comportamento que `ThemeEditorShell`
 * `livePreview={false}` já garante para o restante do formulário; este
 * componente estende a mesma garantia para uma prévia visual combinada.
 * Gradientes reaproveitam `shared/gradientCss.js` (builder único do Tema
 * Global 2.0) — nunca duplicam a lógica de novo.
 *
 * CONTRATO DE PROPS preservado do arquivo original (pré-Fase 5) —
 * ConfiguracoesPage.jsx não precisou mudar a forma como chama este
 * componente, só o caminho do import:
 *   <SystemThemePreview theme={systemTheme} companyName="..." companySubtitle="..." />
 * `logoUrl` é uma extensão ADITIVA desta fase (opcional, default '') — só
 * ativa a renderização condicional da logo do cabeçalho da Sidebar quando
 * o caller a passa (ex.: `company.logoSidebar`); omiti-la preserva 100% o
 * comportamento anterior (sem logo, como antes desta fase).
 * (ver ConfiguracoesPage.jsx → AbaConfigSistema).
 */

const FONT_MAP = {
  inter: "'Inter', sans-serif", jakarta: "'Plus Jakarta Sans', sans-serif",
  system: "system-ui, sans-serif", roboto: "'Roboto', sans-serif", poppins: "'Poppins', sans-serif",
};

export default function SystemThemePreview({ theme, companyName = 'Empresa', companySubtitle = 'Subtítulo', logoUrl = '' }) {
  const t = theme || PREFERENCE_DEFAULTS.theme;
  const bodyFontFamily = FONT_MAP[t.font] || FONT_MAP.inter;

  return (
    <div className="sticky top-4 rounded-xl border-2 border-dashed border-primary/30 bg-muted/10 overflow-hidden">
      <div className="px-3 py-2 border-b border-dashed border-primary/30 bg-primary/5 flex items-center justify-between">
        <p className="text-[11px] font-semibold text-primary uppercase tracking-wide">Prévia — Tema Institucional</p>
        <p className="text-[10px] text-muted-foreground">não é a tela real</p>
      </div>
      <div className="p-3">
        {/* SDP-PO-013 rodada 20: o chrome da miniatura é o INSTITUCIONAL
            fixo, na MESMA arquitetura do AppShell real (BRAND-001) — um
            plano de gradiente `var(--ds-gradient-chrome)` atravessa o topo
            inteiro (Sidebar + Header); a Sidebar (navy-900 sólido, zIndex 1)
            cobre a sua parte do plano, e o PreviewHeader fica transparente
            sobre ele. O `theme` segue alimentando só o que continua
            personalizável (fundo do conteúdo, tipografia, PreviewContent). */}
        <div
          className="flex rounded-lg overflow-hidden border border-black/10 shadow-sm"
          style={{ fontFamily: bodyFontFamily, position: 'relative' }}
        >
          <div
            aria-hidden="true"
            data-testid="preview-chrome-plane"
            style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 26, background: 'var(--ds-gradient-chrome)', pointerEvents: 'none' }}
          />
          <PreviewSidebar companyName={companyName} companySubtitle={companySubtitle} logoUrl={logoUrl} />

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative' }}>
            <PreviewHeader />
            <div style={{ padding: '10px', minWidth: 0, flex: 1, background: `hsl(${t.background})` }}>
              <PreviewContent theme={t} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
