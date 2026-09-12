// isaNluRateLimiter.js — Missao 024 (Real LLM Provider), enunciado secao 8
// (COST CONTROL — "rate limit").
//
// Limitador de taxa CLIENTE-SIDE, generico — funciona com QUALQUER
// provider (nunca acoplado ao SDK/API de nenhum vendor especifico, mesmo
// racional de `isaNluProviderRegistry.js`). Protege contra uso
// descontrolado (ex.: um bug em loop chamando a ISA/NLU muitas vezes por
// segundo) ANTES mesmo de a chamada de rede acontecer — complementar ao
// tratamento de 429 dentro de `isaNluProviderAnthropic.js`, que reage a um
// limite do LADO DO VENDOR depois que a chamada ja foi feita.
//
// Deliberadamente simples (enunciado: "nao implementar otimizacao
// prematura complexa") — uma janela deslizante em memoria de processo,
// sem persistencia entre reinicios, suficiente para o volume esperado da
// ISA (nunca um sistema de rate limiting distribuido).
export class RateLimitExcedidoError extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'RateLimitExcedidoError';
  }
}

/**
 * Cria um limitador de janela deslizante em memoria.
 *
 * @param {object} opts
 * @param {number} [opts.maxChamadas] - default 30.
 * @param {number} [opts.janelaMs] - default 60000 (1 minuto).
 */
export function criarLimitadorTaxa({ maxChamadas = 30, janelaMs = 60000 } = {}) {
  const timestamps = [];
  return {
    /** Lanca RateLimitExcedidoError se o limite ja foi atingido dentro da
     *  janela; caso contrario, registra a tentativa e retorna normalmente. */
    registrarTentativa() {
      const agora = Date.now();
      while (timestamps.length && agora - timestamps[0] > janelaMs) {
        timestamps.shift();
      }
      if (timestamps.length >= maxChamadas) {
        throw new RateLimitExcedidoError(
          `isaNluRateLimiter: limite de ${maxChamadas} chamadas por ${janelaMs}ms excedido`
        );
      }
      timestamps.push(agora);
    },
    /** Uso exclusivo de teste. */
    _resetParaTeste() {
      timestamps.length = 0;
    },
  };
}

/**
 * Envolve um descriptor de provider (mesma forma de
 * `isaNluProviderRegistry.js`) para que toda chamada a `interpretar(...)`
 * passe primeiro pelo limitador. O restante do descriptor (id/nome/
 * metadata) e preservado sem alteracao.
 */
export function comLimiteDeTaxa(providerDescriptor, limitador) {
  return {
    ...providerDescriptor,
    async interpretar(args) {
      limitador.registrarTentativa();
      return providerDescriptor.interpretar(args);
    },
  };
}
