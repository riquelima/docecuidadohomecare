// salutisAgentAdapter.js — Missao 006 (Etapa 2: OpenClaw -> Salutis Agent
// Adapter -> agent-os-core -> Services/Engines -> Salutis Core).
//
// IMPORTANTE (docs/ai/OPENCLAW-INTEGRATION.md): este modulo NAO importa
// nem assume nada do SDK real do OpenClaw. A API exata de
// `api.registerTool(...)` do OpenClaw (schema de entrada/saida do handler
// de tool) e, no momento desta missao, PENDENTE de confirmacao direta
// (nao ha instancia do OpenClaw instalada neste ambiente nem no
// dispositivo do usuario - ver docs/ai/OPENCLAW-ARCHITECTURE.md §1). Em
// vez de adivinhar essa assinatura e arriscar "inventar capacidade" do
// OpenClaw, este modulo define um contrato ESTAVEL E PROPRIO da Salutis
// - qualquer harness externo (OpenClaw hoje, outro amanha) e traduzido
// para esta forma por um shim futuro, escrito somente quando o SDK real
// puder ser verificado (PD-XX, ver docs/ai/DECISIONS.md).
//
// O que ESTE modulo garante, de verdade, testado, sem depender de nenhum
// harness externo:
//   1. Autorizacao via Policy Layer (nunca pula a checagem de autonomia).
//   2. Invocacao via Tool Registry (nunca chama uma funcao de negocio
//      diretamente - sempre atraves da allowlist).
//   3. Timeout configuravel por chamada.
//   4. Retry limitado, APENAS para erros classificados como transitorios
//      - PolicyDenyError/PermissaoNegadaError NUNCA sao re-tentados (uma
//      negacao de autorizacao e definitiva, retry nao muda o resultado e
//      so mascara o motivo real).
//   5. Idempotencia best-effort (cache em memoria por
//      agentId+tool+idempotencyKey) - defesa CONTRA o proprio retry desta
//      camada duplicar uma execucao ja bem-sucedida. NAO substitui a
//      idempotencia de dominio (ex.: a checagem em banco que IOPS/IESC ja
//      fazem antes de gravar) - e uma camada A MAIS, generica, no ponto de
//      entrada do adapter.
import { autorizarExecucaoAutomatica, PolicyDenyError } from './policyLayer.js';
import { chamarTool } from './toolRegistry.js';
import { PermissaoNegadaError } from './permissionModel.js';
// Missao 017 (Network Identity): este e um dos DOIS pontos de entrada
// genericos onde o contexto de execucao (Missao 016,
// `agentExecutionContext.js`) e efetivamente ligado ao agente que esta
// executando — sem tocar em `iconAgent.js`/`isaOrchestration.js`/
// `isaCore.js`. O outro ponto e `apps/agent-runtime/src/engineTools.js`
// (IOPS/IESC). Ver docs/ai/EXECUTION-IDENTITY.md.
import { executarComoAgente } from './agentExecutionContext.js';
// Missao 042 (Gate 2 — ISA Audit -> Direct Write): reusa o fingerprint
// determinístico já existente (Missão 041, Frente A) em vez de criar uma
// segunda forma de hashear payload. Nunca armazenamos `args`/`dados` brutos
// no envelope de auditoria de ação (poderiam conter PII) — apenas este hash.
import { gerarFingerprintPayload } from './domainWriteIdempotency.js';

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_TENTATIVAS = 1; // sem retry por default - o chamador opta explicitamente

// Cache de idempotencia - chave `${agentId}::${tool}::${idempotencyKey}`.
// Missao 030 (Operational State Foundation, RT-001): o que era um `Map`
// fixo em memoria agora e um `IdempotencyStore` INJETAVEL (3 metodos
// assincronos: has/get/set) - o default (`criarIdempotencyStoreMemoria`)
// preserva EXATAMENTE o comportamento anterior (mesmo Map, mesma chave,
// mesmo shape, zero mudanca observavel para quem nao configurar nada).
// Um store alternativo com persistencia real (PocketBase-backed,
// `apps/agent-runtime/src/isa/pocketbaseIdempotencyStore.js`)
// pode ser injetado via `definirIdempotencyStore()` para que a dedup
// sobreviva a restart/crash e seja compartilhada entre multiplas
// instancias - ver docs/ai/IDEMPOTENCY-PERSISTENCE.md. Escopo ainda
// deliberadamente simples (nenhum TTL/LRU) - mesma disciplina de v0 ja
// documentada em docs/ai/OPENCLAW-INTEGRATION.md.
export function criarIdempotencyStoreMemoria() {
  const cache = new Map();
  return {
    async has(chave) { return cache.has(chave); },
    async get(chave) { return cache.get(chave); },
    async set(chave, valor) { cache.set(chave, valor); },
    /** Uso exclusivo de teste. */
    async _resetParaTeste() { cache.clear(); },
  };
}

let storeIdempotenciaAtual = criarIdempotencyStoreMemoria();

/**
 * Injeta um IdempotencyStore alternativo (Missao 030) - deve implementar
 * `{has(chave), get(chave), set(chave, valor)}`, todos assincronos
 * (retornando Promise). Chamado UMA VEZ no bootstrap do Agent Runtime
 * (nunca por chamador de dominio) quando persistencia real e desejada.
 */
export function definirIdempotencyStore(store) {
  if (!store || typeof store.has !== 'function' || typeof store.get !== 'function' || typeof store.set !== 'function') {
    throw new Error('salutisAgentAdapter.definirIdempotencyStore: store invalido - precisa de has/get/set');
  }
  storeIdempotenciaAtual = store;
}

/** Introspeccao - qual store esta ativo agora (uso de teste/diagnostico). */
export function obterIdempotencyStoreAtual() {
  return storeIdempotenciaAtual;
}

// Missao 042 (Gate 2 — ISA Audit -> Direct Write). Achado que motivou este
// mecanismo (docs/ai/DECISIONS.md, secao Gate 2): `isaAudit.js::registrarAuditoria`
// e um registro POR SOLICITACAO ISA completa (chave = correlationId, um
// `Map` que SOBRESCREVE em colisao), nao por acao/tool individual — e, por
// causa do reuso de correlationId entre o turno ISA e uma sub-invocacao
// (Missao 031, RT-003), plugar auditoria por-acao ali arriscaria sobrescrever
// silenciosamente o registro do turno. Em vez de alterar `isaAudit.js` ou
// criar um pipeline paralelo de execucao, `executarAcaoDeAgente` — o unico
// ponto por onde TODA acao de agente passa, seja invocada por roteamento
// conversacional (`isaOrchestration.js`/`isaWorkflowEngine.js`) ou
// diretamente — ganha um segundo mecanismo INJETAVEL, no mesmo formato do
// `IdempotencyStore` acima: um `ActionAuditSink` com um unico metodo
// assincrono `registrar(entrada)`. O default (`criarActionAuditSinkMemoria`)
// mantem tudo em memoria (uso de teste/diagnostico); um sink real
// (PocketBase-backed) pode ser injetado via `definirActionAuditSink()` no
// bootstrap do Agent Runtime, sem tocar em nenhum chamador existente.
export function criarActionAuditSinkMemoria() {
  const entradas = [];
  return {
    async registrar(entrada) { entradas.push(entrada); },
    /** Introspeccao/uso de teste — copia defensiva, nunca o array interno. */
    listar() { return entradas.slice(); },
    /** Uso exclusivo de teste. */
    async _resetParaTeste() { entradas.length = 0; },
  };
}

let sinkAuditoriaAcaoAtual = criarActionAuditSinkMemoria();

/**
 * Injeta um ActionAuditSink alternativo (Missao 042, Gate 2) - deve
 * implementar `{registrar(entrada)}`, assincrono (retornando Promise).
 * Chamado UMA VEZ no bootstrap do Agent Runtime (nunca por chamador de
 * dominio) quando persistencia real de auditoria e desejada.
 */
export function definirActionAuditSink(sink) {
  if (!sink || typeof sink.registrar !== 'function') {
    throw new Error('salutisAgentAdapter.definirActionAuditSink: sink invalido - precisa de registrar(entrada)');
  }
  sinkAuditoriaAcaoAtual = sink;
}

/** Introspeccao - qual sink esta ativo agora (uso de teste/diagnostico). */
export function obterActionAuditSinkAtual() {
  return sinkAuditoriaAcaoAtual;
}

/**
 * Uso exclusivo de teste — limpa o sink de auditoria de acao ATUAL (delega
 * para `_resetParaTeste` quando suportado, igual ao padrao do
 * IdempotencyStore acima; nunca troca silenciosamente um sink persistente
 * injetado por um de teste em memoria).
 */
export function _resetActionAuditParaTeste() {
  if (sinkAuditoriaAcaoAtual && typeof sinkAuditoriaAcaoAtual._resetParaTeste === 'function') {
    sinkAuditoriaAcaoAtual._resetParaTeste();
  }
}

/**
 * Monta o envelope de auditoria de UMA acao (Missao 042, Gate 2). Nunca
 * inclui `args`/`dados` brutos — apenas `gerarFingerprintPayload(args)`
 * (hash determinístico, ja usado pela Domain Write Idempotency, Missao 041)
 * — satisfaz a exigencia do enunciado de nao armazenar payload bruto/PII
 * por REUSO, sem nenhuma logica nova de hashing.
 */
function construirEnvelopeAuditoriaAcao({
  agentId, tool, acao, nivelAcao, args, actorId, correlationId, alvo,
  resultado, outcome, aprovacaoConsumida, tentativas, duracaoMs, deCache = false,
}) {
  return {
    quando: new Date().toISOString(),
    agentId, tool, acao, nivelAcao,
    actorId: actorId ?? null,
    correlationId: correlationId ?? null,
    alvo: alvo ?? null,
    payloadFingerprint: gerarFingerprintPayload(args),
    resultado, // 'ok' | 'erro'
    outcome: outcome ?? null,
    aprovacaoConsumida: aprovacaoConsumida ?? null,
    tentativas, duracaoMs, deCache,
  };
}

/**
 * Envia UM envelope para o sink de auditoria ATUAL. Best-effort e SEMPRE
 * subordinado ao resultado de negocio: uma falha aqui (sink indisponivel,
 * excecao interna) e engolida silenciosamente e NUNCA propaga para
 * `executarAcaoDeAgente` — auditoria nunca pode derrubar nem alterar uma
 * execucao real (mesmo racional de "nunca lanca por falha de negocio" ja
 * documentado no proprio `executarAcaoDeAgente`).
 */
async function registrarAuditoriaAcao(envelope) {
  try {
    await sinkAuditoriaAcaoAtual.registrar(envelope);
  } catch (_erroAuditoria) {
    // intencional — ver comentario acima.
  }
}

class TimeoutError extends Error {
  constructor(ms) {
    super(`execucao excedeu o timeout de ${ms}ms`);
    this.name = 'TimeoutError';
  }
}

function comTimeout(promessa, timeoutMs) {
  if (!timeoutMs || timeoutMs <= 0) return promessa;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new TimeoutError(timeoutMs)), timeoutMs);
    promessa.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); }
    );
  });
}

function ehErroPermanente(erro) {
  // Negacoes de autorizacao/permissao sao SEMPRE definitivas - nunca
  // retry. Qualquer outro erro (rede, timeout, erro de engine) e tratado
  // como potencialmente transitorio, sujeito ao limite de tentativas.
  return erro instanceof PolicyDenyError || erro instanceof PermissaoNegadaError;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Missao 042 (Gate 4 — Domain Write Idempotency, validacao de integracao
// real). ACHADO EMPIRICO (docs/ai/DECISIONS.md, secao Gate 4), reproduzido
// por um teste dedicado: duas chamadas CONCORRENTES com a MESMA
// idempotencyKey podiam ambas executar a tool de verdade — o `has()`/`set()`
// do IdempotencyStore (Missao 030) tem um await-gap entre a checagem e a
// gravacao (a tool roda no meio), e nada fechava essa corrida. Este `Map`
// (chaveCache -> Promise EM VOO) fecha a corrida DENTRO DESTE PROCESSO: uma
// segunda chamada concorrente com a mesma chave passa a AGUARDAR a MESMA
// promessa da primeira, em vez de re-executar. Nunca substitui um lock
// distribuido real entre processos/instancias (fora do escopo desta missao —
// mesmo racional ja documentado para o proprio IdempotencyStore default em
// memoria, comentario de `criarIdempotencyStoreMemoria` acima).
const chamadasEmVooPorChave = new Map();

/**
 * Executa UMA acao de UM agente atraves da pilha completa de governanca:
 * Policy Layer -> Tool Registry -> (timeout/retry/idempotencia).
 *
 * @param {object} opts
 * @param {string} opts.agentId - id do agente no Agent Registry (ex.: 'IESC').
 * @param {string} opts.tool - nome da tool registrada para esse agente.
 * @param {string} opts.acao - nome da acao, para o envelope de auditoria.
 * @param {string} opts.nivelAcao - classificacao de risco (NIVEIS_AUTONOMIA).
 * @param {Array} [opts.args] - argumentos posicionais repassados a tool.
 * @param {string} [opts.idempotencyKey] - se informado, uma segunda chamada
 *   com a MESMA chave (agentId+tool+idempotencyKey) retorna o resultado
 *   em cache em vez de executar de novo.
 * @param {string} [opts.approvalId] - Missao 042 (Gate 1): id de uma
 *   aprovacao previamente CONCEDIDA (`approvalLayer.decidirAprovacao`,
 *   status APROVADO) para esta MESMA acao/agente. Repassado sem alteracao
 *   a `autorizarExecucaoAutomatica` — se corresponder, libera a execucao
 *   consumindo a aprovacao (uso unico); caso contrario, o comportamento e
 *   IDENTICO a nao informar nada (nega e registra uma nova solicitacao,
 *   se HIGH/CRITICAL).
 * @param {number} [opts.timeoutMs] - default 10s.
 * @param {number} [opts.maxTentativas] - default 1 (sem retry).
 * @param {number} [opts.retryDelayMs] - backoff fixo entre tentativas (default 200ms).
 * @param {string} [opts.solicitanteId] - Missao 048, Parte B: id da
 *   identidade humana (ex.: `identidade.id`) cuja mensagem originou esta
 *   tentativa — repassado sem alteracao a `autorizarExecucaoAutomatica` para
 *   que uma eventual solicitacao de aprovacao HIGH/CRITICAL nasca com
 *   `solicitanteId`, tornando-a decidivel por `isaApprovalGovernance.js`
 *   (que bloqueia auto-aprovacao). Aditivo/opcional — `null` (default)
 *   preserva o comportamento de todo chamador anterior a esta missao.
 * @returns {Promise<{ok:boolean, dados:*, erro:*, correlationId:string, actorId:string, tentativas:number, duracaoMs:number}>}
 *   NUNCA lanca por falha de negocio/timeout/permissao - sempre retorna um
 *   envelope estruturado (`ok:false` + `erro`), para que um harness externo
 *   nunca precise interpretar uma excecao nativa do Node. Erros de
 *   PROGRAMACAO (parametros obrigatorios ausentes) continuam lancando.
 *
 * Missao 042 (Gate 2): TODA saida desta funcao — sucesso, falha final, e
 * tambem um replay servido do cache de idempotencia — dispara um envelope de
 * auditoria (WHO/WHAT/TARGET/RESULT/OUTCOME/CORRELATION/IDEMPOTENCY/WHEN)
 * para o `ActionAuditSink` atual (ver `criarActionAuditSinkMemoria` acima).
 * Isso cobre por igual chamadas diretas e chamadas roteadas por
 * `isaOrchestration.js`/`isaWorkflowEngine.js` (ambas convergem aqui). Uma
 * falha no sink de auditoria nunca altera o resultado retornado.
 *
 * Missao 042 (Gate 4): quando `idempotencyKey` e informado, esta funcao e um
 * wrapper fino sobre `executarNucleo` que fecha a corrida de concorrencia
 * descrita no comentario de `chamadasEmVooPorChave` acima — uma segunda
 * chamada concorrente com a MESMA chave nunca executa a tool de novo, sempre
 * volta com `deCache:true`, igual (do ponto de vista do chamador) a um
 * cache-hit servido pelo IdempotencyStore.
 */
export async function executarAcaoDeAgente(opts) {
  const { agentId, tool, acao, nivelAcao, args = [], idempotencyKey } = opts || {};

  if (!agentId || !tool || !acao || !nivelAcao) {
    throw new Error('executarAcaoDeAgente: agentId, tool, acao e nivelAcao sao obrigatorios');
  }

  const chaveCache = idempotencyKey ? `${agentId}::${tool}::${idempotencyKey}` : null;

  if (chaveCache) {
    const emVoo = chamadasEmVooPorChave.get(chaveCache);
    if (emVoo) {
      const resultado = await emVoo;
      await registrarAuditoriaAcao(construirEnvelopeAuditoriaAcao({
        agentId, tool, acao, nivelAcao, args,
        actorId: resultado.actorId, correlationId: resultado.correlationId, alvo: chaveCache,
        resultado: resultado.ok ? 'ok' : 'erro',
        outcome: resultado.ok ? null : (resultado.erro?.nome ?? null),
        aprovacaoConsumida: resultado.aprovacaoConsumida,
        tentativas: 0, duracaoMs: 0, deCache: true,
      }));
      return { ...resultado, deCache: true };
    }
  }

  const promessa = executarNucleo(opts, chaveCache);
  if (chaveCache) chamadasEmVooPorChave.set(chaveCache, promessa);
  try {
    return await promessa;
  } finally {
    if (chaveCache) chamadasEmVooPorChave.delete(chaveCache);
  }
}

/**
 * Nucleo real de `executarAcaoDeAgente` (Missao 042, Gate 4 — extraido sem
 * mudar nenhum comportamento, apenas para o wrapper acima poder registrar a
 * promessa EM VOO antes desta funcao começar a rodar). `chaveCache` chega
 * ja calculada pelo wrapper — nunca recalculada aqui.
 */
async function executarNucleo(opts, chaveCache) {
  const {
    agentId, tool, acao, nivelAcao, args = [],
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxTentativas = DEFAULT_MAX_TENTATIVAS, retryDelayMs = 200,
    approvalId = null,
    // Missao 048, Parte B — ver policyLayer.js::autorizarExecucaoAutomatica
    // para o racional completo. Aditivo/opcional: `null` preserva o
    // comportamento de todo chamador anterior a esta missao.
    solicitanteId = null,
  } = opts || {};

  if (chaveCache && await storeIdempotenciaAtual.has(chaveCache)) {
    const cacheado = await storeIdempotenciaAtual.get(chaveCache);
    // Missao 042 (Gate 2): um replay ainda e um evento que precisa ficar
    // rastreavel (quem tentou repetir, quando) — mesmo sem executar nada de
    // novo. `deCache:true` distingue explicitamente de uma execucao real.
    await registrarAuditoriaAcao(construirEnvelopeAuditoriaAcao({
      agentId, tool, acao, nivelAcao, args,
      actorId: cacheado.actorId, correlationId: cacheado.correlationId, alvo: chaveCache,
      resultado: cacheado.ok ? 'ok' : 'erro',
      outcome: cacheado.ok ? null : (cacheado.erro?.nome ?? null),
      aprovacaoConsumida: cacheado.aprovacaoConsumida,
      tentativas: 0, duracaoMs: 0, deCache: true,
    }));
    return { ...cacheado, deCache: true };
  }

  const inicio = Date.now();
  let ultimoErro = null;
  let tentativasGastas = 0;

  for (let tentativa = 1; tentativa <= Math.max(1, maxTentativas); tentativa++) {
    tentativasGastas = tentativa;
    try {
      // Autoriza a CADA tentativa (nunca reusa uma autorizacao antiga -
      // uma desativacao do agente entre tentativas deve ser respeitada
      // imediatamente).
      const autorizacao = autorizarExecucaoAutomatica({ agentId, acao, nivelAcao, approvalId, solicitanteId });
      // Missao 017: a chamada real da tool roda DENTRO do contexto de
      // execucao do proprio agente - qualquer Service/Engine que essa
      // tool acabe chamando (via `@/lib/pocketbaseClient` ->
      // `networkIdentityClient.js`) passa a resolver para o cliente de
      // rede PROPRIO deste `agentId`, nunca o de outro (ex.: ICON deixa
      // de usar, sem saber, a conta tecnica do IOPS).
      const dados = await comTimeout(
        executarComoAgente(agentId, () => chamarTool(agentId, tool, ...args)),
        timeoutMs
      );

      const resultado = {
        ok: true, dados, erro: null,
        correlationId: autorizacao.correlationId, actorId: autorizacao.actorId,
        tentativas: tentativa, duracaoMs: Date.now() - inicio,
        // Missao 042 (Gate 1): presente somente quando esta execucao foi
        // liberada por uma aprovacao humana consumida (ver policyLayer.js)
        // — `undefined` (nunca um campo com valor falso) no caminho normal,
        // para nao alterar a forma do envelope de quem nao usa a feature.
        ...(autorizacao.aprovacaoConsumida ? { aprovacaoConsumida: autorizacao.aprovacaoConsumida } : {}),
      };
      if (chaveCache) await storeIdempotenciaAtual.set(chaveCache, resultado);
      await registrarAuditoriaAcao(construirEnvelopeAuditoriaAcao({
        agentId, tool, acao, nivelAcao, args,
        actorId: autorizacao.actorId, correlationId: autorizacao.correlationId, alvo: chaveCache,
        resultado: 'ok', outcome: null,
        aprovacaoConsumida: autorizacao.aprovacaoConsumida,
        tentativas: tentativa, duracaoMs: resultado.duracaoMs,
      }));
      return resultado;
    } catch (erro) {
      ultimoErro = erro;
      if (ehErroPermanente(erro) || tentativa >= maxTentativas) break;
      await sleep(retryDelayMs * tentativa); // backoff linear simples
    }
  }

  const duracaoFinalMs = Date.now() - inicio;
  await registrarAuditoriaAcao(construirEnvelopeAuditoriaAcao({
    agentId, tool, acao, nivelAcao, args,
    actorId: null, correlationId: null, alvo: chaveCache,
    resultado: 'erro', outcome: ultimoErro?.name || 'Error',
    aprovacaoConsumida: null,
    tentativas: tentativasGastas, duracaoMs: duracaoFinalMs,
  }));
  return {
    ok: false,
    dados: null,
    erro: {
      nome: ultimoErro?.name || 'Error',
      mensagem: ultimoErro?.message || String(ultimoErro),
      // Missao 042 (Gate 1): repassa `PolicyDenyError.detalhe` (inclui
      // `approvalId` quando uma nova solicitacao foi registrada) sem
      // exigir que o chamador faca parsing da mensagem em texto livre —
      // aditivo, `null` para qualquer erro que nao seja PolicyDenyError
      // (comportamento pre-existente inalterado).
      detalhe: ultimoErro?.detalhe ?? null,
    },
    correlationId: null, actorId: null,
    tentativas: tentativasGastas, duracaoMs: duracaoFinalMs,
  };
}

/**
 * Uso exclusivo de teste — limpa o cache de idempotencia do adapter.
 * Missao 030: delega para o store ATUAL quando ele suporta reset (o
 * default sempre suporta); nunca troca silenciosamente um store
 * persistente injetado por um de teste em memoria.
 */
export function _resetCacheIdempotenciaParaTeste() {
  if (storeIdempotenciaAtual && typeof storeIdempotenciaAtual._resetParaTeste === 'function') {
    storeIdempotenciaAtual._resetParaTeste();
  }
}

export { TimeoutError };
