/**
 * financialEngine/errorCodes.js
 * Leaf node — zero imports.
 * Códigos de erro e helpers de resultado do FinancialEngine.
 */

// ─── Códigos de erro ──────────────────────────────────────────────────────────

export const CODIGOS_FE = Object.freeze({
  // Erros de entrada
  FE001: 'FE001', // Parâmetro obrigatório ausente
  FE002: 'FE002', // Valor inválido (NaN, negativo onde não esperado)
  FE003: 'FE003', // Tipo de cobrança desconhecido
  FE004: 'FE004', // Competência/mês inválido
  FE005: 'FE005', // Paciente sem configuração de cobrança
  FE006: 'FE006', // Cuidadora sem configuração de custo (nem vínculo, nem cadastro-base)
  FE007: 'FE007', // Vínculo profissional×paciente duplicado (múltiplos elegíveis simultâneos) — TASK-PAG-002
  FE008: 'FE008', // GL-003 FIN-R0-002: tipo de cobrança reconhecido, mas configuração de valor incompleta (resultado R$0 não confiável)

  // Erros de cálculo
  FE010: 'FE010', // Divisão por zero evitada
  FE011: 'FE011', // Receita insuficiente para margem
  FE012: 'FE012', // Saldo negativo detectado (normalizado para 0)

  // Erros de projeção
  FE020: 'FE020', // Parâmetros de simulação inválidos
  FE021: 'FE021', // Período de projeção fora do limite

  // Erros de domínio
  FE030: 'FE030', // Evento de domínio falhou ao publicar (não bloqueia operação)
  FE031: 'FE031', // Explicação não disponível para operação

  // Warnings
  FEW001: 'FEW001', // Cálculo interno falhou — retornando resultado padrão (fail-open)
  FEW002: 'FEW002', // Alíquota de imposto hardcoded (config não encontrada)
  FEW003: 'FEW003', // Snapshot de custo ausente — usando valor live da cuidadora
});

// ─── Estrutura padrão de resultado ───────────────────────────────────────────

/**
 * Resultado de sucesso de cálculo financeiro.
 * @param {string} operacao — nome da operação (ex: 'calcularReceita')
 * @param {*} valor — valor principal do resultado
 * @param {Record<string, *>} detalhes — campos auxiliares
 * @param {FinancialObservacao[]} observacoes
 */
export const resultadoSucesso = (operacao, valor, detalhes = {}, observacoes = []) =>
  Object.freeze({
    sucesso: true,
    operacao,
    valor,
    detalhes: Object.freeze({ ...detalhes }),
    observacoes: Object.freeze([...observacoes]),
    erro: null,
  });

/**
 * Resultado de erro financeiro.
 * Nunca lança exceção — encapsula o problema como dado.
 * @param {string} operacao
 * @param {string} codigoErro — um dos CODIGOS_FE
 * @param {string} mensagem
 * @param {FinancialObservacao[]} observacoes
 */
export const resultadoErro = (operacao, codigoErro, mensagem, observacoes = []) =>
  Object.freeze({
    sucesso: false,
    operacao,
    valor: null,
    detalhes: Object.freeze({}),
    observacoes: Object.freeze([...observacoes]),
    erro: Object.freeze({ codigo: codigoErro, mensagem }),
  });

/**
 * Cria uma observação/warning para anexar a um resultado.
 * @param {string} codigoChave — um dos CODIGOS_FE
 * @param {string} mensagemCustom
 */
export const criarObservacao = (codigoChave, mensagemCustom = '') =>
  Object.freeze({ codigo: codigoChave, mensagem: mensagemCustom || codigoChave });

// ─── Helpers de tipo ─────────────────────────────────────────────────────────

/** Garante número seguro — null/undefined/NaN → 0 */
export const toNum = (v) => {
  const n = parseFloat(v);
  return isFinite(n) ? n : 0;
};

/** Divisão segura — retorna 0 se denominador for 0 */
export const safeDivide = (numerador, denominador) =>
  denominador === 0 ? 0 : numerador / denominador;

/** Percentual seguro — evita divisão por zero */
export const calcPercentual = (parcela, total) =>
  total > 0 ? (parcela / total) * 100 : 0;

/** Normaliza saldo — nunca negativo */
export const normalizarSaldo = (valor) => Math.max(0, toNum(valor));
