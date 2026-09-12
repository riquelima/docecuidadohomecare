// icrmFoundation.js — Missao 019 (ICRM Foundation). Delega a
// `agent-os-core::criarFundacaoAgente` (Missao 016; estendida na Missao
// 017 para aceitar `parent` opcional) desde o primeiro dia — nunca teve
// uma fundacao propria/duplicada. Enunciado, secao 2: "Usar
// `criarFundacaoAgente`. Nao criar foundation especifica."
import { criarFundacaoAgente } from 'agent-os-core';
import { ACTOR_ID } from './icrmAgent.js';
import { ICRM_ESCOPO } from './icrmScope.js';

export const ICRM_AGENT_ID = 'ICRM';

const fundacao = criarFundacaoAgente({
  agentId: ICRM_AGENT_ID,
  nome: 'Intelligence CRM',
  camada: 'dominio',
  dominio: 'CRM (Leads, Estudo Comercial, Propostas, Follow-up)',
  actorId: ACTOR_ID,
  escopo: ICRM_ESCOPO,
  parent: 'ISA', // enunciado, secao 1 — topologia IRMA -> ISA -> ICRM -> Tools/Services -> Salutis Core
  autonomiaAtual: 'LOW',
  autonomiaMaxima: 'LOW',
  versao: 'Missao 019 (fundacao do dominio comercial)',
  acaoPadrao: 'consultar_lead',
  onNegado: (erro) => console.error('[icrm][policy] acesso negado:', erro.message),
});

/**
 * Registra o ICRM no Agent Registry. Idempotente — chamar mais de uma vez
 * retorna o registro existente em vez de lancar.
 *
 * Autonomia (enunciado, secao 1): LOW/LOW, READ-ONLY — nasce no teto,
 * nunca acima (mesma disciplina de IOPS/IESC/ICON/IPAD em Shadow/LOW,
 * `AUTONOMY-MATRIX.md`). Elevar exige uma nova missao de arquitetura +
 * decisao explicita do PO, nunca um ajuste incidental aqui.
 */
export function registrarICRM() {
  return fundacao.registrar();
}

/**
 * Sincroniza o kill switch em memoria (Agent Registry) com o valor real
 * persistido no banco (`agentes_tecnicos.ativo`) — mesmo padrao de
 * `iconFoundation.js`/`ipadFoundation.js`. O banco continua a UNICA fonte
 * de verdade.
 */
export function sincronizarAtivo(ativoNoBanco) {
  return fundacao.sincronizarAtivo(ativoNoBanco);
}

/**
 * Envolve um cliente PocketBase real com o Permission Model do ICRM —
 * qualquer chamada fora de `icrmScope.js` e barrada ANTES de chegar a
 * rede.
 */
export function protegerClienteIcrm(pbBase) {
  return fundacao.protegerCliente(pbBase);
}

/**
 * Autoriza, via Policy Layer, UMA execucao de leitura do ICRM.
 * Classificacao fixa em LOW (enunciado secao 1 — "Autonomia inicial: LOW,
 * READ-ONLY"). Lanca PolicyDenyError se o agente estiver inativo ou nao
 * registrado — nunca retorna "sucesso parcial".
 */
export function autorizarExecucaoIcrm(acao = 'consultar_lead') {
  return fundacao.autorizarExecucao(acao);
}
