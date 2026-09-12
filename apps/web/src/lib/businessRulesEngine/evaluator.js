/**
 * businessRulesEngine/evaluator.js
 *
 * Motor de avaliação de regras de negócio.
 * Recebe um contexto, localiza a(s) regra(s) aplicável(is) e executa a avaliação.
 *
 * PRINCÍPIOS:
 *   - Nunca lança exceções para regras de negócio.
 *   - Sempre retorna { permitido, regra, motivo, prioridade, observacoes }.
 *   - Suporta avaliação de regra única ou múltipla (maior prioridade vence).
 *   - Fallback: usa registry local se banco indisponível.
 *
 * Sprint M5 — Business Rules Engine
 */

import { buscarRegra, listarRegrasPorCategoria } from './registry';
import { resultadoPermitido, resultadoBloqueado, criarObservacao } from './errorCodes';
import { logAvaliacao, logErro, logAviso } from './logger';

// ── Avaliação de regra única ──────────────────────────────────────────────────

/**
 * Avalia uma regra específica pelo código, dado um contexto.
 *
 * @param {string} codigoRegra — ex: 'BR-006'
 * @param {object} contexto    — dados necessários para a avaliação
 * @param {string} [motor]     — nome do motor chamador (para logging)
 * @returns {Readonly<BREResult>}
 */
export function avaliarRegra(codigoRegra, contexto, motor = '?') {
  const t0 = Date.now();

  try {
    const regra = buscarRegra(codigoRegra);

    if (!regra) {
      logAviso(`Regra '${codigoRegra}' não encontrada no registry local.`, { motor });
      return resultadoBloqueado(
        codigoRegra,
        `Regra '${codigoRegra}' não encontrada no catálogo do BRE.`,
        null,
        [criarObservacao('BRW001', 'Regra não encontrada — possível inconsistência no catálogo.')]
      );
    }

    if (!regra.ativo) {
      logAviso(`Regra '${codigoRegra}' está inativa.`, { motor });
      return resultadoPermitido(
        codigoRegra,
        `Regra '${codigoRegra}' está inativa — não aplicada.`,
        [criarObservacao('BRW001', 'Regra inativa no catálogo.')]
      );
    }

    const resultado = regra.avaliar(contexto);
    const tempo = Date.now() - t0;

    logAvaliacao({
      regra: codigoRegra,
      motor,
      resultado: resultado.permitido,
      motivo:    resultado.motivo,
      tempo,
    });

    if (resultado.permitido) {
      return { ...resultadoPermitido(codigoRegra, resultado.motivo), ...resultado };
    }
    return { ...resultadoBloqueado(codigoRegra, resultado.motivo, regra.prioridade), ...resultado };

  } catch (err) {
    logErro('avaliarRegra', err, { codigoRegra, motor });
    // Fail-open: erro interno não bloqueia operação
    return resultadoPermitido(
      codigoRegra,
      null,
      [criarObservacao('BRW001', `Erro interno ao avaliar ${codigoRegra}: ${err.message}`)]
    );
  }
}

// ── Avaliação por categoria ───────────────────────────────────────────────────

/**
 * Avalia todas as regras de uma categoria para o contexto dado.
 * A PRIMEIRA regra bloqueante (maior prioridade = menor número) encerra a avaliação.
 *
 * @param {string} categoria  — ex: 'escala.turno', 'plano.frequencia'
 * @param {object} contexto
 * @param {string} [motor]
 * @returns {Readonly<BREResult>}
 */
export function avaliarCategoria(categoria, contexto, motor = '?') {
  try {
    const regras = listarRegrasPorCategoria(categoria);

    if (regras.length === 0) {
      logAviso(`Nenhuma regra ativa para categoria '${categoria}'.`, { motor });
      return resultadoPermitido(null, `Sem regras para categoria '${categoria}'.`);
    }

    const observacoes = [];

    for (const regra of regras) {
      const resultado = avaliarRegra(regra.codigo, contexto, motor);
      if (!resultado.permitido) {
        return resultado; // primeira regra bloqueante encerra
      }
      if (resultado.observacoes?.length) {
        observacoes.push(...resultado.observacoes);
      }
    }

    // Todas as regras passaram
    return resultadoPermitido(
      regras.map(r => r.codigo).join('+'),
      null,
      observacoes
    );

  } catch (err) {
    logErro('avaliarCategoria', err, { categoria, motor });
    return resultadoPermitido(null, null, [criarObservacao('BRW001', err.message)]);
  }
}

// ── Avaliação de lista de regras ──────────────────────────────────────────────

/**
 * Avalia uma lista explícita de regras na ordem fornecida.
 * Útil quando o motor sabe exatamente quais regras aplicar.
 *
 * @param {string[]} codigos  — lista de BR-NNN na ordem de avaliação
 * @param {object}   contexto
 * @param {string}   [motor]
 * @returns {Readonly<BREResult>}
 */
export function avaliarLista(codigos, contexto, motor = '?') {
  const observacoes = [];

  for (const codigo of codigos) {
    const resultado = avaliarRegra(codigo, contexto, motor);
    if (!resultado.permitido) return resultado;
    if (resultado.observacoes?.length) observacoes.push(...resultado.observacoes);
  }

  return resultadoPermitido(
    codigos.join('+'),
    null,
    observacoes
  );
}

// ── Simulação ─────────────────────────────────────────────────────────────────

/**
 * Simula a avaliação de uma regra sem afetar estado ou logar como operação real.
 * Útil para "what-if" e pré-validações na UI.
 *
 * @param {string} codigoRegra
 * @param {object} contexto
 * @returns {Readonly<BREResult>}
 */
export function simularRegra(codigoRegra, contexto) {
  try {
    const regra = buscarRegra(codigoRegra);
    if (!regra || !regra.ativo) {
      return resultadoPermitido(codigoRegra, 'Regra inativa ou não encontrada — simulação não aplicável.');
    }
    const resultado = regra.avaliar(contexto);
    // Logging mínimo para simulação — não polui o log operacional
    return resultado.permitido
      ? { ...resultadoPermitido(codigoRegra, resultado.motivo), ...resultado }
      : { ...resultadoBloqueado(codigoRegra, resultado.motivo, regra.prioridade), ...resultado };
  } catch (err) {
    return resultadoPermitido(codigoRegra, null, [criarObservacao('BRW001', err.message)]);
  }
}

// ── Explicação (Explainability) ───────────────────────────────────────────────

/**
 * Explica a decisão de uma regra em linguagem natural.
 * Retorna a cadeia de raciocínio: contexto → regra → decisão → motivo.
 *
 * @param {string} codigoRegra
 * @param {object} contexto
 * @returns {{
 *   regra:    string,
 *   nome:     string,
 *   descricao: string,
 *   categoria: string,
 *   decisao:  'PERMITIDO' | 'BLOQUEADO' | 'INATIVO' | 'NAO_ENCONTRADO',
 *   motivo:   string,
 *   contexto: object,
 * }}
 */
export function explicarRegra(codigoRegra, contexto) {
  const regra = buscarRegra(codigoRegra);

  if (!regra) {
    return {
      regra:     codigoRegra,
      nome:      'Não encontrada',
      descricao: '',
      categoria: '',
      decisao:   'NAO_ENCONTRADO',
      motivo:    `Regra '${codigoRegra}' não existe no catálogo local do BRE.`,
      contexto,
    };
  }

  if (!regra.ativo) {
    return {
      regra:     codigoRegra,
      nome:      regra.nome,
      descricao: regra.descricao,
      categoria: regra.categoria,
      decisao:   'INATIVO',
      motivo:    'Esta regra está desativada no catálogo — não é aplicada.',
      contexto,
    };
  }

  let resultado;
  try {
    resultado = regra.avaliar(contexto);
  } catch (err) {
    return {
      regra:     codigoRegra,
      nome:      regra.nome,
      descricao: regra.descricao,
      categoria: regra.categoria,
      decisao:   'ERRO',
      motivo:    `Erro interno ao avaliar: ${err.message}`,
      contexto,
    };
  }

  return {
    regra:     codigoRegra,
    nome:      regra.nome,
    descricao: regra.descricao,
    categoria: regra.categoria,
    prioridade: regra.prioridade,
    versao:    regra.versao,
    decisao:   resultado.permitido ? 'PERMITIDO' : 'BLOQUEADO',
    motivo:    resultado.motivo || (resultado.permitido ? `Regra ${codigoRegra} satisfeita.` : `Regra ${codigoRegra} bloqueou a operação.`),
    contexto,
    detalhes:  resultado,
  };
}
