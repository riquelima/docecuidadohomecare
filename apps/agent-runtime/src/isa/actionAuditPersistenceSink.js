// actionAuditPersistenceSink.js — Missao 048, Parte A (Direct Write Audit
// Integrity).
//
// ACHADO REAL (nao presumido — confirmado por leitura direta de codigo
// antes de qualquer implementacao, ver docs/ai/MISSAO-048-RELATORIO-FINAL.md
// § AUDIT INTEGRITY): a Missao 042 (Gate 2) ja resolveu a metade estrutural
// deste problema — `salutisAgentAdapter.js::executarAcaoDeAgente` (o UNICO
// ponto por onde toda acao de agente passa, direta OU roteada por
// `isaOrchestration.js`/`isaWorkflowEngine.js` — ambas convergem ali) ja
// emite um envelope de auditoria de ACAO (`ActionAuditSink`, WHO/WHAT/
// TARGET/RESULT/OUTCOME/CORRELATION/IDEMPOTENCY/WHEN) para TODA execucao,
// sucesso, falha e replay de cache. Isso ja cobre por igual invocacao
// direta e conversacional — NAO existe, e nunca existiu desde a Missao 042,
// nenhuma escrita que escape desse rastro em memoria.
//
// O GAP REAL (confirmado por grep — `definirActionAuditSink` nunca e
// chamado em nenhum bootstrap real do Agent Runtime) e outro, mais estreito
// e mais barato de corrigir do que "escrita sem auditoria": o
// `ActionAuditSink` fica preso ao default em memoria
// (`criarActionAuditSinkMemoria`, agent-os-core) — ao contrario dos outros
// 3 modulos de auditoria (`isaAudit`/`channelAudit`/`isaWorkflowAudit`, que
// JA tem `definirSinkPersistente` ligado em `isaRealApiBootstrap.mjs`), o
// rastro de auditoria de ACAO se perde a cada restart do processo e nunca e
// consultavel fora da memoria do processo em execucao.
//
// Este arquivo fecha esse gap especifico, aditivamente: um adaptador que
// implementa a interface exigida por `agent-os-core::definirActionAuditSink`
// (`{registrar(entrada)}`) e traduz o envelope de ACAO (formato proprio de
// `salutisAgentAdapter.js`) para o formato GENERICO ja aceito por
// `agentAuditStore.js::gravarAgentAudit` (o MESMO usado por isaAudit/
// channelAudit) — REUSA a MESMA collection `agent_audit` (migration 234,
// ja com RBAC concedido para a conta tecnica da ISA, a mesma injetada
// aqui — nenhuma migration nova, nenhuma mudanca de RBAC) em vez de criar
// uma segunda collection ou um segundo mecanismo de persistencia.
//
// `source: 'ACTION'` distingue esta origem das demais (`ISA`/`CHANNEL`/
// `WORKFLOW_STEP`/`WORKFLOW_SUMMARY`, ja em uso) — permite consultar
// `agent_audit` filtrando por origem sem ambiguidade. Nunca grava
// `args`/`dados` brutos (o proprio envelope de `ActionAuditSink` ja garante
// isso — so recebe `payloadFingerprint`, um hash, nunca o payload; ver
// `salutisAgentAdapter.js::construirEnvelopeAuditoriaAcao`).
//
// Falha deste sink (rede, PocketBase indisponivel) NUNCA propaga —
// `registrarAuditoriaAcao` (agent-os-core) ja envolve toda chamada a
// `sink.registrar(...)` em try/catch antes deste modulo existir; este
// arquivo tambem nunca lanca por si so, para o caso de um chamador futuro
// invocar `registrar` diretamente sem essa protecao (mesma disciplina ja
// documentada em `agentAuditStore.js::criarSinkAgentAudit`).
import { gravarAgentAudit } from './agentAuditStore.js';

/**
 * Cria o ActionAuditSink persistente esperado por
 * `agent-os-core::definirActionAuditSink` — `{registrar(entrada): Promise}`,
 * onde `entrada` e o envelope produzido por
 * `salutisAgentAdapter.js::construirEnvelopeAuditoriaAcao`: `{quando,
 * agentId, tool, acao, nivelAcao, actorId, correlationId, alvo,
 * payloadFingerprint, resultado, outcome, aprovacaoConsumida, tentativas,
 * duracaoMs, deCache}`.
 */
export function criarActionAuditPersistenceSink(pb) {
  return {
    async registrar(entrada) {
      try {
        await gravarAgentAudit(pb, {
          source: 'ACTION',
          agentId: entrada.agentId ?? null,
          actorId: entrada.actorId ?? null,
          // `agent_audit.correlation_id` e obrigatorio (ver migration 234) —
          // uma execucao que falhou ANTES da autorizacao (ver
          // `executarNucleo`, ramo final de erro) nunca tem
          // `correlationId` real; usar `alvo` (chave de idempotencia, se
          // houver) ou um marcador estavel evita gravar `null` num campo
          // obrigatorio sem inventar um correlationId que nao existiu.
          correlationId: entrada.correlationId || entrada.alvo || 'isa:action:sem-correlation',
          workflowId: null, // ActionAuditSink nao carrega workflowId (nivel ACAO, nao ISA/step)
          stepId: null,
          tool: entrada.tool ?? null,
          channel: null,
          evento: entrada.acao ?? null,
          status: entrada.resultado ?? null, // 'ok' | 'erro'
          businessOutcome: null, // ActionAuditSink nao classifica outcome de negocio (isso e isaAudit.businessOutcome)
          metadata: {
            nivelAcao: entrada.nivelAcao ?? null,
            alvo: entrada.alvo ?? null,
            payloadFingerprint: entrada.payloadFingerprint ?? null,
            outcome: entrada.outcome ?? null,
            aprovacaoConsumida: entrada.aprovacaoConsumida ?? null,
            tentativas: entrada.tentativas ?? null,
            duracaoMs: entrada.duracaoMs ?? null,
            deCache: entrada.deCache ?? false,
          },
          occurredAt: entrada.quando || new Date().toISOString(),
        });
      } catch (_erro) {
        // intencional — ver comentario de topo do arquivo.
      }
    },
  };
}
