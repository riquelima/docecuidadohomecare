/**
 * competenciaEngine
 * EPIC-FIN-003 (Fase 1) — motor de ciclo de vida da entidade Competência.
 *
 * Responsabilidade EXCLUSIVA: decidir se uma transição de estado é válida.
 * Não faz IO, não conhece PocketBase, não calcula valores financeiros —
 * mesmo contrato de pureza já usado em comercialEngine/leitura.js e
 * financialEngine/calculator.js (zero dependências externas, entrada e
 * saída são apenas dados).
 *
 * Fora de escopo desta Fase (ver Fase 2 — "Apuração da Competência"):
 * buscar atendimentos, gerar snapshot, calcular faturamento/pagamento,
 * consolidar meses.
 */

// ─── Vocabulário oficial ──────────────────────────────────────────────────────

export const ESTADOS_COMPETENCIA = Object.freeze({
  ABERTA:      'aberta',
  EM_APURACAO: 'em_apuracao',
  FECHADA:     'fechada',
  REABERTA:    'reaberta',
  CANCELADA:   'cancelada',
});

/**
 * Tipos suportados nesta Fase. Novos tipos futuros: adicionar aqui + um novo
 * valor no select `tipo` de `competencias` (migration pequena, aditiva) —
 * não exige nenhuma refatoração estrutural de código.
 */
export const TIPOS_COMPETENCIA = Object.freeze({
  FATURAMENTO: 'faturamento',
  PAGAMENTO:   'pagamento',
});

export const ACOES_COMPETENCIA = Object.freeze({
  CRIAR:    'criar',
  ABRIR:    'abrir',
  FECHAR:   'fechar',
  REABRIR:  'reabrir',
  CANCELAR: 'cancelar',
});

export const CODIGOS_CE = Object.freeze({
  CE001: 'CE001', // Transição não permitida pela máquina de estados
  CE002: 'CE002', // Ação excepcional/destrutiva sem motivo informado
  CE003: 'CE003', // Tipo de competência desconhecido
});

// ─── Tabela oficial de transições ────────────────────────────────────────────
//
// `de: null` representa a criação (não existe estado anterior).
// `motivoObrigatorio: true` marca ações excepcionais/destrutivas — exigem
// `motivo` não vazio no contexto da transição, e são sempre auditadas.
//
// Terminal: CANCELADA não tem nenhuma transição de saída.
// FECHADA só volta a ficar "trabalhável" via REABRIR (nunca é cancelada
// diretamente — preserva a integridade de um fechamento já realizado).

const TRANSICOES = Object.freeze([
  { de: null,                          acao: ACOES_COMPETENCIA.CRIAR,    para: ESTADOS_COMPETENCIA.ABERTA,      motivoObrigatorio: false },
  { de: ESTADOS_COMPETENCIA.ABERTA,      acao: ACOES_COMPETENCIA.ABRIR,     para: ESTADOS_COMPETENCIA.EM_APURACAO, motivoObrigatorio: false },
  { de: ESTADOS_COMPETENCIA.EM_APURACAO, acao: ACOES_COMPETENCIA.FECHAR,    para: ESTADOS_COMPETENCIA.FECHADA,     motivoObrigatorio: false },
  { de: ESTADOS_COMPETENCIA.REABERTA,    acao: ACOES_COMPETENCIA.ABRIR,     para: ESTADOS_COMPETENCIA.EM_APURACAO, motivoObrigatorio: false },
  { de: ESTADOS_COMPETENCIA.REABERTA,    acao: ACOES_COMPETENCIA.FECHAR,    para: ESTADOS_COMPETENCIA.FECHADA,     motivoObrigatorio: false },
  { de: ESTADOS_COMPETENCIA.FECHADA,     acao: ACOES_COMPETENCIA.REABRIR,   para: ESTADOS_COMPETENCIA.REABERTA,    motivoObrigatorio: true  },
  { de: ESTADOS_COMPETENCIA.ABERTA,      acao: ACOES_COMPETENCIA.CANCELAR,  para: ESTADOS_COMPETENCIA.CANCELADA,   motivoObrigatorio: true  },
  { de: ESTADOS_COMPETENCIA.EM_APURACAO, acao: ACOES_COMPETENCIA.CANCELAR,  para: ESTADOS_COMPETENCIA.CANCELADA,   motivoObrigatorio: true  },
  { de: ESTADOS_COMPETENCIA.REABERTA,    acao: ACOES_COMPETENCIA.CANCELAR,  para: ESTADOS_COMPETENCIA.CANCELADA,   motivoObrigatorio: true  },
]);

// ─── API pública ──────────────────────────────────────────────────────────────

/**
 * Valida se uma transição é permitida pela máquina oficial de estados.
 * Não persiste nada, não publica eventos — apenas decide.
 *
 * @param {string|null} estadoAtual — null apenas para a ação 'criar'
 * @param {string} acao — uma das ACOES_COMPETENCIA
 * @param {{ motivo?: string }} [contexto]
 * @returns {{ permitido: true, novoEstado: string } |
 *           { permitido: false, codigo: string, mensagem: string }}
 */
export function validarTransicao(estadoAtual, acao, contexto = {}) {
  const regra = TRANSICOES.find(t => t.de === estadoAtual && t.acao === acao);

  if (!regra) {
    return {
      permitido: false,
      codigo: CODIGOS_CE.CE001,
      mensagem: `Transição não permitida: estado atual="${estadoAtual}", ação="${acao}".`,
    };
  }

  if (regra.motivoObrigatorio && !String(contexto.motivo || '').trim()) {
    return {
      permitido: false,
      codigo: CODIGOS_CE.CE002,
      mensagem: `Ação "${acao}" é excepcional/destrutiva e exige um motivo.`,
    };
  }

  return { permitido: true, novoEstado: regra.para };
}

/** Lista as ações válidas a partir de um estado (útil para UI e testes). */
export function acoesDisponiveis(estadoAtual) {
  return TRANSICOES.filter(t => t.de === estadoAtual).map(t => t.acao);
}

/** Valida se um tipo de competência é conhecido. */
export function validarTipo(tipo) {
  if (Object.values(TIPOS_COMPETENCIA).includes(tipo)) {
    return { permitido: true };
  }
  return {
    permitido: false,
    codigo: CODIGOS_CE.CE003,
    mensagem: `Tipo de competência desconhecido: "${tipo}".`,
  };
}
