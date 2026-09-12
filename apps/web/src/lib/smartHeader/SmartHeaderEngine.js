/**
 * SmartHeaderEngine.js
 *
 * ÚNICA fonte de verdade do Smart Header Center (Fase 1 / MVP). Módulo
 * PURO — zero IO, zero PocketBase, zero React — mesmo contrato de pureza
 * de `dashboardEngine`/`coverageEngine`/`financialEngine`. Recebe os dados
 * brutos já buscados (pelo `smartHeaderService`, Fase 2) e as preferências
 * já resolvidas (pelo `configurationEngine`, Fase 2) e devolve a lista
 * final de widgets, priorizada e filtrada.
 *
 * O Header consome exclusivamente este motor (nunca os widgets/*.js ou o
 * PriorityEngine diretamente) — ver arquitetura em
 * PROPOSTA_SMART_HEADER_CENTER.md.
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 * — mesmo padrão de todo o projeto (dashboardEngine, etc.).
 */

import { canReadModule } from '@/lib/permissions';
import { WIDGET_REGISTRY, DEFAULT_WIDGET_TOGGLES, CUSTOM_MESSAGES_TOGGLE_ID } from './WidgetRegistry';
import { aplicarRegrasDePrioridade } from './PriorityEngine';
import { resolverVelocidadeMs } from './RotationEngine';

import { resolverAlertWidget } from './widgets/AlertWidget';
import { resolverCoberturaWidget } from './widgets/CoberturaWidget';
import { resolverEscalaWidget } from './widgets/EscalaWidget';
import { resolverRecebimentosHojeWidget } from './widgets/RecebimentosHojeWidget';
import { resolverPagamentosHojeWidget } from './widgets/PagamentosHojeWidget';
import { resolverAReceberWidget } from './widgets/AReceberWidget';
import { resolverAPagarWidget } from './widgets/APagarWidget';
import { resolverQuoteWidget } from './widgets/QuoteWidget';
import { resolverMensagensPersonalizadas } from './widgets/CustomMessageWidget';
import { resolverAniversarioWidget } from './widgets/AniversarioWidget';

// ─── Mapa id → resolvedor puro ────────────────────────────────────────────
// RB-008: cada resolvedor roda isolado (try/catch individual em
// _resolverWidget) — falha em um widget nunca derruba os demais.
const RESOLVEDORES = Object.freeze({
  alertas:      (dados) => resolverAlertWidget(dados.alertasCriticos),
  // Coberturas e Escalas leem o MESMO objeto `coverageMetrics` — nunca dois
  // números buscados separadamente. Isso é o que garante, estruturalmente,
  // a atualização simultânea exigida pela Decisão Arquitetural (ver
  // widgets/CoberturaWidget.js e widgets/EscalaWidget.js).
  coberturas:   (dados) => resolverCoberturaWidget(dados.coverageMetrics),
  escalas:      (dados) => resolverEscalaWidget(dados.coverageMetrics),
  recebimentos: (dados) => resolverRecebimentosHojeWidget(dados.recebimentosHoje),
  pagamentos:   (dados) => resolverPagamentosHojeWidget(dados.pagamentosHoje),
  // SMART HEADER — CORREÇÃO DE ATUALIZAÇÃO FINANCEIRA (2026-08-29): widgets
  // NOVOS ("A Receber"/"A Pagar", saldo PENDENTE — ver cabeçalho dos
  // resolvedores para a distinção explícita frente a `recebimentos`/
  // `pagamentos`, que são REALIZADO "hoje").
  aReceber:     (dados) => resolverAReceberWidget(dados.aReceber),
  aPagar:       (dados) => resolverAPagarWidget(dados.aPagar),
  frases:       (dados) => resolverQuoteWidget(dados.frasesInstitucionais, dados.fraseIndice),
  // Feature "Aniversários" (2026-07-24, aprovada pelo usuário): pacientes +
  // profissionais que fazem aniversário hoje, widget único combinado.
  aniversarios: (dados) => resolverAniversarioWidget(dados.aniversariantesHoje),
});

function erro(codigo, mensagem) {
  return { ok: false, erro: { codigo, mensagem } };
}

function sucesso(dados) {
  return { ok: true, dados };
}

/**
 * Resolve um único widget com isolamento de falha (RB-008).
 * @returns {object|null}
 */
function _resolverWidget(definicao, dadosBrutos) {
  try {
    const resolvedor = RESOLVEDORES[definicao.id];
    if (!resolvedor) return null;
    const resultado = resolvedor(dadosBrutos);
    if (!resultado) return null; // RB-005 — sem conteúdo
    return { ...definicao, ...resultado };
  } catch (e) {
    // RB-008: um widget quebrado nunca derruba os demais — apenas
    // desaparece da rotação, como se não tivesse conteúdo.
    if (typeof console !== 'undefined') {
      console.warn(`[SmartHeaderEngine] Falha ao resolver widget "${definicao.id}":`, e?.message ?? e);
    }
    return null;
  }
}

/**
 * Monta o Smart Header Center completo: filtra por preferências do usuário
 * e por permissão (RB-007), resolve cada widget com dado real, aplica as
 * regras de priorização/supressão (PriorityEngine) e devolve o pacote
 * pronto para a RotationEngine/UI consumirem.
 *
 * @param {object} params
 * @param {object} params.dadosBrutos — ver shape em cada widgets/*.js
 *   { alertasCriticos, coverageMetrics, recebimentosHoje, pagamentosHoje,
 *     aReceber, aPagar, frasesInstitucionais, fraseIndice, aniversariantesHoje }
 *   `aReceber`/`aPagar` (2026-08-29): saldo PENDENTE, sem recorte de data —
 *   ver widgets/AReceberWidget.js e widgets/APagarWidget.js para a
 *   distinção explícita frente a `recebimentosHoje`/`pagamentosHoje`
 *   (REALIZADO, "hoje").
 *   `alertasCriticos` é a saída de `AlertEngine.filtrarCriticos()` (array —
 *   Decisão Arquitetural Smart Header Fase 2), não uma contagem solta.
 *   `coverageMetrics` é a saída direta e ÚNICA de
 *   `coverageEngine.calcularMetricas()` — fonte exclusiva tanto de
 *   Coberturas Pendentes quanto de Escalas Incompletas (nunca
 *   `escalaEngine`, nunca `pendencias_operacionais`, nunca um segundo
 *   cálculo) — ver nota de fonte em cada widgets/Cobertura|Escala Widget.js.
 * @param {object} [params.preferencias] — { widgets:{[id]:bool}, mode, speed }
 *   (espelha o shape que entrará em PREFERENCE_DEFAULTS.smartHeader — Fase 2)
 * @param {string} [params.role] — role do usuário logado, para RB-007
 * @returns {{ok:true, dados:{widgets:Array, temAlertaCritico:boolean, mode:string, speedMs:number}}
 *          | {ok:false, erro:{codigo:string, mensagem:string}}}
 */
export function montarSmartHeader({ dadosBrutos, preferencias = {}, role } = {}) {
  if (!dadosBrutos || typeof dadosBrutos !== 'object') {
    return erro('SH001', 'dadosBrutos ausente ou inválido.');
  }

  // ── Fase 5, Etapa 2 — ON/OFF global ────────────────────────────────────
  // Desligado: o motor nem chega a filtrar/resolver widgets (Etapa 9 —
  // "não recalcular widgets desnecessariamente" quando o Smart Header está
  // desligado). `enabled:false` no retorno é o que `SmartHeader.jsx` (e
  // `useSmartHeaderData`, antes mesmo de chamar este motor) usam para não
  // renderizar nada e não observar Providers — ver os respectivos arquivos.
  const habilitadoGlobalmente = preferencias?.enabled !== false;
  if (!habilitadoGlobalmente) {
    return sucesso({
      widgets: [],
      temAlertaCritico: false,
      mode: preferencias?.mode ?? 'rotacao',
      speedMs: resolverVelocidadeMs(preferencias?.speed),
      animation: preferencias?.animation ?? 'fade',
      enabled: false,
      fixedMessages: [], // Fase 5.2, Etapa 3
    });
  }

  const togglesUsuario = preferencias?.widgets ?? {};
  // ── Fase 5, Etapa 4 — "ocultar widgets vazios" ─────────────────────────
  // Default `true` preserva o comportamento anterior à Fase 5 (RB-005
  // incondicional) para quem nunca configurou nada — mesma convenção que a
  // UI antiga já assumia (`ocultarWidgetsVazios !== false`).
  const ocultarVazios = preferencias?.hideEmpty !== false;

  const resolvidos = WIDGET_REGISTRY
    .filter((def) => {
      // RB (preferência do usuário): widget desmarcado nunca entra na lista
      // — nunca chega a chamar seu resolvedor (zero processamento extra
      // para um widget desabilitado, Etapa 3/9).
      const habilitado = togglesUsuario[def.id] ?? DEFAULT_WIDGET_TOGGLES[def.id] ?? true;
      if (!habilitado) return false;

      // RB-007: todo widget deve respeitar permissões do usuário.
      if (def.requiredModule && !canReadModule(role, def.requiredModule)) return false;

      return true;
    })
    .map((def) => {
      const resolvido = _resolverWidget(def, dadosBrutos);
      if (resolvido) return resolvido;
      // Sem conteúdo: RB-005 (ocultar) continua sendo o default. Só quando
      // o usuário pediu explicitamente para NÃO ocultar vazios é que este
      // motor sintetiza o placeholder com a mensagem padrão do widget —
      // única fonte da mensagem é `WidgetRegistry.emptyMessage`, nenhuma
      // lógica duplicada em outro arquivo (exigência explícita da Etapa 4).
      if (ocultarVazios) return null;
      return { ...def, texto: def.emptyMessage ?? '', isEmpty: true };
    })
    .filter(Boolean);

  // ── Fase 5.2, Etapa 3 — mensagens personalizadas ───────────────────────
  // "Participar da rotação" entra no MESMO pool priorizado dos widgets
  // normais (prioridade institucional, mesma supressão sob alerta crítico
  // de QuoteWidget — ver CustomMessageWidget.js). "Fixar como destaque"
  // nunca entra nesse pool — é resolvida à parte, abaixo.
  //
  // HOTFIX FINAL DE CONSOLIDAÇÃO — HOTFIX 1 (2026-07-20): controlado por
  // `CUSTOM_MESSAGES_TOGGLE_ID` ('mensagensPersonalizadas'), um toggle
  // PRÓPRIO e INDEPENDENTE do widget `frases` ("Frase institucional") — o
  // hotfix anterior (mesmo dia) tinha fundido os dois no mesmo toggle
  // `frases`; pedido explícito do usuário para desfazer essa fusão ("Não
  // fundir os dois conceitos"). Mesma prioridade de leitura
  // (`togglesUsuario[id] ?? DEFAULT_WIDGET_TOGGLES[id] ?? true`, default
  // ligado) do `.filter` do WIDGET_REGISTRY acima, só que `id` aqui não
  // está no WIDGET_REGISTRY (por isso `DEFAULT_WIDGET_TOGGLES[id]` dá
  // `undefined` — o `?? true` final cobre o default). Desmarcado: nenhuma
  // mensagem (rotativa ou fixa) entra no Smart Header — mas
  // `preferencias.customMessages` (persistência) nunca é tocado aqui,
  // nenhuma mensagem é apagada, só deixam de ser exibidas. Marcado: todas
  // voltam a participar imediatamente, cada uma respeitando seu próprio
  // modo (`modo: 'rotacao'|'fixo'`, já resolvido por
  // `resolverMensagensPersonalizadas`, inalterado) — a frase institucional
  // (`frases`) continua sendo controlada SÓ pelo próprio toggle dela,
  // acima, sem nenhuma relação com este.
  const habilitadoMensagensPersonalizadas =
    togglesUsuario[CUSTOM_MESSAGES_TOGGLE_ID] ?? DEFAULT_WIDGET_TOGGLES[CUSTOM_MESSAGES_TOGGLE_ID] ?? true;
  const { rotativas: mensagensRotativas, fixas: mensagensFixas } = habilitadoMensagensPersonalizadas
    ? resolverMensagensPersonalizadas(preferencias?.customMessages)
    : { rotativas: [], fixas: [] };

  const { widgets, temAlertaCritico } = aplicarRegrasDePrioridade([...resolvidos, ...mensagensRotativas]);

  return sucesso({
    widgets,
    temAlertaCritico,
    mode: preferencias?.mode ?? 'rotacao',
    speedMs: resolverVelocidadeMs(preferencias?.speed),
    // Fase 5, Etapa 6 — animação escolhida (id concreto ou 'auto'; quem
    // resolve 'auto' para um id concreto é a camada visual, via
    // `AnimationRegistry.resolverAnimacao()`, pois depende do índice de
    // rotação em tempo real, que este motor puro não possui).
    animation: preferencias?.animation ?? 'fade',
    enabled: true,
    // Fase 5.2, Etapa 3 — nunca aparecem durante um alerta crítico, mesma
    // regra de supressão institucional acima (o alerta ganha o espaço
    // inteiro do Smart Header quando importa).
    fixedMessages: temAlertaCritico ? [] : mensagensFixas,
  });
}

export { WIDGET_REGISTRY, DEFAULT_WIDGET_TOGGLES } from './WidgetRegistry';
