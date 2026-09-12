import React from 'react';
import { Card, Skeleton, Empty } from '@/design-system';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { COLORS, STATUS, withAlpha } from '@/lib/designTokens';
import { TrendBadge } from './TrendBadge';
import { ComparisonList } from './ComparisonList';
import { BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * BaseKPICard — Sprint B4, Etapa 2 (KPI Foundation).
 *
 * Responsável APENAS pela apresentação — nunca calcula indicador algum.
 * Generaliza o padrão já aprovado e em produção de `FinancialIndicatorCard`
 * (Sprint B2: ícone tingido por `variant`, sombra/raio via tokens), somando
 * os slots que faltavam: trend (Etapa 4), comparações (Etapa 5), status
 * estendido (Etapa 6: pending/paused/disabled), loading/empty, actions e
 * footer.
 *
 * `FinancialIndicatorCard`/`IndicatorCard` (os dois KPI cards que já
 * existiam) NÃO foram alterados nem removidos — continuam funcionando
 * exatamente como antes. Esta sprint não migra nenhuma tela.
 *
 * @param {string} title
 * @param {string|number} value
 * @param {string} [subtitle]
 * @param {React.ComponentType} [icon] — componente de ícone (lucide-react)
 * @param {'up'|'down'|'stable'|'new'|'warning'|'critical'} [trend]
 * @param {string|number} [variation] — texto já formatado (ex.: "+12%")
 * @param {'positive'|'negative'|'neutral'} [trendSentiment] — ver TrendBadge
 * @param {'success'|'warning'|'danger'|'info'|'neutral'|'pending'|'paused'|'disabled'} [status='neutral']
 * @param {string} [accentColor] — hex (de DOMAIN_PALETTES, via um card especializado) usado no lugar
 *   do tom `neutral` quando `status` não foi definido — identidade de domínio, nunca substitui um status real
 * @param {boolean} [loading=false]
 * @param {boolean} [empty=false]
 * @param {string} [emptyLabel='Sem dados']
 * @param {Array} [comparisons] — ver ComparisonList (Etapa 5) — opcional, atalho de conveniência
 * @param {React.ReactNode} [actions] — canto superior direito (menu, refresh, etc.)
 * @param {React.ReactNode} [footer] — rodapé livre (ex.: Sparkline, "atualizado há 5 min")
 * @param {() => void} [onClick] — torna o card inteiro clicável (mesmo padrão `drillable` do FinancialIndicatorCard)
 * @param {React.ReactNode} [tooltip] — (Sprint B5, extensão aditiva) texto/nó explicativo exibido em
 *   hover sobre o card inteiro — mesmo padrão já usado por `FinancialIndicatorCard` (shadcn Tooltip).
 *   Opcional; quando omitido, o card se comporta exatamente como antes desta extensão.
 */
export const BaseKPICard = React.memo(function BaseKPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variation,
  trendSentiment,
  status = 'neutral',
  accentColor,
  loading = false,
  empty = false,
  emptyLabel = 'Sem dados',
  comparisons,
  actions,
  footer,
  onClick,
  tooltip,
  className,
}) {
  const tone =
    status !== 'neutral' || !accentColor
      ? STATUS[status] || STATUS.neutral
      : { fg: accentColor, bg: withAlpha(accentColor, 0.12), border: withAlpha(accentColor, 0.32) };

  const clickable = typeof onClick === 'function';

  // Wave 8b — o `BaseKPICard` legado sinalizava "isto é clicável" mudando a
  // sombra no hover via `onMouseEnter`/`onMouseLeave` imperativos. O `Card`
  // do Design System não tem sombra, nunca (Cap. 5) — a affordance agora vem
  // da prop `interactive` (borda + fundo no hover, anel no foco; ver
  // `docs/design-system/anexos/DESIGN_DOC_CARD_INTERACTIVE.md`), sem JS de estilo.
  //
  // FILETE (CORREÇÃO da Padronização Global de Cards, 2026-08-16) — a regra
  // "KPI não leva filete" foi revogada pelo PO no mesmo dia. `border-l-ds-
  // accent` é o MESMO token de largura de 3px que qualquer outro card do
  // sistema usa (nunca `border-l-4`); a cor vem de `tone.fg` — a MESMA
  // variável que já tingia o ícone duas linhas abaixo — garantindo por
  // construção que filete e ícone nunca destoam (regra "ícone usa a cor do
  // filete"), sem introduzir uma segunda fonte de cor. `borderColor` continua
  // cinza-neutro nos outros 3 lados; `borderLeftColor` vem depois no mesmo
  // objeto de estilo, então vence só à esquerda (mesmo dispositivo de
  // `DashboardPage.jsx`, card do Brief Executivo).
  const card = (
    <Card
      interactive={clickable}
      onClick={clickable ? onClick : undefined}
      className={cn('border border-l-ds-accent', className)}
      style={{ borderColor: COLORS.border, borderLeftColor: tone.fg }}
    >
      <Card.Body className="px-4 pt-3 pb-3">
        {loading ? (
          <BaseKPICardSkeleton />
        ) : empty ? (
          <BaseKPICardEmpty label={emptyLabel} icon={Icon} />
        ) : (
          <>
            <div className="mb-2 flex items-start justify-between gap-2">
              <p className="min-w-0 truncate text-xs font-medium leading-tight" style={{ color: COLORS.text.secondary }}>
                {title}
              </p>
              <div className="flex shrink-0 items-center gap-1">
                {actions}
                {Icon && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: tone.bg }}>
                    <Icon className="h-3.5 w-3.5" style={{ color: tone.fg }} aria-hidden="true" />
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              {/* REVERSÃO (2026-08-17): GO-LIVE-001 (B4-A-002) tinha fixado a
                  família monoespaçada + tabular-nums como "fonte numérica
                  oficial" — revertido pelo PO ao comparar Leads (fonte
                  padrão) com as 8 telas financeiras (mono). Padrão único
                  agora é o de Leads (`IndicatorCard`): font-bold simples.
                  `tabular-nums` mantido (alinhamento de dígitos, não é a
                  família mono). */}
              <p className="text-lg font-bold leading-tight tabular-nums" style={{ color: COLORS.text.primary }}>{value}</p>
              {trend && <TrendBadge direction={trend} variation={variation} sentiment={trendSentiment} compact />}
            </div>

            {subtitle && <p className="mt-0.5 text-xs" style={{ color: COLORS.text.muted }}>{subtitle}</p>}

            {comparisons && comparisons.length > 0 && <ComparisonList comparisons={comparisons} compact className="mt-2" />}

            {footer && <div className="mt-2 border-t pt-2" style={{ borderColor: COLORS.border }}>{footer}</div>}
          </>
        )}
      </Card.Body>
    </Card>
  );

  if (!tooltip) return card;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{card}</TooltipTrigger>
        <TooltipContent><p className="max-w-xs text-xs">{tooltip}</p></TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
});

function BaseKPICardSkeleton() {
  return (
    <div className="flex flex-col gap-2" role="status" aria-label="Carregando indicador">
      <div className="flex items-center justify-between">
        <Skeleton delay={0} className="h-3 w-20" />
        <Skeleton delay={0} className="h-7 w-7 rounded-lg" />
      </div>
      <Skeleton delay={0} className="h-5 w-16" />
      <Skeleton delay={0} className="h-3 w-24" />
    </div>
  );
}

function BaseKPICardEmpty({ label, icon: Icon }) {
  return (
    <Empty
      className="border-none p-1 md:p-1"
      icon={Icon ? <Icon /> : <BarChart3 />}
      title={label}
    />
  );
}

export default BaseKPICard;
