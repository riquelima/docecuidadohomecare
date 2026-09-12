// handoffStore.js — Missao 030 (Operational State Foundation, enunciado
// secao 9). Borda de I/O PURA sobre `pb.collection('handoff')` (migration
// 239) — UPSERT por `handoff_id` (indice UNICO), nunca decide nada de
// negocio, mesmo padrao de `workflowStepsStore.js`.
//
// MAPEAMENTO DE STATUS (ver `docs/ai/HANDOFF-PERSISTENCE.md`): o enum em
// memoria de `iwaHandoff.js` usa `alertaStatus: 'PENDENTE'` como valor
// INICIAL (antes de qualquer tentativa de envio) — um quarto valor que
// nunca existiu em `STATUS_ALERTA` (`NAO_CONFIGURADO`/`ENVIADO`/`FALHA`,
// de `iwaHandoffAlert.js`, Missao 029). A collection persistida usa
// SOMENTE os 3 valores reais de `STATUS_ALERTA` (nunca inventa um 4o
// valor paralelo) — `'PENDENTE'` mapeia para `'NAO_CONFIGURADO'`
// (semanticamente identico: "nenhum resultado de alerta ainda").
export const COLLECTION_HANDOFF = 'handoff';

function mapearAlertaStatus(alertaStatus) {
  if (alertaStatus === 'PENDENTE') return 'NAO_CONFIGURADO';
  return alertaStatus ?? 'NAO_CONFIGURADO';
}

function escaparAspas(valor) {
  return String(valor).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

async function buscarHandoff(pb, handoffId) {
  try {
    return await pb.collection(COLLECTION_HANDOFF).getFirstListItem(`handoff_id = "${escaparAspas(handoffId)}"`);
  } catch (erro) {
    if (erro && erro.status === 404) return null;
    throw erro;
  }
}

/**
 * Upsert de UM handoff, a partir do registro COMPLETO em memoria de
 * `iwaHandoff.js` (o mesmo shape retornado por `solicitarHandoff`/
 * `atribuirHandoff`/`resolverHandoff`/`registrarResultadoAlerta`). Nunca
 * lanca por corrida de create duplicado — mesmo fallback de
 * `workflowStepsStore.js::upsertWorkflowStep`.
 */
export async function upsertHandoff(pb, registro) {
  const payload = {
    handoff_id: registro.handoffId,
    correlation_id: registro.correlationId,
    agent_id: registro.agentId ?? null,
    motivo: registro.motivo,
    prioridade: registro.prioridade,
    estado_conversa: registro.estadoConversa,
    agente_responsavel: registro.agenteResponsavel ?? null,
    resolucao: registro.resolucao ?? null,
    alerta_status: mapearAlertaStatus(registro.alertaStatus),
    alerta_detalhe: registro.alertaDetalhe ?? null,
    canal: registro.canal ?? null,
    wa_id: registro.waId ?? null,
    criado_em: registro.criadoEm,
    atualizado_em: registro.atualizadoEm,
  };

  const existente = await buscarHandoff(pb, registro.handoffId);
  if (existente) {
    return pb.collection(COLLECTION_HANDOFF).update(existente.id, payload);
  }
  try {
    return await pb.collection(COLLECTION_HANDOFF).create(payload);
  } catch (erro) {
    const violacaoUnicidade = erro && erro.status === 400;
    if (!violacaoUnicidade) throw erro;
    const ganhador = await buscarHandoff(pb, registro.handoffId);
    if (!ganhador) throw erro;
    return pb.collection(COLLECTION_HANDOFF).update(ganhador.id, payload);
  }
}

/** Sink fire-and-forget para `iwaHandoff.js::definirMirrorPersistente` — nunca lanca. */
export function criarMirrorHandoff(pb) {
  return {
    async espelhar(registro) {
      try {
        await upsertHandoff(pb, registro);
      } catch (_erro) {
        // Best-effort — mesma disciplina de `agentAuditStore.js`.
      }
    },
  };
}

export async function listarHandoffsPersistidos(pb) {
  return pb.collection(COLLECTION_HANDOFF).getFullList();
}
