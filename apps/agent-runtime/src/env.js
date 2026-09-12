// env.js - carregamento e validacao de configuracao do Agent Runtime.
// Falha alto (throw) se qualquer variavel obrigatoria estiver ausente -
// nunca assume um default silencioso para credenciais.
export function loadEnv(source = process.env) {
  const required = ['POCKETBASE_URL', 'AGENT_IOPS_TECH_EMAIL', 'AGENT_IOPS_TECH_PASSWORD'];
  const missing = required.filter((k) => !source[k]);
  if (missing.length) {
    throw new Error(
      `[agent-runtime] Variaveis de ambiente obrigatorias ausentes: ${missing.join(', ')}. ` +
      'Ver apps/agent-runtime/.env.example.'
    );
  }
  return {
    pocketbaseUrl: source.POCKETBASE_URL,
    techEmail: source.AGENT_IOPS_TECH_EMAIL,
    techPassword: source.AGENT_IOPS_TECH_PASSWORD,
    pollIntervalMs: Number(source.AGENT_POLL_INTERVAL_MS) || 5000,
    metricsPort: Number(source.AGENT_METRICS_PORT) || 9301,
    maxAttempts: Number(source.AGENT_MAX_ATTEMPTS) || 3,
  };
}

// loadEnvPara — Missao 006. Generalizacao ADITIVA de `loadEnv()` (acima,
// preservada sem nenhuma alteracao — continua a validacao exata do IOPS,
// Missao 004) para qualquer agente com sua propria conta tecnica em
// `agentes_tecnicos` (ex.: IESC). Mesma logica de validacao, apenas
// parametrizada pelos nomes das variaveis de email/senha.
export function loadEnvPara({ techEmailVar, techPasswordVar }, source = process.env) {
  const required = ['POCKETBASE_URL', techEmailVar, techPasswordVar];
  const missing = required.filter((k) => !source[k]);
  if (missing.length) {
    throw new Error(
      `[agent-runtime] Variaveis de ambiente obrigatorias ausentes: ${missing.join(', ')}. ` +
      'Ver apps/agent-runtime/.env.example.'
    );
  }
  return {
    pocketbaseUrl: source.POCKETBASE_URL,
    techEmail: source[techEmailVar],
    techPassword: source[techPasswordVar],
    pollIntervalMs: Number(source.AGENT_POLL_INTERVAL_MS) || 5000,
    metricsPort: Number(source.AGENT_METRICS_PORT) || 9301,
    maxAttempts: Number(source.AGENT_MAX_ATTEMPTS) || 3,
  };
}
