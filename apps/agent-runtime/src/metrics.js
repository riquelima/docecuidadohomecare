// metrics.js - contadores em memoria (GATE Observabilidade). Expostos via
// HTTP em index.js (GET /metrics). MVP deliberado: sem stack de
// observabilidade dedicada (docs/ai/AGENT-OS-ARCHITECTURE.md e10) -
// suficiente para o volume do piloto shadow.
export function createMetrics() {
  const state = {
    execucoes: 0,
    sucessos: 0,
    falhas: 0,
    duplicidades: 0,
    retries: 0,
    recomendacoesProduzidas: 0,
    coberturaDetectada: 0, // turnos com lacuna real encontrados
    semEfeitoColateralViolacoes: 0, // deve permanecer SEMPRE 0
    ultimaLatenciaMs: 0,
    ultimaExecucaoEm: null,
  };

  return {
    state,
    registrarExecucao(latenciaMs) {
      state.execucoes += 1;
      state.ultimaLatenciaMs = latenciaMs;
      state.ultimaExecucaoEm = new Date().toISOString();
    },
    registrarSucesso() { state.sucessos += 1; },
    registrarFalha() { state.falhas += 1; },
    registrarDuplicidade() { state.duplicidades += 1; },
    registrarRetry() { state.retries += 1; },
    registrarRecomendacoes(n) { state.recomendacoesProduzidas += n; },
    registrarCoberturaDetectada(n) { state.coberturaDetectada += n; },
    registrarViolacaoEscopo() { state.semEfeitoColateralViolacoes += 1; },
    snapshot() { return { ...state }; },
  };
}
