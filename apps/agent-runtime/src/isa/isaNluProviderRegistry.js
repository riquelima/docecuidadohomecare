// isaNluProviderRegistry.js — Missao 023 (ISA NLU Foundation), enunciado
// secao 1 (PROVIDER ABSTRACTION).
//
// Mesmo padrao ja em producao em agentRegistry.js/toolRegistry.js/
// isaWorkflowRegistry.js (Missoes 007/009/021): catalogo em memoria de
// processo, fail-closed no registro, `_resetParaTeste()` para isolamento
// de teste. "O restante do sistema nao deve depender do SDK de um unico
// provider" (enunciado) — `isaNluAdapter.js` so conhece esta interface,
// nunca importa um SDK de LLM diretamente.
//
// Um "provider" e um objeto:
//   { id: string, nome?: string, interpretar: async ({mensagem, contexto}) => outputBruto,
//     metadata?: { custo, latenciaEsperadaMs, privacidade, structuredOutputNativo, disponibilidade } }
// `interpretar` retorna o output BRUTO (nao confiavel) — SEMPRE validado
// depois por `isaNluValidator.js`, nunca usado diretamente por nenhum
// caminho de execucao.
//
// Nenhum provider real (Anthropic/OpenAI/...) e registrado por esta
// missao — a escolha depende de credenciais/infraestrutura externa
// (PENDENTE, ver docs/ai/LLM-PROVIDER-ABSTRACTION.md). Um catalogo VAZIO
// e um estado SEGURO e ESPERADO: `isaNluAdapter.js` trata "nenhum
// provider ativo" como NLU indisponivel, disparando o fallback
// deterministico (enunciado secao 6) — nunca um erro de programacao.
export class NluProviderError extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'NluProviderError';
  }
}

const providers = new Map(); // id -> descriptor congelado
let providerAtivoId = null;

function validarDescriptor(descriptor) {
  if (!descriptor || typeof descriptor.id !== 'string' || !descriptor.id) {
    throw new NluProviderError('registrarProvider: id obrigatorio (string nao vazia)');
  }
  if (typeof descriptor.interpretar !== 'function') {
    throw new NluProviderError(`registrarProvider: '${descriptor.id}' precisa de 'interpretar' (function)`);
  }
}

/** Registra um provider. Fail-closed: id duplicado lanca (nunca
 *  sobrescreve silenciosamente um provider ja registrado). */
export function registrarProvider(descriptor) {
  validarDescriptor(descriptor);
  if (providers.has(descriptor.id)) {
    throw new NluProviderError(`registrarProvider: id '${descriptor.id}' ja registrado`);
  }
  providers.set(descriptor.id, Object.freeze({
    id: descriptor.id,
    nome: descriptor.nome || descriptor.id,
    interpretar: descriptor.interpretar,
    metadata: Object.freeze({ ...(descriptor.metadata || {}) }),
  }));
}

/** Define QUAL provider registrado fica ativo (ou `null` para desativar
 *  explicitamente). Lanca se o id nao existir — nunca ativa
 *  silenciosamente "o que existir". */
export function definirProviderAtivo(id) {
  if (id !== null && !providers.has(id)) {
    throw new NluProviderError(`definirProviderAtivo: provider '${id}' nao registrado`);
  }
  providerAtivoId = id;
}

/** Retorna o descriptor do provider ativo, ou `null` (NLU indisponivel —
 *  estado valido e esperado, nunca um erro). Nunca lanca. */
export function obterProviderAtivo() {
  if (!providerAtivoId) return null;
  return providers.get(providerAtivoId) || null;
}

export function listarProviders() {
  return Object.freeze([...providers.values()]);
}

/** Uso exclusivo de teste — limpa registro e provider ativo. */
export function _resetParaTeste() {
  providers.clear();
  providerAtivoId = null;
}
