/**
 * operationalStateEngine/rules.js
 *
 * Regras de negócio puras do Motor de Estado Operacional.
 * ZERO imports — leaf node da árvore de dependências.
 *
 * PRINCÍPIO FUNDAMENTAL:
 *   Nenhuma regra está hardcoded neste arquivo.
 *   Toda decisão de permissão é derivada dos campos `permite_*` do registro
 *   de estado carregado do banco (catálogos estados_paciente, estados_contrato, etc.)
 *   O código apenas interpreta o catálogo — não decide por conta própria.
 *
 * Sprint M3 — Motor de Estado Operacional
 */

// ── Estado padrão parametrizado ───────────────────────────────────────────────

/**
 * Estado "Ativo" usado como fallback quando:
 *   - O campo estado_operacional está vazio
 *   - O catálogo do banco não carregou (modo offline)
 *   - O código do estado não existe no catálogo
 *
 * Reflete exatamente o seed inserido pela migration 025.
 * Se as permissões do seed mudarem, atualizar aqui também.
 */
export const ESTADO_PADRAO = Object.freeze({
  codigo:                'ativo',
  nome:                  'Ativo',
  descricao:             'Atendimento em andamento normalmente. Estado padrão do sistema.',
  ativo:                 true,
  cor:                   '#22c55e',
  icone:                 'circle-check',
  permite_gerar_escala:  true,
  permite_documentos:    true,
  permite_faturamento:   true,
  permite_pagamentos:    true,
  permite_alertas:       true,
  observacoes:           'Estado padrão — aplicado automaticamente a todos os registros existentes.',
});

export const ESTADO_PADRAO_CONTRATO = Object.freeze({
  codigo:                     'ativo',
  nome:                       'Ativo',
  permite_faturamento:        true,
  permite_novos_atendimentos: true,
  permite_alteracoes:         true,
  permite_consulta:           true,
});

export const ESTADO_PADRAO_PLANO = Object.freeze({
  codigo:               'vigente',
  nome:                 'Vigente',
  permite_gerar_escala: true,
  permite_alteracoes:   true,
  permite_consulta:     true,
});

// ADR-LIFECYCLE-001: fallback do vocabulário oficial de `atendimentos.estado`
// — campo vazio/ausente é interpretado como "previsto", mesmo padrão de
// ESTADO_PADRAO acima. Espelha o seed real da migration 025
// (estados_atendimento, código "previsto").
export const ESTADO_PADRAO_ATENDIMENTO = Object.freeze({
  codigo:               'previsto',
  nome:                 'Previsto',
  descricao:            'Atendimento gerado automaticamente — aguardando confirmação.',
  cor:                  '#94a3b8',
  icone:                'clock',
  permite_edicao:       true,
  permite_cancelamento: true,
  gera_cobranca:        false,
});

// ── Avaliação de permissão ────────────────────────────────────────────────────

/**
 * Avalia se uma operação é permitida dado um registro de estado do catálogo.
 *
 * A decisão é derivada EXCLUSIVAMENTE do campo `permite_{operacao}` do registro.
 * Se o campo não existir, a operação é PERMITIDA por padrão (safe default).
 *
 * @param {object|null} estadoRecord — registro do catálogo (estados_paciente etc.)
 * @param {string}      operacao     — nome da operação: 'gerar_escala' | 'documentos' |
 *                                     'faturamento' | 'pagamentos' | 'alertas' |
 *                                     'novos_atendimentos' | 'alteracoes' | 'consulta'
 * @returns {{ permitido: boolean, motivo: string|null }}
 */
export function avaliarPermissao(estadoRecord, operacao) {
  if (!estadoRecord) {
    // Catálogo ausente → não bloquear (fail-open para não interromper operação)
    return { permitido: true, motivo: null };
  }

  const campoPermissao = `permite_${operacao}`;
  const valor = estadoRecord[campoPermissao];

  // Campo não definido no catálogo → permitir (operação desconhecida = não restrita)
  if (valor === undefined || valor === null) {
    return { permitido: true, motivo: null };
  }

  if (valor === false) {
    return {
      permitido: false,
      motivo: `${estadoRecord.nome}: ${estadoRecord.descricao || 'operação não permitida neste estado.'}`,
    };
  }

  return { permitido: true, motivo: null };
}

/**
 * Verifica se um estado bloqueia TODAS as operações críticas.
 * Usado para estados terminais como "encerrado" e "obito".
 *
 * @param {object|null} estadoRecord
 * @returns {boolean}
 */
export function isEstadoCritico(estadoRecord) {
  if (!estadoRecord) return false;
  return (
    estadoRecord.permite_gerar_escala === false &&
    estadoRecord.permite_documentos   === false &&
    estadoRecord.permite_faturamento  === false &&
    estadoRecord.permite_pagamentos   === false
  );
}

/**
 * Verifica se um estado é o padrão (ativo).
 * @param {object|null} estadoRecord
 * @returns {boolean}
 */
export function isEstadoAtivo(estadoRecord) {
  return estadoRecord?.codigo === 'ativo';
}

/**
 * Mapeia o código de estado do paciente para o código OSE correspondente à operação.
 * Usado pelo validator.js para retornar o código de erro mais específico possível.
 *
 * @param {string}  codigoEstado — código do estado do paciente (ex: 'hospitalizado')
 * @param {string}  _operacao    — operação solicitada (reservado para refinamentos futuros)
 * @returns {string} — código OSE (ex: 'OSE002')
 */
export function codigoOSEPorEstado(codigoEstado, _operacao) {
  const mapa = {
    hospitalizado:   'OSE002',
    suspenso:        'OSE003',
    encerrado:       'OSE004',
    obito:           'OSE004',
    alta_temporaria: 'OSE013',
    viagem:          'OSE012',
    familia_assumiu: 'OSE014',
  };
  return mapa[codigoEstado] ?? 'OSE001';
}
