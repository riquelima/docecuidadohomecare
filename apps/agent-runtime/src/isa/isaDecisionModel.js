// isaDecisionModel.js — Missao 022 (Workflow Decision Engine), PD-50.
//
// Modelo de dado PURO da camada de decisao: o enum de DECISOES possiveis
// (enunciado secao 2) e o construtor do envelope de decisao congelado.
// Nenhuma logica de selecao/roteamento mora aqui — apenas a FORMA do
// resultado, para que `isaDecisionEngine.js`/`isaCore.js`/testes
// compartilhem exatamente o mesmo vocabulario (mesmo racional de
// `isaWorkflowModel.js`, Missao 021).
//
// "Deve ser deterministico e auditavel" (enunciado secao 2) — por isso
// `criarDecisao` sempre inclui `candidatos` (mesmo vazio) e `motivo`
// (nunca opcional/undefined), e o envelope e sempre congelado
// (Object.freeze), nunca mutavel apos criado.
export const DECISOES = Object.freeze({
  DIRECT_TOOL: 'DIRECT_TOOL',
  WORKFLOW: 'WORKFLOW',
  NEEDS_CLARIFICATION: 'NEEDS_CLARIFICATION',
  TOOL_NOT_IMPLEMENTED: 'TOOL_NOT_IMPLEMENTED',
  WORKFLOW_NOT_IMPLEMENTED: 'WORKFLOW_NOT_IMPLEMENTED',
  UNSUPPORTED: 'UNSUPPORTED',
});

export class DecisionValidationError extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'DecisionValidationError';
  }
}

/**
 * Constroi um envelope de decisao congelado. Campos:
 *  - decisao: um dos valores de DECISOES (obrigatorio).
 *  - motivo: string curta, sempre presente (enunciado secao 11 — "nao
 *    afirmar execucao que nao ocorreu" exige que toda decisao explique
 *    POR QUE, mesmo quando nao ha candidatos).
 *  - candidatos: array de candidatos avaliados (workflows OU o destino de
 *    tool unico) — sempre presente, mesmo vazio.
 *  - selecionado: o candidato efetivamente escolhido (workflow ou tool),
 *    ou `null` quando nenhum foi selecionado (NEEDS_CLARIFICATION/
 *    *_NOT_IMPLEMENTED/UNSUPPORTED).
 *  - sinais: dado bruto usado para decidir (intent/entidades/operacoes/
 *    estadoRoteamento) — para auditoria/depuracao, nunca reinterpretado
 *    por quem consome o envelope.
 */
export function criarDecisao({ decisao, motivo, candidatos = [], selecionado = null, sinais = {} }) {
  if (!decisao || !Object.values(DECISOES).includes(decisao)) {
    throw new DecisionValidationError(`criarDecisao: 'decisao' invalida: ${String(decisao)}`);
  }
  if (!motivo || typeof motivo !== 'string') {
    throw new DecisionValidationError("criarDecisao: 'motivo' obrigatorio (string nao vazia)");
  }
  return Object.freeze({
    decisao,
    motivo,
    candidatos: Object.freeze([...candidatos]),
    selecionado: selecionado ? Object.freeze({ ...selecionado }) : null,
    sinais: Object.freeze({ ...sinais }),
  });
}
