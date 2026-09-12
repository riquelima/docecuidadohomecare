/**
 * financialEngine/logger.js
 * Leaf node — zero imports.
 * Logger centralizado do FinancialEngine.
 *
 * Formato padrão:
 * [FinancialEngine] | <Operação> | <Resultado> | tempo=<Xms> | competência=<MM/YYYY> | <ctx>
 */

const PREFIX = '[FinancialEngine]';

// ─── Helpers privados ─────────────────────────────────────────────────────────

const ts = () => new Date().toISOString();
const fmt = (v) => (v != null ? String(v) : '—');

// ─── API pública ──────────────────────────────────────────────────────────────

/**
 * Log de cálculo financeiro executado.
 * @param {{ operacao, resultado, valor, tempo, competencia, pacienteId, contratoId, observacoes }} param
 */
export const logCalculo = ({ operacao, resultado, valor, tempo = 0, competencia, pacienteId, contratoId, observacoes = [] }) => {
  const obs = observacoes.length > 0 ? ` | obs=[${observacoes.map(o => o.codigo).join(',')}]` : '';
  const ctx = [
    competencia && `competencia=${competencia}`,
    pacienteId  && `paciente=${pacienteId}`,
    contratoId  && `contrato=${contratoId}`,
  ].filter(Boolean).join(' | ');

  console.log(
    `${PREFIX} | ${fmt(operacao)} | resultado=${fmt(resultado)} | valor=${fmt(valor)} | tempo=${tempo}ms${ctx ? ` | ${ctx}` : ''}${obs} | ${ts()}`
  );
};

/**
 * Log de projeção / simulação (não grava no banco).
 */
export const logSimulacao = ({ cenario, resultado, tempo = 0, params = {} }) => {
  const ctx = Object.entries(params).map(([k, v]) => `${k}=${v}`).join(' | ');
  console.log(
    `${PREFIX} | SIMULACAO:${fmt(cenario)} | resultado=${fmt(resultado)} | tempo=${tempo}ms${ctx ? ` | ${ctx}` : ''} | ${ts()}`
  );
};

/**
 * Log de decisão explicável.
 */
export const logExplicacao = ({ operacao, cadeia, resultado }) => {
  console.log(
    `${PREFIX} | EXPLICACAO:${fmt(operacao)} | passos=${Array.isArray(cadeia) ? cadeia.length : 0} | resultado=${fmt(resultado)} | ${ts()}`
  );
};

/**
 * Log de evento de domínio publicado pelo FinancialEngine.
 */
export const logEvento = (tipo, payload = {}) => {
  const ctx = Object.keys(payload).join(',');
  console.log(`${PREFIX} | EVENTO:${fmt(tipo)} | campos=[${ctx}] | ${ts()}`);
};

/**
 * Log de erro interno (nunca bloqueia operação — fail-open).
 */
export const logErro = (operacao, err, ctx = {}) => {
  const extra = Object.entries(ctx).map(([k, v]) => `${k}=${v}`).join(' | ');
  console.error(
    `${PREFIX} | ERRO | op=${fmt(operacao)} | ${err?.message || String(err)}${extra ? ` | ${extra}` : ''} | ${ts()}`
  );
};

/**
 * Log de aviso (warning não fatal).
 */
export const logAviso = (mensagem, ctx = {}) => {
  const extra = Object.entries(ctx).map(([k, v]) => `${k}=${v}`).join(' | ');
  console.warn(
    `${PREFIX} | AVISO | ${mensagem}${extra ? ` | ${extra}` : ''} | ${ts()}`
  );
};

/**
 * Log informacional.
 */
export const logInfo = (mensagem, ctx = {}) => {
  const extra = Object.entries(ctx).map(([k, v]) => `${k}=${v}`).join(' | ');
  console.log(`${PREFIX} | INFO | ${mensagem}${extra ? ` | ${extra}` : ''} | ${ts()}`);
};
