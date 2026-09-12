// iescFoundation.js — Missao 006 (wiring do IESC ao Agent OS Foundation,
// desde o primeiro dia). Refatorado na Missao 016 (Agent Identity
// Foundation) para delegar a `agent-os-core::criarFundacaoAgente` — mesma
// migracao aplicada a `iopsFoundation.js`/`iconFoundation.js`, SEM mudar
// nenhum comportamento observavel: os mesmos 4 nomes de funcao
// (`registrarIESC`, `sincronizarAtivo`, `protegerClienteIesc`,
// `autorizarExecucaoIesc`), a MESMA assinatura de cada uma
// (`autorizarExecucaoIesc()` continua sem parametro, com a MESMA acao
// hardcoded 'analisar_escala_shadow'), e o MESMO payload de registro.
// Todos os testes existentes (`test/iescFoundation.test.js`) passam sem
// nenhuma alteracao.
import { criarFundacaoAgente } from 'agent-os-core';
import { ACTOR_ID } from './iescAgent.js';
import { IESC_ESCOPO } from './iescScope.js';

export const IESC_AGENT_ID = 'IESC';

const fundacao = criarFundacaoAgente({
  agentId: IESC_AGENT_ID,
  nome: 'Intelligence Escalas',
  dominio: 'Planejamento de escala (grade configurada)',
  actorId: ACTOR_ID,
  escopo: IESC_ESCOPO,
  parent: 'ISA', // Missao 029 (P-027-1): mesma correcao aditiva de iconFoundation.js/iopsFoundation.js - IESC e filho de ISA na topologia oficial, mas nunca gravava parent no Registry.
  // Fase 1 (Shadow/read-only), Missao 006. Elevar autonomiaMaxima exige
  // uma nova missao de arquitetura + decisao explicita do PO
  // (docs/ai/AUTONOMY-MATRIX.md) — nunca um ajuste incidental aqui.
  versao: 'Missao 006 (piloto shadow)',
  acaoPadrao: 'analisar_escala_shadow',
  onNegado: (erro) => console.error('[iesc][policy] acesso negado:', erro.message),
});

/**
 * Registra o IESC no Agent Registry. Idempotente — chamar mais de uma vez
 * retorna o registro existente em vez de lancar.
 */
export function registrarIESC() {
  return fundacao.registrar();
}

/**
 * Sincroniza o kill switch em memoria (Agent Registry) com o valor real
 * persistido no banco (`agentes_tecnicos.ativo`) — mesmo padrao de
 * `iopsFoundation.js::sincronizarAtivo`. O banco continua a UNICA fonte de
 * verdade.
 */
export function sincronizarAtivo(ativoNoBanco) {
  return fundacao.sincronizarAtivo(ativoNoBanco);
}

/**
 * Envolve um cliente PocketBase real com o Permission Model do IESC —
 * qualquer chamada fora do escopo de `iescScope.js` (inclusive
 * `agent_fila_analise`/`agent_decisoes_cobertura`, exclusivas do IOPS) e
 * barrada ANTES de chegar a rede.
 */
export function protegerClienteIesc(pbBase) {
  return fundacao.protegerCliente(pbBase);
}

/**
 * Autoriza, via Policy Layer, UMA execucao de analise de escala do IESC.
 * Classificacao fixa em LOW. Lanca PolicyDenyError se o agente estiver
 * inativo ou nao registrado — nunca retorna "sucesso parcial".
 */
export function autorizarExecucaoIesc() {
  return fundacao.autorizarExecucao();
}
