// domainWriteIdempotency.js — Missao 041, Frente A (Domain Write Idempotency).
//
// CONTEXTO (ver docs/ai/ISA-WRITE-IDEMPOTENCY.md para a analise completa):
// o mecanismo de idempotencia em si — a primitiva atomica cross-processo —
// ja existe e esta provado desde a Missao 030: `executarAcaoDeAgente`
// (agent-os-core/salutisAgentAdapter.js) aceita um `idempotencyKey` de
// chamador e o compoe em `${agentId}::${tool}::${idempotencyKey}`, usando
// o `IdempotencyStore` injetavel (memoria por padrao; PocketBase via
// `pocketbaseIdempotencyStore.js`, com claim atomico garantido por indice
// UNICO em `cache_key` — migration 237). Isso NUNCA foi escrito apenas
// para "dedup de mensagem de canal": opera no nivel de qualquer chamada
// de tool feita por um agente, generico desde a origem.
//
// O QUE FALTAVA (o gap real, estreito, identificado nesta missao): uma
// CONVENCAO para CONSTRUIR esse `idempotencyKey` de forma segura
// especificamente para escritas de dominio — vinculada a ator +
// capability + alvo + fingerprint do payload — de modo que uma chave
// reaproveitada (ou coincidentemente igual) NUNCA deixe um ator,
// capability, alvo ou payload DIFERENTE reusar silenciosamente o
// resultado em cache de uma escrita anterior sem relacao com ela
// ("replay indevido", enunciado da Missao 041, Frente A).
//
// Este modulo e PURO e ADITIVO: nao altera `salutisAgentAdapter.js`, nao
// altera a migration do PocketBase, nao duplica nem substitui o
// mecanismo atomico existente — apenas fornece a chave a ser passada,
// SEM modificacao, como o `idempotencyKey` de `executarAcaoDeAgente`,
// para que a garantia atomica ja existente se estenda automaticamente a
// essas quatro dimensoes. Nao esta acoplado a nenhum caso de escrita
// especifico (nao assume o formato de nenhuma tool/capability em
// particular) — qualquer futura escrita de dominio pode reusar esta
// mesma funcao.
//
// Fail-closed: identico ao padrao do resto do agent-os-core
// (`permissionModel.js`, `policyLayer.js`, `approvalLayer.js`) — campos
// obrigatorios ausentes ou de tipo errado lancam, nunca compoe uma chave
// parcial ou adivinhada.

import { createHash } from 'node:crypto';

// A collection `idempotency_keys` (migration 1787700300_237) define
// `cache_key` com `max: 300`. `executarAcaoDeAgente` ainda prefixa a
// chave recebida com `${agentId}::${tool}::` antes de gravar. Este limite
// deixa margem generosa para esse prefixo dentro do teto real de 300 —
// excede-lo e um erro fail-closed nesta camada (cedo, na construcao da
// chave), nunca um truncamento silencioso na escrita real (que poderia
// colidir duas chaves logicamente distintas).
export const LIMITE_TAMANHO_CHAVE = 220;

// Missao ISA-055, Frente X (Testes adversariais expandidos) — ACHADO
// REAL (reproduzido ao vivo, nao hipotetico): `stringificarEstavel`
// abaixo e recursiva SEM limite de profundidade. Um payload deliberada ou
// acidentalmente aninhado em profundidade suficiente (ex.: um array
// encaixado em si mesmo repetidamente — poucos KB de JSON bastam para
// centenas de milhares de niveis) faz `gerarFingerprintPayload` estourar
// a pilha de chamadas com um `RangeError: Maximum call stack size
// exceeded` NATIVO do motor JS — NUNCA o erro tipado
// `DomainWriteIdempotencyError` que este modulo promete no seu proprio
// contrato ("campos obrigatorios ausentes ou de tipo errado lancam,
// nunca compoe uma chave parcial ou adivinhada"). Hoje o UNICO chamador
// real (`isaWriteParameterExtraction.js::prepararEscritaConversacionalLead`)
// so passa `{observacoes:'<string>'}` (profundidade 1) — nao e
// explorável AINDA. Mas este modulo e deliberadamente generico e
// documentado para reuso por "qualquer futura escrita de dominio" (ver
// cabecalho do arquivo) — sem este limite, a PROXIMA escrita
// conversacional que aceitar um payload estruturado vindo do usuario
// (ex.: um objeto JSON livre, nao so uma string extraida por regex)
// herdaria silenciosamente um vetor de negacao de servico (derrubar o
// processo Node por estouro de pilha) via uma unica requisicao HTTP
// pequena porem profundamente aninhada. Corrigido AQUI, na unica funcao
// central de serializacao, para que a garantia valha para todo reuso
// futuro sem exigir que cada novo chamador lembre de validar profundidade
// por conta propria — mesmo racional de "correcao na fonte, nao no
// sintoma" ja aplicado nas Frentes R/S desta missao.
export const LIMITE_PROFUNDIDADE_SERIALIZACAO = 50;

export class DomainWriteIdempotencyError extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'DomainWriteIdempotencyError';
  }
}

function exigirStringNaoVazia(valor, nomeCampo) {
  if (typeof valor !== 'string' || valor.trim().length === 0) {
    throw new DomainWriteIdempotencyError(
      `construirIdempotencyKeyEscrita: '${nomeCampo}' e obrigatorio e deve ser uma string nao vazia.`
    );
  }
  return valor;
}

// Serializacao estavel (chaves de objeto ordenadas, recursiva): dois
// objetos com as mesmas chaves/valores em ORDENS DIFERENTES de insercao
// devem produzir o MESMO fingerprint — o payload e dado de negocio, o
// fingerprint nao deve depender de um detalhe incidental de construcao do
// objeto em JS.
function stringificarEstavel(valor, profundidade = 0) {
  if (profundidade > LIMITE_PROFUNDIDADE_SERIALIZACAO) {
    throw new DomainWriteIdempotencyError(
      `gerarFingerprintPayload: payload excede a profundidade maxima segura de serializacao (${LIMITE_PROFUNDIDADE_SERIALIZACAO} niveis) — recusado fail-closed (nunca um RangeError de estouro de pilha nao tratado).`
    );
  }
  if (valor === null || typeof valor !== 'object') {
    return JSON.stringify(valor === undefined ? null : valor);
  }
  if (Array.isArray(valor)) {
    return `[${valor.map((item) => stringificarEstavel(item, profundidade + 1)).join(',')}]`;
  }
  const chaves = Object.keys(valor).sort();
  return `{${chaves.map((chave) => `${JSON.stringify(chave)}:${stringificarEstavel(valor[chave], profundidade + 1)}`).join(',')}}`;
}

/**
 * gerarFingerprintPayload(payload) — hash SHA-256 (hex, truncado a 32
 * chars — colisao pratica irrelevante para o proposito de dedup local, e
 * mantem a chave final curta) de uma serializacao estavel do payload.
 * Mesmo payload (mesmas chaves/valores, qualquer ordem de insercao) ->
 * mesmo fingerprint, sempre. Payload ausente/undefined e tratado como
 * "nenhum payload" (nem toda escrita de dominio tem corpo — algumas so
 * referenciam o alvo), de forma deterministica.
 */
export function gerarFingerprintPayload(payload) {
  const serializado = stringificarEstavel(payload, 0);
  return createHash('sha256').update(serializado).digest('hex').slice(0, 32);
}

/**
 * construirIdempotencyKeyEscrita({actorId, capability, target, payload,
 * nonceNegocio}) — a peca central deste modulo. Compoe uma chave que
 * amarra a escrita a QUEM (actorId), O QUE (capability), EM QUE (target)
 * e COM QUAL DADO (fingerprint do payload). Passar o retorno desta
 * funcao, sem alteracao, como `idempotencyKey` de `executarAcaoDeAgente`
 * estende a garantia atomica ja existente (Missao 030) a essas quatro
 * dimensoes — sem tocar em `executarAcaoDeAgente`.
 *
 * `nonceNegocio` (opcional) e um escape-hatch explicito para quando o
 * PROPRIO dominio precisa de mais uma dimensao de distincao alem de
 * ator+capability+alvo+payload (ex.: duas correcoes legitimas e
 * distintas, no mesmo alvo, com o mesmo payload textual, feitas pelo
 * mesmo ator em momentos diferentes — o dominio decide o nonce, nunca
 * este modulo). Nunca usado por padrao, para nao enfraquecer a dedup por
 * engano.
 */
export function construirIdempotencyKeyEscrita({ actorId, capability, target, payload, nonceNegocio } = {}) {
  exigirStringNaoVazia(actorId, 'actorId');
  exigirStringNaoVazia(capability, 'capability');
  exigirStringNaoVazia(target, 'target');
  if (nonceNegocio !== undefined) {
    exigirStringNaoVazia(nonceNegocio, 'nonceNegocio');
  }

  const fingerprint = gerarFingerprintPayload(payload);
  const partes = [actorId, capability, target, fingerprint];
  if (nonceNegocio !== undefined) {
    partes.push(nonceNegocio);
  }
  const chave = partes.join('::');

  if (chave.length > LIMITE_TAMANHO_CHAVE) {
    throw new DomainWriteIdempotencyError(
      `construirIdempotencyKeyEscrita: chave resultante (${chave.length} chars) excede o limite seguro de ${LIMITE_TAMANHO_CHAVE} chars (coluna 'cache_key' da migration 237 tem max 300, e 'executarAcaoDeAgente' ainda prefixa com '\${agentId}::\${tool}::'). Reduza actorId/capability/target/nonceNegocio — nunca trunque o fingerprint.`
    );
  }

  return chave;
}
