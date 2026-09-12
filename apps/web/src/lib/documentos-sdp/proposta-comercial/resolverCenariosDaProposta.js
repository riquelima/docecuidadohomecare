/**
 * SDP-PO-012 (rodada multicenário) — resolução (COM IO) dos cenários de uma
 * Proposta real, para os consumidores de documento (geração, Preview,
 * reconstrução). Mantém mapper e engines puros livres de I/O.
 *
 * NENHUM dado ou regra de cenário é reinventado aqui: reusa integralmente o
 * sistema de Cenário Comercial já maduro (`cenarioService.listarCenarios` —
 * ordem de apresentação persistida; `commercialProjectionEngine.
 * buildNegotiationSnapshot` — mesma projeção do snapshot E2.3).
 *
 * Ordem de resolução (mesma hierarquia de fonte de verdade de
 * `propostaVersioningService.js`):
 *   1. `proposta.snapshot_comercial.opcoes[]` — fotografia congelada do que
 *      foi comunicado/decidido (envio/aceite): sempre preferida.
 *   2. Sem snapshot, com `proposta.estudo_comercial_id` — negociação
 *      multicenário ainda não enviada: resolve AO VIVO os cenários
 *      não-arquivados do Estudo Comercial, todos "oferecida".
 *   3. Sem snapshot e sem Estudo Comercial — proposta de cenário único
 *      tradicional: `null` (linha implícita do mapper). Este é o ÚNICO caso
 *      em que o fallback é permitido.
 *
 * POLÍTICA DE FALHA (correção 2 da auditoria do PO — substitui a versão
 * anterior, que caía silenciosamente para a linha implícita): quando a
 * proposta É multicenário (tem snapshot com opções ou tem Estudo Comercial
 * vinculado) e as alternativas NÃO podem ser resolvidas — erro de IO, dados
 * ilegíveis ou negociação sem nenhum cenário ativo — a geração é BLOQUEADA
 * com `MulticenarioIndisponivelError` e o erro é informado ao usuário.
 * Um documento de proposta multicenário nunca sai fingindo ser de cenário
 * único.
 */
export class MulticenarioIndisponivelError extends Error {
  constructor(motivo) {
    super(`Não foi possível resolver os cenários desta proposta multicenário: ${motivo}. `
      + 'A geração do documento foi bloqueada — verifique o Estudo Comercial vinculado e tente novamente.');
    this.name = 'MulticenarioIndisponivelError';
    this.code = 'ERR_MULTICENARIO_INDISPONIVEL';
  }
}

export async function resolverCenariosDaProposta(proposta) {
  if (!proposta) return null;

  const snapshot = proposta.snapshot_comercial;
  if (snapshot != null && typeof snapshot === 'object' && 'opcoes' in snapshot) {
    const opcoes = snapshot.opcoes;
    if (Array.isArray(opcoes) && opcoes.length > 0) return opcoes;
    // Snapshot presente mas vazio/ilegível numa proposta com negociação —
    // se há Estudo Comercial, tenta o caminho ao vivo; sem ele, bloqueia
    // (snapshot vazio é estado inconsistente, não cenário único).
    if (!proposta.estudo_comercial_id) {
      throw new MulticenarioIndisponivelError('o snapshot da negociação está vazio ou ilegível');
    }
  }

  if (!proposta.estudo_comercial_id) return null; // cenário único legítimo

  try {
    const [{ listarCenarios, normalizarStatusCenario, STATUS_CENARIO }, { buildNegotiationSnapshot }] = await Promise.all([
      import('@/services/cenarioService'),
      import('@/lib/commercialProjectionEngine'),
    ]);
    const cenarios = (await listarCenarios(proposta.estudo_comercial_id)) || [];
    const naoArquivados = cenarios.filter((c) => normalizarStatusCenario(c.status) !== STATUS_CENARIO.ARQUIVADO);
    if (naoArquivados.length === 0) {
      throw new MulticenarioIndisponivelError('o Estudo Comercial vinculado não tem nenhum cenário ativo');
    }
    return buildNegotiationSnapshot(naoArquivados, null);
  } catch (e) {
    if (e instanceof MulticenarioIndisponivelError) throw e;
    throw new MulticenarioIndisponivelError(e?.message || 'falha ao consultar os cenários');
  }
}
