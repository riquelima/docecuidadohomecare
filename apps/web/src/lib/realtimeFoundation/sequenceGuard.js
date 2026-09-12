/**
 * realtimeFoundation/sequenceGuard.js
 *
 * Utilitário de proteção de sequência/geração — implementação reutilizável
 * da política validada pela POC4 (05/08 — ver
 * `docs/operations/pocs/POC-04_*_2026-08-26.md`):
 *
 *   "Realtime = sinal de mudança; PocketBase = fonte de verdade."
 *   Nunca aplicar o payload do evento Realtime diretamente como estado —
 *   sempre: evento → invalidação → refetch → estado atual do PocketBase.
 *
 * Quando um consumidor (Fase 5 em diante) precisar manter estado
 * intermediário durante esse ciclo (ex.: "requisição de refetch em voo"),
 * este guard evita que uma resposta ANTIGA (de um refetch disparado por um
 * evento anterior) sobrescreva um estado mais NOVO — o cenário de "eventos
 * fora de ordem" já testado pela POC4 e coberto pela suíte de Concorrência
 * desta fase.
 *
 * Uso típico num consumidor futuro:
 *
 *   const guard = createSequenceGuard();
 *
 *   realtimeFoundation.subscribe('pagamentos', '*', async () => {
 *     const geracao = guard.next();
 *     const dadosFrescos = await refetchDoZero(); // nunca usa o payload do evento
 *     if (!guard.isCurrent(geracao)) return; // resposta obsoleta — descarta
 *     aplicarNoEstado(dadosFrescos);
 *   });
 *
 * Fase 4 — Realtime Foundation (Night Shift, 26/08/2026)
 */

/**
 * Cria um guard de sequência independente (uma instância por "fluxo" de
 * invalidação — normalmente uma por assinatura/consumidor, nunca
 * compartilhado entre fluxos não relacionados).
 *
 * @returns {{ next(): number, isCurrent(geracao: number): boolean, current(): number }}
 */
export function createSequenceGuard() {
  let geracaoAtual = 0;

  return {
    /**
     * Marca o início de um novo ciclo (ex.: um novo refetch disparado por
     * um evento Realtime). Chame ANTES de iniciar a operação assíncrona.
     * @returns {number} — geração deste ciclo, para checar depois com isCurrent()
     */
    next() {
      geracaoAtual += 1;
      return geracaoAtual;
    },

    /**
     * @param {number} geracao — valor retornado por next() para este ciclo
     * @returns {boolean} — true se nenhum ciclo mais novo começou desde então
     */
    isCurrent(geracao) {
      return geracao === geracaoAtual;
    },

    /** @returns {number} — geração atual (diagnóstico) */
    current() {
      return geracaoAtual;
    },
  };
}
