import {
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Info,
  Circle,
  Clock,
  PauseCircle,
  Ban,
} from 'lucide-react';
import { STATUS } from '@/lib/designTokens';

/**
 * kpiTokens.js — mapeamento de ícone + tom para os vocabulários de Tendência
 * (Etapa 4) e Status (Etapa 6) da Sprint B4. Fica FORA de `designTokens.js`
 * de propósito: `designTokens.js` é um leaf node sem imports (nem de
 * `lucide-react`) — aqui é onde a cor (token) encontra o ícone (apresentação).
 *
 * Regra da sprint: "cada tendência deve consumir Design Tokens. Sem HEX. Sem
 * CSS local." — todo tom abaixo vem de `STATUS` (designTokens.js); nenhum
 * hex aparece neste arquivo.
 */

// ── Trend System (Etapa 4) ────────────────────────────────────────────────────
// `down` e `critical` intencionalmente usam o mesmo tom (`danger`) mas ícones
// diferentes — "queda" e "crítico" são notícias ruins por padrão, mas nem
// toda métrica tem "menor é pior" (ex.: custo caindo é bom) — o consumidor
// pode inverter a leitura passando `sentiment` explícito ao invés de usar o
// `tone` default do `direction`. Ver `TrendBadge.jsx`.
export const TREND_META = Object.freeze({
  up:       { icon: TrendingUp,    tone: 'success', label: 'Alta' },
  down:     { icon: TrendingDown,  tone: 'danger',  label: 'Queda' },
  stable:   { icon: Minus,         tone: 'neutral', label: 'Estável' },
  new:      { icon: Sparkles,      tone: 'info',    label: 'Novo' },
  warning:  { icon: AlertTriangle, tone: 'warning', label: 'Atenção' },
  critical: { icon: AlertOctagon,  tone: 'danger',  label: 'Crítico' },
});

// ── Status Layer (Etapa 6) ────────────────────────────────────────────────────
export const STATUS_META = Object.freeze({
  success:  { icon: CheckCircle2,  label: 'OK' },
  warning:  { icon: AlertTriangle, label: 'Atenção' },
  danger:   { icon: AlertOctagon,  label: 'Crítico' },
  info:     { icon: Info,          label: 'Info' },
  neutral:  { icon: Circle,        label: '' },
  pending:  { icon: Clock,         label: 'Pendente' },
  paused:   { icon: PauseCircle,   label: 'Pausado' },
  disabled: { icon: Ban,           label: 'Desativado' },
});

/** Resolve o tom de tokens (fg/bg/border) para uma tendência ou status — nunca lança para chave desconhecida (cai em neutral). */
export function resolveTone(key) {
  return STATUS[key] || STATUS.neutral;
}

export function resolveTrend(direction) {
  return TREND_META[direction] || null;
}

export function resolveStatusMeta(status) {
  return STATUS_META[status] || STATUS_META.neutral;
}

// ── Comparison Layer (Etapa 5) — rótulos padrão por período ───────────────────
export const COMPARISON_PERIOD_LABELS = Object.freeze({
  daily: 'vs. dia anterior',
  weekly: 'vs. semana anterior',
  monthly: 'vs. mês anterior',
  yearly: 'vs. ano anterior',
  target: 'vs. meta',
  previous: 'vs. período anterior',
});
