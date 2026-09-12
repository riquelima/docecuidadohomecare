/**
 * dashboardGL003/painelPrimitivos.jsx — GL-003 (2026-08-24), Refatoração
 * Global dos Dashboards (Executivo/Operacional/Minha Empresa Hoje).
 *
 * Primitivos visuais NOVOS exigidos pelo handoff (`SALUTIS_DASHBOARDS_HANDOFF.md`
 * §11 "Componentes" — prioridade "reutilizar → adaptar → criar"; nenhum destes
 * tinha equivalente reutilizável no Design System, confirmado por auditoria)
 * — construídos SOBRE os tokens reais do DS (`Card.classes.js`,
 * `tailwind.config.js` `ds-teal-*`), nunca com hexadecimais soltos do
 * protótipo HTML (README do handoff, seção "Fidelity": "recrie usando os
 * tokens reais do design system do produto, não os hexadecimais do
 * protótipo").
 *
 * Regra de fidelidade de dado (handoff §4) aplicada em TODOS os primitivos
 * abaixo que recebem `valor`: nunca converte `undefined`/`null` em zero — o
 * chamador decide explicitamente entre valor real, zero real (`0` literal) e
 * placeholder (`PainelPlaceholder`/`valorPlaceholder`).
 */
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';

/** Cor de barra por tom semântico — mesmo vocabulário fechado do resto do DS (nunca hex novo). */
const TOM_BARRA = Object.freeze({
  positivo: 'bg-ds-teal-700',
  neutro: 'bg-ds-navy-300',
  critico: 'bg-ds-card-accent-critical',
  ink: 'bg-ds-teal-900',
});

/**
 * HeroCard — KPI dominante (Nível 1) em destaque escuro. Handoff usa
 * `#12211F`; aqui usamos `ds-teal-900` (tom mais escuro real da paleta
 * institucional do produto, `tailwind.config.js`), texto branco (mesmo valor
 * de `--ds-text-color-inverse`).
 */
export function HeroCard({ label, valor, sufixoValor, contexto, secundarios = [], className = '' }) {
  return (
    <Card className={`bg-ds-teal-900 border-ds-teal-900 text-white ${className}`}>
      <CardContent className="p-5 flex flex-col gap-2">
        <span className="font-ds-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-ds-teal-200">{label}</span>
        <div className="flex items-baseline gap-1">
          <span className="font-ds-sans text-[44px] leading-none font-semibold tabular-nums">{valor}</span>
          {sufixoValor && <span className="text-lg text-ds-teal-300">{sufixoValor}</span>}
        </div>
        {contexto && <span className="text-sm text-ds-teal-100">{contexto}</span>}
        {secundarios.length > 0 && (
          <div className="mt-auto pt-3 border-t border-ds-teal-800 flex gap-5">
            {secundarios.map((s) => (
              <div key={s.label} className="flex flex-col gap-0.5">
                <span className="text-[10px] uppercase tracking-[0.08em] text-ds-teal-200">{s.label}</span>
                {s.placeholder ? (
                  <span className="text-sm font-semibold text-ds-teal-100 border-b border-dashed border-ds-teal-400">placeholder</span>
                ) : (
                  <span className="text-lg font-semibold tabular-nums">{s.valor}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * BarraLinha — uma linha de "rótulo | barra proporcional | valor alinhado à
 * direita" (handoff: Composição do Resultado, Conversão Comercial). `pct`
 * (0-100) é SEMPRE calculado pelo chamador a partir de dado real — este
 * componente nunca infere proporção.
 */
export function BarraLinha({ rotulo, valor, pct, tom = 'neutro', destaque = false }) {
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_1fr_auto] items-center gap-2.5 ${destaque ? 'border-t border-ds-card-border pt-2.5 mt-1' : ''}`}>
      <span className={`text-sm truncate ${destaque ? 'font-semibold uppercase tracking-wide text-ds-card-title' : 'text-ds-card-description'}`}>{rotulo}</span>
      <div className="h-4 bg-ds-card-header-border/60 rounded-sm overflow-hidden">
        <div className={`h-4 ${TOM_BARRA[tom]}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
      <span className={`text-right tabular-nums font-semibold ${destaque ? 'text-base' : 'text-sm'} text-ds-card-title`}>{valor}</span>
    </div>
  );
}

/** RankingLinha — rank + rótulo + barra fina + valor (handoff: Leads por origem). */
export function RankingLinha({ rank, rotulo, valor, pct, alerta = false }) {
  return (
    <div className="grid grid-cols-[18px_minmax(0,110px)_1fr_auto] items-center gap-2.5">
      <span className="text-xs font-semibold text-ds-card-description">{rank}</span>
      <span className="text-sm truncate text-ds-card-description">{rotulo}</span>
      <div className="h-3.5 bg-ds-card-header-border/50 rounded-sm overflow-hidden">
        <div className={`h-3.5 ${alerta ? 'bg-ds-card-accent-attention' : 'bg-ds-teal-600'}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
      <span className="text-right tabular-nums text-sm font-semibold text-ds-card-title">{valor}</span>
    </div>
  );
}

/** VazioPositivoLinha — "vazio positivo": 1 linha, sem ilustração (handoff §9). */
export function VazioPositivoLinha({ texto, valor, unidade }) {
  return (
    <div className="flex items-center gap-3 rounded-ds-card border border-ds-card-border bg-ds-card-bg px-4 py-3.5">
      <span className="h-2 w-2 rounded-full bg-ds-teal-600 shrink-0" />
      <span className="text-sm font-semibold text-ds-card-title">{texto}</span>
      {valor != null && (
        <span className="ml-auto text-base font-semibold tabular-nums text-ds-card-title">
          {valor}{unidade && <span className="ml-1 text-xs font-normal text-ds-card-description">{unidade}</span>}
        </span>
      )}
    </div>
  );
}

/**
 * TileSourceNotMapped — "sem fonte de dado" (handoff §4/§9): nunca vira zero,
 * nunca gera proporção visual, borda tracejada + rótulo "placeholder" sempre
 * visível (não é decoração, é rótulo semântico obrigatório).
 */
export function TileSourceNotMapped({ label }) {
  return (
    <div className="rounded-ds-card border border-dashed border-ds-card-border px-3 py-2.5 flex flex-col gap-0.5">
      <span className="text-xl font-semibold text-ds-card-description/60">—</span>
      <span className="text-[11px] text-ds-card-description">{label}</span>
      <span className="text-[10px] uppercase tracking-wide text-ds-card-accent-attention">placeholder</span>
    </div>
  );
}

/** PainelCard — moldura padrão de painel (título + conteúdo), com filete opcional por tom. */
export function PainelCard({ titulo, acao, tom, children, className = '' }) {
  const acento = tom ? `${CARD_ACENTO} ${CARD_ACENTO_TONS[tom] || CARD_ACENTO_TONS[CARD_TOM_GENERICO]}` : '';
  return (
    <Card className={`${acento} ${className}`}>
      {titulo && (
        <CardHeader className="flex flex-row items-baseline justify-between pb-2">
          <CardTitle className="text-base">{titulo}</CardTitle>
          {acao}
        </CardHeader>
      )}
      <CardContent className="flex flex-col gap-3 pt-0">{children}</CardContent>
    </Card>
  );
}

/**
 * FunilComercialVisual — DASHBOARD EXPERIENCE REFINEMENT (2026-08-24).
 * Funil comercial REAL (barras centralizadas, largura proporcional à maior
 * etapa — `montarFunilComercial`, `lib/dashboardGL003/funilComercial.js`).
 * Substitui o gráfico de barras horizontais "Pipeline Comercial" no mesmo
 * slot do Dashboard Operacional — mesma fonte de dado (`serieLeadsPipeline`),
 * só a forma visual muda (seção 7 da missão: "avaliar visualizações
 * executivas e limpas... barras horizontais compactas"; seção 9: "não
 * inventar proporções" — aqui a proporção é real, calculada a partir de
 * contagem real por estágio, nunca estimada).
 * `outros` (leads com status legado/sem_status — ver `funilComercial.js`)
 * some junto no funil como última barra, NUNCA descartado silenciosamente.
 * `perdidoCancelado` aparece como nota lateral (texto), não como etapa —
 * exatamente como o handoff pede.
 */
export function FunilComercialVisual({ etapas, perdidoCancelado }) {
  return (
    <div className="flex flex-col gap-1.5 px-2 py-1">
      {etapas.map((e) => (
        <div key={e.status} className="flex flex-col items-center gap-0.5">
          <div
            className={`h-8 flex items-center justify-center rounded-sm text-xs font-semibold tabular-nums ${e.status === 'outros' ? 'bg-ds-navy-300 text-ds-card-title' : 'bg-ds-teal-700 text-white'}`}
            style={{ width: `${Math.max(14, e.pct)}%`, minWidth: '84px' }}
            title={`${e.label}: ${e.quantidade}`}
          >
            {e.quantidade}
          </div>
          <span className="text-[11px] text-ds-card-description">{e.label}</span>
        </div>
      ))}
      {perdidoCancelado > 0 && (
        <p className="text-center text-[11px] text-ds-card-description pt-1 border-t border-ds-card-border mt-1">
          + {perdidoCancelado} perdido(s)/cancelado(s) no período (fora do fluxo linear)
        </p>
      )}
    </div>
  );
}

const TOM_BADGE_POR_SEVERIDADE = Object.freeze({
  critica: 'critical', alta: 'attention', media: 'neutral', baixa: 'neutral',
});

/**
 * FilaAcaoLista — DASHBOARD EXPERIENCE REFINEMENT (2026-08-24). Lista
 * compacta da Fila de Ação (`lib/dashboardGL003/filaAcao.js`, já ordenada
 * por severidade), cada linha navegando para a Central de Alertas filtrada
 * (`/alertas?tipo=<tipo>`). `Item` deve ser o `Link` do react-router (injeta
 * por prop para não acoplar este primitivo de apresentação ao router).
 */
export function FilaAcaoLista({ itens, Item }) {
  return (
    <ul className="flex flex-col divide-y divide-ds-card-border">
      {itens.map((f) => (
        <li key={f.tipo}>
          <Item to={f.rota} className="flex items-center gap-2.5 py-2 px-1 hover:bg-ds-card-header-border/30 rounded-sm transition-colors">
            <BadgeEstado tom={TOM_BADGE_POR_SEVERIDADE[f.severidade] || 'neutral'}>{f.severidadeLabel}</BadgeEstado>
            <span className="text-sm text-ds-card-title flex-1 min-w-0 truncate">{f.titulo}</span>
            <span className="text-sm font-semibold tabular-nums text-ds-card-title">{f.quantidade}</span>
          </Item>
        </li>
      ))}
    </ul>
  );
}

/** Badge textual simples de estado ("série insuficiente", "placeholder"). */
export function BadgeEstado({ children, tom = 'attention' }) {
  const cores = {
    attention: 'bg-ds-card-tint-attention text-ds-card-accent-attention',
    critical: 'bg-ds-card-tint-critical text-ds-card-accent-critical',
    neutral: 'bg-ds-card-header-border/60 text-ds-card-description',
  };
  return (
    <span className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-sm whitespace-nowrap ${cores[tom] || cores.neutral}`}>
      {children}
    </span>
  );
}
