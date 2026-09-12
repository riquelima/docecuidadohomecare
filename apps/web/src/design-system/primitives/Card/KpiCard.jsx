/**
 * KpiCard e StatisticCard — o dado e o sinal
 * ============================================================================
 * DS v1.0.0 · Cap. 5 e 11 / `API_REFERENCE.md` §4.
 *
 * PROIBIDO (Cap. 5): barra de 3px como sinal de alerta · KPI sem unidade ·
 * gradiente de fundo.
 *
 * O sinal é um ponto de 6px junto ao label — e é o `StatusDot` da família 3,
 * **composto**, não recriado. Um sinal, um tamanho, em todo o produto. O
 * Turno 4 removeu a barra de 3px daqui justamente porque ela pesava mais que
 * o próprio dado (achado 14): um alerta nunca é maior que o dado que ele
 * qualifica.
 */
import { forwardRef } from 'react';
import { StatusDot } from '../Badge/Badge.jsx';
import { Card } from './Card.jsx';
import {
  KPI_CONTEXTO,
  KPI_DELTA,
  KPI_DELTA_TONS,
  KPI_LABEL,
  KPI_LINHA_VALOR,
  KPI_PILHA,
  KPI_UNIDADE,
  KPI_VALOR,
  SPARKLINE_LINHA,
  SPARKLINE_PONTO,
  cx,
} from './Card.classes.js';

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/KpiCard] ${mensagem}`);
  }
};

/** Seta do delta — direção é forma, não só cor (Cap. 14). */
const SETA = { up: '▲', down: '▼', flat: '—' };

/**
 * Sparkline — série em cinza, último ponto na marca (Cap. 11 e `API_REFERENCE`
 * §4). Sem eixo, sem legenda, sem rótulo: é contexto, não gráfico.
 */
export function Sparkline({ series, label }) {
  if (!Array.isArray(series) || series.length < 2) return null;

  const min = Math.min(...series);
  const max = Math.max(...series);
  const amplitude = max - min || 1;
  const largura = 100;
  const altura = 24;

  const pontos = series.map((valor, i) => ({
    x: (i / (series.length - 1)) * largura,
    y: altura - ((valor - min) / amplitude) * altura,
  }));
  const ultimo = pontos[pontos.length - 1];

  return (
    <svg
      viewBox={`0 0 ${largura} ${altura}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      focusable="false"
    >
      <polyline
        className={SPARKLINE_LINHA}
        fill="none"
        strokeWidth="1.5"
        points={pontos.map((p) => `${p.x},${p.y}`).join(' ')}
      />
      <circle className={SPARKLINE_PONTO} cx={ultimo.x} cy={ultimo.y} r="2" />
    </svg>
  );
}

/**
 * @type {React.ForwardRefExoticComponent<import('./Card.types').KpiCardProps>}
 */
export const KpiCard = forwardRef(function KpiCard(
  { label, value, unit, delta, context, signal, series, onClick, className, ...rest },
  ref,
) {
  avisar(!label, 'KPI sem rótulo: o número sozinho não informa nada.');
  avisar(
    unit === undefined && typeof value === 'number',
    'KPI numérico sem unidade (Cap. 5). "128" o quê? Pacientes, plantões, reais?',
  );

  // Card clicável precisa ser operável por teclado — a regra do Cap. 14 vale
  // para qualquer alvo, não só para botão.
  const interativo = onClick
    ? {
        onClick,
        role: 'button',
        tabIndex: 0,
        onKeyDown: (evento) => {
          if (evento.key === 'Enter' || evento.key === ' ') {
            evento.preventDefault();
            onClick(evento);
          }
        },
      }
    : {};

  return (
    <Card {...rest} {...interativo} ref={ref} className={className}>
      <div className={KPI_PILHA}>
        <span className={KPI_LABEL}>
          {signal ? (
            <StatusDot tone={signal === 'critical' ? 'critical' : 'attention'} label={label} />
          ) : (
            label
          )}
        </span>

        <span className={KPI_LINHA_VALOR}>
          <span className={KPI_VALOR}>{value}</span>
          {unit && <span className={KPI_UNIDADE}>{unit}</span>}
        </span>

        {delta && (
          <span className={cx(KPI_DELTA, KPI_DELTA_TONS[delta.tone ?? 'neutral'])}>
            <span aria-hidden="true">{SETA[delta.direction]} </span>
            {delta.value}
          </span>
        )}

        {context && <span className={KPI_CONTEXTO}>{context}</span>}
        {series && <Sparkline series={series} label={`Tendência de ${label}`} />}
      </div>
    </Card>
  );
});

/**
 * StatisticCard — mesmo dado, com a série como protagonista. Cabeçalho com
 * título, corpo com valor e sparkline.
 * @type {React.ForwardRefExoticComponent<import('./Card.types').StatisticCardProps>}
 */
export const StatisticCard = forwardRef(function StatisticCard(
  { title, value, unit, series, action, className, ...rest },
  ref,
) {
  return (
    <Card {...rest} ref={ref} className={className}>
      <Card.Header title={title} action={action} />
      <Card.Body>
        <span className={KPI_LINHA_VALOR}>
          <span className={KPI_VALOR}>{value}</span>
          {unit && <span className={KPI_UNIDADE}>{unit}</span>}
        </span>
        {series && <Sparkline series={series} label={`Tendência de ${title}`} />}
      </Card.Body>
    </Card>
  );
});
