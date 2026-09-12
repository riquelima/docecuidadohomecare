// isaConversationMemoryStore.js — Missao 053-D.1 (Persistencia Real da
// Memoria de Sessao da ISA).
//
// CAMADA PERSISTENTE (aprovacao 053-D.1, secao 5) — separada e distinta
// da CAMADA PURA em `isaConversationContext.js` (criarMemoriaVazia/
// criarRegistroTurno/registrarTurnoNaMemoria/obterMemoriaDaSessao/
// obterUltimosTurnosDaMemoria/limparMemoriaDaSessao), que continua
// EXATAMENTE como estava na Missao 053-D — nenhuma linha alterada,
// nenhuma delas toca `pb`/banco. Este modulo NOVO e o UNICO lugar desta
// subetapa que fala com PocketBase para a memoria conversacional
// estruturada, seguindo o MESMO padrao de "Store" ja usado no resto do
// diretorio (`isaSessionStore.js`/`pocketbaseIdempotencyStore.js`/
// `workflowExecutionStore.js`/`workflowStepsStore.js`/`rateLimitStore.js`
// — cada um borda de I/O pura sobre UMA collection/UM campo, injecao de
// `pb` sempre pelo chamador, nunca importado direto).
//
// Reaproveita `isaSessionStore.js::obterSessaoPorId`/`atualizarSessao`
// (que ja tocam exatamente o registro `agent_isa_sessoes` certo) em vez
// de duplicar `pb.collection('agent_isa_sessoes')` aqui — nunca um
// segundo caminho de acesso a mesma collection.
//
// Campo real (migration 257, aditiva a 233): `conversation_memory`
// (json) — PARALELO a `context` (json, migration 233), nunca o mesmo
// campo, nunca lido/escrito por este modulo com o nome `context`.
//
// LEITURA — FAIL-SAFE (aprovacao 053-D.1, secao 7): dado externo/
// persistido nunca e confiavel por construcao (pode ser de uma sessao
// anterior a migration 257, pode estar ausente, pode estar corrompido
// por uma edicao manual ou por uma versao futura incompativel do
// schema). `carregarMemoriaConversacionalDaSessao` NUNCA lanca por
// causa do CONTEUDO de `conversation_memory` — na pior hipotese descarta
// SOMENTE a memoria (nunca a sessao/identidade/`context`) e devolve a
// memoria vazia canonica, com um motivo auditavel no retorno (MESMO
// idioma ja usado por `isaSession.js::resolverSessao` — campo
// `motivoNovaSessao`, nunca `console.*`: este repositorio nao usa
// logging ad-hoc na camada `src/isa/`, diagnosticos sao sempre um campo
// de retorno auditavel).
//
// ESCRITA — FAIL-CLOSED para erro de PROGRAMACAO (aprovacao 053-D.1,
// secao 6): a entrada de `persistirMemoriaConversacionalNaSessao` e
// SEMPRE o retorno de `registrarTurnoNaMemoria` (camada pura, MESMA
// subetapa 053-D) — se essa forma basica nao for respeitada, ou se os
// LIMITES JA CALIBRADOS em 053-D (`MAX_TURNOS_MEMORIA`/
// `MAX_BYTES_MEMORIA` — reaproveitados aqui por IMPORTACAO, nunca
// redefinidos) forem excedidos, isso e um bug do CHAMADOR (nunca dado
// externo corrompido) — mesmo idioma de `isaAudit.js` ("omitir campo
// exigido e erro de programacao, lanca, nunca silencioso"). Esta funcao
// NUNCA trunca por conta propria (isso duplicaria a logica que ja existe
// em `registrarTurnoNaMemoria`) — so PERSISTE ou RECUSA.
import * as store from './isaSessionStore.js';
import { criarMemoriaVazia, MAX_TURNOS_MEMORIA, MAX_BYTES_MEMORIA } from './isaConversationContext.js';

/**
 * Validacao estrutural MINIMA de uma memoria persistida (nunca valida
 * profundamente cada campo de cada turno — esta memoria e HISTORICO,
 * nunca autoridade, entao um campo individual estranho dentro de um
 * turno nao justifica descartar TODO o historico; so a FORMA externa
 * `{turns: Array}` com cada turno minimamente reconhecivel precisa ser
 * respeitada, e o TAMANHO/QUANTIDADE precisam respeitar os MESMOS tetos
 * calibrados em 053-D — um valor persistido que os excede so pode ter
 * vindo de fora do caminho normal de escrita desta subetapa, logo e
 * tratado como corrompido, nunca "confiado e truncado silenciosamente").
 */
function memoriaPersistidaEhValida(bruto) {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return false;
  if (!Array.isArray(bruto.turns)) return false;
  if (bruto.turns.length > MAX_TURNOS_MEMORIA) return false;
  const cadaTurnoReconhecivel = bruto.turns.every(
    (t) => t && typeof t === 'object' && typeof t.timestamp === 'string' && typeof t.turn !== 'undefined',
  );
  if (!cadaTurnoReconhecivel) return false;
  if (JSON.stringify(bruto.turns).length > MAX_BYTES_MEMORIA) return false;
  return true;
}

/**
 * Carrega a memoria conversacional PERSISTIDA de uma sessao (Missao
 * 053-D.1). Nunca lanca. Devolve sempre:
 *   { memoria: {turns, memoryTruncated, sizeBytes}, descartada: boolean, motivo: string|null }
 * `memoria` esta sempre no MESMO formato produzido pela camada pura
 * (`criarMemoriaVazia()`/`registrarTurnoNaMemoria(...)`), pronta para
 * `obterMemoriaDaSessao`/`obterUltimosTurnosDaMemoria` ou para servir de
 * base a um novo `registrarTurnoNaMemoria(memoria, novoTurno)`.
 *
 * @param {object} pb - cliente PocketBase (mesma injecao de `isaSessionStore.js`).
 * @param {string} sessionId - `sessao.sessionId` (id do registro `agent_isa_sessoes`).
 */
export async function carregarMemoriaConversacionalDaSessao(pb, sessionId) {
  const registro = await store.obterSessaoPorId(pb, sessionId);
  if (!registro) {
    return { memoria: criarMemoriaVazia(), descartada: false, motivo: 'sessao nao encontrada — memoria vazia devolvida' };
  }

  const bruto = registro.conversation_memory;
  if (bruto === undefined || bruto === null) {
    // Sessao anterior a migration 257 (ou sessao nova cujo default nao
    // foi aplicado por algum caminho de criacao fora de `criarSessao` —
    // ambos os casos tratados IDENTICAMENTE, nunca um erro).
    return { memoria: criarMemoriaVazia(), descartada: false, motivo: null };
  }

  if (!memoriaPersistidaEhValida(bruto)) {
    return {
      memoria: criarMemoriaVazia(),
      descartada: true,
      motivo: 'conversation_memory persistida invalida ou fora dos limites — descartada; sessao/identidade/context preservados',
    };
  }

  const turns = bruto.turns.map((t) => Object.freeze({ ...t }));
  return {
    memoria: Object.freeze({
      turns: Object.freeze(turns),
      memoryTruncated: !!bruto.memoryTruncated,
      sizeBytes: typeof bruto.sizeBytes === 'number' ? bruto.sizeBytes : JSON.stringify(turns).length,
    }),
    descartada: false,
    motivo: null,
  };
}

/**
 * Persiste a memoria conversacional (ja construida pela camada pura,
 * 053-D) na sessao real. NUNCA aplica truncamento aqui — recusa
 * (lanca) se o que foi passado ja nao respeitar os MESMOS limites de
 * 053-D, porque isso so pode ser um erro do chamador (a camada pura
 * SEMPRE devolve algo dentro dos limites, por construcao). Escreve
 * SOMENTE o campo `conversation_memory` — nunca `context`/`turn_count`/
 * qualquer outro campo de sessao (isso continua sendo responsabilidade
 * exclusiva de `isaSession.js::registrarTurno`).
 *
 * @param {object} pb
 * @param {string} sessionId
 * @param {{turns: Array, memoryTruncated?: boolean, sizeBytes?: number}} memoria
 * @returns {Promise<object>} o registro de sessao real ja atualizado (forma bruta do `pb`, mesma convencao de `isaSessionStore.js::atualizarSessao`).
 */
export async function persistirMemoriaConversacionalNaSessao(pb, sessionId, memoria) {
  if (!memoria || !Array.isArray(memoria.turns)) {
    throw new Error(
      'persistirMemoriaConversacionalNaSessao: memoria invalida (esperado {turns:[...]}) — erro de programacao no chamador; use sempre o retorno de registrarTurnoNaMemoria().',
    );
  }
  if (memoria.turns.length > MAX_TURNOS_MEMORIA) {
    throw new Error(
      `persistirMemoriaConversacionalNaSessao: memoria excede MAX_TURNOS_MEMORIA (${MAX_TURNOS_MEMORIA}) — erro de programacao no chamador; registrarTurnoNaMemoria() ja deveria ter truncado.`,
    );
  }
  const tamanho = JSON.stringify(memoria.turns).length;
  if (tamanho > MAX_BYTES_MEMORIA) {
    throw new Error(
      `persistirMemoriaConversacionalNaSessao: memoria excede MAX_BYTES_MEMORIA (${MAX_BYTES_MEMORIA}, real ${tamanho}) — erro de programacao no chamador; registrarTurnoNaMemoria() ja deveria ter truncado.`,
    );
  }

  return store.atualizarSessao(pb, sessionId, {
    conversation_memory: {
      turns: memoria.turns,
      memoryTruncated: !!memoria.memoryTruncated,
      sizeBytes: typeof memoria.sizeBytes === 'number' ? memoria.sizeBytes : tamanho,
    },
  });
}
