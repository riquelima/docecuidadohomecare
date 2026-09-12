// iconFoundation.js — Missao 015 (ICON Foundation). Refatorado na Missao
// 016 (Agent Identity Foundation) para delegar a
// `agent-os-core::criarFundacaoAgente` — mesma migracao aplicada a
// `iopsFoundation.js`/`iescFoundation.js`, SEM mudar nenhum comportamento
// observavel: os mesmos 4 nomes de funcao (`registrarICON`,
// `sincronizarAtivo`, `protegerClienteIcon`, `autorizarExecucaoIcon`), e a
// MESMA assinatura PARAMETRIZADA de `autorizarExecucaoIcon(acao =
// 'consultar_contrato')` — unica das tres fundacoes que ja aceitava um
// parametro opcional antes desta missao; a fabrica preserva isso
// (`autorizarExecucao(acao = acaoPadrao)`), nao o torna fixo. Todos os
// testes existentes (`test/iconFoundation.test.js`) passam sem nenhuma
// alteracao.
import { criarFundacaoAgente } from 'agent-os-core';
import { ACTOR_ID } from './iconAgent.js';
import { ICON_ESCOPO } from './iconScope.js';

export const ICON_AGENT_ID = 'ICON';

const fundacao = criarFundacaoAgente({
  agentId: ICON_AGENT_ID,
  nome: 'Intelligence Contratual',
  dominio: 'Contratos, Aditivos, Reajustes (CONTRACTS)',
  actorId: ACTOR_ID,
  escopo: ICON_ESCOPO,
  parent: 'ISA', // Missao 029 (P-027-1): corrige a lacuna registrada na Missao 027/028A - ICON nunca gravava parent no Agent Registry, apesar de ser filho arquitetural de ISA (AGENT-HIERARCHY.md/ARCHITECTURE-BASELINE-V1.md). Puramente aditivo - nenhum teste dependia da ausencia deste campo.
  versao: 'Missao 015 (primeiro agente de dominio operacional real sob a ISA)',
  acaoPadrao: 'consultar_contrato',
  onNegado: (erro) => console.error('[icon][policy] acesso negado:', erro.message),
});

/**
 * Registra o ICON no Agent Registry. Idempotente — chamar mais de uma vez
 * retorna o registro existente em vez de lancar.
 *
 * Autonomia (enunciado da Missao 015, secao 2/8): LOW/LOW — nasce no
 * teto, nunca acima (mesma disciplina de IOPS/IESC em Shadow,
 * `AUTONOMY-MATRIX.md`). Elevar exige uma nova missao de arquitetura +
 * decisao explicita do PO, nunca um ajuste incidental aqui.
 */
export function registrarICON() {
  return fundacao.registrar();
}

/**
 * Sincroniza o kill switch em memoria (Agent Registry) com o valor real
 * persistido no banco (`agentes_tecnicos.ativo`) — mesmo padrao de
 * `iopsFoundation.js::sincronizarAtivo`/`iescFoundation.js::sincronizarAtivo`.
 * O banco continua a UNICA fonte de verdade.
 */
export function sincronizarAtivo(ativoNoBanco) {
  return fundacao.sincronizarAtivo(ativoNoBanco);
}

/**
 * Envolve um cliente PocketBase real com o Permission Model do ICON —
 * qualquer chamada fora do escopo de `iconScope.js` e barrada ANTES de
 * chegar a rede. Usado somente se/quando o bootstrap real (`iconIndex.js`)
 * precisar de acesso direto a alguma collection fora do que os Services
 * reutilizados (`contratosService`/`contratoDocumentoService`) ja cobrem —
 * hoje, nenhuma chamada direta e feita.
 */
export function protegerClienteIcon(pbBase) {
  return fundacao.protegerCliente(pbBase);
}

/**
 * Autoriza, via Policy Layer, UMA execucao de leitura do ICON. Classificacao
 * fixa em LOW (enunciado secao 8 — ICON so pode consultar/localizar/
 * analisar estado/retornar informacoes autorizadas nesta missao). Lanca
 * PolicyDenyError se o agente estiver inativo ou nao registrado — nunca
 * retorna "sucesso parcial".
 */
export function autorizarExecucaoIcon(acao = 'consultar_contrato') {
  return fundacao.autorizarExecucao(acao);
}
