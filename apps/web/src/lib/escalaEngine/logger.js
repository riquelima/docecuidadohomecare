/**
 * escalaEngine/logger.js
 *
 * Logger centralizado do EscalaEngine.
 * Substitui todos os console.log/warn/error soltos no módulo.
 *
 * Formato padrão:
 *   [EscalaValidator] [ESC001] <mensagem> | contexto: {...} | 2026-06-27T...
 *
 * Níveis:
 *   logErro  — falhas de validação que impedem a operação
 *   logAviso — situações anômalas que não impedem mas devem ser investigadas
 *   logInfo  — informações operacionais (cache, resolução, geração)
 *   logDebug — detalhes internos (somente em modo dev)
 *
 * ZERO imports — leaf node na árvore de dependências do escalaEngine.
 *
 * Sprint M2 — EscalaValidator
 */

const PREFIX = '[EscalaValidator]';

// ── Helpers internos ──────────────────────────────────────────────────────────

function _ts() {
  return new Date().toISOString();
}

function _formatContexto(ctx) {
  if (!ctx || Object.keys(ctx).length === 0) return '';
  try {
    return ' | contexto: ' + JSON.stringify(ctx);
  } catch {
    return ' | contexto: [não serializável]';
  }
}

function _formatCodigo(codigo) {
  return codigo ? ` [${codigo}]` : '';
}

// ── API pública ───────────────────────────────────────────────────────────────

/**
 * Registra um erro de validação.
 *
 * @param {string} codigo   - Código ESCxxx ou AW xxx
 * @param {string} mensagem - Mensagem descritiva
 * @param {object} [ctx={}] - Contexto: { paciente, regra, turno, campo, etc. }
 */
export function logErro(codigo, mensagem, ctx = {}) {
  // eslint-disable-next-line no-console
  console.error(`${PREFIX}${_formatCodigo(codigo)} ${mensagem}${_formatContexto(ctx)} | ${_ts()}`);
}

/**
 * Registra um aviso (anomalia não-bloqueante).
 *
 * @param {string} codigo
 * @param {string} mensagem
 * @param {object} [ctx={}]
 */
export function logAviso(codigo, mensagem, ctx = {}) {
  // eslint-disable-next-line no-console
  console.warn(`${PREFIX}${_formatCodigo(codigo)} ${mensagem}${_formatContexto(ctx)} | ${_ts()}`);
}

/**
 * Registra informação operacional (resolução de cache, geração de grade, etc.).
 *
 * @param {string} mensagem
 * @param {object} [ctx={}]
 */
export function logInfo(mensagem, ctx = {}) {
  // eslint-disable-next-line no-console
  console.info(`${PREFIX} ${mensagem}${_formatContexto(ctx)} | ${_ts()}`);
}

/**
 * Registra detalhe de depuração (exibe apenas em desenvolvimento).
 *
 * @param {string} mensagem
 * @param {object} [ctx={}]
 */
export function logDebug(mensagem, ctx = {}) {
  if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') return;
  // eslint-disable-next-line no-console
  console.debug(`${PREFIX} [DEBUG] ${mensagem}${_formatContexto(ctx)} | ${_ts()}`);
}

/**
 * Registra resultado de uma validação (conveniente para logar saídas do Validator).
 *
 * @param {string}   operacao - Descrição da operação validada
 * @param {object}   resultado - { valido, erros, avisos }
 * @param {object}   [ctx={}]
 */
export function logValidacao(operacao, resultado, ctx = {}) {
  const { valido, erros = [], avisos = [] } = resultado;

  if (!valido) {
    erros.forEach(e => {
      const codigo  = typeof e === 'object' ? e.codigo  : 'SEM_COD';
      const titulo  = typeof e === 'object' ? e.titulo  : String(e);
      logErro(codigo, `${operacao} — ${titulo}`, ctx);
    });
  }

  avisos.forEach(a => {
    const codigo = typeof a === 'object' ? a.codigo : 'SEM_COD';
    const titulo = typeof a === 'object' ? a.titulo : String(a);
    logAviso(codigo, `${operacao} — ${titulo}`, ctx);
  });

  if (valido && avisos.length === 0) {
    logDebug(`${operacao} — válido`, ctx);
  }
}
