/**
 * businessRulesEngine/errorCodes.js
 *
 * Catálogo centralizado de códigos de erro e resultado do BRE.
 * ZERO imports — leaf node da árvore de dependências.
 *
 * Convenção de códigos:
 *   BRE001–BRE099 — erros de avaliação de regra
 *   BRW001–BRW009 — avisos (warnings) não bloqueantes
 *
 * Sprint M5 — Business Rules Engine
 */

// ── Catálogo de Códigos ───────────────────────────────────────────────────────

export const CODIGOS_BRE = Object.freeze({

  // ── Erros de avaliação ────────────────────────────────────────────────────

  BRE001: {
    titulo:   'Regra não encontrada',
    descricao: 'O código de regra informado não existe no catálogo do BRE.',
    categoria: 'catalogo',
  },
  BRE002: {
    titulo:   'Regra inativa',
    descricao: 'A regra existe no catálogo, mas está marcada como inativa.',
    categoria: 'catalogo',
  },
  BRE003: {
    titulo:   'Regra bloqueante',
    descricao: 'A avaliação da regra retornou BLOQUEADO — operação não permitida.',
    categoria: 'avaliacao',
  },
  BRE004: {
    titulo:   'Contexto insuficiente',
    descricao: 'A regra requer campos que não foram fornecidos no contexto de avaliação.',
    categoria: 'avaliacao',
  },
  BRE005: {
    titulo:   'Tipo de entidade inválido',
    descricao: 'O tipo de entidade informado não é suportado por esta regra.',
    categoria: 'avaliacao',
  },
  BRE006: {
    titulo:   'Operação não suportada',
    descricao: 'A operação solicitada não está mapeada no BRE.',
    categoria: 'avaliacao',
  },
  BRE007: {
    titulo:   'Regra sem condição definida',
    descricao: 'A regra não possui condição avaliável — verificar configuração no banco.',
    categoria: 'configuracao',
  },
  BRE008: {
    titulo:   'Conflito de prioridade',
    descricao: 'Duas regras ativas têm a mesma prioridade para a mesma operação.',
    categoria: 'configuracao',
  },
  BRE009: {
    titulo:   'Valor fora do intervalo',
    descricao: 'Um valor do contexto está fora dos limites definidos pela regra.',
    categoria: 'avaliacao',
  },
  BRE010: {
    titulo:   'Estado operacional incompatível',
    descricao: 'O estado operacional da entidade não permite esta operação.',
    categoria: 'estado',
  },
  BRE011: {
    titulo:   'Modalidade não reconhecida',
    descricao: 'A modalidade informada não consta no catálogo de modalidades.',
    categoria: 'catalogo',
  },
  BRE012: {
    titulo:   'Frequência não reconhecida',
    descricao: 'A frequência informada não consta no catálogo de frequências.',
    categoria: 'catalogo',
  },

  // ── Avisos ────────────────────────────────────────────────────────────────

  BRW001: {
    titulo:   'Regra avaliada com fallback',
    descricao: 'Catálogo do BRE indisponível — usando definição local como fallback.',
    categoria: 'aviso',
  },
  BRW002: {
    titulo:   'Múltiplas regras aplicáveis',
    descricao: 'Mais de uma regra se aplica ao contexto. Usando a de maior prioridade.',
    categoria: 'aviso',
  },
  BRW003: {
    titulo:   'Contexto parcial',
    descricao: 'Alguns campos opcionais do contexto estão ausentes. Avaliação parcial.',
    categoria: 'aviso',
  },
});

// ── Helpers de resultado ──────────────────────────────────────────────────────

/**
 * Retorna um resultado permitido (positivo) do BRE.
 *
 * @param {string}   regra        — código da regra avaliada (ex: 'BR-006')
 * @param {string}   [motivo]     — explicação adicional
 * @param {object[]} [observacoes] — avisos não bloqueantes
 * @returns {Readonly<BREResult>}
 */
export function resultadoPermitido(regra, motivo = null, observacoes = []) {
  return Object.freeze({
    permitido:   true,
    regra,
    motivo:      motivo || null,
    prioridade:  null,
    observacoes: observacoes ?? [],
  });
}

/**
 * Retorna um resultado bloqueado (negativo) do BRE.
 *
 * @param {string}   regra        — código da regra que bloqueou (ex: 'BR-011')
 * @param {string}   motivo       — explicação do bloqueio
 * @param {number}   [prioridade] — prioridade da regra que bloqueou
 * @param {object[]} [observacoes]
 * @returns {Readonly<BREResult>}
 */
export function resultadoBloqueado(regra, motivo, prioridade = null, observacoes = []) {
  return Object.freeze({
    permitido:   false,
    regra,
    motivo:      motivo || `Regra ${regra} bloqueou a operação.`,
    prioridade,
    observacoes: observacoes ?? [],
  });
}

/**
 * Retorna uma observação/aviso padronizada.
 *
 * @param {string} codigoChave — ex: 'BRW001'
 * @param {string} [mensagemCustom]
 * @returns {Readonly<BREObservacao>}
 */
export function criarObservacao(codigoChave, mensagemCustom) {
  const def = CODIGOS_BRE[codigoChave];
  return Object.freeze({
    codigo:   codigoChave,
    mensagem: mensagemCustom?.trim() || (def ? `${def.titulo}: ${def.descricao}` : codigoChave),
  });
}
