// isaAudit.js — Missao 011 (ISA Foundation), etapa 8/8 (parte 2): AUDIT.
//
// Mesmo padrao ja em producao em `agent-os-core/approvalLayer.js`
// (registro EM MEMORIA de processo, Map, `_resetParaTeste`) — nao uma
// collection do PocketBase. Racional identico ao ja registrado para
// `agentRegistry.js`/`approvalLayer.js` (docs/ai/DECISIONS.md): comecar
// simples, promover para collection quando uma missao futura precisar de
// auditoria persistente entre reinicios do processo — nao necessario
// enquanto a ISA e fundacao (nenhuma operacao critica, autonomia LOW).
//
// Fail-closed: todo campo exigido pelo enunciado (secao 10) e obrigatorio
// na chamada — omitir um deles e erro de PROGRAMACAO (lanca), nunca um
// registro de auditoria incompleto silencioso.
//
// Missao 020 (Intent -> Tool Routing + ISA Orchestration, enunciado secao
// 4 — AMBIGUIDADE): "nao escolher arbitrariamente... registrar as
// candidatas na auditoria". Adicionado o campo OPCIONAL
// `candidatasAmbiguas` (default `[]`) — puramente aditivo: nenhum chamador
// anterior a esta missao passa esse campo, entao para eles o valor
// continua `[]`, exatamente como se o campo nao existisse.
//
// Missao 022 (Workflow Decision Engine, PD-50, enunciado secao 12 —
// AUDIT): sete campos OPCIONAIS novos, todos ADITIVOS (default
// `null`/`[]` — nenhum chamador anterior a esta missao passa qualquer um
// deles, entao para eles o valor continua exatamente como se o campo nao
// existisse): `entidadesDetectadas`, `operacoesDetectadas` (os mesmos
// arrays ja calculados em `isaCore.js` desde a Missao 020, agora tambem
// auditados no nivel ISA), `decisao` (um dos valores de
// `isaDecisionModel.js::DECISOES`, ou `null` quando o Decision Engine nao
// foi ativado nesta solicitacao), `candidatosDecisao`, `toolSelecionada`,
// `workflowSelecionado`, `motivoSelecao`. "Nao registrar dados sensiveis
// desnecessarios" (enunciado secao 12) — nenhum destes campos carrega
// PII; sao apenas nomes de missionId/agentId/dominio e contadores de
// score, os MESMOS identificadores tecnicos ja auditados em
// `agentsEnvolvidos`/`toolsUsadas`.
//
// Missao 023 (ISA NLU Foundation): dois campos OPCIONAIS novos, ambos
// ADITIVOS (default `null` — nenhum chamador anterior a esta missao passa
// qualquer um deles, entao para eles o valor continua exatamente como se o
// campo nao existisse): `nluEstado` (um dos valores de
// `isaNluAdapter.js::ESTADOS_NLU`, ou `null` quando o NLU nao foi ativado
// nesta solicitacao), `nluMotivo` (motivo textual do estado, quando
// aplicavel — nunca o texto bruto da mensagem do usuario nem o output cru
// do provider, apenas o resumo ja produzido por `isaNluAdapter.js`).
//
// Missao 024 (Real LLM Provider): tres campos OPCIONAIS novos, todos
// ADITIVOS (default `null`): `nluProvider` (id do provider, ex.:
// 'anthropic'), `nluModelo` (id do modelo, ex.: 'claude-haiku-4-5-...'),
// `nluLatenciaMs` (latencia da chamada em milissegundos). Observabilidade
// PURA — nunca conteudo de mensagem/prompt/resposta, nunca a chave de API
// (que nem chega perto deste modulo).
//
// Missao 026 (Response Integrity + Business Outcome Semantics, PD-56/
// PD-57, enunciado secao 6 — AUDIT): cinco campos OPCIONAIS novos, todos
// ADITIVOS (default `null` — nenhum chamador anterior a esta missao passa
// qualquer um deles, entao para eles o valor continua exatamente como se
// o campo nao existisse): `transportStatus`/`executionStatus`/
// `domainStatus`/`businessOutcome` (um dos valores de
// `isaResultModel.js` — TRANSPORT_STATUS/BUSINESS_OUTCOME — ou `null`
// quando aquela camada nunca chegou a ser alcancada nesta solicitacao,
// ex.: NEEDS_CLARIFICATION nunca tem transporte/execucao), `workflowId`
// (o id do workflow executado, quando `decisao==='WORKFLOW'`, `null` no
// caminho DIRECT_TOOL). Nenhum dado de negocio bruto — so os rotulos de
// estado, mesma filosofia de todo o resto deste arquivo.
//
// Missao 031 (Observability + Distributed Trace Foundation, RT-003):
// dois campos OPCIONAIS novos, ambos ADITIVOS (default `null` -
// nenhum chamador anterior a esta missao passa qualquer um deles):
// `nluTokensEntrada`/`nluTokensSaida` (contagem de tokens do provider
// LLM, quando disponibilizada por `isaNluAdapter.js::metricas` - ja
// calculada desde a Missao 024, apenas nunca antes promovida a campo
// de auditoria). Base para Cost Observability (custo por request/
// sessao/agente/workflow numa missao futura) - nenhum preco e
// calculado ou inventado aqui, so o dado bruto de uso. Tambem nesta
// missao: o sink persistente passou a encaminhar TODOS os campos
// opcionais ja existentes (nluProvider/nluModelo/nluLatenciaMs/
// transportStatus/executionStatus/domainStatus/decisao/
// toolSelecionada/workflowSelecionado e as CONTAGENS de
// entidadesDetectadas/operacoesDetectadas) - antes computados mas
// descartados na fronteira do sink, tornando o trace persistido
// (`agent_audit`) incompleto mesmo quando o registro em memoria ja
// os tinha. Nenhum dado bruto de negocio ou PII adicionado - apenas
// os MESMOS rotulos/identificadores tecnicos ja documentados acima.
import { randomUUID } from 'node:crypto';

const CAMPOS_OBRIGATORIOS = Object.freeze(['agentId', 'correlationId', 'actorId', 'intent', 'route']);

const registro = new Map(); // correlationId -> entrada congelada

// Missao 030 (Operational State Foundation, RT-001). Sink OPT-IN,
// fire-and-forget, para espelhar cada entrada tambem em `agent_audit`
// (PocketBase, migration 234) - o Map acima continua a UNICA fonte de
// verdade sincrona dentro do processo (zero mudanca de comportamento para
// quem nao configurar nada). Nunca bloqueia `registrarAuditoria` (que
// permanece sincrona) e nunca deixa uma falha do sink propagar de volta -
// mesma disciplina ja usada para o alerta de handoff (Missao 029).
let sinkPersistente = null;

/** Injeta (ou remove, passando null) um sink persistente - ver docs/ai/AGENT-AUDIT-PERSISTENCE.md. */
export function definirSinkPersistente(sink) {
  sinkPersistente = sink;
}

function agoraISO() {
  return new Date().toISOString();
}

/**
 * Registra UMA entrada de auditoria para uma solicitacao ISA completa
 * (nao por sub-invocacao — sub-invocacoes de agente de dominio ja tem seu
 * proprio `correlationId`/trilha via `timeline_events`, quando aplicavel;
 * esta e a trilha do NIVEL ISA, que referencia os agentes envolvidos).
 *
 * Campos: agentId (sempre 'ISA' nesta fundacao — mantido como parametro,
 * nao constante, para o caso de uma auditoria futura de outro nivel
 * reusar este mesmo modulo), correlationId, actorId, intent, route
 * (decisao de roteamento resumida), agentsEnvolvidos (array de agentId),
 * toolsUsadas (array de nomes de tool), candidatasAmbiguas (Missao 020 —
 * array de `{agentId, dominio, candidatas}` para cada destino que a
 * selecao de tool nao conseguiu desambiguar), entidadesDetectadas/
 * operacoesDetectadas/decisao/candidatosDecisao/toolSelecionada/
 * workflowSelecionado/motivoSelecao (Missao 022, PD-50 — ver cabecalho),
 * nluEstado/nluMotivo (Missao 023 — ver cabecalho),
 * nluProvider/nluModelo/nluLatenciaMs (Missao 024 — ver cabecalho),
 * resultado (resumo da resposta consolidada), erro (se houver),
 * timestamp.
 */
export function registrarAuditoria(entrada) {
  for (const campo of CAMPOS_OBRIGATORIOS) {
    if (entrada[campo] === undefined || entrada[campo] === null) {
      throw new Error(`isaAudit.registrarAuditoria: campo obrigatorio ausente: '${campo}'`);
    }
  }
  const registroCongelado = Object.freeze({
    auditId: `isa:audit:${randomUUID()}`,
    agentId: entrada.agentId,
    correlationId: entrada.correlationId,
    actorId: entrada.actorId,
    intent: entrada.intent,
    route: entrada.route,
    agentsEnvolvidos: Object.freeze([...(entrada.agentsEnvolvidos || [])]),
    toolsUsadas: Object.freeze([...(entrada.toolsUsadas || [])]),
    candidatasAmbiguas: Object.freeze([...(entrada.candidatasAmbiguas || [])]),
    // Missao 034 (Entity Resolution Foundation) — opcional/aditivo (ver
    // isaCore.js/isaEntityResolution.js): uma entrada por TENTATIVA de
    // resolucao de referencia textual->ID nesta solicitacao (sucesso ou
    // falha). Nunca texto livre da mensagem original — so a referencia
    // ja normalizada, o tipo, o agentId e o estado/ID resultante (mesma
    // categoria de identificador tecnico ja auditada em
    // agentsEnvolvidos/toolsUsadas).
    resolucoesEntidade: Object.freeze([...(entrada.resolucoesEntidade || [])]),
    // Missao 022 (PD-50) — todos opcionais/aditivos.
    entidadesDetectadas: Object.freeze([...(entrada.entidadesDetectadas || [])]),
    operacoesDetectadas: Object.freeze([...(entrada.operacoesDetectadas || [])]),
    decisao: entrada.decisao ?? null,
    candidatosDecisao: Object.freeze([...(entrada.candidatosDecisao || [])]),
    toolSelecionada: entrada.toolSelecionada ?? null,
    workflowSelecionado: entrada.workflowSelecionado ?? null,
    motivoSelecao: entrada.motivoSelecao ?? null,
    // Missao 023 (ISA NLU Foundation) — ambos opcionais/aditivos.
    nluEstado: entrada.nluEstado ?? null,
    nluMotivo: entrada.nluMotivo ?? null,
    // Missao 024 — opcionais/aditivos.
    nluProvider: entrada.nluProvider ?? null,
    nluModelo: entrada.nluModelo ?? null,
    nluLatenciaMs: entrada.nluLatenciaMs ?? null,
    // Missao 031 (RT-003, Cost Observability) — opcionais/aditivos.
    nluTokensEntrada: entrada.nluTokensEntrada ?? null,
    nluTokensSaida: entrada.nluTokensSaida ?? null,
    // Missao 026 (PD-56/PD-57) — opcionais/aditivos (ver cabecalho).
    transportStatus: entrada.transportStatus ?? null,
    executionStatus: entrada.executionStatus ?? null,
    domainStatus: entrada.domainStatus ?? null,
    businessOutcome: entrada.businessOutcome ?? null,
    workflowId: entrada.workflowId ?? null,
    // Missao 035 (Workflow Preconditions + Business Absence Semantics) —
    // cinco campos OPCIONAIS novos, todos ADITIVOS (default null/[] —
    // nenhum chamador anterior a esta missao passa qualquer um deles,
    // entao para eles o valor continua exatamente como se o campo nao
    // existisse). Preenchidos por `isaCore.js` SOMENTE quando o ramo
    // WORKFLOW roda a ETAPA 5.8 (`isaWorkflowPreconditions.js`):
    // `workflowCandidate` (missionId escolhido pelo Decision Engine,
    // Missao 022 — ja auditado tambem em `workflowSelecionado`, repetido
    // aqui pelo nome que o enunciado desta missao pede explicitamente),
    // `preconditionStatus` (um dos valores de
    // `isaWorkflowPreconditions.js::ELEGIBILIDADE_WORKFLOW`),
    // `preconditionReason` (motivo textual/codigo, nunca PII),
    // `availableInputsWorkflow`/`missingInputsWorkflow` (NOMES de
    // argumento, ex.: 'leadId'/'propostaId' — nunca os valores/IDs em si,
    // que ja sao auditados via `resolucoesEntidade`/`toolsUsadas` quando
    // aplicavel).
    workflowCandidate: entrada.workflowCandidate ?? null,
    preconditionStatus: entrada.preconditionStatus ?? null,
    preconditionReason: entrada.preconditionReason ?? null,
    availableInputsWorkflow: Object.freeze([...(entrada.availableInputsWorkflow || [])]),
    missingInputsWorkflow: Object.freeze([...(entrada.missingInputsWorkflow || [])]),
    resultado: entrada.resultado ?? null,
    erro: entrada.erro ?? null,
    // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 6 — Observabilidade).
    // ACHADO REAL (leitura de codigo, `isaCore.js`): o NLU (Missao 053-H)
    // e o Anaphora Resolver (Missao 053-E/053-F) ja calculam
    // `semanticHypothesis`/`hipoteseContextual` e ja os usam corretamente
    // para decisoes de seguranca (nunca viram `resolvedId` sem
    // reautorizacao real — ver `isaNluValidator.js`/`isaEntityResolution.js`),
    // e ambos ja chegam ao OBJETO DE RETORNO de `processarSolicitacao`
    // (mesma chamada, memoria) — mas NENHUM dos dois campos era
    // persistido aqui, no registro DURAVEL/consultavel por
    // `correlationId` (`obterAuditoria`/`listarAuditorias`, usado por
    // `traceQueryE2E.test.js` e por qualquer ferramenta de trace real) —
    // uma consulta de trace por `correlationId` DEPOIS da resposta nunca
    // conseguia reconstruir qual hipotese semantica/contextual embasou
    // aquela decisao. Campos OPCIONAIS/ADITIVOS (default `null`, mesmo
    // padrao de todo campo novo desde a Missao 020) — nenhum chamador
    // anterior a esta correcao e afetado. Nunca um `resolvedId`: os
    // proprios objetos ja sao a forma SANITIZADA (`isaNluValidator.js`
    // remove qualquer `resolvedId` de `semanticHypothesis`;
    // `hipoteseContextual.selectedReference` sempre foi texto livre nao
    // autorizado, nunca um ID).
    semanticHypothesis: entrada.semanticHypothesis ?? null,
    hipoteseContextual: entrada.hipoteseContextual ?? null,
    // Missao ISA-055, Frente N (Observabilidade — persistencia
    // suficiente para reconstrucao). ACHADO REAL: ate esta correcao,
    // `resultado` (acima) resumia erros/pendencias/negados/ambiguidades/
    // naoEncontrados por CONTAGEM apenas — nenhum item individual (nem
    // `failureCode`/`operation`/`motivo`, os MESMOS campos que a Frente M
    // acabou de expor na resposta ao vivo do canal) chegava ao registro
    // DURAVEL, impedindo reconstruir POR QUE uma solicitacao falhou a
    // partir do trace persistido (so QUANTOS itens falharam). Campo
    // OPCIONAL/ADITIVO (default `[]` — mesmo padrao de todo campo novo
    // desde a Missao 020): nenhum chamador anterior a esta frente passa
    // este campo, entao para eles o valor continua `[]`, exatamente como
    // se o campo nao existisse. Nunca `dados` bruto nem `erro` tecnico
    // completo — apenas os MESMOS campos ja julgados seguros por
    // `isaResultModel.js::extrairCamposSeguros` (a mesma funcao que
    // `channelResponse.js` usa na fronteira do canal, ver comentario la).
    falhasDetalhe: Object.freeze([...(entrada.falhasDetalhe || [])]),
    timestamp: entrada.timestamp || agoraISO(),
  });
  registro.set(registroCongelado.correlationId, registroCongelado);
  if (sinkPersistente) {
    sinkPersistente.enviar({
      source: 'ISA',
      agentId: registroCongelado.agentId,
      actorId: registroCongelado.actorId,
      correlationId: registroCongelado.correlationId,
      workflowId: registroCongelado.workflowId,
      stepId: null,
      tool: null,
      channel: null,
      evento: null,
      status: registroCongelado.executionStatus || registroCongelado.decisao || null,
      businessOutcome: registroCongelado.businessOutcome,
      metadata: {
        agentsEnvolvidos: registroCongelado.agentsEnvolvidos,
        toolsUsadas: registroCongelado.toolsUsadas,
        intent: registroCongelado.intent,
        route: registroCongelado.route,
        nluEstado: registroCongelado.nluEstado,
        // Missao 031 (RT-003) — campos ja existentes no registro em
        // memoria, agora tambem encaminhados ao sink persistente (antes
        // descartados na fronteira, deixando o trace persistido
        // incompleto). Nenhum dado novo calculado aqui - apenas o que
        // `registroCongelado` ja carregava.
        nluMotivo: registroCongelado.nluMotivo,
        nluProvider: registroCongelado.nluProvider,
        nluModelo: registroCongelado.nluModelo,
        nluLatenciaMs: registroCongelado.nluLatenciaMs,
        nluTokensEntrada: registroCongelado.nluTokensEntrada,
        nluTokensSaida: registroCongelado.nluTokensSaida,
        transportStatus: registroCongelado.transportStatus,
        executionStatus: registroCongelado.executionStatus,
        domainStatus: registroCongelado.domainStatus,
        decisao: registroCongelado.decisao,
        toolSelecionada: registroCongelado.toolSelecionada,
        workflowSelecionado: registroCongelado.workflowSelecionado,
        candidatasAmbiguasCount: registroCongelado.candidatasAmbiguas.length,
        entidadesDetectadasCount: registroCongelado.entidadesDetectadas.length,
        operacoesDetectadasCount: registroCongelado.operacoesDetectadas.length,
        // Missao ISA-054 (Frente I — Observabilidade, achado da
        // Missao ISA-POS-053I-BASELINE-FINAL, tarefa #394): ate esta
        // missao, `resolucoesEntidade`/`semanticHypothesis`/
        // `hipoteseContextual` ja existiam no registro EM MEMORIA
        // (`registroCongelado`, ver acima) mas eram descartados nesta
        // fronteira, exatamente como o gap ja corrigido na Missao 031
        // (RT-003) para os demais campos deste objeto `metadata` --
        // um trace consultado DEPOIS da resposta, via
        // `traceQuery.obterTraceCompleto`, nunca conseguia reconstruir
        // qual entidade foi resolvida (e com qual estado de
        // autorizacao) nem qual hipotese semantica/contextual embasou
        // a decisao daquele correlationId. Puramente ADITIVO (mesmo
        // padrao de todo campo novo deste objeto): nenhum consumidor
        // anterior e afetado, os tres campos so passam a estar
        // presentes onde antes estavam ausentes. Nunca um dado novo
        // calculado aqui -- apenas o que `registroCongelado` ja
        // carregava (mesmas garantias de zero-fabricacao-de-ID/zero-PII
        // ja aplicadas na escrita desses campos, ver comentarios acima
        // nesta mesma funcao).
        resolucoesEntidade: registroCongelado.resolucoesEntidade,
        semanticHypothesis: registroCongelado.semanticHypothesis,
        hipoteseContextual: registroCongelado.hipoteseContextual,
        // Missao ISA-055 (Frente N — Observabilidade) — ver comentario
        // acima, no proprio campo `falhasDetalhe` do registro em
        // memoria. Mesma disciplina de todo campo deste objeto: apenas
        // encaminha o que `registroCongelado` ja carregava, nunca um
        // calculo novo nesta fronteira.
        falhasDetalhe: registroCongelado.falhasDetalhe,
      },
      occurredAt: registroCongelado.timestamp,
    }).catch(() => {});
  }
  return registroCongelado;
}

export function obterAuditoria(correlationId) {
  return registro.get(correlationId) || null;
}

export function listarAuditorias() {
  return Array.from(registro.values());
}

/** Uso exclusivo de teste — limpa todo o registro em memoria. */
export function _resetParaTeste() {
  registro.clear();
  sinkPersistente = null;
}
