// isaCapabilityCatalog.js — Missao 038 (ISA Enterprise Operating System
// Expansion), secao 6 (CAPABILITY CATALOG).
//
// Camada de AGREGACAO/INTROSPECCAO, somente leitura — NUNCA um segundo
// Registry paralelo (proibido explicitamente pelo enunciado). Este modulo
// nao guarda nenhum estado proprio, nao registra nada, nao decide nada:
// ele so LE tres catalogos ja reais e ja testados (`agentRegistry.js`,
// `toolRegistry.js`, `isaWorkflowRegistry.js::listarCapacidades`) e
// compoe uma unica visao agregada, exatamente como
// `docs/ai/ISA-CAPABILITY-FABRIC.md` §3 ja recomendava ("um catalogo de
// leitura agregado, nunca uma camada de decisao").
//
// Responde as duas perguntas do enunciado (secao 6):
//   "O que a ISA sabe fazer hoje?"    -> status TOOL/'IMPLEMENTED' (toda
//                                        tool registrada ja executa) ou
//                                        capability.status === 'IMPLEMENTED'
//                                        (workflow).
//   "O que a ISA podera fazer amanha?" -> capability.status === 'SPECIFICATION'
//                                        (workflow definido mas nao
//                                        selecionavel) — tools nao tem um
//                                        estado "especificado" formal hoje
//                                        (ver docs/ai/ISA-ENTERPRISE-
//                                        CAPABILITY-MODEL.md §3): uma tool
//                                        so aparece aqui quando ja
//                                        registrada (= implementada).
//
// ZERO logica de autorizacao/selecao/roteamento — nenhuma funcao deste
// arquivo e chamada por `isaCore.js`/`isaDecisionEngine.js`/
// `isaWorkflowSelection.js`/`isaToolSelection.js`. Uso previsto:
// observabilidade, relatorio de governanca (enunciado secao 19/24),
// auditoria manual — nunca o caminho quente de decisao da ISA.
import { listarAgentes, listarToolsDoAgente } from 'agent-os-core';
import { listarCapacidades } from './isaWorkflowRegistry.js';

/**
 * Uma linha por AGENTE registrado, com suas tools (Tool Capability
 * Model, quando declarado) aninhadas. Nunca lanca — agentes sem
 * nenhuma tool registrada aparecem com `tools: []`.
 */
export function gerarCatalogoAgentes() {
  return Object.freeze(
    listarAgentes().map((agente) => Object.freeze({
      agentId: agente.id,
      nome: agente.nome,
      camada: agente.camada,
      dominio: agente.dominio,
      autonomiaAtual: agente.autonomiaAtual,
      autonomiaMaxima: agente.autonomiaMaxima,
      ativo: agente.ativo,
      tools: Object.freeze(
        listarToolsDoAgente(agente.id).map((tool) => Object.freeze({
          toolId: tool.toolId,
          nome: tool.nome,
          modo: tool.modo,
          intent: tool.intent,
          entity: tool.entity,
          operation: tool.operation,
          recebeIdentidade: tool.recebeIdentidade,
        })),
      ),
    })),
  );
}

/**
 * Uma linha por WORKFLOW registrado (`isaWorkflowCapability.js`),
 * repassando `listarCapacidades()` sem transformacao de conteudo —
 * apenas achatando `{missionId, capability}` para o mesmo formato de
 * linha usado por `gerarCatalogoCapabilities()` abaixo.
 */
export function gerarCatalogoWorkflows() {
  return Object.freeze(
    listarCapacidades().map(({ missionId, capability }) => Object.freeze({
      missionId,
      domain: capability.domain,
      intents: capability.intents,
      entities: capability.entities,
      operations: capability.operations,
      requiredAgents: capability.requiredAgents,
      requiredInputs: capability.requiredInputs,
      risk: capability.risk,
      autonomy: capability.autonomy,
      status: capability.status,
      specificity: capability.specificity,
    })),
  );
}

/**
 * Visao unificada — o esquema conceitual de CAPABILITY de
 * `docs/ai/ISA-ENTERPRISE-CAPABILITY-MODEL.md` §3, aplicada a CADA tool
 * e CADA workflow real hoje registrados. `tipo` distingue a origem
 * (`'TOOL'` para uma acao de um unico agente, `'WORKFLOW'` para uma
 * acao multiagente) — nunca confundidas na mesma linha.
 *
 * Campos alinhados ao enunciado da Missao 038 (secao 6):
 * currentStatus/agent/tools/workflows/entity/operation/risk/autonomy.
 * `targetStatus`/`approval`/`dependencies`/`knowledgeSource`/
 * `integrationRequirements` sao incluidos como `null` quando nao ha
 * fonte real ainda (nunca inventados — ver
 * `docs/ai/ISA-ENTERPRISE-CAPABILITY-MODEL.md` §3 para o que e
 * derivavel vs. genuinamente pendente).
 */
export function gerarCatalogoCapabilities() {
  const porTool = gerarCatalogoAgentes().flatMap((agente) => agente.tools.map((tool) => Object.freeze({
    id: tool.toolId,
    tipo: 'TOOL',
    agentId: agente.agentId,
    domain: agente.dominio,
    entity: tool.entity,
    operation: tool.operation,
    intent: tool.intent,
    currentStatus: 'IMPLEMENTED',
    targetStatus: null,
    risk: null,
    autonomy: agente.autonomiaAtual,
    approval: null,
    dependencies: Object.freeze([]),
    knowledgeSource: null,
    integrationRequirements: Object.freeze([]),
  })));

  const porWorkflow = gerarCatalogoWorkflows().map((wf) => Object.freeze({
    id: wf.missionId,
    tipo: 'WORKFLOW',
    agentId: wf.requiredAgents,
    domain: wf.domain,
    entity: wf.entities,
    operation: wf.operations,
    intent: wf.intents,
    currentStatus: wf.status,
    targetStatus: null,
    risk: wf.risk,
    autonomy: wf.autonomy,
    approval: null,
    dependencies: wf.requiredInputs,
    knowledgeSource: null,
    integrationRequirements: Object.freeze([]),
  }));

  return Object.freeze([...porTool, ...porWorkflow]);
}
