// ipadFoundation.js — Missao 018 (IPAD Foundation). Delega a
// `agent-os-core::criarFundacaoAgente` (Missao 016; estendida na Missao
// 017 para aceitar `parent` opcional) desde o primeiro dia — nunca teve
// uma fundacao propria/duplicada. Enunciado, secao 2: "Usar a fundacao
// compartilhada de identidade e execucao. Nao criar foundation propria."
import { criarFundacaoAgente } from 'agent-os-core';
import { ACTOR_ID } from './ipadAgent.js';
import { IPAD_ESCOPO } from './ipadScope.js';

export const IPAD_AGENT_ID = 'IPAD';

const fundacao = criarFundacaoAgente({
  agentId: IPAD_AGENT_ID,
  nome: 'Intelligence Patient Agent',
  camada: 'dominio',
  dominio: 'Pacientes (PATIENTS) — cadastro, status, documentos vinculados',
  actorId: ACTOR_ID,
  escopo: IPAD_ESCOPO,
  parent: 'ISA', // enunciado, secao 2 — mesmo mecanismo aditivo ja usado por IWA (Missao 013/017)
  autonomiaAtual: 'LOW',
  autonomiaMaxima: 'LOW',
  versao: 'Missao 018 (fundacao — primeiro agente de dominio criado apos a Missao 017, Network Identity)',
  acaoPadrao: 'consultar_paciente',
  onNegado: (erro) => console.error('[ipad][policy] acesso negado:', erro.message),
});

/**
 * Registra o IPAD no Agent Registry. Idempotente — chamar mais de uma vez
 * retorna o registro existente em vez de lancar.
 *
 * Autonomia (enunciado, secao 2): LOW/LOW, READ-ONLY — nasce no teto,
 * nunca acima (mesma disciplina de IOPS/IESC/ICON em Shadow,
 * `AUTONOMY-MATRIX.md`). Elevar exige uma nova missao de arquitetura +
 * decisao explicita do PO, nunca um ajuste incidental aqui.
 */
export function registrarIPAD() {
  return fundacao.registrar();
}

/**
 * Sincroniza o kill switch em memoria (Agent Registry) com o valor real
 * persistido no banco (`agentes_tecnicos.ativo`) — mesmo padrao de
 * `iopsFoundation.js`/`iescFoundation.js`/`iconFoundation.js`. O banco
 * continua a UNICA fonte de verdade.
 */
export function sincronizarAtivo(ativoNoBanco) {
  return fundacao.sincronizarAtivo(ativoNoBanco);
}

/**
 * Envolve um cliente PocketBase real com o Permission Model do IPAD —
 * qualquer chamada fora de `ipadScope.js` e barrada ANTES de chegar a
 * rede.
 */
export function protegerClienteIpad(pbBase) {
  return fundacao.protegerCliente(pbBase);
}

/**
 * Autoriza, via Policy Layer, UMA execucao de leitura do IPAD.
 * Classificacao fixa em LOW (enunciado secao 2 — "Autonomia inicial: LOW,
 * READ-ONLY"). Lanca PolicyDenyError se o agente estiver inativo ou nao
 * registrado — nunca retorna "sucesso parcial".
 */
export function autorizarExecucaoIpad(acao = 'consultar_paciente') {
  return fundacao.autorizarExecucao(acao);
}
