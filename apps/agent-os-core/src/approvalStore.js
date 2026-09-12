// approvalStore.js — Missao 030 (Operational State Foundation, enunciado
// secao 10). Borda de I/O PURA sobre `pb.collection('approval')`
// (migration 240) — UPSERT por `approval_id` (indice UNICO). PURAMENTE
// INFORMATIVA: nada aqui autoriza nenhuma acao — `policyLayer.js`
// continua sendo o UNICO ponto de decisao de autonomia, exatamente como
// antes desta missao (garantia preservada, enunciado secao 10: "approval
// nunca cria autorizacao por si so").
export const COLLECTION_APPROVAL = 'approval';

function escaparAspas(valor) {
  return String(valor).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

async function buscarApproval(pb, approvalId) {
  try {
    return await pb.collection(COLLECTION_APPROVAL).getFirstListItem(`approval_id = "${escaparAspas(approvalId)}"`);
  } catch (erro) {
    if (erro && erro.status === 404) return null;
    throw erro;
  }
}

/**
 * Upsert de UMA aprovacao, a partir do registro COMPLETO em memoria de
 * `approvalLayer.js` (mesmo shape de `solicitarAprovacao`/
 * `decidirAprovacao`). Nunca lanca por corrida de create duplicado.
 */
export async function upsertApproval(pb, registro) {
  const payload = {
    approval_id: registro.approvalId,
    agent_id: registro.agentId,
    acao: registro.acao,
    motivo: registro.motivo,
    dados_relevantes: registro.dadosRelevantes ?? null,
    risco: registro.risco,
    correlation_id: registro.correlationId ?? null,
    status: registro.status,
    aprovador_id: registro.aprovadorId ?? null,
    decisao_em: registro.decisaoEm ?? null,
    criado_em: registro.criadoEm,
    expira_em: registro.expiraEm,
  };

  const existente = await buscarApproval(pb, registro.approvalId);
  if (existente) {
    return pb.collection(COLLECTION_APPROVAL).update(existente.id, payload);
  }
  try {
    return await pb.collection(COLLECTION_APPROVAL).create(payload);
  } catch (erro) {
    const violacaoUnicidade = erro && erro.status === 400;
    if (!violacaoUnicidade) throw erro;
    const ganhador = await buscarApproval(pb, registro.approvalId);
    if (!ganhador) throw erro;
    return pb.collection(COLLECTION_APPROVAL).update(ganhador.id, payload);
  }
}

/** Sink fire-and-forget para `approvalLayer.js::definirMirrorPersistente` — nunca lanca. */
export function criarMirrorApproval(pb) {
  return {
    async espelhar(registro) {
      try {
        await upsertApproval(pb, registro);
      } catch (_erro) {
        // Best-effort — mesma disciplina de `agentAuditStore.js`.
      }
    },
  };
}

export async function listarApprovalsPersistidos(pb) {
  return pb.collection(COLLECTION_APPROVAL).getFullList();
}
