// isaCore.js — Missao 011 (ISA Foundation). Orquestrador do pipeline
// obrigatorio (enunciado): INGRESS -> IDENTITY -> INTENT -> CONTEXT ->
// ROUTING -> AGENT INVOCATION -> RESULT -> RESPONSE -> AUDIT.
//
// Este e o UNICO ponto de entrada publico da fundacao ISA
// (`processarSolicitacao`) — todo o resto (isaIngress/isaIdentity/
// isaIntent/isaEntity/isaOperation/isaContext/isaRouting/isaOrchestration/
// isaResponse/isaAudit/isaDecisionEngine/isaWorkflowEngine) e implementacao
// interna de uma etapa. Nenhuma etapa e pulada, nenhuma etapa concede a si
// mesma mais do que sua responsabilidade unica.
//
// ZERO BYPASS (enunciado secao 13): a PRIMEIRA coisa que acontece, antes
// de qualquer interpretacao de conteudo, e a autorizacao da PROPRIA ISA
// via Policy Layer (`autorizarExecucaoIsa`). Se a ISA estiver inativa
// (kill switch) ou nao registrada, a solicitacao e negada ALI — nunca
// chega a IDENTITY/INTENT/CONTEXT/ROUTING/AGENT INVOCATION. Isto e
// testado explicitamente (isaCore.e2e.test.js, cenario "zero bypass").
//
// Missao 016 (Agent Identity Foundation, secao 5 — IDENTITY PROPAGATION):
// a `identidade` resolvida na ETAPA 2 e repassada a `invocarAgentes`
// (isaOrchestration.js) como `opts.identidade` — antes desta missao ela
// era computada e devolvida no envelope de resposta, mas NUNCA chegava ao
// agente de dominio (PD-40, achado da Missao 015).
//
// Missao 020 (Intent -> Tool Routing + ISA Orchestration, PD-49): a
// ETAPA 3 (INTENT) ganha dois classificadores IRMAOS, do mesmo desenho
// puramente lexical — `isaEntity.js::classificarEntidades` (QUAL entidade
// de negocio a mensagem menciona: LEAD/PROPOSTA/CONTRATO/PACIENTE/etc.) e
// `isaOperation.js::classificarOperacoes` (QUE aspecto/verbo mais
// especifico a mensagem usa: LOCALIZAR/STATUS/VIGENCIA/etc.). Os tres
// resultados (`intencao.intent` + `entidadesDetectadas` +
// `operacoesDetectadas`) sao repassados a `invocarAgentes` — e e
// justamente a PRESENCA de `entidadesDetectadas` (sempre um array, mesmo
// vazio, nesta funcao) que ativa a selecao de tool por Tool Capability
// Model em `isaOrchestration.js` (ver comentario de topo la) em vez do
// modo legado.
//
// Missao 022 (Workflow Decision Engine, PD-50, enunciado): NOVA etapa
// OPCIONAL entre ROUTING e AGENT INVOCATION — "MESSAGE -> INTENT ->
// ENTITY -> OPERATION -> CONTEXT -> DECISION -> TOOL ou WORKFLOW ->
// EXECUTION -> RESULT -> AUDIT". Ativada explicitamente por
// `opts.usarDecisionEngine === true` (enunciado secao 8: "nao quebrar o
// comportamento dos chamadores existentes. Usar ativacao
// explicita/compativel quando necessario") — quando ausente/false, o
// pipeline se comporta exatamente como antes desta missao (branch
// `else` abaixo, mesma sequencia/mesmos parametros das Missoes 020/021).
// Quando ativa:
//   - decisao === DIRECT_TOOL: caminho identico ao legado
//     (`invocarAgentes` com os mesmos destinos/parametros).
//   - decisao === WORKFLOW: `isaWorkflowEngine.js::executarWorkflow` e
//     chamado com o `missionId` escolhido — NUNCA `invocarAgentes`
//     (enunciado, regra: "nao substituir o Tool Routing existente. Nao
//     substituir o Workflow Engine. Criar a camada de decisao entre
//     ambos" — cada caminho so aciona o motor que ja existia).
//   - qualquer outra decisao (NEEDS_CLARIFICATION/TOOL_NOT_IMPLEMENTED/
//     WORKFLOW_NOT_IMPLEMENTED/UNSUPPORTED): NENHUMA invocacao ocorre
//     (enunciado secao 11: "nao afirmar execucao que nao ocorreu").
// O Decision Engine NUNCA concede autorizacao (enunciado secao 9) — toda
// execucao efetiva (TOOL ou WORKFLOW) continua passando integralmente
// por IDENTITY -> NETWORK IDENTITY -> POLICY -> PERMISSION -> AUDIT via
// `agent-os-core::executarAcaoDeAgente`, exatamente como antes.
//
// Missao 023 (ISA NLU Foundation): NOVA sub-etapa OPCIONAL dentro da
// ETAPA 3 (INTENT) — "NATURAL LANGUAGE -> NLU/LLM -> STRUCTURED REQUEST ->
// VALIDATION -> ISA -> DECISION ENGINE -> ...". Ativada explicitamente por
// `opts.usarNlu === true` (mesmo padrao opt-in de `opts.usarDecisionEngine`,
// Missao 022 — quando ausente/false, ZERO mudanca de comportamento). Os
// classificadores lexicos existentes (`classificarIntencao`/
// `classificarEntidades`/`classificarOperacoes`) SEMPRE rodam primeiro e
// permanecem como o valor SEGURO/PADRAO — o NLU (`isaNluAdapter.js`) so
// SUBSTITUI esses tres valores quando retorna `ESTADOS_NLU.OK` E
// `clarificationNeeded === false`. Em qualquer outro estado
// (INDISPONIVEL/FALHA/INVALIDO), o fallback lexico ja calculado e usado
// sem nenhuma acao adicional (enunciado secao 6: "nunca executar por
// aproximacao"). Quando o NLU sinaliza `clarificationNeeded === true`, o
// pipeline retorna IMEDIATAMENTE com `resposta.tipo =
// TIPOS_RESPOSTA.INFORMACAO_FALTANTE`, sem alcancar CONTEXT/ROUTING/
// DECISION/INVOCATION (mesmo estilo de curto-circuito ja usado pelas
// ETAPAS 0/1 para NEGADO/ERRO_INGRESS).
//
// PRINCIPIO ABSOLUTO da Missao 023 (nunca violado por este arquivo): o
// resultado do NLU alimenta EXCLUSIVAMENTE `intencao`/
// `entidadesDetectadas`/`operacoesDetectadas` — as MESMAS variaveis que os
// classificadores lexicos ja preenchiam desde a Missao 020. `isaRouting.js`
// continua fazendo sua PROPRIA deteccao lexical de dominio direto de
// `envelope.message`, nunca consultando essas variaveis — logo, o NLU
// NUNCA pode mudar QUAL agente/dominio e roteado, nunca escolhe tool,
// nunca escolhe workflow, nunca concede autorizacao. "LLM/NLU INTERPRETA.
// ISA GOVERNANCE DECIDE." `isaRouting.js`/`isaDecisionEngine.js`/
// `isaWorkflowSelection.js`/`isaWorkflowEngine.js`/`isaOrchestration.js`/
// `isaToolSelection.js`/`isaResponse.js` permanecem byte-a-byte
// inalterados por esta missao.
//
// Missao 024 (Real LLM Provider): nenhuma mudanca de FLUXO nesta missao —
// apenas 3 campos de OBSERVABILIDADE aditivos (nluProvider/nluModelo/
// nluLatenciaMs) propagados para `isaAudit.js`, extraidos de
// `resultadoNlu.metricas` (forma nova, opcional, de
// `isaNluAdapter.js`). Nenhum SDK de provider e importado aqui — este
// arquivo continua sem saber se o NLU veio de um provider real ou de um
// fake de teste.
//
// Missao 053-F (Integracao Controlada da Resolucao Contextual): duas
// NOVAS sub-etapas opt-in, ambas entre a ETAPA 5.4 (Structured
// Understanding, Missao 053-B) e a ETAPA 5.5 ORIGINAL (Decision Engine,
// Missao 022) — nomeadas "5.4b" (CONTEXT BUILDER, `isaContextBuilder.js`,
// Missao 053-C) e "5.4c" (ANAPHORA RESOLUTION, `isaAnaphoraResolver.js`,
// Missao 053-E), NUNCA "5.5", justamente para nao colidir com o nome ja
// ocupado pelo Decision Engine desde a Missao 022 — reconciliacao de
// numeracao deliberada e documentada, nunca uma renumeracao silenciosa do
// que ja existia. Fluxo completo apos esta missao: ETAPA 5 (ROUTING) ->
// 5.4 (STRUCTURED UNDERSTANDING) -> 5.4b (CONTEXT BUILDER, opt-in via
// `opts.sessao`) -> 5.4c (ANAPHORA RESOLUTION, opt-in via
// `opts.memoriaConversacional`) -> [curto-circuito AMBIGUOUS, ver abaixo]
// -> 5.5 (DECISION, opt-in via `opts.usarDecisionEngine`) -> 5.7/5.7b
// (ENTITY RESOLUTION, Missao 034/035) -> 5.8 (WORKFLOW PRECONDITIONS) ->
// 6/7 (AGENT INVOCATION).
//
// `isaCore.js` NUNCA importa nenhum Store (Session/ConversationMemory) —
// ambas as novas sub-etapas sao PURAS/opt-in: ausentes `opts.sessao`/
// `opts.memoriaConversacional`, o pipeline se comporta EXATAMENTE como
// antes desta missao, para QUALQUER mensagem (mesmo padrao de opt-in de
// toda missao anterior neste arquivo — 022/023/034/035/053-B).
//
// A UNICA hipotese produzida pela ETAPA 5.4c (`hipoteseContextual`) NUNCA
// vira um `resolvedId` diretamente — e usada SOMENTE como
// `referenciaContextual` (texto livre, fallback da extracao lexica
// explicita) dentro da ENTITY RESOLUTION ja existente (Missao 034/035,
// `isaEntityResolution.js`), que continua sendo a UNICA fonte real de
// `entityId` (mesma cadeia de autorizacao de sempre — zero bypass). Uma
// hipotese AMBIGUA (mais de um candidato) e efetivamente necessaria a um
// destino ja roteado curto-circuita a solicitacao ANTES da ETAPA 5.5,
// reusando o MESMO formato de resultado `STATUS_INVOCACAO.
// NEEDS_CLARIFICATION` (`isaOrchestration.js`) e a MESMA classificacao
// `TIPOS_RESPOSTA.AMBIGUIDADE` (`isaResponse.js`, ambiguidades) ja usados
// por ambiguidade de roteamento/dominio — zero mecanismo novo de
// clarificacao, zero escolha arbitraria entre candidatas.
import { autorizarExecucaoIsa, ISA_AGENT_ID } from './isaFoundation.js';
import { PolicyDenyError, obterAgente } from 'agent-os-core';
import { normalizarIngress, gerarCorrelationIdFallback, IngressValidationError } from './isaIngress.js';
import { resolverIdentidade } from './isaIdentity.js';
import { classificarIntencao } from './isaIntent.js';
import { classificarEntidades } from './isaEntity.js';
import { classificarOperacoes } from './isaOperation.js';
import { montarEnvelopeContexto, resolverContextoBase } from './isaContext.js';
import {
  rotear, ESTADOS_ROTEAMENTO, MAPA_PALAVRAS_DOMINIO, MAPA_DOMINIO_AGENTE,
} from './isaRouting.js';

// Missao POS-053-I (Hardening de Seguranca de Identidade, FRENTE 2 —
// ROUTING CONTEXTUAL). Reverso de `MAPA_DOMINIO_AGENTE` (isaRouting.js,
// dominio -> agentId) — nunca uma segunda tabela dominio/agente, apenas
// a mesma invertida uma vez no carregamento do modulo. Usado SOMENTE
// pelo enriquecimento contextual de roteamento (ver ETAPA 5.1 abaixo)
// para saber a que dominio um agente "dono" de um tipo de entidade
// (`isaEntityResolution.js::RESOLVEDORES`) pertence.
const MAPA_AGENTE_DOMINIO = Object.freeze(
  Object.fromEntries(Object.entries(MAPA_DOMINIO_AGENTE).map(([dominio, agentId]) => [agentId, dominio]))
);
import { invocarAgentes, STATUS_INVOCACAO } from './isaOrchestration.js';
import { consolidarResposta, consolidarRespostaDeWorkflow, TIPOS_RESPOSTA } from './isaResponse.js';
import { registrarAuditoria } from './isaAudit.js';
import { BUSINESS_OUTCOME, extrairCamposSeguros } from './isaResultModel.js';
import { decidir } from './isaDecisionEngine.js';
import { DECISOES } from './isaDecisionModel.js';
import { executarWorkflow } from './isaWorkflowEngine.js';
import { ESTADOS as ESTADOS_WORKFLOW } from './isaWorkflowModel.js';
import { interpretarMensagem, ESTADOS_NLU } from './isaNluAdapter.js';
import { resolverEntidadesParaDestinos, resolverEntidadesParaWorkflow, RESOLVEDORES } from './isaEntityResolution.js';
// Missao 053-F (Integracao Controlada da Resolucao Contextual) — ver
// comentario de topo do arquivo, secao 053-F, para o desenho completo
// (posicao exata das novas etapas, precedencia, politica AMBIGUOUS/
// NOT_FOUND). `isaCore.js` NUNCA importa nenhum Store (Session/
// ConversationMemory) — a memoria conversacional, quando existente, e
// carregada pelo CHAMADOR (`isaConversationalApi.js`) e chega aqui
// pronta via `opts.memoriaConversacional`, exatamente como `opts.sessao`
// ja chegava pronto (mesmo padrao de todo opt-in deste arquivo).
import { construirContexto, extrairContextoParaNlu, DOMINIOS_IMPLEMENTADOS } from './isaContextBuilder.js';
import { resolverHipoteseContextual, RESOLUTION_ANAFORA } from './isaAnaphoraResolver.js';
// Missao 053-B (Structured Understanding) — agregador ADITIVO puro,
// nunca reimplementa Entity Resolution/Authorization/Decision/Workflow
// (ver isaStructuredUnderstanding.js para o desenho completo).
import { construirStructuredUnderstanding } from './isaStructuredUnderstanding.js';
// Missao 045 (ISA Conversational Write Enablement), Frentes B+C+D: ponto
// de integracao UNICO e estreito para a UNICA capability de escrita
// habilitada nesta missao (icrm.atualizarObservacoesLead) -- roda SEMPRE
// logo apos `resolverEntidadesParaDestinos` (nunca antes -- depende do
// `leadId` ja resolvido) e ANTES de `invocarAgentes`, nos DOIS pontos do
// pipeline abaixo onde isso ja acontecia. Ver cabecalho de
// `isaWriteParameterExtraction.js` para o desenho completo e as garantias
// de seguranca (idempotencyKey so com actor+target+payload REAIS, campo
// `observacoes` so por extracao lexical determinística, nunca NLU).
import { prepararEscritaConversacionalLead } from './isaWriteParameterExtraction.js';
// Missao "035 - Correcao Final" (ENTITY RESOLUTION NO WORKFLOW + BUSINESS
// MESSAGE) -- MESMA tabela ja usada por isaConversationContext.js/
// isaEntityResolution.js (nunca uma segunda tabela paralela), reusada aqui
// so para traduzir a entidade de ORIGEM ja resolvida (ex.: leadId) para uma
// frase de negocio em construirMensagemNegocioPrecondicao (abaixo).
import { NOME_ARGUMENTO_POR_TIPO } from './isaConversationContext.js';
// Missao 035 (Workflow Preconditions + Business Absence Semantics).
import { obterCapacidade, listarMissionIds } from './isaWorkflowRegistry.js';
import {
  avaliarElegibilidadeEstatica, resolverPrecondicoesWorkflow, ELEGIBILIDADE_WORKFLOW, ESTRATEGIAS_DERIVACAO,
} from './isaWorkflowPreconditions.js';
// Missao 050B, Frente A (UX de WORKFLOW_NOT_IMPLEMENTED) -- STATUS_WORKFLOW
// ja e a MESMA constante usada por isaWorkflowSelection.js/isaWorkflowExamples.js
// para filtrar capabilities IMPLEMENTED; nenhum vocabulario paralelo.
import { STATUS_WORKFLOW } from './isaWorkflowCapability.js';
// Missao 048, Parte H (Rich Business Response) -- ver cabecalho de
// isaPatientScaleCoverageResponse.js: sintese ADITIVA de uma UNICA frase de
// negocio para o workflow PATIENT_SCALE_COVERAGE_CHAIN, aplicada SOMENTE
// quando `decisao.selecionado.missionId` for exatamente este (nunca por
// heuristica) -- qualquer outro workflow mantem o resumo generico de
// `channelResponse.js::resumoLegivel`, comportamento IDENTICO a antes desta
// missao.
import { MISSION_ID_PATIENT_SCALE_COVERAGE } from './isaWorkflowExamples.js';
import { construirMensagemNegocioPatientScaleCoverage } from './isaPatientScaleCoverageResponse.js';

export const ESTADOS_PROCESSAMENTO = Object.freeze({
  PROCESSADO: 'PROCESSADO',
  ERRO_INGRESS: 'ERRO_INGRESS',
  NEGADO: 'NEGADO', // Policy Layer negou a propria ISA (inativa/nao registrada)
});

function resumoRota(decisaoRoteamento) {
  return {
    estado: decisaoRoteamento.estado,
    dominios: decisaoRoteamento.destinos.map((d) => d.dominio),
  };
}

/**
 * Extrai, de `resultadosInvocacao`, as candidatas registradas para
 * qualquer destino que a selecao de tool nao conseguiu desambiguar
 * (Missao 020, enunciado secao 4). Retorna `[]` quando nenhum destino
 * ficou ambiguo — o campo continua presente na auditoria, so vazio.
 */
function candidatasAmbiguas(resultadosInvocacao) {
  return resultadosInvocacao
    .filter((r) => r.status === STATUS_INVOCACAO.NEEDS_CLARIFICATION)
    .map((r) => ({ agentId: r.agentId, dominio: r.dominio, candidatas: r.candidatas || [] }));
}

/**
 * Consolida a resposta de uma solicitacao cujo caminho passou pelo
 * Decision Engine (Missao 022, PD-50). `isaResponse.js` permanece
 * intocado — este consolidador vive aqui porque os estados
 * WORKFLOW/NEEDS_CLARIFICATION (de decisao)/*_NOT_IMPLEMENTED/UNSUPPORTED
 * nao fazem parte do vocabulario de `isaResponse.js`, que so conhece
 * resultados de INVOCACAO de tool (enunciado: "nao duplicar Tool
 * Registry ou Workflow Engine", aplicado em espirito tambem a
 * `isaResponse.js`).
 *
 * Para DIRECT_TOOL, REUSA `consolidarResposta` (mesma logica de
 * classificacao de resultado de tool, nunca duplicada) passando um
 * `decisaoRoteamento` sintetico `{estado: ROUTED, destinos: []}` —
 * seguro porque essa funcao nunca olha `destinos` fora dos ramos
 * NEEDS_CLARIFICATION/UNSUPPORTED do ROTEAMENTO, que este caminho jamais
 * atinge (o Decision Engine so chega em DIRECT_TOOL quando o roteamento
 * ja era ROUTED).
 */
// Missao 026 (Response Integrity + Business Outcome Semantics, PD-56/
// PD-57, enunciado secao 6 — AUDIT): equivalencia PURA entre o `tipo`
// (vocabulario de RESPOSTA/CANAL, Missoes 011-020) e o `BUSINESS_OUTCOME`
// (vocabulario de AUDITORIA/dominio, Missao 026, `isaResultModel.js`) —
// nenhum estado novo, apenas a MESMA classificacao final sob dois nomes
// ja existentes, para nao duplicar logica de classificacao na auditoria.
const MAPA_TIPO_PARA_BUSINESS_OUTCOME = Object.freeze({
  [TIPOS_RESPOSTA.CONFIRMADO]: BUSINESS_OUTCOME.SUCCESS,
  [TIPOS_RESPOSTA.PARCIAL]: BUSINESS_OUTCOME.PARTIAL,
  [TIPOS_RESPOSTA.ERRO]: BUSINESS_OUTCOME.FAILED,
  [TIPOS_RESPOSTA.PENDENCIA]: BUSINESS_OUTCOME.PENDING,
  [TIPOS_RESPOSTA.AMBIGUIDADE]: BUSINESS_OUTCOME.AMBIGUOUS,
  [TIPOS_RESPOSTA.APROVACAO_NECESSARIA]: BUSINESS_OUTCOME.PENDING,
  [TIPOS_RESPOSTA.INFORMACAO_FALTANTE]: BUSINESS_OUTCOME.PENDING,
  [TIPOS_RESPOSTA.NAO_ENCONTRADO]: BUSINESS_OUTCOME.NOT_FOUND,
  [TIPOS_RESPOSTA.NEGADO]: BUSINESS_OUTCOME.DENIED,
});

/**
 * Resume, para a entrada de auditoria de NIVEL ISA (`isaAudit.js`), as
 * quatro camadas do enunciado secao 2 (transporte/execucao/dominio/
 * negocio) de UMA solicitacao completa (que pode envolver varias
 * invocacoes diretas OU um workflow inteiro). "Nao registrar dados
 * sensiveis desnecessarios" (enunciado secao 6/10) — nunca inclui
 * `dados`, so os proprios rotulos de estado (ja auditados hoje via
 * `resultado`/`erro`, nunca o conteudo de negocio).
 */
// Classifica o `transportStatus` de um array de `resultadosInvocacao`
// (formato `isaOrchestration.js::invocarAgentes`) -- extraido de dentro de
// `resumoCamadasParaAuditoria` (Missao "035 - Correcao Final") para ser
// reusado tambem pelo caminho WORKFLOW quando a ENTITY RESOLUTION (ETAPA
// 5.7b) falha antes de qualquer pre-condicao/execucao ser tentada -- nunca
// duplicar esta logica pela segunda vez.
function classificarTransporteInvocacoes(resultadosInvocacao) {
  const algumTimeout = resultadosInvocacao.some((r) => r.erro?.nome === 'TimeoutError');
  const algumNegadoTransporte = resultadosInvocacao.some((r) => r.erro?.nome === 'PolicyDenyError' || r.erro?.nome === 'PermissaoNegadaError');
  const algumTransporteFalhou = resultadosInvocacao.some((r) => !r.ok);
  if (algumTimeout) return 'TRANSPORT_TIMEOUT';
  if (algumNegadoTransporte) return 'TRANSPORT_DENIED';
  if (algumTransporteFalhou) return 'TRANSPORT_FAILED';
  return 'TRANSPORT_OK';
}

function resumoCamadasParaAuditoria({ decisao, resultadosInvocacao, resultadoWorkflow, resultadoPrecondicaoNegocio, resposta }) {
  const businessOutcome = MAPA_TIPO_PARA_BUSINESS_OUTCOME[resposta.tipo] ?? null;

  if (decisao && decisao.decisao === DECISOES.WORKFLOW) {
    // Missao 035 (Workflow Preconditions) — o workflow era um candidato
    // REAL (Decision Engine ja havia escolhido um missionId), mas a
    // pre-condicao determinou, por uma leitura real ou por uma checagem
    // estatica, que ele nao podia rodar PARA ESTA solicitacao. NUNCA uma
    // falha tecnica (enunciado secao 10 — "nao transformar NOT_FOUND em
    // ERRO tecnico"): `executarWorkflow` nunca foi sequer chamado, entao
    // o transporte nao falhou — so nao havia o que executar.
    if (resultadoPrecondicaoNegocio) {
      return { transportStatus: 'TRANSPORT_OK', executionStatus: 'NOT_EXECUTED', domainStatus: businessOutcome, businessOutcome, workflowId: null };
    }
    // Missao "035 - Correcao Final" (ENTITY RESOLUTION NO WORKFLOW) — a
    // ETAPA 5.7b rodou e uma entidade NECESSARIA ao workflow (ex.: o
    // proprio lead) nao pode ser resolvida — `executarWorkflow` NUNCA foi
    // sequer avaliado quanto a pre-condicoes (mesmo racional do bloco
    // acima: nenhuma falha tecnica de EXECUCAO, so uma leitura real que
    // concluiu ausencia/ambiguidade/negacao de acesso).
    if (resultadosInvocacao.length > 0) {
      const transportStatus = classificarTransporteInvocacoes(resultadosInvocacao);
      return { transportStatus, executionStatus: 'NOT_EXECUTED', domainStatus: businessOutcome, businessOutcome, workflowId: null };
    }
    if (!resultadoWorkflow) {
      return { transportStatus: 'TRANSPORT_FAILED', executionStatus: 'NOT_ATTEMPTED', domainStatus: null, businessOutcome, workflowId: null };
    }
    const transportStatus = resultadoWorkflow.status === ESTADOS_WORKFLOW.FAILED ? 'TRANSPORT_FAILED' : 'TRANSPORT_OK';
    return { transportStatus, executionStatus: 'EXECUTED', domainStatus: businessOutcome, businessOutcome, workflowId: resultadoWorkflow.workflowId };
  }

  if (resultadosInvocacao.length > 0) {
    const transportStatus = classificarTransporteInvocacoes(resultadosInvocacao);
    return { transportStatus, executionStatus: 'EXECUTED', domainStatus: businessOutcome, businessOutcome, workflowId: null };
  }

  // Nenhuma invocacao/workflow chegou a ser tentado (NEEDS_CLARIFICATION/
  // UNSUPPORTED/*_NOT_IMPLEMENTED) — so o desfecho de negocio (PENDING/
  // AMBIGUOUS) e conhecido; transporte/execucao nunca ocorreram.
  return { transportStatus: null, executionStatus: null, domainStatus: null, businessOutcome, workflowId: null };
}

// Missao ISA-055, Frente N (Observabilidade — persistencia suficiente
// para reconstrucao). ACHADO REAL: `resultado` (abaixo, no corpo de
// `registrarAuditoria`) sempre resumiu erros/pendencias/negados/
// ambiguidades/naoEncontrados por CONTAGEM apenas — nenhum item
// individual (nem `failureCode`/`operation`/`motivo`, os MESMOS campos
// que a Frente M acabou de expor na resposta ao vivo do canal,
// `channelResponse.js`) chegava ao registro DURAVEL (`agent_audit`,
// consultavel por `traceQuery.js::obterTraceCompleto` DEPOIS da
// resposta ja ter sido enviada — o proposito declarado da Missao 031).
// Reusa a MESMA funcao `extrairCamposSeguros` (movida para
// `isaResultModel.js` nesta mesma frente exatamente para permitir este
// reuso sem import circular — ver comentario la) que ja decide, de
// forma fechada, quais campos sao seguros de expor — nenhum dado novo
// calculado aqui, nenhuma exposicao alem do que ja e publico na
// resposta HTTP/WhatsApp de qualquer forma. `balde` identifica de qual
// dos cinco arrays o item veio (necessario porque `failureCode`/
// `operation`/`motivo` sozinhos nao dizem se foi um erro tecnico, uma
// pendencia, uma negacao, uma ambiguidade ou um nao-encontrado).
function detalharBaldesParaAuditoria(resposta) {
  const detalhar = (itens, balde) => (itens || []).map((item) => Object.freeze({
    balde,
    dominio: item.dominio ?? null,
    agentId: item.agentId ?? null,
    ...extrairCamposSeguros(item),
  }));
  return Object.freeze([
    ...detalhar(resposta.erros, 'erros'),
    ...detalhar(resposta.pendencias, 'pendencias'),
    ...detalhar(resposta.negados, 'negados'),
    ...detalhar(resposta.ambiguidades, 'ambiguidades'),
    ...detalhar(resposta.naoEncontrados, 'naoEncontrados'),
  ]);
}

// Missao 035 (Workflow Preconditions) — traduz o RESULTADO_PRECONDICAO
// (isaWorkflowPreconditions.js, per-requiredInput) para o vocabulario JA
// EXISTENTE de `isaResponse.js::TIPOS_RESPOSTA` (enunciado secao 13 —
// "ISA deve falar em termos de negocio, evitando... 'DependenciaFalhou'/
// '2 erros' — esses codigos podem permanecer internos; a camada de
// resposta os converte para linguagem humana"). Nenhum TIPO novo
// inventado — mesma disciplina de reuso de `isaResultModel.js`.
const MAPA_RESULTADO_PRECONDICAO_PARA_TIPO = Object.freeze({
  NOT_FOUND: TIPOS_RESPOSTA.NAO_ENCONTRADO,
  AMBIGUOUS: TIPOS_RESPOSTA.AMBIGUIDADE,
  UNAUTHORIZED: TIPOS_RESPOSTA.NEGADO,
  TECHNICAL_ERROR: TIPOS_RESPOSTA.ERRO,
  PRECONDITION_FAILED: TIPOS_RESPOSTA.PENDENCIA,
});

// Missao "035 - Correcao Final" (BUSINESS MESSAGE): traducao de nome de
// ENTIDADE (isaEntity.js::ENTIDADES, mesmas chaves ja usadas em
// isaEntityResolution.js::RESOLVEDORES e em
// isaWorkflowPreconditions.js::ESTRATEGIAS_DERIVACAO.entidadeDetectada)
// para substantivo de negocio em portugues. Tabela FECHADA (mesmo
// principio de RESOLVEDORES/ESTRATEGIAS_DERIVACAO) -- so as entidades ja
// reais e auditadas em `isaWorkflowExamples.js`/`isaEntity.js`; adicionar
// uma nova entidade aqui e decisao explicita, nunca automatica.
const SUBSTANTIVO_NEGOCIO_POR_ENTIDADE = Object.freeze({
  LEAD: 'lead',
  PROPOSTA: 'proposta',
  CONTRATO: 'contrato',
  PACIENTE: 'paciente',
  ESTUDO_COMERCIAL: 'estudo comercial',
  ESCALA: 'escala',
  COBERTURA: 'cobertura',
});

// Deriva um substantivo de negocio a partir do NOME de um requiredInput
// (ex.: 'propostaId' -> 'proposta') quando nao ha uma entidade/estrategia
// de derivacao para consultar em `SUBSTANTIVO_NEGOCIO_POR_ENTIDADE` —
// generico por desenho (mesma convencao de nomenclatura `<entidade>Id` ja
// usada em toda a base, ver `isaConversationContext.js::
// NOME_ARGUMENTO_POR_TIPO`), nunca um mapa por-input paralelo.
function substantivoDeInput(nomeInput) {
  if (!nomeInput) return null;
  return nomeInput.endsWith('Id') ? nomeInput.slice(0, -2) : nomeInput;
}

// Missao "035 - Correcao Final" (BUSINESS MESSAGE, enunciado secao 13 —
// "a camada de resposta os converte para linguagem humana"): constroi a
// frase de negocio para um `resultadoPrecondicaoNegocio` — SOMENTE a
// partir de dados JA calculados (nome do requiredInput, `capability.
// entities` ja declarado em `isaWorkflowExamples.js`, e a referencia
// textual ja resolvida/auditada em `resolucoesEntidade`) — nunca um
// ID/fato de negocio inventado aqui. Retorna `null` quando nao ha `falho`
// (nunca deveria ocorrer neste caminho, mas nunca lanca).
function construirMensagemNegocioPrecondicao({ falho, capability, resolucoesEntidade = [] }) {
  if (!falho) return null;
  const entidadeBloqueada = (falho.estrategia && SUBSTANTIVO_NEGOCIO_POR_ENTIDADE[falho.estrategia.entidadeDetectada])
    || substantivoDeInput(falho.input)
    || 'informacao necessaria';
  const entidadesConsequentes = (capability && Array.isArray(capability.entities) ? capability.entities : [])
    .map((entidade) => SUBSTANTIVO_NEGOCIO_POR_ENTIDADE[entidade])
    .filter((nome) => nome && nome !== entidadeBloqueada);
  const fraseConsequencia = entidadesConsequentes.length > 0
    ? ` Portanto, não há ${entidadesConsequentes.join(' e ')} correspondente.`
    : '';
  // Referencia textual da entidade de ORIGEM (ex.: o lead que originou a
  // busca de proposta) — SOMENTE quando ela foi de fato resolvida NESTA
  // solicitacao (ETAPA 5.7b) e e a MESMA origem que a estrategia de
  // derivacao declara (`falho.estrategia.origemInput`); nunca inventada.
  const origemResolvida = falho.estrategia
    ? resolucoesEntidade.find((r) => r.agentId === falho.estrategia.agentId
      && ((NOME_ARGUMENTO_POR_TIPO[r.agentId] || {})[r.tipo]) === falho.estrategia.origemInput)
    : null;
  const sujeito = origemResolvida
    ? `O ${SUBSTANTIVO_NEGOCIO_POR_ENTIDADE[origemResolvida.tipo] || 'registro'} ${origemResolvida.referenciaResolvida}`
    : 'O registro informado';

  switch (falho.resultado) {
    case 'NOT_FOUND':
      return `${sujeito} ainda não possui ${entidadeBloqueada}.${fraseConsequencia}`;
    case 'AMBIGUOUS':
      return `Há mais de um(a) ${entidadeBloqueada} correspondente — não é possível continuar sem indicar qual.`;
    case 'UNAUTHORIZED':
      return `Você não tem permissão para consultar ${entidadeBloqueada} necessário(a) para esta solicitação.`;
    case 'TECHNICAL_ERROR':
      return `Não foi possível verificar ${entidadeBloqueada} agora devido a uma falha técnica.`;
    default: // PRECONDITION_FAILED (AUSENTE) — nenhum caminho plausivel foi sequer tentado.
      // Missao 049, Frente C/D — achado real (leitura de codigo, sem
      // suposicao): este branch, antes desta missao, so relatava a
      // AUSENCIA ("Nao foi possivel identificar...") sem nenhuma
      // orientacao do que fazer a seguir. A troca abaixo e SOMENTE de
      // texto — usa dados ja calculados acima (`entidadeBloqueada`),
      // nunca inventa um mecanismo de resolucao novo, nunca muda `tipo`/
      // `resultadoChave`/`falho`/roteamento. Para PACIENTE especificamente,
      // a orientacao cita a Opcao B ja real e aprovada (Missao 048, Parte
      // D — derivar pacienteId a partir de um contratoId ja conhecido);
      // para as demais entidades, a mesma disciplina generica de sempre
      // (nenhuma entidade nova conhecida por este arquivo).
      return entidadeBloqueada === 'paciente'
        ? 'Para continuar, preciso identificar o paciente ou o contrato relacionado.'
        : `Para continuar, preciso identificar ${entidadeBloqueada} necessário(a) para esta solicitação.`;
  }
}

/**
 * Constroi a resposta consolidada para um workflow que o Decision Engine
 * ESCOLHEU mas que a camada de pre-condicao (Missao 035) determinou nao
 * poder rodar PARA ESTA solicitacao — `executarWorkflow` NUNCA foi
 * chamado (enunciado secao 5 — "nunca invocar ICON" no caso real desta
 * missao). Constroi um item sintetico (mesmo formato de
 * `{motivo, candidatos}` ja usado abaixo para NEEDS_CLARIFICATION/
 * *_NOT_IMPLEMENTED) preservando `workflowCandidate`/`missingInputs` para
 * quem consumir a resposta poder explicar a ausencia em termos de
 * negocio, nunca com o codigo tecnico bruto. `mensagemNegocio` (Missao
 * "035 - Correcao Final") e o texto pronto para o usuario final; `motivo`
 * permanece o codigo interno, nunca removido, para depuracao tecnica.
 */
function respostaPrecondicaoNegocio(decisao, resultadoPrecondicaoNegocio, resolucoesEntidade = []) {
  const falho = resultadoPrecondicaoNegocio.primeiroFalho
    || resultadoPrecondicaoNegocio.detalhes.find((d) => d.resultado && d.resultado !== 'RESOLVED')
    || null;
  const resultadoChave = falho ? falho.resultado : 'PRECONDITION_FAILED';
  const tipo = MAPA_RESULTADO_PRECONDICAO_PARA_TIPO[resultadoChave] || TIPOS_RESPOSTA.PENDENCIA;
  const capabilityWorkflow = decisao.selecionado ? obterCapacidade(decisao.selecionado.missionId) : null;
  const item = Object.freeze({
    dominio: null,
    agentId: null,
    workflowCandidate: decisao.selecionado ? decisao.selecionado.missionId : null,
    input: falho ? falho.input : null,
    motivo: falho ? (falho.motivo || resultadoChave) : 'REQUIRED_INPUT_MISSING',
    missingInputs: resultadoPrecondicaoNegocio.detalhes.filter((d) => d.origem !== 'DISPONIVEL').map((d) => d.input),
    mensagemNegocio: construirMensagemNegocioPrecondicao({
      falho: falho || { input: null, resultado: resultadoChave },
      capability: capabilityWorkflow,
      resolucoesEntidade,
    }),
  });

  const baldes = {
    confirmados: Object.freeze([]),
    naoEncontrados: Object.freeze([]),
    negados: Object.freeze([]),
    erros: Object.freeze([]),
    pendencias: Object.freeze([]),
    ambiguidades: Object.freeze([]),
    aprovacoesNecessarias: Object.freeze([]),
  };
  const baldeChave = {
    [TIPOS_RESPOSTA.NAO_ENCONTRADO]: 'naoEncontrados',
    [TIPOS_RESPOSTA.AMBIGUIDADE]: 'ambiguidades',
    [TIPOS_RESPOSTA.NEGADO]: 'negados',
    [TIPOS_RESPOSTA.ERRO]: 'erros',
    [TIPOS_RESPOSTA.PENDENCIA]: 'pendencias',
  }[tipo] || 'pendencias';
  baldes[baldeChave] = Object.freeze([item]);

  return Object.freeze({ tipo, ...baldes });
}

// Missao 050B, Frente A (UX de WORKFLOW_NOT_IMPLEMENTED) -- ver
// DECISIONS.md. Traduz o `motivo` tecnico de
// `isaDecisionEngine.js::decidirMultiDominio` ("nenhum workflow
// IMPLEMENTED cobre integralmente os dominios roteados...") para uma
// frase de negocio acionavel, SOMENTE quando e possivel identificar, SEM
// AMBIGUIDADE, UM UNICO workflow IMPLEMENTED "quase elegivel" -- tem PELO
// MENOS UM, mas NAO TODOS, os `requiredAgents` (ja declarado em
// isaWorkflowExamples.js) entre os `destinosRoteados` (ja roteado por
// isaRouting.js). Mesmo racional de `construirMensagemNegocioPrecondicao`
// (Missao "035 - Correcao Final"/049): usa EXCLUSIVAMENTE dado ja
// calculado por outra etapa, nunca um mecanismo de resolucao/roteamento
// novo, nunca hardcode de um paciente/mensagem de teste especifico.
//
// Fail-closed preservado: esta funcao NUNCA executa nada e NUNCA muda
// `tipo`/`pendencias`/`candidatosDecisao` -- so acrescenta o campo OPCIONAL
// `mensagemNegocio` ao mesmo item de pendencia que ja seria devolvido sem
// este aditivo. Quando ha zero ou 2+ workflows "quase elegiveis"
// (ambiguo), ou nenhum requiredAgent faltante e traduzivel para uma
// palavra de dominio conhecida, retorna `null` -- o chamador preserva o
// comportamento EXATO de antes desta missao (pendencia so com o motivo
// tecnico), nunca um texto generico chutado.
function construirMensagemNegocioWorkflowIndisponivel(decisao, destinosRoteados = []) {
  if (decisao.decisao !== DECISOES.WORKFLOW_NOT_IMPLEMENTED) return null;

  const agentIdsRoteados = new Set(destinosRoteados.map((d) => d.agentId));
  const quaseElegiveis = listarMissionIds()
    .map((missionId) => obterCapacidade(missionId))
    .filter((capability) => capability && capability.status === STATUS_WORKFLOW.IMPLEMENTED)
    .map((capability) => ({
      capability,
      faltando: capability.requiredAgents.filter((agentId) => !agentIdsRoteados.has(agentId)),
    }))
    .filter(({ capability, faltando }) => faltando.length > 0 && faltando.length < capability.requiredAgents.length);

  if (quaseElegiveis.length !== 1) return null; // zero ou ambiguo -- nunca chuta entre candidatos

  const substantivosFaltantes = quaseElegiveis[0].faltando
    .map((agentId) => {
      const dominio = Object.keys(MAPA_DOMINIO_AGENTE).find((d) => MAPA_DOMINIO_AGENTE[d] === agentId);
      const entradaPalavras = dominio && MAPA_PALAVRAS_DOMINIO.find((m) => m.dominio === dominio);
      return entradaPalavras ? entradaPalavras.palavras[0] : null;
    })
    .filter(Boolean);

  if (substantivosFaltantes.length === 0) return null; // nao foi possivel traduzir -- nunca texto vago

  return `Para concluir essa solicitação, também preciso identificar ${substantivosFaltantes.join(' e ')} — inclua isso na sua mensagem.`;
}

function consolidarRespostaDecisao(decisao, {
  resultadosInvocacao = [], resultadoWorkflow = null, resultadoPrecondicaoNegocio = null, resolucoesEntidade = [],
  destinosRoteados = [],
} = {}) {
  const base = {
    tipoExecucao: decisao.decisao,
    motivoDecisao: decisao.motivo,
    candidatosDecisao: decisao.candidatos,
    toolSelecionada: decisao.decisao === DECISOES.DIRECT_TOOL ? decisao.selecionado : null,
    workflowSelecionado: decisao.decisao === DECISOES.WORKFLOW ? decisao.selecionado : null,
  };

  if (decisao.decisao === DECISOES.DIRECT_TOOL) {
    const respostaTool = consolidarResposta({ estado: ESTADOS_ROTEAMENTO.ROUTED, destinos: [] }, resultadosInvocacao);
    return Object.freeze({ ...base, ...respostaTool });
  }

  if (decisao.decisao === DECISOES.WORKFLOW && resultadosInvocacao.length > 0) {
    // Missao "035 - Correcao Final" (ENTITY RESOLUTION NO WORKFLOW) — uma
    // entidade necessaria a este workflow (ex.: o proprio lead) nao pode
    // ser resolvida (ver ETAPA 5.7b em `processarSolicitacao`). Reusa a
    // MESMA classificacao de negocio do caminho DIRECT_TOOL — nenhum
    // codigo novo. `resultadoWorkflow`/`resultadoPrecondicaoNegocio` sao
    // sempre `null` neste ramo (nem pre-condicao nem execucao chegaram a
    // ser tentadas).
    const respostaResolucao = consolidarResposta({ estado: ESTADOS_ROTEAMENTO.ROUTED, destinos: [] }, resultadosInvocacao);
    return Object.freeze({ ...base, ...respostaResolucao });
  }

  if (decisao.decisao === DECISOES.WORKFLOW && resultadoPrecondicaoNegocio) {
    // Missao 035 — ver `respostaPrecondicaoNegocio` acima. `resultadoWorkflow`
    // e sempre `null` neste ramo (nunca chegou a ser tentado).
    return Object.freeze({ ...base, ...respostaPrecondicaoNegocio(decisao, resultadoPrecondicaoNegocio, resolucoesEntidade) });
  }

  if (decisao.decisao === DECISOES.WORKFLOW) {
    // Missao 026 (PD-57) — ate esta missao, `confirmados` era SEMPRE
    // `[]` aqui, mesmo para um workflow 100% bem-sucedido (raiz do
    // PD-57: `channelResponse.js` nunca soube o que o workflow de fato
    // produziu). `consolidarRespostaDeWorkflow` classifica cada FOLHA do
    // workflow (step ou filho de fan-out) pela MESMA regra de negocio do
    // caminho DIRECT_TOOL (`isaResultModel.js::classificarNegocio`) e
    // preserva falha parcial/erro/resultado de dominio por folha
    // (enunciado secao 4) — o `tipo` final e o resultado de NEGOCIO real,
    // nao apenas `resultadoWorkflow.status` (que e so EXECUCAO).
    const respostaWorkflow = consolidarRespostaDeWorkflow(resultadoWorkflow);
    // Missao 048, Parte H — ver isaPatientScaleCoverageResponse.js. Aditivo:
    // `mensagemNegocio` so e adicionada quando (a) o workflow executado e
    // EXATAMENTE PATIENT_SCALE_COVERAGE_CHAIN e (b) a sintese reconhece o
    // formato real (nunca `null` tratado como frase vazia). Qualquer outro
    // workflow, ou um formato que a sintese nao reconheca, preserva
    // `respostaWorkflow` byte-a-byte (sem o campo) — zero regressao para
    // ICRM_CONTRATO_VIA_PROPOSTA ou qualquer workflow futuro sem sintese
    // dedicada.
    const missionIdExecutado = decisao.selecionado ? decisao.selecionado.missionId : null;
    const mensagemNegocioWorkflow = missionIdExecutado === MISSION_ID_PATIENT_SCALE_COVERAGE
      ? construirMensagemNegocioPatientScaleCoverage(resultadoWorkflow)
      : null;
    return Object.freeze({
      ...base,
      ...respostaWorkflow,
      ...(mensagemNegocioWorkflow ? { mensagemNegocio: mensagemNegocioWorkflow } : {}),
      resultadoWorkflow,
    });
  }

  if (decisao.decisao === DECISOES.NEEDS_CLARIFICATION) {
    return Object.freeze({
      ...base,
      tipo: TIPOS_RESPOSTA.AMBIGUIDADE,
      confirmados: Object.freeze([]),
      erros: Object.freeze([]),
      pendencias: Object.freeze([]),
      ambiguidades: Object.freeze([{ motivo: decisao.motivo, candidatos: decisao.candidatos }]),
      aprovacoesNecessarias: Object.freeze([]),
    });
  }

  // TOOL_NOT_IMPLEMENTED / WORKFLOW_NOT_IMPLEMENTED / UNSUPPORTED — a
  // solicitacao e legitima mas nao ha, hoje, capacidade real de atende-la
  // (mesmo tratamento historico de isaResponse.js para esses casos —
  // PENDENCIA, nunca ERRO: nao houve falha, so ausencia de capacidade).
  // Missao 050B, Frente A: `mensagemNegocio` e ADITIVA e OPCIONAL (so
  // aparece quando `construirMensagemNegocioWorkflowIndisponivel` consegue
  // identificar, sem ambiguidade, o que falta) — `motivo`/`candidatos`
  // nunca sao removidos, mesma disciplina de `respostaPrecondicaoNegocio`.
  const mensagemNegocioWorkflowIndisponivel = construirMensagemNegocioWorkflowIndisponivel(decisao, destinosRoteados);
  return Object.freeze({
    ...base,
    tipo: TIPOS_RESPOSTA.PENDENCIA,
    confirmados: Object.freeze([]),
    erros: Object.freeze([]),
    pendencias: Object.freeze([{
      motivo: decisao.motivo,
      candidatos: decisao.candidatos,
      ...(mensagemNegocioWorkflowIndisponivel ? { mensagemNegocio: mensagemNegocioWorkflowIndisponivel } : {}),
    }]),
    ambiguidades: Object.freeze([]),
    aprovacoesNecessarias: Object.freeze([]),
  });
}

/**
 * Processa UMA solicitacao, do ingress bruto ate a resposta consolidada e
 * auditada. Nunca lanca por falha de negocio/ingress/policy — sempre
 * retorna um envelope estruturado com `estado` (ver ESTADOS_PROCESSAMENTO)
 * e, quando aplicavel, `erro`. Erros de PROGRAMACAO continuam lancando
 * (ex.: `agent-os-core` nao carregado).
 *
 * @param {object} payloadBruto - ver isaIngress.js para o contrato.
 * @param {object} [opts]
 * @param {number} [opts.timeoutMs] - repassado a cada invocacao de agente.
 * @param {object} [opts.argsPorAgente] - repassado a isaOrchestration.
 * @param {boolean} [opts.usarDecisionEngine] - Missao 022, PD-50: ativa a
 *   camada de decisao (DIRECT_TOOL vs WORKFLOW) entre ROUTING e AGENT
 *   INVOCATION. Default `false` — comportamento identico as Missoes
 *   020/021 quando ausente.
 * @param {object} [opts.entradaWorkflow] - `inputInicial` repassado a
 *   `executarWorkflow` quando a decisao for WORKFLOW (ex.:
 *   `{propostaId}`/`{pacienteId, dataStr}`) — so tem efeito com
 *   `usarDecisionEngine: true`.
 * @param {boolean} [opts.usarNlu] - Missao 023 (ISA NLU Foundation):
 *   ativa a sub-etapa de interpretacao por NLU dentro da ETAPA 3. Default
 *   `false` — comportamento identico as Missoes 011-022 quando ausente
 *   (classificadores lexicos permanecem a UNICA fonte de intent/
 *   entidades/operacoes).
 * @param {number} [opts.nluTimeoutMs] - repassado a `interpretarMensagem`
 *   — so tem efeito com `usarNlu: true`.
 */
export async function processarSolicitacao(payloadBruto, opts = {}) {
  // ETAPA 0 (zero bypass): autoriza a PROPRIA ISA antes de tocar no
  // conteudo da solicitacao.
  //
  // Missao 031 (RT-003, secao 3 — PROPAGACAO): reusa
  // `payloadBruto.correlationId` QUANDO o chamador ja forneceu um (ex.:
  // canal/`channelContract.js`) — antes desta missao esta chamada SEMPRE
  // gerava um `corr:ISA:<uuid>` novo aqui, descartando silenciosamente o
  // correlationId do canal mesmo ja disponivel em `payloadBruto` NESTE
  // ponto (ver JSDoc de `isaFoundation.js::autorizarExecucaoIsa`). Leitura
  // defensiva (`payloadBruto && payloadBruto.correlationId`) porque o
  // INGRESS oficial (que valida a forma de `payloadBruto`) so roda na
  // ETAPA 1, logo abaixo — nenhuma suposicao sobre a forma de
  // `payloadBruto` e feita aqui alem de ler este UM campo opcional.
  let autorizacaoIsa;
  try {
    autorizacaoIsa = autorizarExecucaoIsa({ correlationId: payloadBruto && payloadBruto.correlationId });
  } catch (erro) {
    const correlationId = gerarCorrelationIdFallback();
    const auditoria = registrarAuditoria({
      agentId: ISA_AGENT_ID,
      correlationId,
      actorId: 'agente:isa (negado)',
      intent: 'N/A',
      route: 'N/A',
      resultado: null,
      erro: { nome: erro.name, mensagem: erro.message },
    });
    return Object.freeze({
      estado: ESTADOS_PROCESSAMENTO.NEGADO,
      erro: { nome: erro.name, mensagem: erro.message },
      correlationId,
      auditId: auditoria.auditId,
    });
  }

  // ETAPA 1: INGRESS.
  let envelope;
  try {
    envelope = normalizarIngress(payloadBruto);
  } catch (erro) {
    const correlationId = gerarCorrelationIdFallback();
    const auditoria = registrarAuditoria({
      agentId: ISA_AGENT_ID,
      correlationId,
      actorId: autorizacaoIsa.actorId,
      intent: 'N/A',
      route: 'N/A',
      resultado: null,
      erro: { nome: erro.name, mensagem: erro.message, camposFaltando: erro.camposFaltando || [] },
    });
    return Object.freeze({
      estado: ESTADOS_PROCESSAMENTO.ERRO_INGRESS,
      erro: { nome: erro.name, mensagem: erro.message, camposFaltando: erro.camposFaltando || [] },
      correlationId,
      auditId: auditoria.auditId,
    });
  }

  // ETAPA 2: IDENTITY.
  const identidade = resolverIdentidade(envelope);

  // ETAPA 3: INTENT (+ ENTITY + OPERATION, Missao 020 — ver comentario de
  // topo do arquivo).
  let intencao = classificarIntencao(envelope);
  let entidadesDetectadas = classificarEntidades(envelope);
  let operacoesDetectadas = classificarOperacoes(envelope);

  // Missao 053-B (Structured Understanding) — captura ADITIVA dos
  // valores puramente lexicos, ANTES de qualquer substituicao por NLU
  // na ETAPA 3.5 abaixo (nunca lidos por nenhuma outra etapa do
  // pipeline; usados apenas pelo agregador de Structured Understanding,
  // ETAPA 5.4, para permitir um merge por campo real entre NLU e
  // lexico, em vez de so espelhar a substituicao 'tudo ou nada' que a
  // ETAPA 3.5 ja faz para o restante do pipeline). Simples referencias
  // (nunca clonadas) — a ETAPA 3.5 abaixo REATRIBUI as variaveis
  // `intencao`/`entidadesDetectadas`/`operacoesDetectadas`, nunca as
  // muta in-place, entao estas referencias permanecem intactas.
  const intencaoLexicalBaseline = intencao;
  const entidadesLexicaisBaseline = entidadesDetectadas;
  const operacoesLexicaisBaseline = operacoesDetectadas;

  // ETAPA 3.5 (NOVA, opt-in, Missao 023): NLU. Ver comentario de topo do
  // arquivo para o desenho completo. Fora deste bloco, `intencao`/
  // `entidadesDetectadas`/`operacoesDetectadas` sao SEMPRE os valores
  // lexicos calculados acima — o bloco so os SUBSTITUI, nunca os cria do
  // zero.
  let resultadoNlu = null;
  let structuredRequest = null;
  // Missao 053-H FASE 3.5 (NLU Contextual Assistido) — `contextoParaNlu`
  // construido AQUI, ANTES da chamada ao NLU (reaproveitando a MESMA
  // chamada ja existente, nenhuma segunda chamada de rede), a partir
  // EXCLUSIVAMENTE do que ja esta disponivel neste ponto do pipeline:
  // `opts.sessao` (Mecanismo 1, `isaConversationContext.js`, sempre
  // disponivel independente de qualquer opt-in de Context Builder/
  // memoria estruturada) e `opts.domainsPermitidos` (opcao de entrada
  // simples, MESMO campo ja lido por `construirContexto` na ETAPA 5.4b
  // abaixo). Constrói um objeto LEVE, deliberadamente compativel com a
  // forma esperada por `extrairContextoParaNlu` (mesmo formato de
  // `references[].type` que o Context Builder produziria), sem que isso
  // exija mover a ETAPA 5.4b para antes da ETAPA 3.5 — o Context
  // Builder REAL (com identity/session/provenance/etc.) so roda mais
  // adiante, sem alteracao de ordem; este objeto sintetico e usado
  // SOMENTE para alimentar o NLU, nunca reaproveitado como
  // `contextoConversacional`. `temporal: null` porque a data operacional
  // ainda nao foi calculada nesta ETAPA (Context Builder faz isso na
  // ETAPA 5.4b) — campo puramente informativo para o NLU, sua ausencia
  // aqui nao afeta nenhuma logica de resolucao.
  const referenciasSessaoBrutas = Array.isArray(opts.sessao && opts.sessao.context) ? opts.sessao.context : [];
  const domainsPermitidosParaNlu = Array.isArray(opts.domainsPermitidos) ? opts.domainsPermitidos : DOMINIOS_IMPLEMENTADOS;
  const contextoParaNlu = extrairContextoParaNlu({
    domainsPermitidos: domainsPermitidosParaNlu,
    temporal: null,
    references: referenciasSessaoBrutas.map((r) => ({ type: r && r.tipo })),
    turnoAtual: (opts.sessao && typeof opts.sessao.turnCount === 'number') ? opts.sessao.turnCount : null,
  });
  if (opts.usarNlu) {
    resultadoNlu = await interpretarMensagem({
      mensagem: envelope.message,
      // Missao 023, enunciado secao 8 — 'preparar integracao com Context
      // Foundation/sessao/identidade/contexto da requisicao', NUNCA memoria
      // conversacional persistente: apenas os dados desta UNICA
      // solicitacao, ja resolvidos nas etapas anteriores.
      // Missao 053-H FASE 3.5 — `contextoParaNlu` (acima) adicionado a
      // este MESMO envelope ja existente, nunca uma segunda chamada.
      contexto: { identidade, canal: envelope.channel, contextoParaNlu },
      correlationId: autorizacaoIsa.correlationId,
      timeoutMs: opts.nluTimeoutMs,
    });
    if (resultadoNlu.estado === ESTADOS_NLU.OK) {
      structuredRequest = resultadoNlu.structuredRequest;
      if (!structuredRequest.clarificationNeeded) {
        intencao = { intent: structuredRequest.intent, origem: 'NLU', confianca: 'NLU' };
        entidadesDetectadas = structuredRequest.entities;
        operacoesDetectadas = structuredRequest.operations;
      }
    }
    // INDISPONIVEL/FALHA/INVALIDO: os valores lexicos calculados acima ja
    // sao o fallback deterministico — nenhuma acao adicional (enunciado
    // secao 6, 'nunca executar por aproximacao').
  }

  // Curto-circuito (Missao 023): o NLU pediu esclarecimento explicito.
  // Nunca prossegue para CONTEXT/ROUTING/DECISION/INVOCATION — o unico
  // resultado seguro para uma solicitacao ambigua/incompleta e devolver
  // INFORMACAO_FALTANTE, nunca 'chutar' um destino (enunciado secao 6).
  if (structuredRequest && structuredRequest.clarificationNeeded) {
    const respostaClarificacao = Object.freeze({
      tipo: TIPOS_RESPOSTA.INFORMACAO_FALTANTE,
      motivo: 'NLU sinalizou necessidade de esclarecimento (clarificationNeeded)',
      confirmados: Object.freeze([]),
      erros: Object.freeze([]),
      pendencias: Object.freeze([]),
      ambiguidades: Object.freeze([]),
      aprovacoesNecessarias: Object.freeze([]),
    });
    const auditoriaClarificacao = registrarAuditoria({
      agentId: ISA_AGENT_ID,
      correlationId: autorizacaoIsa.correlationId,
      actorId: autorizacaoIsa.actorId,
      intent: intencao.intent,
      route: 'N/A (NLU clarification)',
      entidadesDetectadas,
      operacoesDetectadas,
      // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 6) — ver comentario
      // de topo de `isaAudit.js::registrarAuditoria` para o achado
      // completo. Hipotese contextual (Anaphora Resolver) ainda nao
      // rodou neste ponto do pipeline (ETAPA 5.4c e mais adiante) —
      // `null`, nunca inventado aqui.
      semanticHypothesis: structuredRequest ? structuredRequest.semanticHypothesis : null,
      nluEstado: resultadoNlu.estado,
      nluMotivo: resultadoNlu.motivo || null,
      // Missao 024 — observabilidade pura (nunca conteudo de mensagem/resposta).
      nluProvider: resultadoNlu.provider || null,
      nluModelo: (resultadoNlu.metricas && resultadoNlu.metricas.modelo) || null,
      nluLatenciaMs: (resultadoNlu.metricas && resultadoNlu.metricas.latenciaMs) ?? null,
      // Missao 031 (RT-003, Cost Observability).
      nluTokensEntrada: (resultadoNlu.metricas && resultadoNlu.metricas.tokensEntrada) ?? null,
      nluTokensSaida: (resultadoNlu.metricas && resultadoNlu.metricas.tokensSaida) ?? null,
      resultado: { tipo: respostaClarificacao.tipo, confirmados: 0, erros: 0, pendencias: 0 },
      erro: null,
    });
    return Object.freeze({
      estado: ESTADOS_PROCESSAMENTO.PROCESSADO,
      correlationId: autorizacaoIsa.correlationId,
      actorId: autorizacaoIsa.actorId,
      identidade,
      intencao,
      entidadesDetectadas,
      operacoesDetectadas,
      nlu: resultadoNlu,
      structuredRequest,
      // Missao 053-B — `null` neste ramo: a ETAPA 5 (ROUTING), de onde
      // vem `domains`, nunca roda quando o NLU pede esclarecimento (o
      // curto-circuito abaixo retorna antes). Convencao identica a de
      // `decisao`/`nlu` (Missao 022/023): campo opcional, `null` quando
      // a etapa que o preenche nao rodou nesta solicitacao.
      structuredUnderstanding: null,
      resposta: respostaClarificacao,
      auditId: auditoriaClarificacao.auditId,
      timestamp: envelope.timestamp,
    });
  }

  // ETAPA 4: CONTEXT (camada base — global/salutis; camada de dominio
  // resolvida apos o Routing, ver abaixo).
  const contextoBase = resolverContextoBase();

  // ETAPA 5: ROUTING.
  const decisaoRoteamentoLexical = rotear(envelope);
  const contexto = montarEnvelopeContexto(decisaoRoteamentoLexical.destinos.map((d) => d.dominio));

  // ETAPA 5.1 (NOVA, opt-in, Missao POS-053-I, FRENTE 2 — ROUTING
  // CONTEXTUAL). ACHADO (piloto 053-I, achado A): "isaRouting.js toma
  // decisao essencialmente com base no texto do turno atual e nao herda
  // adequadamente contexto conversacional para decisao de dominio/tool"
  // — ex.: "Consulte PAC-00058." seguido de "Agora verifique a escala
  // dela amanha." roteia SOMENTE para SCALE/IESC (a mensagem nunca cita
  // a palavra "paciente"), single-domain -> `isaDecisionEngine.js`
  // ESCOLHE DIRECT_TOOL (nunca WORKFLOW, so possivel em MULTI_DOMAIN) ->
  // `iescAgent.js` roda sem NUNCA passar por IPAD, mesmo quando a sessao
  // ja tem um paciente identificado.
  //
  // DELIBERADAMENTE INDEPENDENTE do Anaphora Resolver (053-E,
  // `hipoteseContextual`, ETAPA 5.4c abaixo): auditoria desta missao
  // (docs/ai/MISSAO-053-H-FASE1-AUDITORIA.md/FASE2-DESIGN.md) confirmou
  // que `determinarTargetType` resolve "escala dele" para `targetType:
  // ESCALA` (o substantivo mais proximo do marcador, gramaticalmente o
  // OBJETO da acao — nao o possuidor) e portanto `NOT_FOUND`, nunca
  // `RESOLVED_CONTEXTUALLY` para PACIENTE, exatamente no caso central
  // desta FRENTE — corrigir essa atribuicao gramatical e escopo do
  // FRENTE 6/053-I SEMANTICA, explicitamente NAO implementado
  // prematuramente por esta missao. Este bloco resolve o mesmo sintoma
  // por um caminho estrutural DIFERENTE, que nunca depende de ONDE o
  // pronome aparece na frase: pergunta apenas "o dominio ja roteado
  // precisa de um tipo de entidade que a mensagem atual nao trouxe, e o
  // contexto validado da sessao tem exatamente UM candidato desse tipo?".
  //
  // PRECEDENCIA OBRIGATORIA (enunciado FRENTE 2): "referencia explicita
  // atual > interpretacao contextual atual > contexto conversacional
  // validado > nenhuma referencia", NUNCA "historico > entrada atual".
  // Este bloco NUNCA cria identidade, NUNCA concede permissao, NUNCA
  // substitui uma referencia explicita da mensagem atual, NUNCA escolhe
  // entre candidatos ambiguos — so ADICIONA um dominio ao roteamento
  // quando as 3 condicoes abaixo sao TODAS verdadeiras:
  //   1) um dominio JA roteado por esta mensagem tem um agente cuja
  //      tabela de argumentos (`NOME_ARGUMENTO_POR_TIPO`,
  //      `isaConversationContext.js` — MESMA tabela ja usada por todo o
  //      pipeline, nunca duplicada) declara precisar de um tipo de
  //      entidade;
  //   2) esse tipo NAO foi detectado na mensagem ATUAL
  //      (`entidadesDetectadas`) — a referencia explicita atual sempre
  //      vence; este bloco nunca reage quando ela ja existe;
  //   3) o "contexto conversacional VALIDADO" (`opts.sessao.context`,
  //      Mecanismo 1, `isaConversationContext.js` — referencias ja
  //      AUTORIZADAS/resolvidas em turnos anteriores, dedupadas por tipo
  //      — `referenciasSessaoBrutas` ja calculado na ETAPA 3.5 acima,
  //      nunca uma segunda leitura) tem EXATAMENTE UM valor distinto
  //      daquele tipo — "ambiguidade nunca escolhe": 0 ou 2+ candidatos
  //      -> este bloco nao age, pipeline segue exatamente como antes.
  //
  // Quando as 3 condicoes valem, o dominio "dono" do tipo
  // (`isaEntityResolution.js::RESOLVEDORES` — MESMA tabela fechada ja
  // usada pela Entity Resolution, nunca uma segunda tabela) e ADICIONADO
  // aos destinos roteados (promovendo ROUTED -> MULTI_DOMAIN quando
  // aplicavel) e o tipo e ADICIONADO a `entidadesDetectadas` (o MESMO
  // array que toda a Entity Resolution/Workflow Selection ja consultam)
  // — nenhuma logica NOVA de selecao/autorizacao e criada: a maquina JA
  // existente (`isaDecisionEngine.js`/`isaWorkflowSelection.js`/
  // `isaEntityResolution.js`/`isaWorkflowPreconditions.js`, todas
  // INALTERADAS por esta missao) passa a enxergar MULTI_DOMAIN e
  // seleciona o workflow correto (ex.: `PATIENT_SCALE_COVERAGE_CHAIN`,
  // que gateia IESC/IOPS por tras da autorizacao de ENTIDADE do IPAD —
  // nunca DIRECT_TOOL, so alcancavel em roteamento ROUTED de dominio
  // unico, `isaDecisionEngine.js::decidirDominioUnico`). O valor final
  // continua sendo um `id` interno JA AUTORIZADO por um turno anterior
  // (nunca texto livre, nunca inferido pela LLM) — reautorizacao
  // continua obrigatoria rio abaixo, pela MESMA autorizacao de entidade
  // de sempre (`{ipad,icon,icrm,iesc}Authorization.js`), nunca dispensada
  // por este bloco.
  //
  // Opt-in por construcao: `opts.sessao` ausente -> `referenciasSessaoBrutas`
  // vazio -> nenhuma condicao acima e satisfeita -> `destinos`/
  // `entidadesDetectadas` saem BYTE A BYTE identicos ao comportamento
  // anterior a esta missao.
  let decisaoRoteamento = decisaoRoteamentoLexical;
  // Missao POS-053-I, FRENTE 2 — valor(es) contextual(is) ja
  // AUTORIZADO(S)/resolvido(s) que o bloco abaixo encontra em
  // `opts.sessao.context` para preencher exatamente o(s) mesmo tipo(s)
  // de entidade que justificaram a promocao de roteamento acima. Usado
  // MAIS ADIANTE (ETAPA 5.7b, ramo WORKFLOW) como fonte de ULTIMO
  // RECURSO — MESMA posicao de precedencia de `opts.entradaWorkflowHistorico`
  // (Mecanismo 1, Missao 053-G.3): nunca sobrescreve um valor explicito
  // da mensagem atual/chamador, nunca participa da avaliacao de
  // elegibilidade inicial. Permanece `{}` quando o bloco abaixo nao
  // enriquece nada — comportamento identico ao de antes desta missao.
  const argsContextuaisRoteamento = {};
  {
    const agentesJaRoteados = new Set(decisaoRoteamentoLexical.destinos.map((d) => d.agentId));
    const tiposParaEntidadesDetectadas = [];
    const destinosContextuaisNovos = [];
    for (const destino of decisaoRoteamentoLexical.destinos) {
      const mapaArgsDoAgente = NOME_ARGUMENTO_POR_TIPO[destino.agentId];
      if (!mapaArgsDoAgente) continue;
      for (const tipoNecessario of Object.keys(mapaArgsDoAgente)) {
        if (entidadesDetectadas.includes(tipoNecessario)) continue; // precedencia: mensagem atual explicita vence
        const resolvedorDoTipo = RESOLVEDORES[tipoNecessario];
        if (!resolvedorDoTipo) continue; // so tipos com um agente "dono" conhecido (escopo fechado, RESOLVEDORES)
        if (agentesJaRoteados.has(resolvedorDoTipo.agentId)) continue; // ja roteado, nada a enriquecer
        const candidatosDistintos = new Set(
          referenciasSessaoBrutas.filter((r) => r && r.tipo === tipoNecessario && r.id != null).map((r) => r.id)
        );
        if (candidatosDistintos.size !== 1) continue; // 0 ou ambiguo -> nunca escolhe
        const dominioDoTipo = MAPA_AGENTE_DOMINIO[resolvedorDoTipo.agentId];
        if (!dominioDoTipo) continue; // defensivo — nunca deveria faltar (mesmo catalogo de isaRouting.js)
        agentesJaRoteados.add(resolvedorDoTipo.agentId);
        tiposParaEntidadesDetectadas.push(tipoNecessario);
        destinosContextuaisNovos.push(Object.freeze({
          dominio: dominioDoTipo,
          agentId: resolvedorDoTipo.agentId,
          registrado: Boolean(obterAgente(resolvedorDoTipo.agentId)),
        }));
        // Repassa o UNICO valor ja validado tambem como possivel
        // preenchimento de argumento (ex.: `pacienteId`) para o dominio
        // que PRECISA dele (ex.: IESC) — mesmo nome de argumento, mesma
        // tabela `NOME_ARGUMENTO_POR_TIPO`, nunca um segundo mapeamento.
        const nomeArgumentoNecessario = mapaArgsDoAgente[tipoNecessario];
        if (nomeArgumentoNecessario) {
          argsContextuaisRoteamento[nomeArgumentoNecessario] = [...candidatosDistintos][0];
        }
      }
    }
    if (destinosContextuaisNovos.length > 0) {
      entidadesDetectadas = [...entidadesDetectadas, ...tiposParaEntidadesDetectadas];
      const destinosFinais = [...decisaoRoteamentoLexical.destinos, ...destinosContextuaisNovos];
      decisaoRoteamento = Object.freeze({
        ...decisaoRoteamentoLexical,
        estado: destinosFinais.filter((d) => d.agentId !== null).length > 1
          ? ESTADOS_ROTEAMENTO.MULTI_DOMAIN
          : decisaoRoteamentoLexical.estado,
        destinos: Object.freeze(destinosFinais),
      });
    }
  }

  // ETAPA 5.4 (NOVA, aditiva, Missao 053-B): STRUCTURED UNDERSTANDING.
  // Le valores JA calculados (lexico + NLU + validacao do NLU, ja
  // disponiveis desde a ETAPA 3/3.5; dominios ja roteados pela ETAPA 5
  // acima) e NUNCA decide nada novo — nao move nem reimplementa Entity
  // Resolution/Authorization/Decision Engine/Workflow Engine (todos
  // continuam exatamente onde estao, mais adiante). Sempre construido
  // (nunca opt-in) porque e puramente aditivo/observacional — nenhuma
  // tool/agente le este campo ainda nesta subetapa (so auditoria/
  // observabilidade; ver relatorio 053-B, secao SEGURANCA).
  const structuredUnderstanding = construirStructuredUnderstanding({
    correlationId: autorizacaoIsa.correlationId,
    mensagem: envelope.message,
    lexico: {
      intent: intencaoLexicalBaseline,
      entities: entidadesLexicaisBaseline,
      operations: operacoesLexicaisBaseline,
    },
    final: {
      intent: intencao,
      entities: entidadesDetectadas,
      operations: operacoesDetectadas,
    },
    nlu: { resultadoNlu, structuredRequest },
    domains: decisaoRoteamento.destinos.map((d) => d.dominio),
  });

  // ETAPA 5.4b (NOVA, opt-in, Missao 053-F, secoes 2/4): CONTEXT BUILDER.
  // Reusa INTEGRALMENTE `isaContextBuilder.js` (Missao 053-C, ate esta
  // missao nunca chamado por nenhum caminho de producao) — nunca duplica
  // identity/session/references/temporal/domains/provenance (todos ja
  // calculados por aquele modulo a partir do que a ISA ja tem em maos
  // neste ponto do pipeline). Opt-in via `opts.sessao` (mesmo padrao de
  // `opts.usarNlu`/`opts.usarDecisionEngine`, Missoes 022/023): ausente/
  // `undefined` preserva o comportamento anterior a esta missao
  // byte-a-byte (`contextoConversacional` permanece `null`, e a ETAPA
  // 5.4c abaixo nunca roda, ja que depende de `opts.memoriaConversacional`
  // ser passado pelo MESMO chamador que resolve a sessao).
  // Missao 053-G.1 (Correcao da Precedencia e Contexto Unificado) --
  // gate ampliado para `opts.sessao || opts.memoriaConversacional`
  // (antes: so `opts.sessao`). Motivo: o Context Builder passa a ser o
  // UNICO ponto pelo qual a ETAPA 5.4c (abaixo) recebe memoria
  // conversacional -- se um chamador algum dia passar
  // `opts.memoriaConversacional` sem `opts.sessao`, a ETAPA 5.4c
  // precisa continuar funcionando (nenhum consumidor real faz isso
  // hoje -- `isaConversationalApi.js` sempre passa os dois juntos --
  // mas o contrato deste arquivo nunca dependeu disso implicitamente).
  // Quando `opts.sessao` esta ausente, `construirContexto` recebe
  // `sessao: {}` (default do proprio modulo) e produz `references: []`
  // -- comportamento identico ao de uma sessao sem nenhuma referencia.
  let contextoConversacional = null;
  if (opts.sessao || opts.memoriaConversacional) {
    contextoConversacional = construirContexto({
      identidade,
      sessao: opts.sessao,
      structuredUnderstanding,
      // Missao 053-F, secao 2 — decisao explicita: quando o chamador nao
      // informa uma lista mais especifica (ex.: derivada de RBAC futuro),
      // o default e o catalogo INTEIRO de dominios hoje implementados por
      // `isaContextBuilder.js` (`DOMINIOS_IMPLEMENTADOS`) — nunca os
      // dominios ja roteados por `decisaoRoteamento` acima, que respondem
      // a uma pergunta DIFERENTE ("para onde esta mensagem vai" x "quais
      // dominios este ator pode ver no contexto"). Documentado no
      // relatorio final 053-F, secao de limitacoes.
      domainsPermitidos: Array.isArray(opts.domainsPermitidos) ? opts.domainsPermitidos : DOMINIOS_IMPLEMENTADOS,
      agora: opts.agora,
      // Missao 053-G.1 — ver comentario de `construirContexto` em
      // `isaContextBuilder.js`: a ETAPA 5.4c abaixo passa a ler a
      // memoria conversacional DAQUI (`contextoConversacional.
      // conversationMemory`), nunca mais diretamente de
      // `opts.memoriaConversacional`.
      memoriaConversacional: opts.memoriaConversacional,
    });
  }

  // ETAPA 5.4c (NOVA, opt-in, Missao 053-F, secoes 2/3/5/8/9): ANAPHORA
  // RESOLUTION. Reusa INTEGRALMENTE `isaAnaphoraResolver.js` (Missao
  // 053-E) — modulo PURO, nunca acessa `pb`/banco, nunca decide
  // autorizacao, nunca produz `resolvedId`. Opt-in via
  // `opts.memoriaConversacional` (a MESMA memoria de
  // `isaConversationMemoryStore.js`, Missao 053-D.1, carregada pelo
  // CHAMADOR — `isaCore.js` nunca importa nenhum Store, ver comentario de
  // import acima). Ausente/`undefined` preserva o comportamento anterior
  // a esta missao byte-a-byte para QUALQUER mensagem, anaforica ou nao
  // (`hipoteseContextual` permanece `null`, e nenhum ponto downstream —
  // curto-circuito AMBIGUOUS abaixo, ou o threading em
  // `isaEntityResolution.js` mais adiante — trata `null` como aplicavel).
  // A propria funcao decide internamente (secao 5 do enunciado) se ha uma
  // expressao potencialmente anaforica e se o SU atual ja tem uma
  // referencia explicita equivalente (secao 9 — precedencia da mensagem
  // atual); `isaCore.js` nunca duplica essa logica aqui.
  // Missao 053-G.1 — a ETAPA 5.4c passa a ler a memoria conversacional
  // EXCLUSIVAMENTE de `contextoConversacional.conversationMemory` (saida
  // do Context Builder, ETAPA 5.4b acima), nunca mais diretamente de
  // `opts.memoriaConversacional` — nenhum caminho deste arquivo contorna
  // mais o Context Builder para chegar ao Anaphora Resolver (Missao
  // 053-G, secao 12). O gate continua sendo, na pratica, o mesmo de
  // antes desta subetapa: `contextoConversacional` so tem
  // `conversationMemory` truthy quando o CHAMADOR passou
  // `opts.memoriaConversacional` (ver `isaContextBuilder.js`) — ausente/
  // `undefined` preserva o comportamento anterior a esta missao
  // byte-a-byte.
  const memoriaConversacionalUnificada = contextoConversacional ? contextoConversacional.conversationMemory : null;
  let hipoteseContextual = null;
  if (memoriaConversacionalUnificada) {
    hipoteseContextual = resolverHipoteseContextual({
      mensagem: envelope.message,
      structuredUnderstandingAtual: structuredUnderstanding,
      memoria: memoriaConversacionalUnificada,
      agora: opts.agora,
      // Missao 053-H FASE 3.5 -- threading final do NLU Contextual
      // Assistido (FASE 3.1/3.2/3.4 ja implementadas e testadas
      // isoladamente; esta e a UNICA linha que as conecta ao pipeline
      // real). `structuredRequest` e `contextoParaNlu` sao os MESMOS
      // valores calculados na ETAPA 3.5 acima (nenhum recalculo,
      // nenhuma segunda chamada) -- `semanticHypothesis` e `null`
      // sempre que `opts.usarNlu` for `false`/o NLU nao rodou/retornou
      // um estado diferente de OK/a hipotese foi invalidada na
      // validacao (FASE 3.1), preservando o comportamento anterior a
      // esta subetapa byte-a-byte nesses casos (ver
      // `obterTargetTypeDoHintNlu`, `isaAnaphoraResolver.js` -- `null`
      // e tratado exatamente como "nenhum hint disponivel").
      semanticHypothesis: structuredRequest ? structuredRequest.semanticHypothesis : null,
      recentEntityTypes: contextoParaNlu.recentEntityTypes,
    });
  }

  // Curto-circuito (Missao 053-F, secao 7 — Caso A): a hipotese
  // contextual ficou AMBIGUA (mais de um candidato historico, nenhum
  // escolhido) E essa referencia e efetivamente NECESSARIA para executar
  // ALGUM destino ja roteado nesta solicitacao (mesmo teste de
  // aplicabilidade usado dentro de `isaEntityResolution.js` —
  // `RESOLVEDORES[tipo].agentId === destino.agentId`). Reusa o MESMO
  // mecanismo de clarificacao/classificacao JA existente (nunca um
  // segundo mecanismo): monta um resultado no formato EXATO que
  // `isaOrchestration.js::invocarAgentes` ja produz para
  // `STATUS_INVOCACAO.NEEDS_CLARIFICATION` (mesmos campos — `dominio`,
  // `agentId`, `status`, `ok`, `motivo`, `candidatas`) e deixa
  // `consolidarResposta` (ETAPA 8, Missao 020, ja usada no ramo legado
  // abaixo) classifica-lo — o MESMO balde `ambiguidades` que ja recebe
  // ambiguidade de roteamento/dominio, e o MESMO `TIPOS_RESPOSTA.
  // AMBIGUIDADE` — ZERO codigo novo de classificacao (mesmo principio de
  // `isaEntityResolution.js`, enunciado Missao 034, secao 4). Como a
  // ambiguidade e detectada ANTES de qualquer invocacao real de agente
  // (nenhum dominio foi consultado ainda), a solicitacao inteira
  // curto-circuita aqui — mesmo estilo do curto-circuito de
  // `structuredRequest.clarificationNeeded` acima (Missao 023): nenhuma
  // invocacao indevida, nenhuma escolha arbitraria entre candidatas
  // (enunciado secao 4/7). Caso B (ambiguidade que NAO e necessaria a
  // nenhum destino roteado nesta solicitacao): este `if` nao entra, e o
  // pipeline segue seu curso normal SEM nenhuma clarificacao inventada
  // (enunciado secao 7, "preservar comportamento atual").
  const resolvedorAmbiguidadeAnafora = hipoteseContextual && RESOLVEDORES[hipoteseContextual.targetType];
  const destinoAmbiguidadeAnafora = resolvedorAmbiguidadeAnafora
    ? decisaoRoteamento.destinos.find((destino) => destino.agentId === resolvedorAmbiguidadeAnafora.agentId)
    : null;
  if (
    hipoteseContextual
    && hipoteseContextual.resolution === RESOLUTION_ANAFORA.AMBIGUOUS
    && destinoAmbiguidadeAnafora
  ) {
    const resultadoAmbiguidadeAnafora = Object.freeze({
      dominio: destinoAmbiguidadeAnafora.dominio,
      agentId: destinoAmbiguidadeAnafora.agentId,
      status: STATUS_INVOCACAO.NEEDS_CLARIFICATION,
      ok: false,
      motivo: 'Anaphora Resolver (Missao 053-E) encontrou mais de uma referencia candidata na memoria conversacional para uma expressao anaforica necessaria a esta solicitacao — nenhuma escolhida automaticamente.',
      // Texto livre (candidateReference), nunca IDs internos — mesma
      // categoria de dado que `isaEntityResolution.js` ja trata como nao
      // autorizada (ver cabecalho daquele arquivo).
      candidatas: hipoteseContextual.candidateReferences,
    });
    const respostaAmbiguidadeAnafora = consolidarResposta(decisaoRoteamento, [resultadoAmbiguidadeAnafora]);
    const auditoriaAmbiguidadeAnafora = registrarAuditoria({
      agentId: ISA_AGENT_ID,
      correlationId: autorizacaoIsa.correlationId,
      actorId: autorizacaoIsa.actorId,
      intent: intencao.intent,
      route: 'N/A (Anaphora Resolver AMBIGUOUS)',
      entidadesDetectadas,
      operacoesDetectadas,
      // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 6) — ver comentario
      // de topo de `isaAudit.js::registrarAuditoria`. Aqui e exatamente
      // onde `hipoteseContextual` (AMBIGUOUS) motivou o curto-circuito —
      // caso central que a auditoria antes desta correcao NUNCA
      // registrava de forma consultavel por `correlationId`.
      semanticHypothesis: structuredRequest ? structuredRequest.semanticHypothesis : null,
      hipoteseContextual,
      resultado: {
        tipo: respostaAmbiguidadeAnafora.tipo,
        confirmados: 0,
        erros: 0,
        pendencias: 0,
      },
      erro: null,
      // Missao ISA-055, Frente N — mesmo racional do call site principal
      // (ver `detalharBaldesParaAuditoria` acima): este curto-circuito
      // TAMBEM produz uma `resposta` completa (`respostaAmbiguidadeAnafora`,
      // via `consolidarResposta`), entao a mesma ambiguidade
      // (`failureCode: NEEDS_CLARIFICATION`) que sairia sem detalhe algum
      // no registro DURAVEL agora tambem e capturada aqui.
      falhasDetalhe: detalharBaldesParaAuditoria(respostaAmbiguidadeAnafora),
    });
    return Object.freeze({
      estado: ESTADOS_PROCESSAMENTO.PROCESSADO,
      correlationId: autorizacaoIsa.correlationId,
      actorId: autorizacaoIsa.actorId,
      identidade,
      intencao,
      entidadesDetectadas,
      operacoesDetectadas,
      contexto,
      roteamento: decisaoRoteamento,
      // Missao 022 — Decision Engine nunca chegou a rodar nesta
      // solicitacao (curto-circuito acontece ANTES da ETAPA 5.5/DECISION,
      // ver comentario acima); mesma convencao de `null` de todo campo
      // opcional cuja etapa nao rodou.
      decisao: null,
      structuredUnderstanding,
      nlu: resultadoNlu,
      structuredRequest,
      // Missao 053-F — campos NOVOS/aditivos (nunca lidos por nenhum
      // chamador anterior a esta missao).
      contextoConversacional,
      hipoteseContextual,
      resultadosInvocacao: [resultadoAmbiguidadeAnafora],
      resultadoWorkflow: null,
      resultadoPrecondicaoNegocio: null,
      resposta: respostaAmbiguidadeAnafora,
      auditId: auditoriaAmbiguidadeAnafora.auditId,
      timestamp: envelope.timestamp,
    });
  }

  // ETAPA 5.5 (NOVA, opt-in, Missao 022): DECISION.
  let decisao = null;
  if (opts.usarDecisionEngine) {
    decisao = decidir({
      intent: intencao.intent,
      entidadesDetectadas,
      operacoesDetectadas,
      decisaoRoteamento,
    });
  }

  let resultadosInvocacao = [];
  let resultadoWorkflow = null;
  let resposta;
  // Missao 034 — preenchido SOMENTE quando a ETAPA 5.7 de fato roda (ver
  // os dois pontos de atribuicao abaixo); permanece `[]` em todo caso que
  // nunca invoca nenhum agente (NEEDS_CLARIFICATION/UNSUPPORTED/
  // WORKFLOW/*_NOT_IMPLEMENTED) — exatamente o mesmo campo aditivo de
  // auditoria, sem exigir uma segunda variavel por ramo.
  let resolucoesEntidadeAuditoria = [];
  // Missao 035 (Workflow Preconditions) — preenchido SOMENTE quando o
  // ramo WORKFLOW roda E a pre-condicao determina INELEGIVEL (ver ETAPA
  // 5.8 abaixo); permanece `null` em todo outro caso (DIRECT_TOOL,
  // WORKFLOW elegivel, NEEDS_CLARIFICATION/*_NOT_IMPLEMENTED/UNSUPPORTED)
  // — o mesmo padrao aditivo de `resolucoesEntidadeAuditoria` acima.
  let resultadoPrecondicaoNegocio = null;
  let precondicaoAuditoria = null;

  if (decisao) {
    // Camada de decisao ATIVA (Missao 022) — cada ramo aciona SOMENTE o
    // motor que ja existia (Tool Routing OU Workflow Engine), nunca os
    // dois, nunca um terceiro caminho.
    if (decisao.decisao === DECISOES.DIRECT_TOOL) {
      // ETAPA 5.7 (NOVA, Missao 034 — ENTITY RESOLUTION): computada AQUI
      // DENTRO, nunca antes da decisao — rodar antes penalizaria tambem
      // os ramos WORKFLOW/NEEDS_CLARIFICATION/TOOL_NOT_IMPLEMENTED/
      // WORKFLOW_NOT_IMPLEMENTED, que por desenho (enunciado Missao 022,
      // secao 11) NUNCA devem disparar nenhuma invocacao real de agente
      // — resolver uma entidade e, em si, uma invocacao real
      // (`localizarLead`/`localizarContratos` via `executarAcaoDeAgente`).
      // So o ramo DIRECT_TOOL de fato invoca um agente, entao so aqui a
      // resolucao pode rodar sem violar essa garantia. Ver cabecalho de
      // `isaEntityResolution.js` para o desenho completo e as garantias
      // de seguranca (zero bypass, escopo fechado, NLU nunca fabrica ID,
      // ambiguidade nunca escolhe).
      const resolucaoEntidades = await resolverEntidadesParaDestinos({
        destinos: decisaoRoteamento.destinos,
        entidadesDetectadas,
        mensagem: envelope.message,
        identidade,
        argsPorAgenteExplicito: opts.argsPorAgente || {},
        timeoutMs: opts.timeoutMs,
        // Missao 053-F, secao 6 — OPCIONAL/aditivo; `null` preserva o
        // comportamento anterior a esta missao byte-a-byte (ver ETAPA
        // 5.4c acima e o cabecalho de `isaEntityResolution.js` para a
        // regra de aplicabilidade exata).
        hipoteseContextual,
        // Missao 053-G.1 — NOVO/OPCIONAL/ADITIVO: pre-preenchimento
        // derivado de `sessao.context` (Mecanismo 1), calculado pelo
        // CANAL e repassado SEPARADO de `opts.argsPorAgente` (que volta
        // a significar exclusivamente "o chamador forneceu isto de
        // verdade", contrato original da Missao 034). Ausente/`{}`
        // preserva o comportamento anterior a esta subetapa byte-a-byte.
        argsPorAgenteHistorico: opts.argsPorAgenteHistorico || {},
        // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 7 — Contrato) —
        // repassa o MESMO contexto de sessao bruto ja calculado na ETAPA
        // 3.5 acima (`referenciasSessaoBrutas`), usado somente dentro de
        // `resolverEntidadesParaDestinos` para a via assimetrica
        // "CONTRATO a partir de PACIENTE contextual" (ver cabecalho de
        // `isaEntityResolution.js::resolverContratoPorPacienteContextual`).
        // Ausente/`[]` preserva o comportamento anterior a esta subetapa
        // byte-a-byte.
        referenciasSessaoBrutas,
      });
      // Missao 045, Frentes B+C+D: no-op total para qualquer mensagem que
      // nao seja ALTERAR+LEAD com um destino ICRM e um valor extraivel de
      // `observacoes` -- ver isaWriteParameterExtraction.js (nunca afeta
      // consultas comuns nem outros dominios/capabilities).
      const {
        argsPorAgente: argsPorAgenteComEscritaConversacional,
        idempotencyKeyPorAgente,
      } = prepararEscritaConversacionalLead({
        destinos: resolucaoEntidades.destinosParaInvocacao,
        argsPorAgente: resolucaoEntidades.argsPorAgente,
        entidadesDetectadas,
        intent: intencao.intent,
        mensagem: envelope.message,
        identidade,
      });
      resultadosInvocacao = [
        ...resolucaoEntidades.resultadosResolucaoFalha,
        ...await invocarAgentes(resolucaoEntidades.destinosParaInvocacao, {
          acao: `${intencao.intent.toLowerCase()}_via_isa`,
          nivelAcao: 'LOW',
          argsPorAgente: argsPorAgenteComEscritaConversacional,
          idempotencyKeyPorAgente,
          timeoutMs: opts.timeoutMs,
          identidade,
          intent: intencao.intent,
          entidadesDetectadas,
          operacoesDetectadas,
        }),
      ];
      resolucoesEntidadeAuditoria = resolucaoEntidades.resolucoesEntidade;
    } else if (decisao.decisao === DECISOES.WORKFLOW) {
      // ETAPA 5.7b (NOVA, Missao "035 — Correcao Final": ENTITY
      // RESOLUTION NO WORKFLOW). Ate esta correcao, uma referencia
      // textual do MESMO turno (ex.: "lead GL003 Lead 002") nunca virava
      // `entradaWorkflow.leadId` no caminho WORKFLOW — ETAPA 5.7
      // (Missao 034) so estava conectada ao ramo DIRECT_TOOL, entao a
      // ETAPA 5.8 via `leadId` ausente e classificava
      // `PRECONDITION_FAILED`/`REQUIRED_INPUT_MISSING` mesmo quando o
      // lead existia de verdade (ver docs/ai/DECISIONS.md, diagnostico
      // real do piloto). Reusa INTEGRALMENTE `isaEntityResolution.js`
      // (mesma tabela `RESOLVEDORES`, mesma Policy/Permission/identidade,
      // mesmo "NLU nunca fabrica ID", mesma regra "ambiguidade nunca
      // escolhe") — nenhum mecanismo paralelo, nenhuma autorizacao
      // duplicada.
      //
      // Enunciado secao 7 ("nao fazer leituras de dominio desnecessarias
      // antes do workflow ser considerado elegivel"): a resolucao SO roda
      // quando ha, de fato, algo que ela poderia resolver — avalia-se a
      // elegibilidade estatica PRIMEIRO, com a `entradaWorkflow` como
      // veio (explicita/contexto multi-turno), e so se houver um
      // requiredInput AUSENTE cujo `origemInput` (via
      // `ESTRATEGIAS_DERIVACAO`) ou o proprio nome (quando resolvivel
      // diretamente, ex.: um requiredInput chamado `leadId`) ainda nao
      // foi tentado por texto livre, a resolucao entra em acao — restrita
      // as entidades que de fato preenchem essa lacuna, nunca "qualquer
      // entidade detectada na mensagem".
      const entradaWorkflowExplicita = opts.entradaWorkflow || {};
      // Missao 053-G.3 (Correcao da Precedencia no WORKFLOW) — o
      // pre-preenchimento historico de `sessao.context` (Mecanismo 1)
      // chega agora por um canal SEPARADO, exatamente como
      // `argsPorAgenteHistorico` ja chega para o ramo DIRECT_TOOL desde a
      // Missao 053-G.1 — NUNCA participa da avaliacao de elegibilidade
      // inicial (abaixo), so entra como ULTIMO recurso (Secao 5 do
      // enunciado 053-G.3), depois de explicito + contextual + texto
      // livre terem sido tentados sem sucesso.
      // Missao POS-053-I, FRENTE 2 — `argsContextuaisRoteamento` (ETAPA
      // 5.1 acima) entra na MESMA posicao de precedencia (ultimo
      // recurso, nunca sobrescreve `opts.entradaWorkflowHistorico`
      // quando ambos existirem — spread na ordem correta abaixo).
      const entradaWorkflowHistorico = { ...argsContextuaisRoteamento, ...(opts.entradaWorkflowHistorico || {}) };
      const capacidadeWorkflow = obterCapacidade(decisao.selecionado.missionId);
      const requiredInputsWorkflow = (capacidadeWorkflow && capacidadeWorkflow.requiredInputs) || [];
      const avaliacaoEstaticaInicial = avaliarElegibilidadeEstatica({
        requiredInputs: requiredInputsWorkflow,
        entradaWorkflow: entradaWorkflowExplicita,
      });

      let entradaWorkflowOriginal = entradaWorkflowExplicita;
      let avaliacaoEstatica = avaliacaoEstaticaInicial;

      if (avaliacaoEstaticaInicial.elegibilidade === ELEGIBILIDADE_WORKFLOW.WORKFLOW_INELIGIBLE) {
        // Missao 052-F (correcao do achado 052-E): um requiredInput AUSENTE
        // pode ter, ao MESMO tempo, uma ESTRATEGIAS_DERIVACAO (via OUTRA
        // entidade, ex.: pacienteId <- contratoId) E um RESOLVEDOR DIRETO
        // (mesma entidade do proprio input, ex.: pacientes.codigo ->
        // pacienteId, Missao 052-D) -- os dois caminhos sao semanticamente
        // validos e NAO podem ser mutuamente excludentes so porque a tabela
        // ESTRATEGIAS_DERIVACAO (mais antiga, Missao "035 - Correcao Final")
        // ja tinha uma entrada para este input. `tipoPorNomeArgResolvido` e
        // o mapa INVERSO nomeArg->tipo, construido a partir das MESMAS
        // RESOLVEDORES/NOME_ARGUMENTO_POR_TIPO ja usadas em todo o pipeline
        // (nenhuma tabela nova, nenhum conhecimento duplicado).
        //
        // PRECEDENCIA (enunciado 052-F, secao 3): quando a mensagem desta
        // solicitacao contem, de fato, uma referencia da entidade do
        // caminho DIRETO (ex.: um codigo de paciente, ja capturado em
        // `entidadesDetectadas` pela extracao lexica ANTERIOR a este
        // ponto), o caminho direto vence e a estrategia de derivacao
        // concorrente NUNCA e adicionada para este input -- evita dupla
        // resolucao/dupla leitura do mesmo requiredInput (enunciado 052-F,
        // secao 5: "Se pacienteId ja foi obtido pelo codigo do paciente,
        // nao tentar novamente derivar por contrato"). Quando a entidade
        // direta NAO foi detectada na mensagem, o comportamento e IDENTICO
        // ao existente antes desta missao (cai para a estrategia de
        // derivacao conhecida, ou para o proprio nome do input quando nao
        // ha estrategia alguma -- caso ja usado por `leadId`/`contratoId`
        // desde a Missao "035 - Correcao Final").
        const tipoPorNomeArgResolvido = {};
        for (const [tipo, resolvedor] of Object.entries(RESOLVEDORES)) {
          const nomeArgDoResolvedor = (NOME_ARGUMENTO_POR_TIPO[resolvedor.agentId] || {})[tipo];
          if (nomeArgDoResolvedor) tipoPorNomeArgResolvido[nomeArgDoResolvedor] = tipo;
        }

        const origensNecessarias = new Set();
        for (const detalhe of avaliacaoEstaticaInicial.detalhes) {
          if (detalhe.origem !== 'AUSENTE') continue;
          const tipoResolvidoDireto = tipoPorNomeArgResolvido[detalhe.input];
          const temReferenciaDiretaNaMensagem = Boolean(tipoResolvidoDireto) && entidadesDetectadas.includes(tipoResolvidoDireto);
          const estrategiaConhecida = ESTRATEGIAS_DERIVACAO[detalhe.input];
          if (temReferenciaDiretaNaMensagem || !estrategiaConhecida) {
            origensNecessarias.add(detalhe.input);
          } else {
            origensNecessarias.add(estrategiaConhecida.origemInput);
          }
        }
        const entidadesParaResolverWorkflow = entidadesDetectadas.filter((tipo) => {
          const resolvedor = RESOLVEDORES[tipo];
          if (!resolvedor) return false;
          const nomeArg = (NOME_ARGUMENTO_POR_TIPO[resolvedor.agentId] || {})[tipo];
          return nomeArg && origensNecessarias.has(nomeArg);
        });

        if (entidadesParaResolverWorkflow.length > 0) {
          const resolucaoEntidadesWorkflow = await resolverEntidadesParaWorkflow({
            destinos: decisaoRoteamento.destinos,
            entidadesDetectadas: entidadesParaResolverWorkflow,
            mensagem: envelope.message,
            identidade,
            entradaWorkflow: entradaWorkflowExplicita,
            timeoutMs: opts.timeoutMs,
            // Missao 053-F, secao 6 — ver comentario equivalente no ramo
            // DIRECT_TOOL, acima neste arquivo.
            hipoteseContextual,
            // Missao 053-G.3 — NOVO: antes desta subetapa, este parametro
            // (ja suportado por `resolverEntidadesParaWorkflow` desde a
            // 053-G.1) nunca era passado aqui, o UNICO motivo pelo qual o
            // caminho WORKFLOW continuava vulneravel (auditoria 053-G.2).
            // `resolverEntidadesParaWorkflow` ja implementa corretamente
            // a precedencia explicita/contextual > historico (mesma
            // funcao, nenhuma logica nova).
            entradaWorkflowHistorico,
          });
          resolucoesEntidadeAuditoria = resolucaoEntidadesWorkflow.resolucoesEntidade;

          if (resolucaoEntidadesWorkflow.resultadosResolucaoFalha.length > 0) {
            // Uma entidade NECESSARIA para este workflow (ex.: o proprio
            // lead) nao pode ser resolvida (NAO_ENCONTRADA/AMBIGUA/ACESSO
            // NEGADO/ERRO tecnico na leitura) — o workflow NUNCA chega a
            // ser (re)avaliado quanto a pre-condicoes nem executado.
            // Reusa a MESMA classificacao de negocio ja usada no ramo
            // DIRECT_TOOL (`consolidarResposta`, em
            // `consolidarRespostaDecisao` abaixo) — nenhum codigo novo de
            // classificacao.
            resultadosInvocacao = resolucaoEntidadesWorkflow.resultadosResolucaoFalha;
          } else {
            entradaWorkflowOriginal = resolucaoEntidadesWorkflow.entradaWorkflow;
            avaliacaoEstatica = avaliarElegibilidadeEstatica({
              requiredInputs: requiredInputsWorkflow,
              entradaWorkflow: entradaWorkflowOriginal,
            });
          }
        }

        // Missao 053-G.3, Secao 5 (FALLBACK HISTORICO) — ULTIMO recurso,
        // so roda quando: (a) nenhuma resolucao FALHOU acima (uma falha
        // real de resolucao — ex.: AMBIGUA/NAO_ENCONTRADA/ACESSO_NEGADO —
        // ja e o resultado final desta solicitacao, nunca mascarada por
        // um valor historico); e (b) o workflow AINDA esta INELIGIVEL
        // depois de explicito + contextual + texto livre terem sido
        // tentados — o que inclui o caso em que nenhum RESOLVEDOR se
        // aplica ao requiredInput ausente (ex.: `propostaId`, que so
        // pode vir de `entradaWorkflow`/historico, nunca de texto livre)
        // e por isso `resolverEntidadesParaWorkflow` acima nem chegou a
        // ser chamada (`entidadesParaResolverWorkflow.length === 0`).
        // NUNCA sobrescreve nenhum valor ja presente (explicito OU ja
        // resolvido acima) — o spread do historico vem PRIMEIRO,
        // exatamente a mesma convencao ja usada dentro de
        // `resolverEntidadesParaWorkflow` (`isaEntityResolution.js`,
        // `entradaWorkflowEnriquecida = {...entradaWorkflowHistorico,
        // ...entradaWorkflow}`) — so preenche o que continua, de fato,
        // AUSENTE. Preserva o uso legitimo do Mecanismo 1 (ex.: "verifique
        // a escala" sem repetir o codigo do paciente, quando nao ha
        // nenhuma referencia explicita OU contextual nova competindo) sem
        // reabrir o bug (Secao 5: "o historico NAO deve ser usado quando
        // ha referencia explicita valida atual" — que aqui ja teria sido
        // aplicada acima, antes deste ponto).
        if (
          resultadosInvocacao.length === 0
          && avaliacaoEstatica.elegibilidade === ELEGIBILIDADE_WORKFLOW.WORKFLOW_INELIGIBLE
          && Object.keys(entradaWorkflowHistorico).length > 0
        ) {
          const entradaWorkflowComFallbackHistorico = { ...entradaWorkflowHistorico, ...entradaWorkflowOriginal };
          avaliacaoEstatica = avaliarElegibilidadeEstatica({
            requiredInputs: requiredInputsWorkflow,
            entradaWorkflow: entradaWorkflowComFallbackHistorico,
          });
          entradaWorkflowOriginal = entradaWorkflowComFallbackHistorico;
        }
      }

      if (resultadosInvocacao.length === 0) {
        // ETAPA 5.8 (Missao 035 — WORKFLOW PRECONDITIONS): antes de
        // executar QUALQUER step, verifica se os requiredInputs
        // declarados no capability do workflow vencedor estao
        // disponiveis/derivaveis PARA ESTA solicitacao especifica —
        // "o workflow existe e cobre os dominios" (Decision Engine,
        // Missao 022) NUNCA implicou "o workflow pode de fato rodar
        // agora" (ver isaWorkflowPreconditions.js para o desenho
        // completo das duas fases: estatica, sem invocacao; e de
        // lookup, so quando plausivel). Nunca substitui o Decision
        // Engine nem o Workflow Engine — so decide, entre os dois, se
        // `executarWorkflow` deve ou nao ser chamado.
        const precondicao = await resolverPrecondicoesWorkflow({
          avaliacaoEstatica,
          entradaWorkflow: entradaWorkflowOriginal,
          identidade,
          timeoutMs: opts.timeoutMs,
        });
        precondicaoAuditoria = {
          workflowCandidate: decisao.selecionado.missionId,
          preconditionStatus: precondicao.elegibilidade,
          preconditionReason: precondicao.reason,
          availableInputs: avaliacaoEstatica.availableInputs,
          missingInputs: avaliacaoEstatica.missingInputs,
        };

        if (precondicao.elegibilidade === ELEGIBILIDADE_WORKFLOW.WORKFLOW_INELIGIBLE) {
          // NENHUM step deste workflow roda — nenhum agente "downstream"
          // (ex.: ICON, no caso real desta missao) e invocado (enunciado
          // secoes 5/9/11). `resultadoWorkflow` permanece `null`.
          resultadoPrecondicaoNegocio = precondicao;
        } else {
          resultadoWorkflow = await executarWorkflow(decisao.selecionado.missionId, precondicao.entradaWorkflowResolvida, {
            identidade,
            actorId: autorizacaoIsa.actorId,
            // Missao 031 (RT-003, secao 3 — PROPAGACAO): sem isto, o
            // Workflow Engine gerava seu PROPRIO correlationId
            // (`corr:workflow:<uuid>`, ver isaWorkflowEngine.js), quebrando
            // silenciosamente a espinha dorsal do trace no exato ponto em
            // que a ISA decide executar um workflow. `executarWorkflow` ja
            // suporta `opts.correlationId` desde a Missao 021 - faltava so
            // este chamador passa-lo adiante.
            correlationId: autorizacaoIsa.correlationId,
          });
        }
      }
    }
    // NEEDS_CLARIFICATION / TOOL_NOT_IMPLEMENTED / WORKFLOW_NOT_IMPLEMENTED
    // / UNSUPPORTED: nenhuma invocacao (enunciado secao 11).
    resposta = consolidarRespostaDecisao(decisao, {
      resultadosInvocacao, resultadoWorkflow, resultadoPrecondicaoNegocio, resolucoesEntidade: resolucoesEntidadeAuditoria,
      // Missao 050B, Frente A: so usado pelo ramo WORKFLOW_NOT_IMPLEMENTED
      // (construirMensagemNegocioWorkflowIndisponivel) -- `decisaoRoteamento`
      // ja esta em escopo aqui (mesma variavel usada na ETAPA 5.7b acima).
      destinosRoteados: decisaoRoteamento.destinos,
    });
  } else {
    // Comportamento ORIGINAL (Missoes 011-021), preservado enquanto
    // `opts.usarDecisionEngine` estiver ausente/false (enunciado secao 8:
    // "nao quebrar o comportamento dos chamadores existentes").
    // ETAPA 6/7: AGENT INVOCATION (so quando o roteamento e confiavel —
    // ROUTED/MULTI_DOMAIN; NEEDS_CLARIFICATION/UNSUPPORTED nunca invocam
    // nada, por desenho, enunciado secao 6).
    if (decisaoRoteamento.estado === ESTADOS_ROTEAMENTO.ROUTED || decisaoRoteamento.estado === ESTADOS_ROTEAMENTO.MULTI_DOMAIN) {
      // ETAPA 5.7 (NOVA, Missao 034 — ENTITY RESOLUTION) — mesmo desenho
      // do ramo DIRECT_TOOL acima: computada so aqui dentro, porque este
      // `if` e exatamente a mesma condicao sob a qual `invocarAgentes` de
      // fato roda neste caminho (legado, sem Decision Engine) — nunca
      // antes, nunca para NEEDS_CLARIFICATION/UNSUPPORTED (que tem
      // `destinos` vazio ou sem nenhum agentId no escopo de
      // `isaEntityResolution.js`, ver comentario de topo daquele
      // arquivo).
      const resolucaoEntidades = await resolverEntidadesParaDestinos({
        destinos: decisaoRoteamento.destinos,
        entidadesDetectadas,
        mensagem: envelope.message,
        identidade,
        argsPorAgenteExplicito: opts.argsPorAgente || {},
        timeoutMs: opts.timeoutMs,
        // Missao 053-F, secao 6 — OPCIONAL/aditivo; `null` preserva o
        // comportamento anterior a esta missao byte-a-byte (ver ETAPA
        // 5.4c acima e o cabecalho de `isaEntityResolution.js` para a
        // regra de aplicabilidade exata).
        hipoteseContextual,
        // Missao 053-G.1 — NOVO/OPCIONAL/ADITIVO: pre-preenchimento
        // derivado de `sessao.context` (Mecanismo 1), calculado pelo
        // CANAL e repassado SEPARADO de `opts.argsPorAgente` (que volta
        // a significar exclusivamente "o chamador forneceu isto de
        // verdade", contrato original da Missao 034). Ausente/`{}`
        // preserva o comportamento anterior a esta subetapa byte-a-byte.
        argsPorAgenteHistorico: opts.argsPorAgenteHistorico || {},
        // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 7 — Contrato) —
        // repassa o MESMO contexto de sessao bruto ja calculado na ETAPA
        // 3.5 acima (`referenciasSessaoBrutas`), usado somente dentro de
        // `resolverEntidadesParaDestinos` para a via assimetrica
        // "CONTRATO a partir de PACIENTE contextual" (ver cabecalho de
        // `isaEntityResolution.js::resolverContratoPorPacienteContextual`).
        // Ausente/`[]` preserva o comportamento anterior a esta subetapa
        // byte-a-byte.
        referenciasSessaoBrutas,
      });
      // Missao 045, Frentes B+C+D: no-op total para qualquer mensagem que
      // nao seja ALTERAR+LEAD com um destino ICRM e um valor extraivel de
      // `observacoes` -- ver isaWriteParameterExtraction.js (nunca afeta
      // consultas comuns nem outros dominios/capabilities).
      const {
        argsPorAgente: argsPorAgenteComEscritaConversacional,
        idempotencyKeyPorAgente,
      } = prepararEscritaConversacionalLead({
        destinos: resolucaoEntidades.destinosParaInvocacao,
        argsPorAgente: resolucaoEntidades.argsPorAgente,
        entidadesDetectadas,
        intent: intencao.intent,
        mensagem: envelope.message,
        identidade,
      });
      resultadosInvocacao = [
        ...resolucaoEntidades.resultadosResolucaoFalha,
        ...await invocarAgentes(resolucaoEntidades.destinosParaInvocacao, {
          acao: `${intencao.intent.toLowerCase()}_via_isa`,
          nivelAcao: 'LOW',
          argsPorAgente: argsPorAgenteComEscritaConversacional,
          idempotencyKeyPorAgente,
          timeoutMs: opts.timeoutMs,
          // Missao 016 — propagacao automatica ISA -> Agent Invocation ->
          // Agent Identity -> Domain Authorization.
          identidade,
          // Missao 020 — ativa a selecao de tool por Tool Capability Model em
          // `isaOrchestration.js` (a PRESENCA deste array, mesmo vazio, e o
          // sinal — ver comentario de topo la e em `isaToolSelection.js`).
          intent: intencao.intent,
          entidadesDetectadas,
          operacoesDetectadas,
        }),
      ];
      resolucoesEntidadeAuditoria = resolucaoEntidades.resolucoesEntidade;
    }

    // ETAPA 8 (parte 1): RESPONSE.
    resposta = consolidarResposta(decisaoRoteamento, resultadosInvocacao);
  }

  // ETAPA 8 (parte 2): AUDIT.
  const auditoria = registrarAuditoria({
    agentId: ISA_AGENT_ID,
    correlationId: autorizacaoIsa.correlationId,
    actorId: autorizacaoIsa.actorId,
    intent: intencao.intent,
    route: resumoRota(decisaoRoteamento),
    agentsEnvolvidos: resultadosInvocacao.map((r) => r.agentId),
    toolsUsadas: resultadosInvocacao.filter((r) => r.tool).map((r) => r.tool),
    // Missao 020, enunciado secao 4 — candidatas de qualquer destino que
    // ficou ambiguo (NEEDS_CLARIFICATION), sempre presente (vazio quando
    // nao houve ambiguidade nesta solicitacao).
    candidatasAmbiguas: candidatasAmbiguas(resultadosInvocacao),
    // Missao 034 (Entity Resolution Foundation) — campo OPCIONAL/ADITIVO
    // (default `[]` em isaAudit.js), mesmo padrao de todo campo novo
    // desde a Missao 020: registra CADA tentativa de resolucao de
    // referencia textual->ID desta solicitacao (sucesso ou falha), nunca
    // texto livre da mensagem original — apenas a referencia ja
    // normalizada (mesma categoria de dado de um leadId/contratoId, ja
    // auditados em outros campos).
    resolucoesEntidade: resolucoesEntidadeAuditoria,
    // Missao 022 (PD-50) — campos OPCIONAIS, todos aditivos (default
    // null/[] em isaAudit.js para nenhum quebrar chamador pre-existente).
    entidadesDetectadas,
    operacoesDetectadas,
    decisao: decisao ? decisao.decisao : null,
    candidatosDecisao: decisao ? decisao.candidatos : [],
    toolSelecionada: decisao && decisao.decisao === DECISOES.DIRECT_TOOL ? decisao.selecionado : null,
    workflowSelecionado: decisao && decisao.decisao === DECISOES.WORKFLOW ? decisao.selecionado : null,
    motivoSelecao: decisao ? decisao.motivo : null,
    // Missao 023 (ISA NLU Foundation) — opcionais/aditivos; `null` quando
    // `opts.usarNlu` nao foi ativado nesta solicitacao.
    nluEstado: resultadoNlu ? resultadoNlu.estado : null,
    nluMotivo: resultadoNlu ? (resultadoNlu.motivo || null) : null,
    // Missao 024 — observabilidade pura (nunca conteudo de mensagem/resposta).
    nluProvider: resultadoNlu ? (resultadoNlu.provider || null) : null,
    nluModelo: resultadoNlu && resultadoNlu.metricas ? (resultadoNlu.metricas.modelo || null) : null,
    nluLatenciaMs: resultadoNlu && resultadoNlu.metricas ? (resultadoNlu.metricas.latenciaMs ?? null) : null,
    // Missao 031 (RT-003, Cost Observability) — ja calculado por
    // `isaNluAdapter.js` desde a Missao 024, apenas nunca antes
    // promovido a campo de auditoria.
    nluTokensEntrada: resultadoNlu && resultadoNlu.metricas ? (resultadoNlu.metricas.tokensEntrada ?? null) : null,
    nluTokensSaida: resultadoNlu && resultadoNlu.metricas ? (resultadoNlu.metricas.tokensSaida ?? null) : null,
    // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 6) — ver comentario de
    // topo de `isaAudit.js::registrarAuditoria` para o achado completo.
    // Registro PRINCIPAL desta solicitacao (roda para TODA solicitacao
    // que chega ate aqui, DIRECT_TOOL/WORKFLOW/ROUTED) — agora carrega a
    // MESMA hipotese semantica/contextual que ja embasou a decisao real
    // desta solicitacao, tornando-a consultavel por `correlationId`
    // depois da resposta (`obterAuditoria`/`listarAuditorias`).
    semanticHypothesis: structuredRequest ? structuredRequest.semanticHypothesis : null,
    hipoteseContextual,
    resultado: {
      tipo: resposta.tipo,
      confirmados: resposta.confirmados.length,
      naoEncontrados: resposta.naoEncontrados ? resposta.naoEncontrados.length : 0,
      negados: resposta.negados ? resposta.negados.length : 0,
      erros: resposta.erros.length,
      pendencias: resposta.pendencias.length,
    },
    erro: resposta.erros.length > 0 ? resposta.erros.map((e) => e.erro) : null,
    // Missao ISA-055, Frente N (Observabilidade) — ver
    // `detalharBaldesParaAuditoria` acima. Opcional/aditivo (default `[]`
    // em `isaAudit.js`) — `[]` sempre que nenhum dos cinco baldes teve
    // item algum (ex.: solicitacao 100% confirmada), exatamente como se o
    // campo nao existisse para esse caso.
    falhasDetalhe: detalharBaldesParaAuditoria(resposta),
    // Missao 026 (PD-56/PD-57, enunciado secao 6) — camadas separadas de
    // transporte/execucao/dominio/negocio, nunca so "ok tecnico"
    // (`resumoCamadasParaAuditoria`, definido acima).
    ...resumoCamadasParaAuditoria({
      decisao, resultadosInvocacao, resultadoWorkflow, resultadoPrecondicaoNegocio, resposta,
    }),
    // Missao 035 (Workflow Preconditions) — opcionais/aditivos (default
    // null/[] em isaAudit.js), preenchidos SOMENTE quando a ETAPA 5.8
    // rodou (ramo WORKFLOW) — `null`/`[]` em qualquer outro caminho,
    // exatamente como se o campo nao existisse (mesmo padrao de todo
    // campo novo desde a Missao 020).
    workflowCandidate: precondicaoAuditoria ? precondicaoAuditoria.workflowCandidate : null,
    preconditionStatus: precondicaoAuditoria ? precondicaoAuditoria.preconditionStatus : null,
    preconditionReason: precondicaoAuditoria ? precondicaoAuditoria.preconditionReason : null,
    availableInputsWorkflow: precondicaoAuditoria ? precondicaoAuditoria.availableInputs : [],
    missingInputsWorkflow: precondicaoAuditoria ? precondicaoAuditoria.missingInputs : [],
  });

  return Object.freeze({
    estado: ESTADOS_PROCESSAMENTO.PROCESSADO,
    correlationId: autorizacaoIsa.correlationId,
    actorId: autorizacaoIsa.actorId,
    identidade,
    intencao,
    entidadesDetectadas,
    operacoesDetectadas,
    contexto,
    roteamento: decisaoRoteamento,
    decisao,
    // Missao 053-B (Structured Understanding) — ver isaStructuredUnderstanding.js.
    structuredUnderstanding,
    // Missao 053-F — `null` quando `opts.sessao`/`opts.memoriaConversacional`
    // nao foram ativados nesta solicitacao (mesma convencao aditiva de
    // `decisao`/`nlu`, Missoes 022/023). Ver ETAPAS 5.4b/5.4c acima.
    contextoConversacional,
    hipoteseContextual,
    // Missao 023 (ISA NLU Foundation) — `null` quando `opts.usarNlu` nao
    // foi ativado nesta solicitacao (mesma convencao de `decisao`, Missao
    // 022, para `opts.usarDecisionEngine`).
    nlu: resultadoNlu,
    structuredRequest,
    resultadosInvocacao,
    resultadoWorkflow,
    // Missao 035 — `null` exceto quando o workflow escolhido foi
    // considerado INELIGIBLE (ver isaWorkflowPreconditions.js); permite a
    // testes/observabilidade inspecionar o veredito completo sem precisar
    // reconstrui-lo a partir da auditoria.
    resultadoPrecondicaoNegocio,
    resposta,
    auditId: auditoria.auditId,
    timestamp: envelope.timestamp,
  });
}

export { PolicyDenyError };
