/**
 * RotationEngine.js
 *
 * Máquina de estados PURA da rotação do Smart Header Center.
 * Zero IO, zero `setInterval`/`setTimeout` — este módulo NUNCA agenda nada
 * sozinho. Quem possui o timer real é a camada visual (hook/efeito dentro
 * de SmartHeader.jsx, Fase 3), que chama `tick()` a cada intervalo e aplica
 * o novo estado retornado. Mesmo contrato de pureza dos demais motores do
 * projeto (dashboardEngine, coverageEngine): recebe estado + evento, devolve
 * novo estado, nunca executa efeito colateral.
 *
 * Regras de negócio aplicadas aqui:
 *   RB-001 — Alertas críticos interrompem imediatamente a rotação.
 *   RB-006 — Caso apenas um widget esteja ativo, não executar rotação.
 */

export const VELOCIDADES_MS = Object.freeze({
  lenta:  12000,
  normal: 8000,
  rapida: 5000,
});

/** Resolve a velocidade em ms a partir da preferência do usuário.
 *  Aceita tanto o enum (lenta|normal|rapida) quanto um valor numérico
 *  explícito em segundos (suporte ao seletor "Tempo de exibição: 5s/8s/10s"
 *  da tela de configuração). */
export function resolverVelocidadeMs(speed) {
  if (typeof speed === 'number' && speed > 0) {
    // aceita tanto ms (>= 1000) quanto segundos (< 1000)
    return speed >= 1000 ? speed : speed * 1000;
  }
  return VELOCIDADES_MS[speed] ?? VELOCIDADES_MS.normal;
}

/**
 * Cria o estado inicial da rotação para uma lista de widgets já priorizada
 * (ver PriorityEngine.aplicarRegrasDePrioridade).
 *
 * @param {Array} widgets       — lista final, ordenada, já sem itens sem conteúdo
 * @param {{mode?:string, speed?:string|number}} opcoes
 * @returns {object} estado da RotationEngine
 */
export function criarEstadoInicial(widgets = [], { mode = 'rotacao', speed = 'normal' } = {}) {
  const temAlertaCritico = widgets.some(w => w.priorityGroup === 1);
  return {
    widgets,
    mode,                              // 'rotacao' | 'ticker' | 'compacto'
    speedMs: resolverVelocidadeMs(speed),
    index: 0,
    // RB-006: só roda se houver mais de 1 widget E o modo for rotação.
    rotating: mode === 'rotacao' && widgets.length > 1,
    // RB-001: nasce interrompido se já existe alerta crítico na primeira montagem.
    interrupted: temAlertaCritico,
  };
}

/**
 * Avança para o próximo widget. Não faz nada se a rotação estiver
 * interrompida (RB-001) ou desabilitada (RB-006/modo != rotação).
 * @param {object} estado — estado atual (ver criarEstadoInicial)
 * @returns {object} novo estado
 */
export function tick(estado) {
  if (!estado || !estado.rotating || estado.interrupted) return estado;
  if (estado.widgets.length <= 1) return estado;
  const proximo = (estado.index + 1) % estado.widgets.length;
  return { ...estado, index: proximo };
}

/**
 * RB-001 — interrompe a rotação imediatamente e fixa a exibição no widget
 * de alerta crítico informado (ou no primeiro widget de priorityGroup 1
 * presente na lista, se nenhum índice for passado).
 */
export function interromperPorAlerta(estado, alertaWidgetId) {
  if (!estado) return estado;
  const idx = alertaWidgetId
    ? estado.widgets.findIndex(w => w.id === alertaWidgetId)
    : estado.widgets.findIndex(w => w.priorityGroup === 1);
  return {
    ...estado,
    interrupted: true,
    index: idx >= 0 ? idx : estado.index,
  };
}

/**
 * "Após resolução, retornar para rotação normal" — libera a interrupção.
 * Deve ser chamado quando o SmartHeaderEngine recalcular e não houver mais
 * nenhum widget de priorityGroup 1 na lista.
 */
export function retomarRotacao(estado) {
  if (!estado) return estado;
  return { ...estado, interrupted: false };
}

/**
 * Substitui a lista de widgets (ex.: nova leitura de dados via evento de
 * domínio) preservando o modo/velocidade, e recalcula rotating/interrupted
 * a partir do zero — nunca mantém um índice fora dos limites da nova lista.
 */
export function atualizarWidgets(estado, novosWidgets = []) {
  const base = criarEstadoInicial(novosWidgets, { mode: estado?.mode, speed: estado?.speedMs ?? 'normal' });
  return base;
}
