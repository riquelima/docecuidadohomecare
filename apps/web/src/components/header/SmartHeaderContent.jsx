/**
 * components/header/SmartHeaderContent.jsx
 *
 * Componente 100% burro (ETAPA 3/8 da Fase 3): recebe um único widget já
 * resolvido (ViewModel — `{id, texto, icon, tone, ...}`, produzido por
 * `SmartHeaderEngine.montarSmartHeader()` via `useSmartHeaderData`) e
 * apenas renderiza. Não conhece engines, providers, PocketBase ou services
 * — não importa nada de `lib/smartHeader/*` além do que já chega pronto via
 * props.
 *
 * Ellipsis/sem quebra de layout (ETAPA 6): `truncate` no texto + `min-w-0`
 * no container — mesma técnica já usada por `RouteBreadcrumb.jsx` no mesmo
 * Header. Nunca aumenta a altura do Header (sem `flex-wrap`, uma linha só).
 *
 * Ícone resolvido por nome (string) via `lucide-react` — mesmo padrão já
 * usado em `components/ui/indicator-card.jsx` (`Icons[nome]`), não inventa
 * um mecanismo novo de resolução de ícone.
 *
 * Fase 5.2, Etapa 4 ("Cor das letras"): `iconColor`, opcional — quando o
 * usuário personaliza a cor dos ícones (`PersonalizationRegistry.
 * resolverCorElemento`), ela sobrepõe `WIDGET_ICON_COLOR`/`TONE_ICON_COLOR`
 * abaixo; sem personalização (`null`/`undefined`), o comportamento é o da
 * paleta semântica fixa (ver HOTFIX abaixo).
 * Fase 5.2, Etapa 3 ("Frase personalizada"): `widget.textColorOverride`
 * — cor por-mensagem (só existe em mensagens personalizadas, ver
 * `CustomMessageWidget.js`) tem prioridade sobre `textColor` global.
 *
 * HOTFIX — PALETA SEMÂNTICA DOS ÍCONES (2026-07-20): a paleta anterior
 * (tons -600/-700 do Tailwind) tinha baixo contraste sobre o fundo verde
 * escuro do Header. Trocada por uma paleta -400 (vivos, otimizados para
 * fundo escuro) — ver `WidgetIconPalette.js` (fonte única, compartilhada
 * com `SmartHeaderTicker.jsx`, que tinha a mesma paleta duplicada) para o
 * detalhamento completo da decisão (Coberturas/Escalas por `widget.id`,
 * não por `tone`, etc.). Só a COR mudou — ícone, texto, animação,
 * espaçamento (`gap-2`) e layout do Header não foram tocados.
 *
 * ÍCONE POR IMAGEM (2026-08-02): `widget.iconImage` (ver
 * `CustomMessageWidget.js`/`IconRegistry.js`) — quando presente, renderiza
 * `<img>` sem aplicar `iconColor` (uma imagem tem cor própria fixa — tingir
 * via `color` do CSS não afeta `<img>`, ao contrário de um SVG). `null`
 * para todo o resto (as mensagens com ícone Lucide continuam exatamente
 * como antes, mesma caixa `h-4 w-4`/`TAMANHO_ICONE_WIDGET` de sempre).
 *
 * TAMANHO (2026-08-02, ajuste aprovado com o cliente): ver comentário de
 * `TAMANHO_ICONE_LOGO_CHIP` abaixo — o ramo de imagem NÃO usa mais a mesma
 * caixa/tamanho do ramo Lucide (decisão consciente, não regressão). Teve
 * um chip de fundo em gradiente nesse meio-tempo, removido a pedido do
 * cliente no mesmo dia — só o tamanho ficou.
 */
import React from 'react';
import * as Icons from 'lucide-react';
import { resolverCorIconeWidget } from '@/lib/smartHeader/WidgetIconPalette';
import { ICON_SIZE_PADRAO } from '@/lib/header/iconScale';

// Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-07):
// 18px (herdado do HOTFIX 2026-07-20, "+10% sobre 16px") substituído pela
// escala compartilhada do Header (`lib/header/iconScale.js`) — 16px
// ("Padrão", mesmo tamanho dos demais ícones densos do Smart Header/
// UserPopover). A CAIXA de layout continua exatamente `h-4 w-4` (16×16px,
// o mesmo espaço que já ocupava no `gap-2`/`flex` da linha) — nada mais
// na linha (texto, espaçamento, alinhamento) se desloca por causa do
// ícone.
const TAMANHO_ICONE_WIDGET = ICON_SIZE_PADRAO;

// ÍCONE POR IMAGEM (2026-08-02): o logo é desenhado direto, sem fundo
// próprio — havia um chip com gradiente (`INSTITUTIONAL_THEME.darkSurface`
// → branco, mesma receita do logo do Sidebar), removido a pedido do
// cliente no mesmo dia. Tamanho — 36px — mantido (era a correção do
// "borrão" relatado, causa raiz documentada em `IconRegistry.js`/no asset
// `logo-doce-cuidado-icon-optimized.png`, não depende do chip). Só este
// ramo (imagem) usa este tamanho — o ramo Lucide (`Icon`, abaixo) continua
// 16px/`h-4 w-4`, como sempre.
const TAMANHO_ICONE_LOGO_CHIP = 36;

const SmartHeaderContent = React.memo(function SmartHeaderContent({ widget, textColor, mutedColor, iconColor: iconColorOverride }) {
  if (!widget) return null;

  // eslint-disable-next-line import/namespace -- acesso computado ao namespace do lucide-react (nome do ícone vem do WidgetRegistry em runtime); a regra não valida referência computada
  const Icon = widget.icon ? Icons[widget.icon] : null;
  const iconColor = resolverCorIconeWidget(widget, iconColorOverride, mutedColor);
  const corTexto = widget.textColorOverride || textColor;

  return (
    <div
      key={widget.id}
      className="flex items-center gap-2 min-w-0 max-w-full animate-in fade-in-0 slide-in-from-top-1 duration-300"
      role="status"
      aria-live="polite"
      title={widget.texto}
    >
      {widget.iconImage ? (
        <span className="relative inline-flex shrink-0 items-center justify-center">
          <img src={widget.iconImage} alt="" className="block object-contain" style={{ width: TAMANHO_ICONE_LOGO_CHIP, height: TAMANHO_ICONE_LOGO_CHIP }} aria-hidden="true" />
        </span>
      ) : Icon && (
        <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
          <Icon size={TAMANHO_ICONE_WIDGET} className="absolute" style={{ color: iconColor }} aria-hidden="true" />
        </span>
      )}
      <span
        className="truncate text-sm"
        style={{ color: corTexto, fontWeight: widget.tone === 'critico' ? 600 : 500 }}
      >
        {widget.texto}
      </span>
    </div>
  );
});

export default SmartHeaderContent;
