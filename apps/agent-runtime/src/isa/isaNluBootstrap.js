// isaNluBootstrap.js — Missao 024 (Real LLM Provider), enunciado secao 2
// (CREDENCIAIS: "nunca no codigo; nunca em documentacao; nunca em logs;
// nunca hardcoded. Usar environment/config seguro. Documentar apenas:
// nome da variavel; tipo; finalidade. Nunca imprimir valor.").
//
// Este e o UNICO modulo de toda a fundacao NLU que le `process.env`
// diretamente. Isso e deliberado: manter a leitura de credencial
// concentrada num unico lugar pequeno e auditavel, nunca espalhada por
// `isaNluProviderAnthropic.js` (que so aceita `apiKey` como parametro
// explicito — testavel sem nenhuma variavel de ambiente, ver
// `isaNluProviderAnthropic.test.js`).
//
// Estado vazio/sem credencial e SEGURO E ESPERADO (mesmo principio da
// Missao 023): quando a variavel de ambiente nao existe, este modulo
// simplesmente NAO registra nenhum provider — `isaNluProviderRegistry.js`
// permanece vazio, `isaNluAdapter.js` trata isso como
// `ESTADOS_NLU.INDISPONIVEL`, e o fallback deterministico assume. Nenhum
// throw, nenhuma falha de inicializacao do processo.
import { registrarProvider, definirProviderAtivo } from './isaNluProviderRegistry.js';
import { criarProviderAnthropic, MODELO_PADRAO } from './isaNluProviderAnthropic.js';
import { criarLimitadorTaxa, comLimiteDeTaxa } from './isaNluRateLimiter.js';

// Nomes de variavel de ambiente — DOCUMENTADOS aqui (nome + tipo +
// finalidade, nunca valor) e em docs/ai/LLM-CREDENTIALS.md.
//   ISA_NLU_ANTHROPIC_API_KEY              (string, obrigatoria para ativar o provider) — chave de API da Anthropic (Console > API Keys). Nunca commitada; nunca logada.
//   ISA_NLU_ANTHROPIC_MODEL                (string, opcional) — sobrescreve MODELO_PADRAO.
//   ISA_NLU_ANTHROPIC_TIMEOUT_MS           (number, opcional) — timeout por chamada.
//   ISA_NLU_ANTHROPIC_MAX_TOKENS           (number, opcional) — teto de tokens de saida.
//   ISA_NLU_ANTHROPIC_MAX_RETRIES          (number, opcional) — retries em 429/5xx.
//   ISA_NLU_ANTHROPIC_MAX_CHAMADAS_MINUTO  (number, opcional) — limite de taxa cliente-side.
export const NOME_VAR_API_KEY = 'ISA_NLU_ANTHROPIC_API_KEY';
export const NOME_VAR_MODELO = 'ISA_NLU_ANTHROPIC_MODEL';
export const NOME_VAR_TIMEOUT_MS = 'ISA_NLU_ANTHROPIC_TIMEOUT_MS';
export const NOME_VAR_MAX_TOKENS = 'ISA_NLU_ANTHROPIC_MAX_TOKENS';
export const NOME_VAR_MAX_RETRIES = 'ISA_NLU_ANTHROPIC_MAX_RETRIES';
export const NOME_VAR_MAX_CHAMADAS_MINUTO = 'ISA_NLU_ANTHROPIC_MAX_CHAMADAS_MINUTO';

function numeroOuUndefined(valor) {
  if (valor === undefined || valor === '') return undefined;
  const n = Number(valor);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Configura e ativa o provider Anthropic SE (e somente se) a variavel de
 * ambiente obrigatoria estiver presente. Nunca lanca por ausencia de
 * credencial — esse e um estado valido (NLU permanece indisponivel,
 * fallback determinístico assume).
 *
 * @param {object} [source] - fonte das variaveis (default `process.env`;
 *   injetavel para teste, mesma convencao de `env.js::loadEnv`).
 * @param {object} [opts]
 * @param {Function} [opts.fetchImpl] - repassado a `criarProviderAnthropic`
 *   (teste nunca bate na rede real).
 * @returns {{configurado: boolean, motivo?: string, providerId?: string, modelo?: string}}
 *   NUNCA inclui a apiKey no retorno.
 */
export function configurarProviderAnthropicSeDisponivel(source = process.env, opts = {}) {
  const apiKey = source[NOME_VAR_API_KEY];
  if (!apiKey) {
    return { configurado: false, motivo: `variavel ${NOME_VAR_API_KEY} ausente — NLU permanece indisponivel (fallback deterministico)` };
  }

  const modelo = source[NOME_VAR_MODELO] || MODELO_PADRAO;
  const timeoutMs = numeroOuUndefined(source[NOME_VAR_TIMEOUT_MS]);
  const maxTokens = numeroOuUndefined(source[NOME_VAR_MAX_TOKENS]);
  const maxRetries = numeroOuUndefined(source[NOME_VAR_MAX_RETRIES]);
  const maxChamadasPorMinuto = numeroOuUndefined(source[NOME_VAR_MAX_CHAMADAS_MINUTO]) ?? 30;

  const providerBase = criarProviderAnthropic({
    apiKey,
    modelo,
    ...(timeoutMs !== undefined ? { timeoutMs } : {}),
    ...(maxTokens !== undefined ? { maxTokens } : {}),
    ...(maxRetries !== undefined ? { maxRetries } : {}),
    ...(opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {}),
  });
  const limitador = criarLimitadorTaxa({ maxChamadas: maxChamadasPorMinuto, janelaMs: 60000 });
  const provider = comLimiteDeTaxa(providerBase, limitador);

  registrarProvider(provider);
  definirProviderAtivo(provider.id);

  return { configurado: true, providerId: provider.id, modelo };
}
