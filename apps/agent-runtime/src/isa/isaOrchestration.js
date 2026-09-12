// isaOrchestration.js — Missao 011 (ISA Foundation), etapas 6-7/8:
// MULTI-DOMAIN + AGENT INVOCATION.
//
// Fluxo obrigatorio (enunciado secao 7, identico ao ja existente em
// `agent-os-core/salutisAgentAdapter.js`): ISA -> POLICY -> PERMISSION ->
// AGENT -> TOOL/WORKFLOW -> RESULT -> AUDIT. Este modulo NAO reimplementa
// nenhuma dessas camadas — ele so decide, para cada destino do roteamento
// (isaRouting.js), COMO invocar o agente de dominio, sempre atraves de
// `executarAcaoDeAgente` (agent-os-core), que ja garante Policy Layer +
// Tool Registry + timeout + retry + idempotencia. Zero bypass: nao existe
// nenhum caminho de codigo aqui que chame uma tool diretamente ou
// contorne a autorizacao.
//
// Multi-dominio (enunciado secao 8) e tratado como SEQUENCIA, nunca
// paralelismo silencioso e nunca escolha arbitraria de um so destino —
// "quando uma solicitacao envolver multiplos dominios, o router deve
// produzir uma sequencia/colecao de destinos e nao escolher arbitrariamente
// apenas um" (enunciado secao 6). Cada destino e independente: a falha de
// um NUNCA interrompe os demais (um resultado parcial e um resultado
// valido, nunca um erro fatal do pipeline inteiro).
//
// Para destinos cujo agente ainda NAO existe em codigo (IDOC/IFIN —
// SPECIFICATION ONLY, docs/ai/AGENT-REGISTRY.md), esta missao NAO inventa
// uma tool ou contrato (enunciado, modo de atuacao: "Nao invente
// contratos") — o destino e marcado AGENTE_NAO_IMPLEMENTADO sem nenhuma
// tentativa de chamada, e consolidado como pendencia em isaResponse.js.
//
// Missao 016 (Agent Identity Foundation, secao 5 — IDENTITY PROPAGATION):
// `opts.identidade` (opcional) e a identidade ja resolvida por
// `isaCore.js` (ETAPA 2, `isaIdentity.js::resolverIdentidade`). Quando a
// tool escolhida para um destino declara `recebeIdentidade: true`
// (`toolRegistry.js`, Missao 016) e o chamador NAO passou `identidade`
// explicitamente dentro de `argsPorAgente[destino.agentId][0]`, esta
// identidade e injetada automaticamente. Um `identidade` explicito no
// primeiro argumento SEMPRE vence (nunca sobrescrito).
//
// Missao 020 (Intent -> Tool Routing + ISA Orchestration, PD-49): antes
// desta missao, `escolherToolDeConsulta` (mantida abaixo, INALTERADA)
// sempre escolhia a PRIMEIRA tool `modo:'read'` de um agente, ignorando
// completamente o conteudo da mensagem — a "escolha de tool" nunca era,
// de fato, uma escolha. A partir desta missao, quando o chamador
// (`isaCore.js`) classifica intent/entidade/operacao da mensagem e passa
// esse resultado explicitamente via `opts.entidadesDetectadas` (um ARRAY,
// mesmo vazio — o sinal de que uma classificacao REAL foi tentada), a
// selecao de tool passa a usar `isaToolSelection.js::
// selecionarToolPorCapability`, que casa a mensagem contra o Tool
// Capability Model (`toolRegistry.js::registrarTool` — `intent`/`entity`/
// `operation`) de cada tool candidata, deterministicamente, com estados
// explicitos para ambiguidade (NEEDS_CLARIFICATION) e ausencia de
// correspondencia (TOOL_NAO_IMPLEMENTADO) — nunca uma escolha arbitraria
// (enunciado, secoes 4/5).
//
// COMPATIBILIDADE (enunciado, secao 12): todo chamador PRE-existente de
// `invocarAgentes` que NAO passa `entidadesDetectadas` (todos os testes de
// integracao anteriores a esta missao) continua usando
// `escolherToolDeConsulta` exatamente como antes — comportamento
// bit-a-bit identico, zero mudanca. A selecao de tool, em QUALQUER dos
// dois caminhos, e sempre um passo PRE-`executarAcaoDeAgente` — Policy
// Layer/Permission Model/identidade continuam aplicados exatamente onde
// ja estavam (dentro de `executarAcaoDeAgente`), nunca contornados ou
// influenciados pela forma como a tool foi escolhida (enunciado secao 7:
// "a selecao da tool NAO concede autorizacao").
import { listarToolsDoAgente, obterTool, executarAcaoDeAgente } from 'agent-os-core';
import { selecionarToolPorCapability, STATUS_SELECAO } from './isaToolSelection.js';

export const STATUS_INVOCACAO = Object.freeze({
  OK: 'OK',
  AGENTE_NAO_IMPLEMENTADO: 'AGENTE_NAO_IMPLEMENTADO',
  SEM_TOOL_DISPONIVEL: 'SEM_TOOL_DISPONIVEL',
  TOOL_NAO_IMPLEMENTADO: 'TOOL_NAO_IMPLEMENTADO',
  NEEDS_CLARIFICATION: 'NEEDS_CLARIFICATION',
  ERRO: 'ERRO',
});

/**
 * Escolhe qual tool real usar para "consultar" um agente de dominio via
 * ISA, no modo LEGADO (pre-Missao 020): usa SOMENTE o que ja esta
 * registrado no Tool Registry do proprio agente (nunca hardcoded aqui) —
 * prefere uma tool de leitura (`modo: 'read'`) quando o metadado existe;
 * senao usa a primeira tool registrada. Retorna `null` se o agente nao
 * tiver nenhuma tool registrada (SEM_TOOL_DISPONIVEL).
 *
 * Mantida INALTERADA (Missao 020, enunciado secao 12) — usada apenas
 * quando o chamador NAO pediu selecao por capability (ver comentario de
 * topo do arquivo e `isaToolSelection.js`, cujo `escolherToolLegado` e
 * uma copia byte-a-byte do corpo desta funcao, usada la para o fallback
 * de agentes sem Tool Capability Model).
 */
function escolherToolDeConsulta(agentId) {
  const tools = listarToolsDoAgente(agentId);
  if (tools.length === 0) return null;
  const leitura = tools.find((t) => t.modo === 'read');
  return (leitura || tools[0]).nome;
}

/**
 * Monta os argumentos finais para `executarAcaoDeAgente`, aplicando a
 * propagacao automatica de identidade (Missao 016) quando aplicavel.
 * Nunca sobrescreve um `identidade` ja presente explicitamente no
 * primeiro argumento — so preenche a AUSENCIA.
 *
 * Exportada desde a Missao 021 (Multi-Agent Workflow Foundation) —
 * `isaWorkflowEngine.js` reusa esta MESMA funcao para propagar identidade
 * a cada step de um workflow, em vez de duplicar a logica (enunciado
 * Missao 021, secao 18: "nao copiar regras de negocio para a camada de
 * workflow"). Exportar uma funcao antes privada e puramente aditivo —
 * nenhum comportamento existente muda.
 */
export function construirArgsComIdentidade(toolRegistrada, argsExplicit, identidade) {
  const args = Array.isArray(argsExplicit) ? argsExplicit : [];
  if (!toolRegistrada || !toolRegistrada.recebeIdentidade || !identidade) {
    return args;
  }
  if (args.length === 0) {
    return [{ identidade }];
  }
  const [primeiro, ...resto] = args;
  const primeiroEhObjetoSimples = primeiro && typeof primeiro === 'object' && !Array.isArray(primeiro);
  if (primeiroEhObjetoSimples && primeiro.identidade === undefined) {
    return [{ identidade, ...primeiro }, ...resto];
  }
  return args;
}

/**
 * Invoca, em sequencia, cada destino de uma decisao de roteamento
 * (isaRouting.js). `opts.acao`/`opts.nivelAcao` sao aplicados a TODOS os
 * destinos desta chamada. `opts.argsPorAgente` (opcional) permite
 * repassar argumentos especificos por agentId para a tool escolhida.
 * `opts.identidade` (opcional, Missao 016) e propagada automaticamente
 * para tools que declararem `recebeIdentidade: true`.
 *
 * Missao 020 — `opts.entidadesDetectadas` (opcional; DEVE ser um array,
 * mesmo vazio, para ativar este modo): quando presente, a selecao de tool
 * usa `isaToolSelection.js::selecionarToolPorCapability`, casando
 * `opts.intent` (um `isaIntent.js::INTENCOES`) + `opts.entidadesDetectadas`
 * (`isaEntity.js::classificarEntidades`) + `opts.operacoesDetectadas`
 * (`isaOperation.js::classificarOperacoes`, opcional) contra o Tool
 * Capability Model de cada tool do agente de destino. Ausente (`undefined`,
 * o padrao) => modo LEGADO, `escolherToolDeConsulta` (ver acima).
 *
 * Nunca lanca — cada destino resulta em um item do array de retorno,
 * mesmo em caso de falha, ambiguidade ou tool inexistente (a falha de UM
 * destino nunca interrompe os demais, nem faz a funcao lancar).
 *
 * Missao ISA-055, Frente M (Error Propagation): todo item de FALHA de
 * EXECUCAO (`status` != OK — AGENTE_NAO_IMPLEMENTADO/SEM_TOOL_DISPONIVEL/
 * TOOL_NAO_IMPLEMENTADO/NEEDS_CLARIFICATION) agora tambem carrega
 * `intent` (o MESMO valor de `opts.intent` ja recebido — nunca
 * recalculado, nunca um valor novo). ACHADO REAL: antes desta missao, o
 * intent detectado (ex.: `CANCELAR`) so existia dentro da string livre
 * `motivo` (`selecao.motivo`, `isaToolSelection.js`) — nunca como campo
 * estruturado — perdido para qualquer consumidor que precisasse
 * distinguir/agregar falhas por intent sem fazer parsing de texto (ex.:
 * observabilidade, auditoria, "quantas vezes um CANCELAR foi bloqueado
 * por falta de tool?"). `channelResponse.js::extrairCamposSeguros` expoe
 * este campo ao canal como `operation` (ver aquele arquivo).
 */
export async function invocarAgentes(destinos, opts = {}) {
  const {
    acao = 'consultar_via_isa',
    nivelAcao = 'LOW',
    argsPorAgente = {},
    // Missao 045 (ISA Conversational Write Enablement), Frente B
    // (CONVERSATIONAL IDEMPOTENCY): chave de idempotencia REAL, opcional,
    // por agentId — construida rio acima por
    // `isaWriteParameterExtraction.js::prepararEscritaConversacionalLead`
    // (ou qualquer futuro modulo equivalente para outra capability), NUNCA
    // aqui. So e de fato APLICADA a `executarAcaoDeAgente` (ver abaixo) se
    // a tool EFETIVAMENTE selecionada para aquele destino tiver
    // `modo:'write'` — uma tool de leitura que por acaso compartilhe o
    // mesmo `agentId` NUNCA recebe uma chave de escrita.
    idempotencyKeyPorAgente = {},
    timeoutMs,
    identidade,
    intent,
    entidadesDetectadas,
    operacoesDetectadas = [],
  } = opts;

  const usaSelecaoPorCapability = Array.isArray(entidadesDetectadas);

  const resultados = [];
  for (const destino of destinos) {
    if (!destino.registrado) {
      resultados.push(Object.freeze({
        dominio: destino.dominio,
        agentId: destino.agentId,
        status: STATUS_INVOCACAO.AGENTE_NAO_IMPLEMENTADO,
        ok: false,
        motivo: `agente '${destino.agentId}' e SPECIFICATION ONLY nesta missao — nenhuma tool inventada (docs/ai/AGENT-REGISTRY.md)`,
        intent: intent ?? null,
      }));
      continue;
    }

    let tool;
    if (usaSelecaoPorCapability) {
      const selecao = selecionarToolPorCapability(destino.agentId, {
        intent,
        entidades: entidadesDetectadas,
        operacoes: operacoesDetectadas,
        // ISA-056, Frente D: `intent` e classificado uma unica vez para a
        // mensagem inteira (nunca por destino) — em roteamento
        // multi-dominio (destinos.length > 1) nao ha garantia de que o
        // intent global pertence a ESTE destino especifico (ver
        // comentario detalhado em isaToolSelection.js). So confiamos no
        // intent para o bloqueio de escrita-vira-leitura em agentes
        // legados quando o roteamento e de UM SO dominio.
        intentConfiavelParaEsteDestino: destinos.length === 1,
      });

      if (selecao.status === STATUS_SELECAO.SEM_TOOL_DISPONIVEL) {
        resultados.push(Object.freeze({
          dominio: destino.dominio,
          agentId: destino.agentId,
          status: STATUS_INVOCACAO.SEM_TOOL_DISPONIVEL,
          ok: false,
          motivo: selecao.motivo,
          intent: intent ?? null,
        }));
        continue;
      }
      if (selecao.status === STATUS_SELECAO.TOOL_NAO_IMPLEMENTADO) {
        resultados.push(Object.freeze({
          dominio: destino.dominio,
          agentId: destino.agentId,
          status: STATUS_INVOCACAO.TOOL_NAO_IMPLEMENTADO,
          ok: false,
          motivo: selecao.motivo,
          intent: intent ?? null,
        }));
        continue;
      }
      if (selecao.status === STATUS_SELECAO.NEEDS_CLARIFICATION) {
        resultados.push(Object.freeze({
          dominio: destino.dominio,
          agentId: destino.agentId,
          status: STATUS_INVOCACAO.NEEDS_CLARIFICATION,
          ok: false,
          motivo: selecao.motivo,
          candidatas: selecao.candidatas,
          intent: intent ?? null,
        }));
        continue;
      }
      tool = selecao.tool;
    } else {
      tool = escolherToolDeConsulta(destino.agentId);
      if (!tool) {
        resultados.push(Object.freeze({
          dominio: destino.dominio,
          agentId: destino.agentId,
          status: STATUS_INVOCACAO.SEM_TOOL_DISPONIVEL,
          ok: false,
          motivo: `agente '${destino.agentId}' registrado mas sem nenhuma tool no Tool Registry`,
          intent: intent ?? null,
        }));
        continue;
      }
    }

    const toolRegistrada = obterTool(destino.agentId, tool);
    const args = construirArgsComIdentidade(toolRegistrada, argsPorAgente[destino.agentId], identidade);
    // Missao 045, Frente E (GOVERNANCE/RISCO): quando a tool EFETIVAMENTE
    // selecionada declara seu proprio `nivelAcao` (Tool Capability Model,
    // toolRegistry.js), esse valor SEMPRE vence sobre `opts.nivelAcao` — o
    // risco passa a ser uma propriedade da capability/acao, nunca do
    // chamador/mensagem/NLU (nenhum destes tem como influenciar
    // `toolRegistrada.nivelAcao`, que so pode vir do proprio registro da
    // tool). Ausente (`null`, o padrao — toda tool anterior a esta missao)
    // => comportamento IDENTICO a antes, `opts.nivelAcao` decide.
    const nivelAcaoEfetivo = toolRegistrada && toolRegistrada.nivelAcao ? toolRegistrada.nivelAcao : nivelAcao;
    const execOpts = { agentId: destino.agentId, tool, acao, nivelAcao: nivelAcaoEfetivo, args };
    if (timeoutMs) execOpts.timeoutMs = timeoutMs;
    // Missao 048, Parte B (Approval -> Execution Integrity): propaga
    // `identidade.id` como `solicitanteId` — a MESMA identidade ja resolvida/
    // autorizada rio abaixo por cada agente de dominio, nunca uma origem
    // nova. Sem isto, toda solicitacao de aprovacao HIGH/CRITICAL nascia sem
    // `solicitanteId`, tornando `isaApprovalGovernance.js` inutilizavel na
    // pratica (ver policyLayer.js::autorizarExecucaoAutomatica para o
    // racional completo). Aditivo: `identidade` ausente (maioria das
    // chamadas internas/teste) preserva o comportamento anterior a esta
    // missao (`solicitanteId` fica `undefined`, tratado como `null` no
    // adapter).
    if (identidade && identidade.id) execOpts.solicitanteId = identidade.id;
    // Missao 045, Frente B: gate estrito em `modo === 'write'` — nunca
    // aplica uma idempotencyKey de escrita a uma tool de leitura, mesmo
    // que uma esteja presente em `idempotencyKeyPorAgente` para o mesmo
    // agentId (ex.: destino ambiguo que acabou resolvido para a tool de
    // consulta padrao).
    if (toolRegistrada && toolRegistrada.modo === 'write' && idempotencyKeyPorAgente[destino.agentId]) {
      execOpts.idempotencyKey = idempotencyKeyPorAgente[destino.agentId];
    }
    // Missao ISA-055, Frente Q (Agent resilience — falhas parciais
    // controladas). ACHADO REAL: `executarAcaoDeAgente` documenta e
    // TENTA garantir que so retorna (nunca lanca) para toda falha de
    // dominio/tecnica DENTRO do laco de tentativas — mas isso e um
    // CONTRATO, nao uma garantia estrutural: o guard-clause de campos
    // obrigatorios (`agentId`/`tool`/`acao`/`nivelAcao`) e a leitura do
    // cache de idempotencia (`storeIdempotenciaAtual.has/get`, que pode
    // ser PocketBase-backed e portanto sujeita a falha de rede/infra)
    // acontecem ANTES/FORA do try/catch interno daquele modulo — uma
    // falha ali (ex.: PocketBase indisponivel bem no instante desta
    // chamada) lançaria um erro NAO CAPTURADO. Sem este try/catch aqui,
    // esse erro se propagaria para fora de `invocarAgentes`, violando o
    // proprio contrato documentado desta funcao ("a falha de UM destino
    // nunca interrompe os demais, nem faz a funcao lancar") e derrubando
    // TODOS os destinos desta solicitacao (mesmo os que ja tinham sido
    // processados com sucesso antes deste, e todos os que viriam depois)
    // por causa de uma falha de infraestrutura isolada a UM destino.
    // Convertido para o MESMO formato de item de falha ja usado para uma
    // falha tecnica normal (`STATUS_INVOCACAO.ERRO`), garantindo que o
    // restante do laço continue e que `isaResponse.js::consolidarResposta`
    // classifique este item exatamente como classificaria qualquer outra
    // falha tecnica (balde `erros`, nunca mascarado).
    let resultado;
    try {
      resultado = await executarAcaoDeAgente(execOpts);
    } catch (erroInesperado) {
      resultados.push(Object.freeze({
        dominio: destino.dominio,
        agentId: destino.agentId,
        tool,
        status: STATUS_INVOCACAO.ERRO,
        ok: false,
        dados: null,
        erro: { nome: erroInesperado?.name || 'Error', mensagem: erroInesperado?.message || String(erroInesperado) },
        intent: intent ?? null,
      }));
      continue;
    }

    resultados.push(Object.freeze({
      dominio: destino.dominio,
      agentId: destino.agentId,
      tool,
      status: resultado.ok ? STATUS_INVOCACAO.OK : STATUS_INVOCACAO.ERRO,
      ok: resultado.ok,
      dados: resultado.dados,
      erro: resultado.erro,
      correlationId: resultado.correlationId,
      actorId: resultado.actorId,
      tentativas: resultado.tentativas,
      duracaoMs: resultado.duracaoMs,
    }));
  }
  return Object.freeze(resultados);
}
