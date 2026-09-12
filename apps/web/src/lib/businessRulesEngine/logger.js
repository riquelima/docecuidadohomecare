/**
 * businessRulesEngine/logger.js
 *
 * Logger centralizado do Business Rules Engine.
 * ZERO imports — leaf node da árvore de dependências.
 *
 * Formato padrão:
 *   [BusinessRule] | <Regra> | motor=<motor> | resultado=PERMITIDO|BLOQUEADO | tempo=<ms>ms | motivo=<texto> | <timestamp>
 *
 * Nenhum console.* deve existir fora deste arquivo no módulo businessRulesEngine.
 *
 * Sprint M5 — Business Rules Engine
 */

const PREFIX = '[BusinessRule]';
const _ts = () => new Date().toISOString();

// ── Avaliação de regra ────────────────────────────────────────────────────────

/**
 * Loga o resultado de uma avaliação de regra.
 *
 * @param {{ regra: string, motor: string, resultado: boolean, motivo?: string, tempo?: number }} params
 */
export function logAvaliacao({ regra, motor, resultado, motivo, tempo }) {
  const res = resultado ? 'PERMITIDO' : 'BLOQUEADO';
  const tempoStr = tempo != null ? ` | tempo=${tempo}ms` : '';
  const motivoStr = motivo ? ` | motivo=${motivo}` : '';
  console.info(
    `${PREFIX} | ${regra} | motor=${motor ?? '?'}${tempoStr} | resultado=${res}${motivoStr} | ${_ts()}`
  );
}

// ── Explicação (explainability) ───────────────────────────────────────────────

/**
 * Loga a cadeia de raciocínio para explicar uma decisão do BRE.
 *
 * @param {string}   regra    — código da regra (ex: 'BR-011')
 * @param {string}   contexto — descrição do contexto (ex: 'Paciente hospitalizado')
 * @param {string}   decisao  — resultado ('PERMITIDO' | 'BLOQUEADO')
 * @param {string}   motivo   — explicação em linguagem natural
 */
export function logExplicacao(regra, contexto, decisao, motivo) {
  console.info(
    `${PREFIX} | EXPLAIN | ${regra} | contexto=${contexto} | decisao=${decisao} | motivo=${motivo} | ${_ts()}`
  );
}

// ── Simulação ─────────────────────────────────────────────────────────────────

/**
 * Loga uma simulação hipotética de regra.
 *
 * @param {string} regra
 * @param {string} cenario — descrição do cenário simulado
 * @param {boolean} resultado
 */
export function logSimulacao(regra, cenario, resultado) {
  const res = resultado ? 'PERMITIDO' : 'BLOQUEADO';
  console.info(
    `${PREFIX} | SIMULATE | ${regra} | cenario=${cenario} | resultado=${res} | ${_ts()}`
  );
}

// ── Cache ─────────────────────────────────────────────────────────────────────

/**
 * Loga um evento de cache do resolver.
 *
 * @param {'HIT'|'MISS'|'RELOAD'|'INVALIDATE'} tipo
 * @param {string} [detalhe]
 */
export function logCache(tipo, detalhe) {
  console.info(
    `${PREFIX} | CACHE_${tipo}${detalhe ? ` | ${detalhe}` : ''} | ${_ts()}`
  );
}

// ── Erros ─────────────────────────────────────────────────────────────────────

/**
 * Loga um erro interno do BRE.
 *
 * @param {string} operacao — operação que falhou
 * @param {Error}  err      — erro capturado
 * @param {object} [ctx]    — contexto adicional
 */
export function logErro(operacao, err, ctx = {}) {
  console.error(
    `${PREFIX} | ERRO | operacao=${operacao} | erro=${err?.message} | ctx=${JSON.stringify(ctx)} | ${_ts()}`
  );
}

// ── Avisos ────────────────────────────────────────────────────────────────────

/**
 * Loga um aviso não bloqueante.
 *
 * @param {string} mensagem
 * @param {object} [ctx]
 */
export function logAviso(mensagem, ctx = {}) {
  console.warn(
    `${PREFIX} | AVISO | ${mensagem} | ${JSON.stringify(ctx)} | ${_ts()}`
  );
}

/**
 * Log informativo genérico do BRE.
 *
 * @param {string} mensagem
 * @param {object} [ctx]
 */
export function logInfo(mensagem, ctx = {}) {
  console.info(
    `${PREFIX} | ${mensagem} | ${JSON.stringify(ctx)} | ${_ts()}`
  );
}
