// channelAudit.js — Missao 012 (Omnichannel Foundation), secao 9: AUDITORIA
// (nivel de CANAL — complementa, nunca substitui, `isa/isaAudit.js` da
// Missao 011, que audita o nivel ISA a partir do INGRESS ja normalizado).
//
// Por que uma trilha separada: varios desfechos do enunciado (secao 8/10 —
// autenticacao negada, replay/duplicata, rate limit excedido, entrada
// invalida no CONTRATO DE CANAL) acontecem ANTES de qualquer chamada a
// `isaCore.processarSolicitacao` — logo antes de `isaAudit.registrarAuditoria`
// sequer ser alcancavel (que exige `intent`/`route` ja resolvidos). Sem
// esta trilha, uma tentativa negada no proprio canal (ex.: token invalido)
// nao deixaria NENHUM registro auditavel — violando a secao 9 do
// enunciado ("registrar entrada, canal, identidade, ..., erros,
// timestamps, correlationId" para TODA entrada, nao so as que chegam a
// ISA).
//
// Mesmo padrao em memoria de `isaAudit.js`/`approvalLayer.js`. LGPD
// (enunciado secao 8): esta trilha NUNCA grava o conteudo de `message` —
// apenas metadados (tamanho, se ha anexos) — mesma disciplina que
// `isaAudit.js` ja aplica (nunca grava o texto da mensagem, so
// intent/route resumidos).
//
// Missao 031 (Observability + Distributed Trace Foundation, RT-003):
// o sink persistente passou a encaminhar tambem `turn` (ja existente
// no registro em memoria desde a Missao 025, antes descartado na
// fronteira do sink) - necessario para reconstruir a ordem causal de
// turnos de uma sessao a partir do trace persistido, sem depender so
// de timestamp (enunciado secao 6, ORDERING).
import { randomUUID } from 'node:crypto';

export const EVENTOS_AUDITORIA_CANAL = Object.freeze({
  RECEBIDO: 'RECEBIDO',
  ENTRADA_INVALIDA: 'ENTRADA_INVALIDA',
  AUTENTICACAO_NEGADA: 'AUTENTICACAO_NEGADA',
  LIMITE_EXCEDIDO: 'LIMITE_EXCEDIDO',
  DUPLICATA: 'DUPLICATA',
  PROCESSADO_ISA: 'PROCESSADO_ISA',
  // Missao 013 (IWA + WhatsApp) — adicoes ADITIVAS (nenhum valor acima foi
  // removido/renomeado): cobrem o lado OUTBOUND (ISA -> IWA -> provider,
  // que a Missao 012 nao tinha, pois o adapter API e sincrono) e o
  // recebimento de callbacks de STATUS de entrega (sent/delivered/read/
  // failed), que nao existiam no canal API/HTTP da Missao 012.
  STATUS_RECEBIDO: 'STATUS_RECEBIDO',
  OUTBOUND_ENVIADO: 'OUTBOUND_ENVIADO',
  OUTBOUND_FALHA: 'OUTBOUND_FALHA',
  ESCALONAMENTO_HUMANO: 'ESCALONAMENTO_HUMANO',
  // Missao 014 (WhatsApp Production Readiness + Identity) — adicao
  // ADITIVA (nenhum valor acima alterado): gate de autorizacao de canal
  // (`iwaAuthorization.js`) negando por status de identidade (ambiguo/
  // desabilitado/nao autorizado) ANTES de qualquer chamada a ISA.
  AUTORIZACAO_NEGADA: 'AUTORIZACAO_NEGADA',
  // Missao 025 (ISA Conversational Runtime + Session Real) — adicoes
  // ADITIVAS (nenhum valor acima alterado): ciclo de vida de sessao
  // conversacional real, distinto de PROCESSADO_ISA (que continua
  // cobrindo cada TURNO processado pela ISA).
  SESSAO_ENCERRADA: 'SESSAO_ENCERRADA',
  SESSAO_RESETADA: 'SESSAO_RESETADA',
});

const CAMPOS_OBRIGATORIOS = Object.freeze(['channel', 'evento', 'correlationId']);

const registro = new Map(); // auditId -> entrada congelada
const porCorrelationId = new Map(); // correlationId -> [auditId, ...]

// Missao 030 (Operational State Foundation, RT-001). Mesmo padrao de
// `isaAudit.js::definirSinkPersistente` - sink opt-in, fire-and-forget,
// nunca muda o comportamento sincrono default deste modulo.
let sinkPersistente = null;

/** Injeta (ou remove, passando null) um sink persistente - ver docs/ai/AGENT-AUDIT-PERSISTENCE.md. */
export function definirSinkPersistente(sink) {
  sinkPersistente = sink;
}

function agoraISO() {
  return new Date().toISOString();
}

/**
 * Registra um evento de auditoria de CANAL. Campos: channel,
 * channelMessageId, messageId, correlationId, evento (ver
 * EVENTOS_AUDITORIA_CANAL), identidadeStatus (string curta — nunca o
 * objeto de identidade completo, para nao duplicar dado sensivel em duas
 * trilhas), mensagemMetadata ({tamanho, temAnexos} — NUNCA o texto),
 * resultado, erro, auditRefIsa (auditId de `isaAudit.js`, quando o fluxo
 * chegou ate la), timestamp.
 *
 * Missao 025 (ISA Conversational Runtime + Session Real) — 3 campos
 * OPCIONAIS/ADITIVOS (default `null`, nenhum chamador anterior a esta
 * missao passa qualquer um deles): `sessionId`, `turn` (numero do turno
 * apos este evento), `referenciasContextoUsadas` (CONTAGEM apenas —
 * nunca o conteudo das referencias — de quantas referencias de sessao
 * foram reusadas para preencher argumentos deste turno).
 *
 * Fail-closed: `channel`, `evento` e `correlationId` sao obrigatorios.
 */
export function registrarAuditoriaCanal(entrada) {
  for (const campo of CAMPOS_OBRIGATORIOS) {
    if (!entrada[campo]) {
      throw new Error(`channelAudit.registrarAuditoriaCanal: campo obrigatorio ausente: '${campo}'`);
    }
  }
  if (!Object.values(EVENTOS_AUDITORIA_CANAL).includes(entrada.evento)) {
    throw new Error(`channelAudit.registrarAuditoriaCanal: evento invalido '${entrada.evento}'`);
  }

  const registroCongelado = Object.freeze({
    auditId: `isa:channel-audit:${randomUUID()}`,
    channel: entrada.channel,
    channelMessageId: entrada.channelMessageId ?? null,
    messageId: entrada.messageId ?? null,
    correlationId: entrada.correlationId,
    evento: entrada.evento,
    identidadeStatus: entrada.identidadeStatus ?? null,
    mensagemMetadata: Object.freeze({ ...(entrada.mensagemMetadata || {}) }),
    resultado: entrada.resultado ?? null,
    erro: entrada.erro ?? null,
    auditRefIsa: entrada.auditRefIsa ?? null,
    // Missao 025 — ver comentario acima.
    sessionId: entrada.sessionId ?? null,
    turn: entrada.turn ?? null,
    referenciasContextoUsadas: entrada.referenciasContextoUsadas ?? null,
    timestamp: entrada.timestamp || agoraISO(),
  });

  registro.set(registroCongelado.auditId, registroCongelado);
  const lista = porCorrelationId.get(registroCongelado.correlationId) || [];
  lista.push(registroCongelado.auditId);
  porCorrelationId.set(registroCongelado.correlationId, lista);

  if (sinkPersistente) {
    sinkPersistente.enviar({
      source: 'CHANNEL',
      agentId: null,
      actorId: registroCongelado.identidadeStatus,
      correlationId: registroCongelado.correlationId,
      workflowId: null,
      stepId: null,
      tool: null,
      channel: registroCongelado.channel,
      evento: registroCongelado.evento,
      status: null,
      businessOutcome: null,
      metadata: {
        mensagemMetadata: registroCongelado.mensagemMetadata,
        auditRefIsa: registroCongelado.auditRefIsa,
        sessionId: registroCongelado.sessionId,
        // Missao 031 (RT-003) — ja existia no registro em memoria,
        // agora tambem encaminhado ao sink persistente.
        turn: registroCongelado.turn,
        referenciasContextoUsadas: registroCongelado.referenciasContextoUsadas,
      },
      occurredAt: registroCongelado.timestamp,
    }).catch(() => {});
  }

  return registroCongelado;
}

export function obterAuditoriaCanal(auditId) {
  return registro.get(auditId) || null;
}

export function listarAuditoriasCanalPorCorrelationId(correlationId) {
  return (porCorrelationId.get(correlationId) || []).map((id) => registro.get(id));
}

export function listarAuditoriasCanal() {
  return Array.from(registro.values());
}

/** Uso exclusivo de teste — limpa todo o registro em memoria. */
export function _resetParaTeste() {
  registro.clear();
  porCorrelationId.clear();
  sinkPersistente = null;
}
