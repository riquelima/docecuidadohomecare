// iopsFoundation.js — Missao 005 (wiring do IOPS ao Agent OS Foundation).
// Refatorado na Missao 016 (Agent Identity Foundation) para delegar a
// `agent-os-core::criarFundacaoAgente` — ELIMINA a duplicacao de wiring
// que existia identica em `iescFoundation.js`/`iconFoundation.js`, SEM
// mudar nenhum comportamento observavel: os mesmos 4 nomes de funcao
// (`registrarIOPS`, `sincronizarAtivo`, `protegerClienteIops`,
// `autorizarExecucaoIops`), a MESMA assinatura de cada uma
// (`autorizarExecucaoIops()` continua sem parametro, com a MESMA acao
// hardcoded 'avaliar_cobertura_shadow'), e o MESMO payload de registro
// (nome/dominio/autonomia/actorId/escopo/papelRbac/versao, byte-a-byte
// identicos aos valores originais desta missao). Todos os testes
// existentes (`test/iopsFoundation.test.js`) passam sem nenhuma alteracao
// — ver docs/ai/AGENT-IDENTITY-FOUNDATION.md para a prova.
//
// Deliberadamente SEM import de `./pocketbaseClientOverride.js`/`./env.js`
// — mesmo racional de testabilidade ja aplicado na Missao 004: este
// arquivo e puro wiring, nada aqui toca rede.
//
// `iopsAgent.js` (nucleo de decisao, testado e validado na Missao 004,
// GATE 4) NAO e alterado por esta missao — este arquivo so decide QUEM
// pode chamá-lo e COM QUE cliente (protegido), nunca reimplementa nem
// intercepta a logica de decisao em si.
import { criarFundacaoAgente } from 'agent-os-core';
import { ACTOR_ID } from './iopsAgent.js';
import { IOPS_ESCOPO } from './iopsScope.js';

export const IOPS_AGENT_ID = 'IOPS';

const fundacao = criarFundacaoAgente({
  agentId: IOPS_AGENT_ID,
  nome: 'Intelligence Operacoes/Cobertura',
  dominio: 'Cobertura de plantao (escalas/substituicao)',
  actorId: ACTOR_ID,
  escopo: IOPS_ESCOPO,
  parent: 'ISA', // Missao 029 (P-027-1): mesma correcao aditiva de iconFoundation.js/iescFoundation.js - IOPS e filho de ISA na topologia oficial, mas nunca gravava parent no Registry.
  // Fase 1 (Shadow), Missao 004/005. Elevar autonomiaMaxima exige uma
  // nova missao de arquitetura + decisao explicita do PO
  // (docs/ai/AUTONOMY-MATRIX.md §3) — nunca um ajuste incidental aqui.
  versao: 'Missao 004 (piloto) + Missao 005 (fundacao)',
  acaoPadrao: 'avaliar_cobertura_shadow',
  onNegado: (erro) => console.error('[iops][policy] acesso negado:', erro.message),
});

/**
 * Registra o IOPS no Agent Registry. Idempotente — chamar mais de uma vez
 * (ex.: em testes que reimportam o bootstrap) retorna o registro existente
 * em vez de lancar.
 */
export function registrarIOPS() {
  return fundacao.registrar();
}

/**
 * Sincroniza o kill switch em memoria (Agent Registry) com o valor real
 * persistido no banco (`agentes_tecnicos.ativo`, Missao 004). O banco
 * continua a UNICA fonte de verdade — esta funcao so mantem o registro
 * local coerente com ele, nunca o contrario.
 */
export function sincronizarAtivo(ativoNoBanco) {
  return fundacao.sincronizarAtivo(ativoNoBanco);
}

/**
 * Envolve um cliente PocketBase real com o Permission Model do IOPS —
 * qualquer chamada fora do escopo de `iopsScope.js` e barrada ANTES de
 * chegar a rede. `iopsAgent.js` continua chamando `pb.collection(x).
 * metodo()` exatamente como antes; so a referencia de `pb` passada a ele
 * muda, de cliente cru para cliente protegido.
 */
export function protegerClienteIops(pbBase) {
  return fundacao.protegerCliente(pbBase);
}

/**
 * Autoriza, via Policy Layer, UMA execucao de processamento de fila do
 * IOPS. Classificacao fixa em LOW (unica classificacao valida para o
 * escopo desta missao — ver docs/ai/AUTONOMY-MATRIX.md). Lanca
 * PolicyDenyError (nunca retorna "sucesso parcial") se o agente estiver
 * inativo ou nao registrado.
 */
export function autorizarExecucaoIops() {
  return fundacao.autorizarExecucao();
}
