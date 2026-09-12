// channelSession.js — Missao 012 (Omnichannel Foundation), secao 5:
// SESSION/CONTEXT.
//
// Mecanismo MINIMO necessario para "conversa real" (enunciado): um
// PONTEIRO em memoria de processo do ULTIMO correlationId/dominio visto
// para uma chave de sessao (canal+identidade). NAO e memoria
// conversacional (nao guarda mensagens, nao guarda historico, nao guarda
// conteudo) — e deliberadamente inerte hoje (nenhuma etapa da ISA le ou
// decide com base nele ainda).
//
// Por que tao pouco: TD-002 (`docs/ai/DECISIONS.md`, `AUTONOMY-GOVERNANCE.md`
// §2) registra que o historico do WorkflowEngine so existe em memoria, sem
// persistencia de auditoria — e que isso BLOQUEIA explicitamente "a
// memoria multi-turno da ISA" (`ISA-SPECIFICATION-V2.md` §7) ate ser
// resolvido. Construir uma memoria conversacional real aqui violaria
// tanto essa trava quanto o NAO FAZER desta missao ("Nao criar memoria
// avancada sem necessidade"). O que ESTE modulo faz e o minimo que nao
// depende de TD-002: um ponteiro efemero (perdido a cada restart do
// processo, nunca uma fonte de verdade), util apenas para uma futura
// missao correlacionar uma mensagem de seguimento rapido a conversa
// anterior para fins de AUDITORIA/observabilidade — nunca para decidir
// automaticamente uma acao de negocio.
//
// Separacao de `Salutis transactional state` (enunciado secao 5): este
// Map NUNCA guarda nem referencia um registro de negocio (atendimento,
// contrato, fatura, ...) — apenas metadados de roteamento da PROPRIA ISA
// (correlationId, dominio, timestamp). Estado transacional real continua
// exclusivamente nas collections do Salutis Core, lido sempre via
// Service/Engine, nunca duplicado aqui.
const sessoes = new Map(); // sessionKey -> entrada congelada

function agoraISO() {
  return new Date().toISOString();
}

/**
 * Monta a chave de sessao a partir do canal e da identidade resolvida
 * (Missao 011, `isaIdentity.resolverIdentidade`) ou, na ausencia de
 * identidade, do `sender` bruto do canal. Nunca lanca — uma sessao
 * "anonima" (nem identity nem sender) usa a chave fixa
 * `${channel}::anonimo`, o que e aceitavel pois nada de sensivel e
 * armazenado sob ela.
 */
export function montarChaveSessao({ channel, identidade, sender }) {
  if (identidade && identidade.status === 'CONFIRMADO' && identidade.id) {
    return `${channel}::${identidade.tipo}:${identidade.id}`;
  }
  if (sender) {
    return `${channel}::sender:${typeof sender === 'string' ? sender : JSON.stringify(sender)}`;
  }
  return `${channel}::anonimo`;
}

/** Le a sessao atual (ou `null` se nunca vista) — nunca cria como
 *  efeito colateral de leitura. */
export function obterSessao(chave) {
  return sessoes.get(chave) || null;
}

/**
 * Atualiza (ou cria) o ponteiro de sessao. `dados` aceita apenas
 * `ultimoCorrelationId` e `ultimoDominio` (array de dominios da ultima
 * decisao de roteamento) — qualquer outro campo e ignorado, para impedir
 * que uma futura chamada descuidada comece a empilhar conteudo de
 * mensagem aqui.
 */
export function atualizarSessao(chave, dados = {}) {
  const anterior = sessoes.get(chave) || null;
  const entrada = Object.freeze({
    chave,
    ultimoCorrelationId: dados.ultimoCorrelationId ?? anterior?.ultimoCorrelationId ?? null,
    ultimoDominio: Object.freeze([...(dados.ultimoDominio ?? anterior?.ultimoDominio ?? [])]),
    contagem: (anterior?.contagem || 0) + 1,
    criadoEm: anterior?.criadoEm || agoraISO(),
    atualizadoEm: agoraISO(),
  });
  sessoes.set(chave, entrada);
  return entrada;
}

export function listarSessoes() {
  return Array.from(sessoes.values());
}

/** Uso exclusivo de teste — limpa todas as sessoes em memoria. */
export function _resetParaTeste() {
  sessoes.clear();
}
