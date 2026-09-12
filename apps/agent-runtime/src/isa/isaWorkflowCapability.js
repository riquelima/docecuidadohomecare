// isaWorkflowCapability.js — Missao 022 (Workflow Decision Engine), PD-50.
//
// Metadado OPCIONAL de "capability" para uma definicao de workflow
// (enunciado secao 3): domain, intents, entities, operations,
// capabilities, requiredAgents, risk, autonomy, status, specificity.
// "Nao colocar logica especifica dos workflows no selector" — este
// modulo so VALIDA a FORMA do metadado; quem interpreta os valores para
// ranquear candidatos e `isaWorkflowSelection.js`, nunca este arquivo.
//
// DECISAO DE DESENHO (ver DECISIONS.md): capability e OPCIONAL no
// registro (`isaWorkflowRegistry.js::registrarWorkflow`). Dezenas de
// definicoes de teste pre-existentes (Missao 021) registram workflows
// sem nenhum metadado de capability — torna-lo obrigatorio quebraria
// esses fixtures sem nenhum ganho (a Missao 021 nunca prometeu
// capability). Quando omitido, o default e um capability INERTE
// (`status: SPECIFICATION`, arrays vazias) — nunca selecionavel pelo
// Decision Engine (enunciado secao 1: "separar IMPLEMENTED /
// SPECIFICATION / EXAMPLE_ONLY" — aqui isso vira um GATE funcional, nao
// so documentacao).
import { NIVEIS_AUTONOMIA, ORDEM_AUTONOMIA } from 'agent-os-core';

export const STATUS_WORKFLOW = Object.freeze({
  IMPLEMENTED: 'IMPLEMENTED',
  SPECIFICATION: 'SPECIFICATION',
  EXAMPLE_ONLY: 'EXAMPLE_ONLY',
});

export class CapabilityValidationError extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'CapabilityValidationError';
  }
}

const CAPABILITY_DEFAULT = Object.freeze({
  domain: null,
  intents: Object.freeze([]),
  entities: Object.freeze([]),
  operations: Object.freeze([]),
  capabilities: Object.freeze([]),
  requiredAgents: Object.freeze([]),
  risk: null,
  autonomy: null,
  status: STATUS_WORKFLOW.SPECIFICATION,
  specificity: 0,
  // Missao 035 (Workflow Preconditions + Business Absence Semantics) —
  // lista DECLARATIVA e OPCIONAL (default vazio) dos nomes de argumento
  // (mesmo vocabulario de `isaConversationContext.js::
  // NOME_ARGUMENTO_POR_TIPO` — ex.: 'propostaId'/'pacienteId') que
  // `ctx.inputInicial` precisa conter para este workflow PODER rodar.
  // Puramente descritivo aqui (nenhuma logica de verificacao mora neste
  // arquivo) — `isaWorkflowPreconditions.js` e o UNICO consumidor,
  // decidindo ELEGIBILIDADE antes de `isaWorkflowEngine.js::
  // executarWorkflow` ser chamado. Um workflow sem esta lista (default)
  // e tratado como sem NENHUM requisito de input verificavel — 100%
  // retrocompativel com toda definicao registrada antes desta missao.
  requiredInputs: Object.freeze([]),
});

/**
 * Valida (e normaliza com defaults) um metadado de capability. Nunca
 * lanca para `undefined`/`null` (retorna o default inerte) — so lanca
 * quando um capability EXPLICITO esta mal formado, ou quando declara
 * `status: IMPLEMENTED` sem satisfazer as invariantes minimas para ser
 * selecionavel (enunciado secao 14 — autonomy so pode ser LOW nesta
 * missao, nunca HIGH/CRITICAL).
 */
export function validarCapability(missionId, capability) {
  if (capability === undefined || capability === null) {
    return CAPABILITY_DEFAULT;
  }
  if (typeof capability !== 'object' || Array.isArray(capability)) {
    throw new CapabilityValidationError(`validarCapability: capability de '${missionId}' deve ser um objeto`);
  }
  const status = capability.status || STATUS_WORKFLOW.SPECIFICATION;
  if (!Object.values(STATUS_WORKFLOW).includes(status)) {
    throw new CapabilityValidationError(`validarCapability: status invalido em '${missionId}': ${status}`);
  }

  if (capability.requiredInputs !== undefined && !Array.isArray(capability.requiredInputs)) {
    throw new CapabilityValidationError(`validarCapability: 'requiredInputs' de '${missionId}' deve ser um array`);
  }
  if (Array.isArray(capability.requiredInputs) && capability.requiredInputs.some((nome) => !nome || typeof nome !== 'string')) {
    throw new CapabilityValidationError(`validarCapability: 'requiredInputs' de '${missionId}' deve conter apenas strings nao-vazias`);
  }

  const normalizado = Object.freeze({
    domain: capability.domain || null,
    intents: Object.freeze([...(capability.intents || [])]),
    entities: Object.freeze([...(capability.entities || [])]),
    operations: Object.freeze([...(capability.operations || [])]),
    capabilities: Object.freeze([...(capability.capabilities || [])]),
    requiredAgents: Object.freeze([...(capability.requiredAgents || [])]),
    risk: capability.risk || null,
    autonomy: capability.autonomy || null,
    status,
    specificity: typeof capability.specificity === 'number' ? capability.specificity : 0,
    // Missao 035 — ver CAPABILITY_DEFAULT acima.
    requiredInputs: Object.freeze([...(capability.requiredInputs || [])]),
  });

  if (status === STATUS_WORKFLOW.IMPLEMENTED) {
    if (normalizado.requiredAgents.length === 0) {
      throw new CapabilityValidationError(`validarCapability: '${missionId}' IMPLEMENTED sem 'requiredAgents'`);
    }
    if (normalizado.entities.length === 0) {
      throw new CapabilityValidationError(`validarCapability: '${missionId}' IMPLEMENTED sem 'entities'`);
    }
    if (!normalizado.autonomy || !ORDEM_AUTONOMIA.includes(normalizado.autonomy)) {
      throw new CapabilityValidationError(`validarCapability: '${missionId}' IMPLEMENTED com 'autonomy' invalida: ${String(normalizado.autonomy)}`);
    }
    // Enunciado secao 14: "manter tudo em LOW/somente leitura... nunca
    // permitir HIGH/CRITICAL" — restricao DESTA missao, nao do modelo de
    // autonomia em si (ORDEM_AUTONOMIA e generico, reusado sem duplicar).
    if (normalizado.autonomy !== NIVEIS_AUTONOMIA.LOW) {
      throw new CapabilityValidationError(`validarCapability: '${missionId}' autonomy deve ser 'LOW' nesta missao (recebido: ${normalizado.autonomy})`);
    }
    if (normalizado.specificity < 0) {
      throw new CapabilityValidationError(`validarCapability: '${missionId}' specificity nao pode ser negativa`);
    }
  }

  return normalizado;
}
