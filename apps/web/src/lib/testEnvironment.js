export const TEST_BACKEND_URL = 'http://127.0.0.1:8191';
export const TEST_INSTANCE_MARKER = 'salutiscareos-test-local-v1';

export function isTestEnvironment(env = import.meta.env) {
  return env.MODE === 'test' || env.VITE_APP_ENV === 'test';
}

export function resolvePocketBaseUrl(env = import.meta.env) {
  if (!isTestEnvironment(env)) return env.VITE_POCKETBASE_URL || 'http://localhost:8091';
  if (env.MODE !== 'test' || env.VITE_APP_ENV !== 'test') {
    throw new Error('Ambiente TESTE bloqueado: MODE=test e VITE_APP_ENV=test são obrigatórios.');
  }
  if (env.VITE_POCKETBASE_URL !== TEST_BACKEND_URL) {
    throw new Error('Ambiente TESTE bloqueado: URL do PocketBase não é a instância local aprovada.');
  }
  const parsed = new URL(env.VITE_POCKETBASE_URL);
  if (parsed.protocol !== 'http:' || parsed.hostname !== '127.0.0.1' || parsed.port !== '8191') {
    throw new Error('Ambiente TESTE bloqueado: backend deve ser 127.0.0.1:8191.');
  }
  if (!env.VITE_EXPECTED_PB_INSTANCE_ID) {
    throw new Error('Ambiente TESTE bloqueado: identificador técnico ausente.');
  }
  return TEST_BACKEND_URL;
}

export async function assertTestBackendIdentity(env = import.meta.env, fetchImpl = fetch) {
  if (!isTestEnvironment(env)) return;
  const url = resolvePocketBaseUrl(env);
  const response = await fetchImpl(`${url}/api/salutis-test/identity`, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Ambiente TESTE bloqueado: backend não identificado.');
  const identity = await response.json();
  if (identity.environment !== 'test' || identity.marker !== TEST_INSTANCE_MARKER || identity.instanceId !== env.VITE_EXPECTED_PB_INSTANCE_ID) {
    throw new Error('Ambiente TESTE bloqueado: identidade técnica divergente.');
  }
}
