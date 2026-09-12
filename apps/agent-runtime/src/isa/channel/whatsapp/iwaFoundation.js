// iwaFoundation.js — Missao 013 (IWA + WhatsApp). Migrado nesta forma para
// `agent-os-core::criarFundacaoAgente` na Missao 017 (Network Identity +
// IWA Factory Migration, secao 6) — mesma fabrica ja usada por
// IOPS/IESC/ICON desde a Missao 016. Fecha PD-43.
//
// A fabrica foi ESTENDIDA na Missao 017 para acomodar o IWA (nao o
// contrario): `criarFundacaoAgente` agora aceita `escopo` OPCIONAL e um
// `parent` opcional (ver `agent-os-core/src/agentFoundationFactory.js`).
// O IWA continua sem escopo de dominio e sem cliente PocketBase proprio
// (nunca escreve/le collection de negocio diretamente — so encaminha
// mensagens normalizadas para a ISA), entao ele e chamado SEM `escopo` —
// o objeto retornado pela fabrica, nesse caso, nao expoe `protegerCliente`,
// exatamente como este arquivo nunca exportou nada parecido antes desta
// migracao. `parent: 'ISA'` e passado explicitamente — metadado livre no
// Agent Registry, mesmo mecanismo ja usado por `isaFoundation.js`
// (`parent: 'IRMA'`) desde a Missao 011 — nenhuma mudanca em
// `agentRegistry.js`.
//
// COMPORTAMENTO OBSERVAVEL IDENTICO ao arquivo pre-Missao-017: prova por
// teste — `test/iwaFoundation.test.js` (Missao 013, 7 testes) passa SEM
// NENHUMA LINHA ALTERADA contra esta versao. `registrarIWA`/
// `sincronizarAtivo`/`autorizarExecucaoIwa` preservam nome, assinatura
// (zero parametro, igual ao original) e resultado exatos:
//   - `registrarIWA()` continua produzindo camada='especialista',
//     autonomiaAtual/Maxima='LOW', parent='ISA', ativo=true, idempotente.
//   - `sincronizarAtivo(ativoNoBanco)` continua sendo o kill switch em
//     memoria (mesma semantica de `definirAtivo`).
//   - `autorizarExecucaoIwa()` continua fail-closed (PolicyDenyError) se
//     nao registrado ou inativo, com a MESMA acao fixa
//     'processar_mensagem_whatsapp' (nunca parametrizavel — o enunciado
//     original desta funcao nunca aceitou argumento; preservado passando
//     `acaoPadrao` para a fabrica e nunca chamando `autorizarExecucao(acao)`
//     com argumento).
import { criarFundacaoAgente, CAMADAS_AGENTE, NIVEIS_AUTONOMIA } from 'agent-os-core';

export const IWA_AGENT_ID = 'IWA';
export const IWA_ACTOR_ID = 'agente:iwa';

const fundacao = criarFundacaoAgente({
  agentId: IWA_AGENT_ID,
  nome: 'Intelligence WhatsApp Agent',
  camada: CAMADAS_AGENTE.ESPECIALISTA,
  dominio: 'omnichannel (canal WhatsApp — nenhum dominio de negocio proprio)',
  actorId: IWA_ACTOR_ID,
  parent: 'ISA',
  autonomiaAtual: NIVEIS_AUTONOMIA.LOW,
  autonomiaMaxima: NIVEIS_AUTONOMIA.LOW,
  versao: 'Missao 013 (fundacao — webhook inbound/outbound sobre o Channel Adapter da Missao 012); migrado para criarFundacaoAgente na Missao 017 (PD-43)',
  acaoPadrao: 'processar_mensagem_whatsapp',
});

/**
 * Registra o IWA no Agent Registry. Idempotente (mesma semantica de
 * antes). autonomiaAtual = autonomiaMaxima = LOW, sempre.
 */
export function registrarIWA() {
  return fundacao.registrar();
}

/**
 * Rollback/kill switch — mesmo padrao em memoria de sempre.
 * `sincronizarAtivo(false)` e o mecanismo real de rollback: desativa o
 * IWA e faz `autorizarExecucaoIwa()` negar toda nova mensagem a partir da
 * proxima chamada, sem derrubar nenhum processo.
 */
export function sincronizarAtivo(ativoNoBanco) {
  return fundacao.sincronizarAtivo(ativoNoBanco);
}

/**
 * Autoriza, via Policy Layer, UM recebimento/processamento de mensagem
 * pelo IWA. Classificacao fixa em LOW. Lanca `PolicyDenyError`
 * (fail-closed) se o IWA estiver inativo ou nao registrado — zero bypass,
 * comportamento identico ao arquivo pre-Missao-017.
 */
export function autorizarExecucaoIwa() {
  return fundacao.autorizarExecucao();
}
