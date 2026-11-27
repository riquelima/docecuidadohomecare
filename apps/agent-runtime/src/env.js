// env.js - carregamento e validacao de configuracao do Agent Runtime (Supabase).
export function loadEnv(source = process.env) {
  const supabaseUrl = source.SUPABASE_URL;
  const supabaseKey = source.SUPABASE_PUBLISHABLE_KEY || source.SUPABASE_ANON_KEY;
  const required = ['AGENT_IOPS_TECH_EMAIL', 'AGENT_IOPS_TECH_PASSWORD'];
  const missing = required.filter((k) => !source[k]);
  if (!supabaseUrl) missing.unshift('SUPABASE_URL');
  if (!supabaseKey) missing.unshift('SUPABASE_PUBLISHABLE_KEY');
  if (missing.length) {
    throw new Error(
      `[agent-runtime] Variaveis de ambiente obrigatorias ausentes: ${missing.join(', ')}. ` +
      'Ver apps/agent-runtime/.env.example.'
    );
  }
  return {
    supabaseUrl,
    supabaseKey,
    techEmail: source.AGENT_IOPS_TECH_EMAIL,
    techPassword: source.AGENT_IOPS_TECH_PASSWORD,
    pollIntervalMs: Number(source.AGENT_POLL_INTERVAL_MS) || 5000,
    metricsPort: Number(source.AGENT_METRICS_PORT) || 9301,
    maxAttempts: Number(source.AGENT_MAX_ATTEMPTS) || 3,
  };
}

export function loadEnvPara({ techEmailVar, techPasswordVar }, source = process.env) {
  const supabaseUrl = source.SUPABASE_URL;
  const supabaseKey = source.SUPABASE_PUBLISHABLE_KEY || source.SUPABASE_ANON_KEY;
  const required = [techEmailVar, techPasswordVar];
  const missing = required.filter((k) => !source[k]);
  if (!supabaseUrl) missing.unshift('SUPABASE_URL');
  if (!supabaseKey) missing.unshift('SUPABASE_PUBLISHABLE_KEY');
  if (missing.length) {
    throw new Error(
      `[agent-runtime] Variaveis de ambiente obrigatorias ausentes: ${missing.join(', ')}. ` +
      'Ver apps/agent-runtime/.env.example.'
    );
  }
  return {
    supabaseUrl,
    supabaseKey,
    techEmail: source[techEmailVar],
    techPassword: source[techPasswordVar],
    pollIntervalMs: Number(source.AGENT_POLL_INTERVAL_MS) || 5000,
    metricsPort: Number(source.AGENT_METRICS_PORT) || 9301,
    maxAttempts: Number(source.AGENT_MAX_ATTEMPTS) || 3,
  };
}
