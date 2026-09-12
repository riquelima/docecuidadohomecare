// isaToolSelection.js — Missao 020 (Intent -> Tool Routing + ISA
// Orchestration).
//
// PROBLEMA RESOLVIDO (PD-49, Missao 019): o roteamento generico da ISA
// sempre invocava a PRIMEIRA tool 'read' de um agente
// (`isaOrchestration.js::escolherToolDeConsulta`), independentemente de
// qual entidade/operacao a mensagem realmente mencionava. Este modulo
// substitui essa escolha por uma cadeia deterministica:
//
//   INTENT + ENTITY + CONTEXT (destino ja roteado) -> DOMAIN (implicito no
//   agentId do destino) -> AGENT -> TOOL/CAPABILITY -> [POLICY/PERMISSION/
//   EXECUTION seguem em `isaOrchestration.js`/`executarAcaoDeAgente`,
//   INALTERADOS — a selecao de tool NUNCA concede autorizacao, enunciado
//   secao 7].
//
// COMPATIBILIDADE (enunciado, secao 12): esta funcao SO e usada quando o
// chamador (`isaOrchestration.js::invocarAgentes`) recebe explicitamente
// `entidadesDetectadas` como um array (mesmo vazio) — um sinal de que uma
// classificacao REAL foi tentada (`isaCore.js`, sempre). Chamadores
// PRE-existentes que invocam `invocarAgentes` sem esse campo (todos os
// testes de integracao anteriores a esta missao — `iconIsaIntegration.
// test.js`, `icrmIsaIntegration.test.js`, `isaOrchestration.test.js`,
// `isaOrchestrationIdentidade.test.js`) continuam usando o comportamento
// LEGADO (`escolherToolLegado`, identico byte-a-byte ao antigo
// `escolherToolDeConsulta`) — ZERO mudanca de comportamento para eles.
// Agentes cujas tools nunca declaram Tool Capability Model (IOPS/IESC via
// `engineTools.js`) tambem caem sempre no caminho legado, mesmo quando o
// chamador classifica — nao ha metadado para casar.
import { listarToolsDoAgente } from 'agent-os-core';

export const STATUS_SELECAO = Object.freeze({
  SELECIONADA: 'SELECIONADA',
  NEEDS_CLARIFICATION: 'NEEDS_CLARIFICATION',
  TOOL_NAO_IMPLEMENTADO: 'TOOL_NAO_IMPLEMENTADO',
  SEM_TOOL_DISPONIVEL: 'SEM_TOOL_DISPONIVEL',
});

const OPERACAO_PADRAO = 'CONSULTAR';
const INTENT_DESCONHECIDA = 'DESCONHECIDA'; // isaIntent.js::INTENCOES.DESCONHECIDA — importado por valor (string), nao por referencia, para nao criar dependencia circular de modulo

// ISA-056, Frente D (Write intents / silent read) — achado real: agentes
// cujas tools NUNCA declaram Tool Capability Model (`entity`/`intent`
// ausentes — hoje IOPS/IESC via `engineTools.js`, e qualquer tool futura
// registrada do mesmo jeito) caem sempre no ramo LEGADO abaixo
// (`comCapability.length === 0`), que ignora `intent` completamente e
// escolhe sempre a mesma tool `modo:'read'` — inclusive quando a mensagem
// classificou um INTENT DE ESCRITA real (ex.: "Altere a escala de
// amanha." -> intent ALTERAR, roteado para IESC, que so tem tools de
// leitura sem metadado -> reproduzido nesta frente: o ramo legado
// selecionava `buscarDisponiveis` — uma tool de LEITURA sem nenhuma
// relacao com "alterar" — como se fosse uma execucao valida da
// solicitacao, status SELECIONADA, exatamente a mesma classe de falha do
// achado UC5 (ISA-055 Frente D) ja fechada para ICON/IPAD (que DECLARAM
// Tool Capability Model e por isso ja sao protegidos pelo filtro de
// intent abaixo). Esta constante e o fechamento do MESMO gap para
// QUALQUER agente legado (presente ou futuro) sem exigir que cada um
// ganhe metadado completo agora — nenhuma tool nova, nenhuma mudanca de
// comportamento para intent CONSULTAR/ANALISAR/EXECUTAR/INFORMAR/
// DESCONHECIDA (only os intents abaixo, todos claramente mutantes de
// estado, sao bloqueados no ramo legado).
const INTENCOES_ESCRITA_BLOQUEIAM_LEGADO = Object.freeze([
  'CRIAR', 'ALTERAR', 'CANCELAR', 'EXCLUIR', 'REABRIR', 'GERAR', 'ENVIAR', 'PAGAR', 'APROVAR',
]);

// ISA-056, Frente D — CAVEAT descoberto ao regressionar esta correcao
// (regressao real, `channel.e2e.test.js`, cenario multi-dominio): `intent`
// e classificado UMA VEZ para a mensagem INTEIRA (`isaIntent.js`), nunca
// por clausula/destino — `isaOrchestration.js::invocarAgentes` aplica o
// MESMO `intent` global a TODOS os destinos de um roteamento multi-dominio
// (`isaOrchestration.js`, loop `for (const destino of destinos)`). Isso
// significa que, numa mensagem como "altere o contrato e verifique a
// fatura", o intent global classificado (ALTERAR, primeira correspondencia
// do catalogo) chegaria tambem ao destino FINANCE (IFIN) mesmo que a
// CLAUSULA relativa a IFIN seja, na pratica, uma leitura — bloquear o
// ramo legado nesse caso seria um FALSO POSITIVO (nao e o achado real
// desta frente, que e sobre uma mensagem de UM SO dominio cujo intent de
// escrita e diluido por um agente legado). Por isso o bloqueio SO se
// aplica quando o chamador confirma que o intent classificado e
// confiavel PARA ESTE destino especifico (`intentConfiavelParaEsteDestino`,
// default `true` para chamadores diretos/testes unitarios que nao
// participam de roteamento multi-dominio) — `isaOrchestration.js` passa
// `false` explicitamente quando `destinos.length > 1` (nao ha como saber,
// sem uma arquitetura nova de classificacao por clausula — fora de escopo
// desta missao, enunciado: "nao criar uma nova arquitetura" — a qual
// parte do intent global pertence a qual destino). Roteamento
// single-dominio (a imensa maioria dos casos, incluindo TODOS os 5
// comandos mandatados por esta frente) continua 100% protegido.

/**
 * Escolha LEGADA — comportamento identico ao antigo
 * `isaOrchestration.js::escolherToolDeConsulta` (Missao 011/015): prefere
 * a primeira tool `modo:'read'`, senao a primeira tool registrada. Usada
 * quando o chamador nao pediu selecao por capability (compatibilidade,
 * ver cabecalho) OU quando o agente nao tem nenhuma tool com Tool
 * Capability Model declarado.
 */
function escolherToolLegado(todasAsTools) {
  const leitura = todasAsTools.find((t) => t.modo === 'read');
  return (leitura || todasAsTools[0]).nome;
}

/**
 * Seleciona, deterministicamente, qual tool de `agentId` melhor atende a
 * `intent`/`entidades`/`operacoes` ja classificados pela ISA. Nunca lanca
 * — toda ambiguidade ou ausencia de correspondencia e um ESTADO explicito
 * (`STATUS_SELECAO`), nunca uma excecao nem uma escolha arbitraria
 * (enunciado, secao 4/5: "nao escolher arbitrariamente").
 *
 * @param {string} agentId
 * @param {object} classificacao
 * @param {string} [classificacao.intent] - `isaIntent.js::INTENCOES` (ex.:
 *   'CONSULTAR'). Ignorado quando ausente ou 'DESCONHECIDA' (sinal
 *   insuficiente para filtrar, nao um filtro valido — mensagens terse sem
 *   verbo reconhecido nao devem virar TOOL_NAO_IMPLEMENTADO so por isso).
 * @param {string[]} [classificacao.entidades] - `isaEntity.js::
 *   classificarEntidades`. Array vazio = nenhuma entidade reconhecida na
 *   mensagem (todas as tools do agente continuam candidatas — a
 *   desambiguacao cai inteiramente sobre intent+operacao).
 * @param {string[]} [classificacao.operacoes] - `isaOperation.js::
 *   classificarOperacoes`. Array vazio = nenhuma operacao especifica
 *   reconhecida (prefere a tool cuja `operation` e 'CONSULTAR', o padrao).
 * @returns {{status: string, tool?: string, motivo?: string, candidatas?: string[], modoSelecao?: string}}
 */
export function selecionarToolPorCapability(agentId, { intent, entidades = [], operacoes = [], intentConfiavelParaEsteDestino = true } = {}) {
  const todas = listarToolsDoAgente(agentId);
  if (todas.length === 0) {
    return Object.freeze({
      status: STATUS_SELECAO.SEM_TOOL_DISPONIVEL,
      motivo: `agente '${agentId}' registrado mas sem nenhuma tool no Tool Registry`,
    });
  }

  const comCapability = todas.filter((t) => t.entity != null);
  if (comCapability.length === 0) {
    // ISA-056, Frente D: um intent de ESCRITA real nunca deve resolver
    // silenciosamente para a tool de leitura padrao do ramo legado (ver
    // comentario de `INTENCOES_ESCRITA_BLOQUEIAM_LEGADO` no topo do
    // arquivo). CONSULTAR/ANALISAR/EXECUTAR/INFORMAR/DESCONHECIDA (ou
    // nenhum intent) preservam o comportamento LEGADO byte-a-byte —
    // apenas os intents abaixo, todos mutantes de estado, sao afetados.
    if (intent && intentConfiavelParaEsteDestino && INTENCOES_ESCRITA_BLOQUEIAM_LEGADO.includes(intent)) {
      return Object.freeze({
        status: STATUS_SELECAO.TOOL_NAO_IMPLEMENTADO,
        motivo: `agente '${agentId}' nao declara nenhuma tool para o intent de escrita '${intent}' (agente somente leitura/legado — nenhuma tool com Tool Capability Model)`,
        entidadesDetectadas: Object.freeze([...entidades]),
      });
    }
    // Agente legado (nenhuma tool declara Tool Capability Model) — mesmo
    // comportamento de sempre, byte-a-byte.
    return Object.freeze({ status: STATUS_SELECAO.SELECIONADA, tool: escolherToolLegado(todas), modoSelecao: 'LEGADO' });
  }

  let candidatas = comCapability;
  if (intent && intent !== INTENT_DESCONHECIDA) {
    candidatas = candidatas.filter((t) => !t.intent || t.intent === intent);
  }
  if (entidades.length > 0) {
    candidatas = candidatas.filter((t) => entidades.includes(t.entity));
  }

  if (candidatas.length === 0) {
    return Object.freeze({
      status: STATUS_SELECAO.TOOL_NAO_IMPLEMENTADO,
      motivo: entidades.length > 0
        ? `nenhuma tool de '${agentId}' atende a entidade/intencao detectada (entidades: ${entidades.join(', ')}${intent ? `, intent: ${intent}` : ''})`
        : `nenhuma tool de '${agentId}' atende a intencao detectada (${intent})`,
      entidadesDetectadas: Object.freeze([...entidades]),
    });
  }

  if (candidatas.length === 1) {
    return Object.freeze({ status: STATUS_SELECAO.SELECIONADA, tool: candidatas[0].nome, modoSelecao: 'CAPABILITY' });
  }

  // Mais de uma candidata compartilhando entidade(s)/intent — desambiguar
  // por operacao (enunciado, secao 3 — ex.: LEAD + operacao ausente ->
  // consultarLead; LEAD + 'localizar' -> localizarLead).
  const porOperacaoDetectada = operacoes.length > 0
    ? candidatas.filter((t) => operacoes.includes(t.operation))
    : [];
  if (porOperacaoDetectada.length === 1) {
    return Object.freeze({ status: STATUS_SELECAO.SELECIONADA, tool: porOperacaoDetectada[0].nome, modoSelecao: 'CAPABILITY' });
  }
  if (porOperacaoDetectada.length === 0) {
    const padrao = candidatas.filter((t) => t.operation === OPERACAO_PADRAO);
    if (padrao.length === 1) {
      return Object.freeze({ status: STATUS_SELECAO.SELECIONADA, tool: padrao[0].nome, modoSelecao: 'CAPABILITY_PADRAO' });
    }
  }

  const candidatasFinais = porOperacaoDetectada.length > 0 ? porOperacaoDetectada : candidatas;
  return Object.freeze({
    status: STATUS_SELECAO.NEEDS_CLARIFICATION,
    motivo: 'mais de uma tool plausivel para a mesma entidade/operacao — selecao arbitraria nao permitida (enunciado secao 4)',
    candidatas: Object.freeze(candidatasFinais.map((t) => t.nome)),
  });
}

export { escolherToolLegado };
