// iwaHandoff.js — Missao 014, secao 4: HUMAN HANDOFF.
//
// Contrato MINIMO para IWA -> ISA -> HUMANO (enunciado: "nao implementar
// atendimento humano completo se nao existir infraestrutura" — mesma
// restricao ja respeitada na Missao 013, seccao 10, agora enriquecida com
// o contrato completo pedido: motivo, prioridade, contexto transferido,
// agente responsavel, estado da conversa, retorno ao agente, auditoria).
//
// Deliberadamente SEPARADO de `agent-os-core/approvalLayer.js` (Missao
// 007) — approvalLayer registra um PEDIDO DE APROVACAO DE ACAO (HIGH/
// CRITICAL excedendo autonomia do agente); iwaHandoff registra que uma
// CONVERSA precisa de atencao humana. Sao conceitos diferentes: nenhuma
// linha deste modulo concede execucao de acao nem eleva a autonomia de
// nenhum agente (enunciado NAO FAZER: "nao aumentar autonomia da ISA").
// Mesmo padrao de ciclo de vida em memoria de processo de
// `approvalLayer.js` (v0 — promover para collection real e trabalho de
// uma missao futura, quando houver infraestrutura real de atendimento).
import { randomUUID } from 'node:crypto';

// Missao 029 (P0 Hardening, RT-002): campos ADITIVOS `agentId`,
// `alertaStatus`, `alertaDetalhe`, `resolucao` + o setter
// `registrarResultadoAlerta`. Fecha o achado de que um handoff aberto
// nunca tinha alerta real associado (ver `iwaHandoffAlert.js` para o
// dispatcher que efetivamente envia a notificacao — este arquivo
// continua sendo SOMENTE o registro/ciclo de vida, nunca a notificacao
// em si, mesma separacao ja praticada entre `isaAudit.js` e
// `channelAudit.js`).

import { STATUS_ALERTA } from './iwaHandoffAlert.js';

export { STATUS_ALERTA };

export const ESTADOS_HANDOFF = Object.freeze({
  ABERTO: 'ABERTO',
  EM_ATENDIMENTO: 'EM_ATENDIMENTO',
  RESOLVIDO: 'RESOLVIDO',
  RETORNADO_AO_AGENTE: 'RETORNADO_AO_AGENTE',
});

export const PRIORIDADES_HANDOFF = Object.freeze(['BAIXA', 'MEDIA', 'ALTA', 'CRITICA']);

const handoffs = new Map(); // handoffId -> registro (mutavel internamente, nunca exposto sem congelar)

// Missao 030 (Operational State Foundation, enunciado secao 9) — mirror
// persistente OPT-IN (`handoffStore.js::criarMirrorHandoff`), fire-and-
// forget. O Map acima PERMANECE a fonte de verdade sincrona (zero
// regressao); nenhuma chamada aqui e aguardada pelo retorno das funcoes
// publicas, mesmo padrao ja usado em `isaAudit.js`/`channelAudit.js`/
// `isaWorkflowAudit.js`.
let mirrorPersistente = null;

/** Injeta o mirror persistente (ex.: `criarMirrorHandoff(pb)`). `null` desativa (default). */
export function definirMirrorPersistente(mirror) {
  mirrorPersistente = mirror || null;
}

function espelharSeConfigurado(registro) {
  if (!mirrorPersistente) return;
  Promise.resolve(mirrorPersistente.espelhar(registro)).catch(() => {});
}

function agoraISO() {
  return new Date().toISOString();
}

function congelarCopia(registro) {
  return Object.freeze({ ...registro, contextoTransferido: Object.freeze({ ...registro.contextoTransferido }) });
}

/**
 * Abre um handoff. NUNCA executa nem resolve nada por conta propria —
 * apenas registra o pedido com todos os campos exigidos pelo enunciado.
 * `prioridade` fora de `PRIORIDADES_HANDOFF` lanca (fail-closed —
 * nunca aceita uma prioridade nao reconhecida silenciosamente).
 */
export function solicitarHandoff({ correlationId, motivo, prioridade = 'MEDIA', contextoTransferido = {}, canal, waId, agentId = null }) {
  if (!correlationId || !motivo) {
    throw new Error('iwaHandoff.solicitarHandoff: correlationId e motivo sao obrigatorios');
  }
  if (!PRIORIDADES_HANDOFF.includes(prioridade)) {
    throw new Error(`iwaHandoff.solicitarHandoff: prioridade invalida '${prioridade}'`);
  }
  const handoffId = `handoff:${randomUUID()}`;
  const registro = {
    handoffId,
    correlationId,
    agentId: agentId || null, // Missao 029 (RT-002) — agente/dominio de origem do pedido de handoff, para o alerta e para o quadro operacional
    motivo,
    prioridade,
    canal: canal || 'whatsapp',
    waId: waId || null,
    contextoTransferido,
    estadoConversa: ESTADOS_HANDOFF.ABERTO,
    agenteResponsavel: null,
    retornoAoAgente: null,
    resolucao: null, // Missao 029 (RT-002) — nota de resolucao humana, preenchida em resolverHandoff
    alertaStatus: 'PENDENTE', // Missao 029 (RT-002) — PENDENTE ate o dispatcher (iwaHandoffAlert.js) tentar o envio
    alertaDetalhe: null,
    criadoEm: agoraISO(),
    atualizadoEm: agoraISO(),
  };
  handoffs.set(handoffId, registro);
  const copia = congelarCopia(registro);
  espelharSeConfigurado(copia);
  return copia;
}

/** Atribui um responsavel humano — nunca cria o handoff (deve existir). */
export function atribuirHandoff(handoffId, agenteResponsavel) {
  const registro = handoffs.get(handoffId);
  if (!registro) throw new Error(`iwaHandoff.atribuirHandoff: handoff '${handoffId}' nao encontrado`);
  if (!agenteResponsavel) throw new Error('iwaHandoff.atribuirHandoff: agenteResponsavel e obrigatorio');
  registro.agenteResponsavel = agenteResponsavel;
  registro.estadoConversa = ESTADOS_HANDOFF.EM_ATENDIMENTO;
  registro.atualizadoEm = agoraISO();
  const copia = congelarCopia(registro);
  espelharSeConfigurado(copia);
  return copia;
}

/**
 * Encerra o handoff, opcionalmente devolvendo a conversa ao agente
 * automatico (`retornoAoAgente: true`) — o "retorno ao agente" exigido
 * pelo enunciado. Nunca reabre um handoff ja resolvido.
 */
export function resolverHandoff(handoffId, { retornoAoAgente = false, resolucao = null } = {}) {
  const registro = handoffs.get(handoffId);
  if (!registro) throw new Error(`iwaHandoff.resolverHandoff: handoff '${handoffId}' nao encontrado`);
  registro.estadoConversa = retornoAoAgente ? ESTADOS_HANDOFF.RETORNADO_AO_AGENTE : ESTADOS_HANDOFF.RESOLVIDO;
  registro.retornoAoAgente = !!retornoAoAgente;
  registro.resolucao = resolucao || null; // Missao 029 (RT-002) — nota humana opcional sobre a resolucao
  registro.atualizadoEm = agoraISO();
  const copia = congelarCopia(registro);
  espelharSeConfigurado(copia);
  return copia;
}

/**
 * Registra o RESULTADO do envio do alerta (Missao 029, RT-002) — nunca o
 * dispara. O disparo real e responsabilidade exclusiva de
 * `iwaHandoffAlert.js::criarDispatcherAlertaHandoff().enviar()`; esta
 * funcao apenas persiste o resultado no registro do handoff, para que o
 * quadro operacional (`listarHandoffs()`) sempre mostre se o alerta foi
 * de fato enviado, falhou, ou nunca foi configurado.
 */
export function registrarResultadoAlerta(handoffId, { status, detalhe = null } = {}) {
  const registro = handoffs.get(handoffId);
  if (!registro) throw new Error(`iwaHandoff.registrarResultadoAlerta: handoff '${handoffId}' nao encontrado`);
  if (!Object.values(STATUS_ALERTA).includes(status)) {
    throw new Error(`iwaHandoff.registrarResultadoAlerta: status de alerta invalido '${status}'`);
  }
  registro.alertaStatus = status;
  registro.alertaDetalhe = detalhe || null;
  registro.atualizadoEm = agoraISO();
  const copia = congelarCopia(registro);
  espelharSeConfigurado(copia);
  return copia;
}

export function obterHandoff(handoffId) {
  const registro = handoffs.get(handoffId);
  return registro ? congelarCopia(registro) : null;
}

export function listarHandoffs() {
  return Array.from(handoffs.values()).map(congelarCopia);
}

/**
 * Deriva a prioridade de um handoff a partir do(s) dominio(s) roteados
 * pela ISA (Missao 011, inalterado) — heuristica DOCUMENTADA, nao
 * inventada como regra de negocio: dominios com implicacao financeira
 * ou contratual direta sao ALTA, os demais MEDIA. Nunca CRITICA
 * automaticamente (CRITICA fica reservada para escalonamento manual
 * futuro — esta fundacao nunca classifica sozinha algo como CRITICA).
 */
export function derivarPrioridade(dominios = []) {
  const altos = ['FINANCE', 'CONTRACTS'];
  return dominios.some((d) => altos.includes(d)) ? 'ALTA' : 'MEDIA';
}

/** Uso exclusivo de teste — limpa todos os handoffs em memoria. */
export function _resetParaTeste() {
  handoffs.clear();
  mirrorPersistente = null;
}
