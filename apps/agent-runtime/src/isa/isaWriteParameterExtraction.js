// isaWriteParameterExtraction.js — Missao 045 (ISA Conversational Write
// Enablement), Frentes B (CONVERSATIONAL IDEMPOTENCY) + C (WRITE
// PARAMETER EXTRACTION) + D (ENTITY RESOLUTION ORDER).
//
// ESCOPO DELIBERADAMENTE ESTREITO (enunciado, secao 14 — "Somente:
// icrm.atualizarObservacoesLead"): este modulo NAO e um mecanismo
// generico de extracao de parametros de escrita — e especifico a UMA
// unica capability. Uma futura escrita conversacional diferente exige uma
// nova decisao explicita e, muito provavelmente, um novo modulo, nunca
// uma extensao silenciosa deste (mesmo racional ja aplicado a
// `isaEntityResolution.js::RESOLVEDORES`, "ESCOPO FECHADO, NUNCA POR
// SIMETRIA").
//
// FRENTE D (ENTITY RESOLUTION ORDER) — achado direto de leitura de
// codigo: `isaEntityResolution.js::resolverEntidadesParaDestinos` (Missao
// 034) JA roda, para QUALQUER destino ICRM cuja mensagem mencione uma
// entidade LEAD com referencia extraivel, ANTES da selecao de tool
// (`isaOrchestration.js::invocarAgentes` chama `selecionarToolPorCapability`
// so DEPOIS de `isaCore.js` ja ter chamado `resolverEntidadesParaDestinos`
// e substituido `argsPorAgente` pelo resultado). Isto e INDEPENDENTE de
// qual tool acaba sendo selecionada — ja rodava exatamente assim mesmo
// ANTES da Frente A desta missao, so que o `leadId` resolvido era
// descartado sem uso porque nenhuma tool tinha `entity:'LEAD'` mais
// `intent:'ALTERAR'` para receber-lo. NENHUMA mudanca de ORDEM foi
// necessaria — a unica correcao real e a deste modulo: preservar o
// `leadId` ja resolvido ao MESCLAR (nunca sobrescrever) o valor de
// `observacoes` extraido da mensagem (Frente C) no mesmo
// `argsPorAgente.ICRM[0]`.
//
// FRENTE C (WRITE PARAMETER EXTRACTION) — `extrairNovoValorObservacoes`
// abaixo e puramente lexical/deterministico (ZERO NLU/LLM, mesmo desenho
// de `isaEntityResolution.js::extrairReferenciaDeTexto`): reconhece
// SOMENTE o padrao "para '<texto>'"/'para "<texto>"' (aspas retas ou
// tipograficas) na mensagem ja recebida pela ISA. Nenhum outro formato e
// aceito — em particular, o texto INTEIRO da mensagem NUNCA e usado como
// valor de observacoes (enunciado: "NUNCA... usar o texto inteiro como
// observacao sem regra"). Quando nenhuma citacao e encontrada, a funcao
// retorna `null` — o chamador NUNCA inventa um valor, e a escrita fica
// naturalmente fail-closed (falta de `observacoes`) rio abaixo, em
// `icrmAgent.js::atualizarObservacoesLead` (`CRITERIO_AUSENTE`), sem
// nenhum caminho novo de erro sendo criado aqui.
//
// FRENTE B (CONVERSATIONAL IDEMPOTENCY) — `prepararEscritaConversacionalLead`
// so constroi um `idempotencyKey` (via `agent-os-core::
// construirIdempotencyKeyEscrita`, SEM modificacao, mesmo padrao ja usado
// pelo script real do Gate 5 -- `isaGate5RealWrite.mjs`) quando TODAS as
// tres dimensoes exigidas pelo enunciado ja sao REAIS: `actorId` (a
// identidade ja resolvida pela ISA, Missao 016 — NUNCA um valor
// fabricado), `target` (o `leadId` ja resolvido por
// `resolverEntidadesParaDestinos`, Missao 034 — NUNCA o texto livre da
// referencia), e `payload` (o `observacoes` extraido acima). Faltando
// qualquer uma das tres, NENHUMA chave e construida (a funcao retorna
// `idempotencyKeyPorAgente: {}` para aquele destino) — nunca uma chave
// parcial/adivinhada. A chave so e de fato APLICADA a uma chamada real
// por `isaOrchestration.js::invocarAgentes`, e so quando a tool
// EFETIVAMENTE selecionada para aquele destino tem `modo:'write'` (nunca
// para uma tool de leitura que por acaso compartilhe o destino) — ver
// comentario em `invocarAgentes`.
import { construirIdempotencyKeyEscrita } from 'agent-os-core';
import { INTENCOES } from './isaIntent.js';
import { ENTIDADES } from './isaEntity.js';

const AGENTE_ALVO = 'ICRM';
const CAPABILITY_ALVO = 'icrm.atualizarObservacoesLead';

// Padroes de citacao aceitos, em ordem de tentativa — aspas retas
// primeiro (mais comuns em teclados reais), depois tipograficas. Cada um
// exige a MESMA aspa (ou o par tipografico correspondente) fechando a
// citacao — nunca aspas de tipos diferentes abrindo/fechando.
const PADROES_CITACAO = Object.freeze([
  /\bpara\b\s*[:\-]?\s*"([^"]+)"/iu,
  /\bpara\b\s*[:\-]?\s*'([^']+)'/iu,
  /\bpara\b\s*[:\-]?\s*“([^”]+)”/iu,
  /\bpara\b\s*[:\-]?\s*‘([^’]+)’/iu,
]);

/**
 * Extrai o novo valor de `observacoes` de uma mensagem em linguagem
 * natural, quando (e SOMENTE quando) o texto contem literalmente
 * "para '<algo>'" (ou variantes de aspas). Retorna a string extraida
 * (trim aplicado; `null` se vazia apos trim) ou `null` quando nenhum
 * padrao reconhecido aparece — nunca lanca, nunca adivinha.
 */
export function extrairNovoValorObservacoes(mensagem) {
  const texto = typeof mensagem === 'string' ? mensagem : '';
  if (!texto) return null;

  for (const padrao of PADROES_CITACAO) {
    const match = padrao.exec(texto);
    if (match && match[1]) {
      const valor = match[1].trim();
      if (valor.length > 0) return valor;
    }
  }
  return null;
}

/**
 * Ponto de integracao chamado por `isaCore.js`, logo apos
 * `resolverEntidadesParaDestinos` (Missao 034) e ANTES de `invocarAgentes`
 * — nos DOIS pontos do pipeline onde isso ja acontece hoje (ramo
 * DIRECT_TOOL do Decision Engine e o caminho de roteamento legado). Nunca
 * chamado para nenhum outro destino/dominio/capability.
 *
 * @param {object[]} destinos - `resolucaoEntidades.destinosParaInvocacao`.
 * @param {object} argsPorAgente - `resolucaoEntidades.argsPorAgente` (ja
 *   contem `{leadId}` para o destino ICRM, quando a resolucao de entidade
 *   teve sucesso).
 * @param {string[]} entidadesDetectadas
 * @param {string} intent - `intencao.intent` (`isaIntent.js::INTENCOES`).
 * @param {string} mensagem - `envelope.message` (texto ja recebido pela
 *   ISA — NUNCA saida de NLU/LLM).
 * @param {object} [identidade] - identidade ja resolvida (Missao 016).
 * @returns {{argsPorAgente: object, idempotencyKeyPorAgente: object}}
 */
export function prepararEscritaConversacionalLead({
  destinos = [], argsPorAgente = {}, entidadesDetectadas = [], intent, mensagem, identidade,
} = {}) {
  const semMudanca = { argsPorAgente, idempotencyKeyPorAgente: {} };

  if (intent !== INTENCOES.ALTERAR) return semMudanca;
  if (!entidadesDetectadas.includes(ENTIDADES.LEAD)) return semMudanca;
  const destinoIcrm = destinos.find((d) => d.agentId === AGENTE_ALVO);
  if (!destinoIcrm) return semMudanca;

  const novoValor = extrairNovoValorObservacoes(mensagem);
  if (novoValor === null) return semMudanca;

  const argsAtuais = Array.isArray(argsPorAgente[AGENTE_ALVO]) ? argsPorAgente[AGENTE_ALVO] : [];
  const primeiroArgAtual = (argsAtuais[0] && typeof argsAtuais[0] === 'object') ? argsAtuais[0] : {};
  const leadId = primeiroArgAtual.leadId;

  // Mescla (nunca sobrescreve) — preserva `leadId` ja resolvido por
  // `resolverEntidadesParaDestinos` e qualquer outro campo explicito que
  // o chamador ja tivesse passado (ex.: `identidade`, se presente aqui
  // nesta etapa — normalmente ainda nao, `construirArgsComIdentidade` so
  // roda depois, dentro de `invocarAgentes`).
  const argsPorAgenteFinal = {
    ...argsPorAgente,
    [AGENTE_ALVO]: [{ ...primeiroArgAtual, observacoes: novoValor }, ...argsAtuais.slice(1)],
  };

  const idempotencyKeyPorAgente = {};
  if (leadId && identidade && typeof identidade.id === 'string' && identidade.id) {
    try {
      idempotencyKeyPorAgente[AGENTE_ALVO] = construirIdempotencyKeyEscrita({
        actorId: identidade.id,
        capability: CAPABILITY_ALVO,
        target: `lead:${leadId}`,
        payload: { observacoes: novoValor },
      });
    } catch {
      // Fail-closed do jeito mais seguro possivel: uma chave que nao pode
      // ser construida (ex.: excedeu o limite de tamanho) NUNCA impede a
      // tentativa de escrita em si (isso seria uma nova categoria de
      // negacao nao prevista pelo enunciado) — apenas significa que esta
      // execucao especifica segue SEM idempotencyKey, exatamente como
      // qualquer chamada legada de `invocarAgentes` ja se comporta hoje.
    }
  }

  return { argsPorAgente: argsPorAgenteFinal, idempotencyKeyPorAgente };
}
