// pocketbaseClientOverride.js — Cliente Supabase por agente para o Agent Runtime.
import { createSupabasePbAdapter } from '@/lib/supabasePbAdapter';
import { loadEnv, loadEnvPara } from './env.js';

function exigirSupabaseConfig(source = process.env) {
  const supabaseUrl = source.SUPABASE_URL;
  const supabaseKey = source.SUPABASE_PUBLISHABLE_KEY || source.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      '[agent-runtime] Variaveis de ambiente obrigatorias ausentes: SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY. ' +
      'Ver apps/agent-runtime/.env.example.'
    );
  }
  return { supabaseUrl, supabaseKey };
}

const cfg = exigirSupabaseConfig();
const pb = createSupabasePbAdapter({
  supabaseUrl: cfg.supabaseUrl,
  supabaseKey: cfg.supabaseKey,
  persistSession: false,
  isAgentRuntime: true,
  storageKey: 'salutis-agent-default',
});

let authPromise = null;

export async function ensureAuthenticated() {
  if (pb.authStore.isValid) return pb.authStore;
  if (!authPromise) {
    const env = loadEnv();
    authPromise = pb.collection('agentes_tecnicos')
      .authWithPassword(env.techEmail, env.techPassword)
      .catch((err) => { authPromise = null; throw err; });
  }
  return authPromise;
}

export default pb;
export { pb };

export function criarClienteAgente({ techEmailVar, techPasswordVar }) {
  const env = loadEnvPara({ techEmailVar, techPasswordVar });
  const pbAgente = createSupabasePbAdapter({
    supabaseUrl: env.supabaseUrl,
    supabaseKey: env.supabaseKey,
    persistSession: false,
    isAgentRuntime: true,
    storageKey: `salutis-agent-${techEmailVar}`,
  });

  let agenteAuthPromise = null;
  async function ensureAuthenticatedAgente() {
    if (pbAgente.authStore.isValid) return pbAgente.authStore;
    if (!agenteAuthPromise) {
      agenteAuthPromise = pbAgente.collection('agentes_tecnicos')
        .authWithPassword(env.techEmail, env.techPassword)
        .catch((err) => { agenteAuthPromise = null; throw err; });
    }
    return agenteAuthPromise;
  }

  return { pb: pbAgente, ensureAuthenticated: ensureAuthenticatedAgente, env };
}
