// isaDecisionEngine.js — Missao 022 (Workflow Decision Engine), PD-50.
//
// Camada de decisao NOVA entre ROUTING e AGENT INVOCATION (enunciado:
// "MESSAGE -> INTENT -> ENTITY -> OPERATION -> CONTEXT -> DECISION ->
// TOOL ou WORKFLOW -> EXECUTION -> RESULT -> AUDIT"). "Nao substituir o
// Tool Routing existente. Nao substituir o Workflow Engine. Criar a
// camada de decisao entre ambos" (enunciado, regra) — este modulo NUNCA
// chama `executarAcaoDeAgente`/`executarWorkflow` diretamente; ele so
// DECIDE qual caminho `isaCore.js` deve tomar (enunciado secao 9:
// "Decision Engine nao concede autorizacao").
//
// REGRA OBJETIVA DIRECT_TOOL vs WORKFLOW (enunciado secao 5, "definir uma
// regra objetiva... nao criar heuristicas arbitrarias, registrar a
// regra" — ver docs/ai/TOOL-VS-WORKFLOW.md para o documento completo):
//   - decisaoRoteamento.estado === ROUTED (1 dominio)      -> DIRECT_TOOL
//     (apos uma checagem GROSSEIRA de que o agente tem ao menos UMA tool
//     registrada — se nao tiver, TOOL_NOT_IMPLEMENTED; a escolha FINA de
//     QUAL tool continua 100% responsabilidade de `isaToolSelection.js`,
//     nunca duplicada aqui).
//   - decisaoRoteamento.estado === MULTI_DOMAIN (2+ dominios) -> tenta
//     selecionar um workflow IMPLEMENTED cujos requiredAgents cobrem
//     integralmente os destinos roteados (`isaWorkflowSelection.js`):
//       * nenhum candidato elegivel                   -> WORKFLOW_NOT_IMPLEMENTED
//       * vencedor unico e claro no ranking            -> WORKFLOW
//       * ambiguidade real entre 2+ candidatos          -> NEEDS_CLARIFICATION
//   - decisaoRoteamento.estado === NEEDS_CLARIFICATION/UNSUPPORTED ->
//     repassado tal qual (o proprio Routing ja decidiu que nao ha
//     confianca suficiente; nao ha nada novo a decidir aqui).
import { obterAgente, listarToolsDoAgente } from 'agent-os-core';
import { ESTADOS_ROTEAMENTO } from './isaRouting.js';
import { DECISOES, criarDecisao } from './isaDecisionModel.js';
import { gerarCandidatos, possuiAmbiguidade } from './isaWorkflowSelection.js';

function decidirDominioUnico(destino, sinais) {
  const agente = obterAgente(destino.agentId);
  if (!agente) {
    return criarDecisao({
      decisao: DECISOES.TOOL_NOT_IMPLEMENTED,
      motivo: `agente '${destino.agentId}' (dominio ${destino.dominio}) nao esta registrado no Agent Registry`,
      candidatos: [{ agentId: destino.agentId, dominio: destino.dominio }],
      sinais,
    });
  }
  const tools = listarToolsDoAgente(destino.agentId);
  if (!tools || tools.length === 0) {
    return criarDecisao({
      decisao: DECISOES.TOOL_NOT_IMPLEMENTED,
      motivo: `agente '${destino.agentId}' nao possui nenhuma tool registrada`,
      candidatos: [{ agentId: destino.agentId, dominio: destino.dominio }],
      sinais,
    });
  }
  return criarDecisao({
    decisao: DECISOES.DIRECT_TOOL,
    motivo: `roteamento de dominio unico (${destino.dominio}) — selecao fina de tool delegada a isaToolSelection.js`,
    candidatos: [{ agentId: destino.agentId, dominio: destino.dominio }],
    selecionado: { agentId: destino.agentId, dominio: destino.dominio },
    sinais,
  });
}

function decidirMultiDominio(destinos, sinais) {
  const candidatos = gerarCandidatos({ ...sinais, destinos });
  const candidatosResumo = candidatos.map((c) => ({ missionId: c.missionId, score: c.score, requiredAgents: c.capability.requiredAgents }));

  if (candidatos.length === 0) {
    return criarDecisao({
      decisao: DECISOES.WORKFLOW_NOT_IMPLEMENTED,
      motivo: 'nenhum workflow IMPLEMENTED cobre integralmente os dominios roteados — nao ha fallback silencioso para tool parcial (enunciado secao 7)',
      candidatos: candidatosResumo,
      sinais,
    });
  }

  if (possuiAmbiguidade(candidatos)) {
    return criarDecisao({
      decisao: DECISOES.NEEDS_CLARIFICATION,
      motivo: 'mais de um workflow IMPLEMENTED relevante empatou no ranking — nunca escolhido arbitrariamente (enunciado secao 6)',
      candidatos: candidatosResumo,
      sinais,
    });
  }

  const vencedor = candidatos[0];
  return criarDecisao({
    decisao: DECISOES.WORKFLOW,
    motivo: `workflow '${vencedor.missionId}' venceu o ranking deterministico (tiers: intent/entidades/operacoes/capabilities/specificity/contexto)`,
    candidatos: candidatosResumo,
    selecionado: { missionId: vencedor.missionId, requiredAgents: vencedor.capability.requiredAgents },
    sinais,
  });
}

/**
 * Decide o caminho de execucao (DIRECT_TOOL/WORKFLOW/...) a partir do
 * resultado JA calculado de INTENT+ENTITY+OPERATION+ROUTING. Nunca
 * invoca agente/tool/workflow — apenas devolve o envelope de decisao
 * (`isaDecisionModel.js::criarDecisao`) para `isaCore.js` executar.
 */
export function decidir({ intent, entidadesDetectadas = [], operacoesDetectadas = [], decisaoRoteamento, capabilitiesSolicitadas = [] }) {
  const sinais = { intent, entidadesDetectadas, operacoesDetectadas, estadoRoteamento: decisaoRoteamento.estado, capabilitiesSolicitadas };

  if (decisaoRoteamento.estado === ESTADOS_ROTEAMENTO.ROUTED) {
    return decidirDominioUnico(decisaoRoteamento.destinos[0], sinais);
  }

  if (decisaoRoteamento.estado === ESTADOS_ROTEAMENTO.MULTI_DOMAIN) {
    return decidirMultiDominio(decisaoRoteamento.destinos, sinais);
  }

  if (decisaoRoteamento.estado === ESTADOS_ROTEAMENTO.NEEDS_CLARIFICATION) {
    return criarDecisao({
      decisao: DECISOES.NEEDS_CLARIFICATION,
      motivo: decisaoRoteamento.motivo || 'roteamento nao encontrou dominio confiavel',
      candidatos: [],
      sinais,
    });
  }

  // UNSUPPORTED.
  return criarDecisao({
    decisao: DECISOES.UNSUPPORTED,
    motivo: decisaoRoteamento.motivo || 'dominio reconhecido nao e suportado sob ISA',
    candidatos: [],
    sinais,
  });
}
