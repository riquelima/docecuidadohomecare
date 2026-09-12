// isaFoundation.js — Missao 011 (ISA Foundation).
//
// Wiring da ISA ao Agent OS Foundation, no MESMO padrao ja usado por
// `iopsFoundation.js`/`iescFoundation.js`: registra o agente no Agent
// Registry, expoe uma funcao de autorizacao via Policy Layer, nada aqui
// toca rede ou dado de negocio.
//
// Diferenca deliberada em relacao a IOPS/IESC: a ISA nao tem escopo de
// collection proprio (nao le/escreve dado de negocio diretamente — ela
// roteia para quem tem, docs/ai/ISA-SPECIFICATION-V2.md) — por isso nao ha
// `isaScope.js`/`protegerClienteIsa()` equivalente. A "acao" da ISA e o
// proprio ato de rotear (LOW, reversivel, nao escreve nada) — exatamente
// como classificado em `docs/ai/AGENT-REGISTRY.md` Parte 2, secao ISA.
//
// camada MAE_OPERACIONAL (unica ocorrencia real desta camada no Agent
// Registry ate esta missao — IRMA e MASTER, ICRM/IPAD/.../IOPS/IFIN sao
// DOMINIO). parent='IRMA' e um metadado livre (spread), absorvido pelo
// mesmo mecanismo ja usado por `versao`/`papelRbac` desde a Missao 006/007
// — nao um campo estrutural novo no agentRegistry.js (nenhuma alteracao de
// codigo la, por desenho, GOVERNANCE-FREEZE.md).
import {
  registrarAgente, obterAgente, definirAtivo, NIVEIS_AUTONOMIA, CAMADAS_AGENTE,
  autorizarExecucaoAutomatica,
} from 'agent-os-core';

export const ISA_AGENT_ID = 'ISA';
export const ISA_ACTOR_ID = 'agente:isa';

/**
 * Registra a ISA no Agent Registry. Idempotente — chamar mais de uma vez
 * (ex.: em testes que reimportam o bootstrap) retorna o registro existente
 * em vez de lancar. autonomiaAtual = autonomiaMaxima = LOW, sempre — esta
 * missao NAO eleva autonomia (enunciado, secao 11: "ISA inicia LOW").
 * Elevar autonomiaMaxima exige uma missao de arquitetura futura + decisao
 * explicita do PO (mesma regra ja em vigor para IOPS/IESC).
 */
export function registrarISA() {
  const existente = obterAgente(ISA_AGENT_ID);
  if (existente) return existente;
  return registrarAgente({
    id: ISA_AGENT_ID,
    nome: 'Intelligence Service Assistencial',
    camada: CAMADAS_AGENTE.MAE_OPERACIONAL,
    dominio: 'Roteamento operacional cross-dominio (nenhum dominio de negocio proprio)',
    autonomiaAtual: NIVEIS_AUTONOMIA.LOW,
    autonomiaMaxima: NIVEIS_AUTONOMIA.LOW,
    ativo: true,
    actorId: ISA_ACTOR_ID,
    parent: 'IRMA',
    papelRbac: 'agente_sistema',
    versao: 'Missao 011 (fundacao — INGRESS/IDENTITY/INTENT/CONTEXT/ROUTING/AGENT INVOCATION/RESPONSE/AUDIT)',
  });
}

/**
 * Sincroniza o kill switch em memoria (Agent Registry) — mesmo padrao de
 * `iopsFoundation.js::sincronizarAtivo`/`iescFoundation.js::sincronizarAtivo`.
 * A ISA ainda nao tem um registro proprio em `agentes_tecnicos` (banco) —
 * esta funcao existe para paridade de contrato com uma missao futura que
 * adicione esse registro; ate la, o kill switch em memoria
 * (`definirAtivo(ISA_AGENT_ID, false)`) e o unico nivel real.
 */
export function sincronizarAtivo(ativoNoBanco) {
  return definirAtivo(ISA_AGENT_ID, ativoNoBanco !== false);
}

/**
 * Autoriza, via Policy Layer, UMA execucao de roteamento da ISA.
 * Classificacao fixa em LOW (unica classificacao valida para o ato de
 * rotear — ver docs/ai/AGENT-REGISTRY.md Parte 2, secao ISA: "rotear e
 * reversivel, nao escreve dado de negocio"). Lanca PolicyDenyError
 * (fail-closed, nunca retorna sucesso parcial) se a ISA estiver inativa ou
 * nao registrada — isso e o proprio mecanismo de "zero bypass" desta
 * fundacao: NENHUMA solicitacao chega a INTENT/CONTEXT/ROUTING sem que
 * esta autorizacao passe primeiro (ver isaCore.js).
 *
 * Missao 031 (Observability + Distributed Trace Foundation, RT-003,
 * enunciado secao 3): CONFIRMADO por leitura direta do codigo (fase
 * DISCOVER desta missao) que, ANTES desta correcao, esta era a fronteira
 * exata onde o correlationId do CANAL (`envelopeCanal.correlationId`,
 * gerado em `channelContract.js`/propagado por `paraIsaIngress`) era
 * SILENCIOSAMENTE substituido por um novo `corr:ISA:<uuid>` — mesmo
 * `payloadBruto.correlationId` ja estando disponivel em `isaCore.js` NO
 * MOMENTO desta chamada (ETAPA 0, antes mesmo do INGRESS oficial). Isto
 * quebrava a rastreabilidade de ponta a ponta logo na PRIMEIRA etapa do
 * pipeline: a auditoria de CANAL (RECEBIDO) e a auditoria de ISA/
 * workflow/steps ficavam sob correlationId DIFERENTES para a MESMA
 * solicitacao, tornando `traceQuery.obterTraceCompleto(correlationId)`
 * incapaz de reconstruir a jornada inteira a partir do id que o canal
 * devolve ao chamador. `correlationId` e agora um parametro OPCIONAL e
 * ADITIVO (mesmo padrao de `policyLayer.js::autorizarExecucaoAutomatica`)
 * — quando ausente, o comportamento e IDENTICO ao de antes desta missao
 * (novo `corr:ISA:<uuid>` gerado, ver `isaFoundation.test.js`/
 * `isaCore.e2e.test.js`, que continuam passando sem alteracao).
 *
 * @param {{ correlationId?: string }} [opts]
 */
export function autorizarExecucaoIsa({ correlationId } = {}) {
  return autorizarExecucaoAutomatica({
    agentId: ISA_AGENT_ID,
    acao: 'rotear_solicitacao',
    nivelAcao: NIVEIS_AUTONOMIA.LOW,
    correlationId,
  });
}
