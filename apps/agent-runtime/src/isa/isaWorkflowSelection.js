// isaWorkflowSelection.js — Missao 022 (Workflow Decision Engine), PD-50,
// enunciado secoes 4 e 5.
//
// Gera candidatos de workflow IMPLEMENTED a partir de INTENT+ENTIDADE+
// OPERACAO+CONTEXTO (roteamento) e aplica um RANKING DETERMINISTICO
// documentado (nunca probabilidade opaca, enunciado secao 4: "nao usar
// probabilidade opaca nesta missao"). Este modulo NUNCA conhece um
// missionId especifico (ex.: 'ICRM_CONTRATO_VIA_PROPOSTA') — ele so
// itera o que `isaWorkflowRegistry.js::listarMissionIds/obterCapacidade`
// devolve (dado), exatamente a mesma garantia de generalidade de
// `isaWorkflowEngine.js` (Missao 021: "nao colocar logica especifica dos
// workflows no selector", enunciado secao 3).
//
// REGRA DE ELEGIBILIDADE (enunciado secao 5 — regra objetiva, registrada,
// nao arbitraria): um workflow so e candidato quando (a) seu capability
// declara `status === 'IMPLEMENTED'` e (b) TODOS os `requiredAgents` do
// workflow estao entre os `agentId` dos destinos ja roteados
// (`decisaoRoteamento.destinos`) — nunca o inverso (um destino roteado
// "sobrando" nao desqualifica o candidato; um requiredAgent FALTANDO
// desqualifica).
//
// RANKING (enunciado secao 4, ordem de prioridade documentada, ver
// tambem docs/ai/WORKFLOW-RANKING.md):
//   1. intent exato (capability.intents inclui o intent classificado)
//   2. quantidade de entidades em comum (capability.entities ∩ entidades
//      detectadas)
//   3. quantidade de operacoes em comum (capability.operations ∩
//      operacoes detectadas)
//   4. quantidade de capabilities em comum (capability.capabilities ∩
//      opts.capabilitiesSolicitadas, quando o chamador informar; vazio
//      por padrao — nunca inventado)
//   5. specificity (campo declarado no capability, maior primeiro)
//   6. contexto: quantidade de requiredAgents do workflow presentes nos
//      destinos ja roteados (sinal REAL e computavel, nunca um campo
//      inventado so para preencher a tabela)
// Cada tier e um numero (nunca um score opaco combinado) — o desempate e
// LEXICOGRAFICO, tier a tier, nesta ordem exata.
import { listarMissionIds, obterCapacidade } from './isaWorkflowRegistry.js';
import { STATUS_WORKFLOW } from './isaWorkflowCapability.js';

function contarComuns(a, b) {
  const setB = new Set(b);
  return a.filter((x) => setB.has(x)).length;
}

function requiredAgentsCobertos(requiredAgents, destinos) {
  const setDestinos = new Set(destinos.map((d) => d.agentId));
  return requiredAgents.length > 0 && requiredAgents.every((a) => setDestinos.has(a));
}

/**
 * Gera a lista de candidatos IMPLEMENTED elegiveis (enunciado secao 5),
 * cada um com seu `capability` e seu vetor de 6 scores de ranking
 * (tiers), ordenados do melhor para o pior (lexicografico, maior
 * primeiro em cada tier; desempate final por `missionId` para
 * determinismo total). Nunca lanca; retorna `[]` quando nenhum workflow
 * IMPLEMENTED cobre os requiredAgents dos destinos ja roteados.
 */
export function gerarCandidatos({ intent, entidadesDetectadas = [], operacoesDetectadas = [], destinos = [], capabilitiesSolicitadas = [] }) {
  const candidatos = [];
  for (const missionId of listarMissionIds()) {
    const capability = obterCapacidade(missionId);
    if (!capability || capability.status !== STATUS_WORKFLOW.IMPLEMENTED) continue;
    if (!requiredAgentsCobertos(capability.requiredAgents, destinos)) continue;

    const tierIntent = capability.intents.includes(intent) ? 1 : 0;
    const tierEntidades = contarComuns(capability.entities, entidadesDetectadas);
    const tierOperacoes = contarComuns(capability.operations, operacoesDetectadas);
    const tierCapabilities = contarComuns(capability.capabilities, capabilitiesSolicitadas);
    const tierSpecificity = capability.specificity;
    const tierContexto = capability.requiredAgents.filter((a) => destinos.some((d) => d.agentId === a)).length;

    candidatos.push({
      missionId,
      capability,
      score: [tierIntent, tierEntidades, tierOperacoes, tierCapabilities, tierSpecificity, tierContexto],
    });
  }

  candidatos.sort((x, y) => {
    for (let i = 0; i < x.score.length; i += 1) {
      if (y.score[i] !== x.score[i]) return y.score[i] - x.score[i];
    }
    return x.missionId.localeCompare(y.missionId); // desempate final, deterministico
  });

  return Object.freeze(candidatos.map((c) => Object.freeze({ ...c, score: Object.freeze([...c.score]) })));
}

/**
 * Decide se, entre os candidatos ja ordenados, ha ambiguidade real
 * (enunciado secao 6 — "quando houver mais de UMA alternativa
 * relevante... NUNCA escolher arbitrariamente"). "Relevante" e definido
 * aqui de forma objetiva: um segundo candidato cujo vetor de score
 * EMPATA EXATAMENTE, tier a tier, com o do melhor colocado, e
 * indistinguivel do vencedor — nesse caso, ha ambiguidade.
 */
export function possuiAmbiguidade(candidatos) {
  if (candidatos.length < 2) return false;
  const melhor = candidatos[0].score;
  return candidatos.slice(1).some((c) => c.score.every((v, i) => v === melhor[i]));
}
