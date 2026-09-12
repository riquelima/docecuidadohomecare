/**
 * coverageEngine/logger.js
 *
 * Logger centralizado do CoverageEngine.
 * ZERO imports externos — leaf node.
 *
 * Formato: [CoverageEngine] OPERAÇÃO | paciente=X | profissional=Y | score=Z | resultado=W | tempo=Nms
 *
 * Sprint F2 — Coverage Engine
 */

const PREFIX = '[CoverageEngine]';
const IS_DEV = typeof process !== 'undefined'
  ? process.env?.NODE_ENV !== 'production'
  : import.meta?.env?.MODE !== 'production';

/**
 * Formata uma linha de log estruturada.
 */
function _formatar(nivel, operacao, ctx = {}) {
  const partes = [`${PREFIX} ${operacao}`];
  if (ctx.paciente)     partes.push(`paciente=${ctx.paciente}`);
  if (ctx.profissional) partes.push(`profissional=${ctx.profissional}`);
  if (ctx.data)         partes.push(`data=${ctx.data}`);
  if (ctx.turno)        partes.push(`turno=${ctx.turno}`);
  if (ctx.score != null) partes.push(`score=${ctx.score}`);
  if (ctx.resultado)    partes.push(`resultado=${ctx.resultado}`);
  if (ctx.tempo != null) partes.push(`tempo=${ctx.tempo}ms`);
  if (ctx.detalhe)      partes.push(`detalhe=${ctx.detalhe}`);
  return partes.join(' | ');
}

/**
 * Log de operação bem-sucedida.
 * @param {string} operacao
 * @param {object} ctx — { paciente, profissional, data, turno, score, resultado, tempo, detalhe }
 */
export function logOperacao(operacao, ctx = {}) {
  if (!IS_DEV) return;
  console.log(_formatar('INFO', operacao, ctx));
}

/**
 * Log de aviso (operação permitida com ressalvas).
 * @param {string} operacao
 * @param {object} ctx
 */
export function logAviso(operacao, ctx = {}) {
  console.warn(_formatar('WARN', operacao, ctx));
}

/**
 * Log de erro (operação bloqueada ou falha interna).
 * @param {string} operacao
 * @param {Error|object} err
 */
export function logErro(operacao, err) {
  const detalhe = err?.message || err?.detalhe || String(err);
  console.error(_formatar('ERROR', operacao, { detalhe, resultado: 'ERRO' }));
}

/**
 * Log de debug — somente em desenvolvimento.
 * @param {string} operacao
 * @param {object} ctx
 */
export function logDebug(operacao, ctx = {}) {
  if (!IS_DEV) return;
  console.debug(_formatar('DEBUG', operacao, ctx));
}

/**
 * Cria um timer e retorna função que loga o tempo decorrido.
 * Uso: const fim = iniciarTimer('buscarDisponiveis'); ... fim(ctx);
 * @param {string} operacao
 * @returns {(ctx?: object) => number} — função que encerra o timer e retorna ms
 */
export function iniciarTimer(operacao) {
  const inicio = Date.now();
  return (ctx = {}) => {
    const tempo = Date.now() - inicio;
    logOperacao(operacao, { ...ctx, tempo });
    return tempo;
  };
}
