/**
 * operationalStateEngine/logger.js
 *
 * Logger centralizado do Motor de Estado Operacional.
 * ZERO imports — leaf node da árvore de dependências.
 *
 * Formato de log:
 *   [OperationalState] | <Operação> | <Entidade> | estado=<codigo> | resultado=PERMITIDO/BLOQUEADO | motivo=<texto> | <timestamp>
 *
 * Nenhum console.* deve existir fora deste arquivo no operationalStateEngine.
 *
 * Sprint M3 — Motor de Estado Operacional
 */

const PREFIX = '[OperationalState]';
const _ts = () => new Date().toISOString();

// ── Log estruturado de operação ───────────────────────────────────────────────

/**
 * Loga o resultado de uma consulta ao OSE.
 * @param {{ operacao: string, entidade: string, estado: string|null, resultado: boolean, motivo: string|null }} params
 */
export function logOperacao({ operacao, entidade, estado, resultado, motivo }) {
  const resultadoStr = resultado ? 'PERMITIDO' : 'BLOQUEADO';
  const msg = `${PREFIX} | ${operacao} | entidade=${entidade ?? '?'} | estado=${estado ?? 'n/a'} | resultado=${resultadoStr} | motivo=${motivo ?? '-'} | ${_ts()}`;
  if (resultado) {
    console.info(msg);
  } else {
    console.warn(msg);
  }
}

// ── Logs genéricos ────────────────────────────────────────────────────────────

/**
 * Log de erro técnico (não é erro de negócio — é falha de I/O, DB, etc.)
 * @param {string} codigo — código OSE
 * @param {string} mensagem
 * @param {object} [ctx]
 */
export function logErro(codigo, mensagem, ctx = {}) {
  console.error(`${PREFIX}[${codigo}] ${mensagem} | contexto: ${JSON.stringify(ctx)} | ${_ts()}`);
}

/**
 * Log de aviso — anomalia não-bloqueante.
 * @param {string} codigo — código OSE/OAW
 * @param {string} mensagem
 * @param {object} [ctx]
 */
export function logAviso(codigo, mensagem, ctx = {}) {
  console.warn(`${PREFIX}[${codigo}] ${mensagem} | contexto: ${JSON.stringify(ctx)} | ${_ts()}`);
}

/**
 * Log de operação normal.
 * @param {string} mensagem
 * @param {object} [ctx]
 */
export function logInfo(mensagem, ctx = {}) {
  console.info(`${PREFIX} ${mensagem} | ${JSON.stringify(ctx)} | ${_ts()}`);
}

/**
 * Log de debug — omitido em produção (NODE_ENV check).
 * @param {string} mensagem
 * @param {object} [ctx]
 */
export function logDebug(mensagem, ctx = {}) {
  if (process.env.NODE_ENV === 'development') {
    console.debug(`${PREFIX}[debug] ${mensagem} | ${JSON.stringify(ctx)} | ${_ts()}`);
  }
}
