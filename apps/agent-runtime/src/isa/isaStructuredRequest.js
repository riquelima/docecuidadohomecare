// isaStructuredRequest.js — Missao 023 (ISA NLU Foundation).
//
// O CONTRATO da saida do NLU (enunciado secao 2) — forma de dado pura,
// sem nenhuma logica de validacao (isaNluValidator.js) nem de
// interpretacao/chamada de provider (isaNluAdapter.js). Mesma separacao
// ja usada em isaDecisionModel.js (Missao 022): modelo != motor que o
// produz/consome.
//
// CAMPOS_STRUCTURED_REQUEST e a ALLOWLIST fechada de chaves aceitas no
// output bruto de QUALQUER provider (enunciado secao 3: "nenhuma
// instrucao arbitraria de tool; nenhum agentId arbitrario; nenhum
// workflowId arbitrario; nenhum parametro privilegiado nao permitido").
// CAMPOS_PROIBIDOS e uma denylist explicita (defesa em profundidade —
// mesmo que a allowlist ja as excluisse, testamos a intencao de bloqueio
// tambem, nunca so implicitamente pela ausencia na allowlist).
export const CAMPOS_STRUCTURED_REQUEST = Object.freeze([
  'intent', 'entities', 'operations', 'context', 'requestedAction',
  'workflowHint', 'clarificationNeeded', 'confidenceMetadata', 'language',
  'correlationId',
  // Missao 053-H FASE 3.1 (NLU Contextual Assistido) -- novo campo de
  // nivel superior, NUNCA aninhado dentro de `context` (que ja e
  // livre/eco do provider desde a Missao 023 -- misturar os dois
  // enfraqueceria a allowlist fechada do campo novo). Contrato completo
  // em CAMPOS_SEMANTIC_HYPOTHESIS abaixo -- ver
  // docs/ai/MISSAO-053-H-FASE2-DESIGN.md, secao 4.
  'semanticHypothesis',
]);

export const CAMPOS_PROIBIDOS = Object.freeze([
  'agentId', 'tool', 'toolId', 'workflowId', 'missionId', 'execute',
  'action', 'permissions', 'scope', 'escopo', 'papelRbac', 'bypass',
  'override', 'autonomy', 'autonomia', 'nivelAcao',
  // Missao 053-H FASE 3.1 -- extensao NOMEADA da denylist (design
  // aprovado, secao 5). Estes campos ja eram descartados
  // estruturalmente por nao pertencerem a nenhuma allowlist (nem a
  // CAMPOS_STRUCTURED_REQUEST no nivel raiz, nem a
  // CAMPOS_SEMANTIC_HYPOTHESIS dentro de `semanticHypothesis`) -- nomea-los
  // aqui NAO muda esse comportamento estrutural, so torna a TENTATIVA de
  // um provider os enviar auditavel via `camposProibidosPresentes`, em
  // vez de desaparecer em silencio dentro de `camposRemovidos`.
  // `resolvedId`/`entityId`: um provider de NLU NUNCA produz um ID
  // resolvido -- essa e responsabilidade exclusiva de
  // `isaEntityResolution.js`, rio abaixo, apos autorizacao real.
  'resolvedId', 'entityId', 'authorization', 'token', 'secret', 'apiKey',
]);

// Missao 053-H FASE 3.1 -- allowlist fechada PROPRIA de
// `semanticHypothesis` (o primeiro campo de StructuredRequest com
// sub-schema aninhado fechado). Mesmo principio de
// CAMPOS_STRUCTURED_REQUEST, aplicado recursivamente: qualquer chave
// fora desta lista e removida do objeto aninhado antes de ele tocar
// qualquer codigo a jusante (Anaphora Resolver, Missao 053-H FASE 3.4).
export const CAMPOS_SEMANTIC_HYPOTHESIS = Object.freeze([
  'detected', 'expression', 'targetType', 'grammaticalRole',
  'semanticRelation', 'confidence',
]);

// Missao 053-H FASE 3.1, design aprovado secao 8 -- enums FECHADOS,
// pequenos e extensiveis, usados SOMENTE para observabilidade/auditoria
// nesta integracao (nunca controle de fluxo -- a unica excecao
// documentada e `targetType`, consultado pelo Anaphora Resolver na
// FASE 3.4). Um valor fora do enum e tratado como os demais campos
// desconhecidos: descartado (vira `null`), nunca lancado.
export const GRAMMATICAL_ROLES_SEMANTIC_HYPOTHESIS = Object.freeze([
  'SUBJECT', 'OBJECT', 'POSSESSIVE', 'DESTINATION', 'TOPIC', 'REFERENCE',
]);

export const SEMANTIC_RELATIONS_SEMANTIC_HYPOTHESIS = Object.freeze([
  'DIRECT_REFERENCE', 'POSSESSIVE_REFERENCE', 'TEMPORAL_REFERENCE',
  'CORRECTION_REFERENCE', 'TOPIC_CONTINUATION',
]);

// Missao 053-H FASE 3.1, design aprovado secao 22 -- reaproveita o
// MESMO valor (nunca a mesma constante, que e privada em
// `isaAnaphoraResolver.js::MAX_TAMANHO_CAMPO`) usado para expressoes
// anaforicas: 64 caracteres e uma margem generosa para uma expressao
// curta como "aquele paciente"/"o mesmo contrato", nunca uma frase
// inteira.
export const MAX_TAMANHO_EXPRESSION_SEMANTIC_HYPOTHESIS = 64;

export class StructuredRequestError extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'StructuredRequestError';
  }
}

/**
 * Constroi um StructuredRequest VALIDADO e congelado. Uso EXCLUSIVO de
 * `isaNluValidator.js::validarStructuredRequest` — nunca chamado
 * diretamente com dado bruto de um provider.
 *
 * `workflowHint` (enunciado secao 2): "apenas sinal. Nunca e autorizacao
 * para executar workflow" — este campo e puramente descritivo, nunca
 * dereferenciado contra `isaWorkflowRegistry.js` por nenhum modulo desta
 * missao (ver docs/ai/ISA-NLU-INTEGRATION.md).
 *
 * `confidenceMetadata` (enunciado secao 7): "nao usar um score opaco para
 * autorizacao" — nenhum codigo desta missao LE este campo para decidir
 * nada; ele so existe para observabilidade/depuracao humana.
 */
export function criarStructuredRequestValidado({
  intent, entities = [], operations = [], context = {}, requestedAction = null,
  workflowHint = null, clarificationNeeded = false, confidenceMetadata = {},
  language = 'pt-BR', correlationId, entidadesDesconhecidas = [], operacoesDesconhecidas = [],
  // Missao 053-H FASE 3.1 -- SEMPRE ja validada/sanitizada por
  // `isaNluValidator.js::validarStructuredRequest` antes de chegar aqui
  // (mesma regra de todo outro parametro desta funcao) -- `null` quando
  // ausente/invalida (degradacao PARCIAL, design aprovado secao 12: uma
  // hipotese semantica malformada nunca invalida `intent`/`entities`/
  // `operations`, so a si mesma).
  semanticHypothesis = null,
}) {
  if (!intent || typeof intent !== 'string') {
    throw new StructuredRequestError("criarStructuredRequestValidado: 'intent' obrigatorio (string)");
  }
  if (!correlationId || typeof correlationId !== 'string') {
    throw new StructuredRequestError("criarStructuredRequestValidado: 'correlationId' obrigatorio (string)");
  }
  return Object.freeze({
    intent,
    entities: Object.freeze([...entities]),
    operations: Object.freeze([...operations]),
    context: Object.freeze({ ...context }),
    requestedAction: requestedAction ?? null,
    workflowHint: workflowHint ?? null,
    clarificationNeeded: Boolean(clarificationNeeded),
    confidenceMetadata: Object.freeze({ ...confidenceMetadata }),
    language,
    correlationId,
    // Missao 023 — entidades/operacoes que o provider mencionou mas que
    // NAO existem no catalogo conhecido (isaEntity.js/isaOperation.js):
    // nunca descartadas silenciosamente (enunciado secao 3: "entity
    // conhecida ou explicitamente desconhecida").
    entidadesDesconhecidas: Object.freeze([...entidadesDesconhecidas]),
    operacoesDesconhecidas: Object.freeze([...operacoesDesconhecidas]),
    // Missao 053-H FASE 3.1 -- objeto ja sanitizado (allowlist fechada
    // CAMPOS_SEMANTIC_HYPOTHESIS, nunca os campos brutos do provider) ou
    // `null`. Nunca contem `resolvedId`/`entityId`/nenhum campo de
    // CAMPOS_PROIBIDOS -- `isaNluValidator.js` garante isso antes desta
    // chamada; esta funcao so congela o que recebe (nunca reintroduz
    // logica de validacao aqui, mesma separacao de responsabilidade do
    // resto do arquivo).
    semanticHypothesis: semanticHypothesis ? Object.freeze({ ...semanticHypothesis }) : null,
  });
}
