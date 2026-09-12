// isaConversationContext.js — Missao 025 (ISA Conversational Runtime +
// Session Real), enunciado secao 2 (MULTI-TURN CONTEXT) + secao 3
// (CONTEXT RETRIEVAL).
//
// "Nao inferir identidade sem evidencia. Nao carregar contexto de outro
// usuario. Nao misturar sessoes." — este modulo implementa o MINIMO
// necessario para resolver uma referencia como "e o contrato dela?": uma
// memoria de sessao LIMITADA a REFERENCIAS OPACAS `{tipo, id}` de
// entidades que uma TOOL DE DOMINIO JA AUTORIZADA (`buscarEAutorizar` em
// cada `*Agent.js`) devolveu em um turno ANTERIOR da MESMA sessao — nunca
// texto livre, nunca um nome, nunca um dado extraido da mensagem do
// usuario.
//
// "Nao criar memoria semantica/RAG" (enunciado secao 3): NENHUMA busca
// por similaridade/embeddings existe aqui — a extracao usa uma tabela
// ESTATICA e EXPLICITA de (agentId, tool) -> caminho(s) de campo, nunca
// um scan generico do objeto de resultado (que poderia acidentalmente
// capturar um campo sensivel novo adicionado por uma tool futura sem
// revisao).
//
// SEGURANCA (enunciado secao 8):
//   - "context poisoning": uma referencia SO entra no array se veio de um
//     `resultadosInvocacao[i].dados` com `ok: true` — nunca da mensagem
//     de texto do usuario, nunca de um campo arbitrario que o CHAMADOR
//     da API tenha tentado injetar em `argsPorAgente`/`context` do corpo
//     da requisicao.
//   - "indirect context injection": a extracao SO le os campos
//     explicitamente listados em `CAMINHOS_EXTRACAO` — um campo extra
//     inesperado dentro de `dados` (mesmo que malicioso) e ignorado.
//   - "secret leakage": a referencia armazenada e SEMPRE `{tipo, id,
//     agentId, turno, resolvidoEm}` — nunca nome, documento, telefone,
//     texto de proposta, ou qualquer outro campo do resultado da tool.
//
// REAUTORIZACAO SEMPRE (garantia estrutural, nao so uma politica): quando
// uma referencia armazenada e reusada num turno futuro para preencher
// `argsPorAgente`, a chamada resultante passa pelo MESMO
// `executarAcaoDeAgente` -> Policy Layer -> `buscarEAutorizar` de sempre —
// reusar um id armazenado NUNCA pula a autorizacao, exatamente como se o
// usuario tivesse informado aquele id explicitamente neste turno.
import { ENTIDADES } from './isaEntity.js';

export const MAX_REFERENCIAS = 5;

/**
 * Tabela ESTATICA (agentId, tool) -> lista de extratores. Cada extrator
 * devolve `{tipo, id}` ou `null` (campo ausente/vazio — nunca lanca).
 * Adicionar uma tool nova a este arquivo e uma decisao EXPLICITA, nunca
 * automatica — nenhuma tool nao listada aqui contribui para o contexto
 * conversacional, por desenho (enunciado: "nao inventar capacidades").
 */
const CAMINHOS_EXTRACAO = Object.freeze({
  'ICRM.consultarLead': [(d) => (d.lead?.id ? { tipo: ENTIDADES.LEAD, id: d.lead.id } : null)],
  'ICRM.consultarStatusLead': [(d) => (d.leadId ? { tipo: ENTIDADES.LEAD, id: d.leadId } : null)],
  // Missao 034 (Entity Resolution Foundation) — `localizarLead` (usada
  // pela nova etapa de resolucao de entidade, `isaEntityResolution.js`)
  // devolve `{leads: [...]}` (sempre 1 elemento quando `estado: 'OK'`,
  // nunca mais — `estado: 'AMBIGUO'` cobre o caso >1, que NUNCA vira
  // referencia armazenada por nao ter `dados.ok === true` com um unico
  // resultado determinavel). Adicionar esta linha e o que permite um
  // segundo turno ("e qual a proposta dele?") reusar um LEAD que o
  // PRIMEIRO turno resolveu por CODIGO em vez de por leadId explicito —
  // sem isto, a resolucao de entidade funcionava apenas dentro do MESMO
  // turno (o argumento injetado nunca sobrevivia para o turno seguinte).
  'ICRM.localizarLead': [(d) => (d.leads && d.leads.length === 1 && d.leads[0].id ? { tipo: ENTIDADES.LEAD, id: d.leads[0].id } : null)],
  'ICRM.consultarEstudoComercial': [(d) => (d.estudoComercial?.id ? { tipo: ENTIDADES.ESTUDO_COMERCIAL, id: d.estudoComercial.id } : null)],
  // consultarProposta devolve DUAS referencias quando a proposta ja tem
  // contrato vinculado (`propostas.contrato_id`, ver icrmAgent.js) — isto
  // e o que permite "a proposta da Maria" -> "e o contrato dela?"
  // funcionar SEM nenhuma nova capacidade de busca por nome (ICRM nunca
  // localiza por nome — icrmAgent.js::localizarLead, enunciado secao 4
  // daquela missao).
  'ICRM.consultarProposta': [
    (d) => (d.proposta?.id ? { tipo: ENTIDADES.PROPOSTA, id: d.proposta.id } : null),
    (d) => (d.proposta?.contratoId ? { tipo: ENTIDADES.CONTRATO, id: d.proposta.contratoId } : null),
  ],
  'ICON.consultarContrato': [(d) => (d.contrato?.id ? { tipo: ENTIDADES.CONTRATO, id: d.contrato.id } : null)],
  // Missao 034 — mesmo racional de 'ICRM.localizarLead' acima, para
  // `localizarContratos` (`{contratos: [...]}`, 1 elemento quando
  // `estado: 'OK'`).
  'ICON.localizarContratos': [(d) => (d.contratos && d.contratos.length === 1 && d.contratos[0].id ? { tipo: ENTIDADES.CONTRATO, id: d.contratos[0].id } : null)],
  'ICON.consultarEstado': [(d) => (d.contratoId ? { tipo: ENTIDADES.CONTRATO, id: d.contratoId } : null)],
  'ICON.consultarVigencia': [(d) => (d.contratoId ? { tipo: ENTIDADES.CONTRATO, id: d.contratoId } : null)],
  'IPAD.consultarPaciente': [(d) => (d.paciente?.id ? { tipo: ENTIDADES.PACIENTE, id: d.paciente.id } : null)],
  'IPAD.consultarStatusPaciente': [(d) => (d.pacienteId ? { tipo: ENTIDADES.PACIENTE, id: d.pacienteId } : null)],
});

/**
 * Tabela ESTATICA de qual argumento uma tool de destino espera para um
 * `tipo` de referencia — usada para PREENCHER `argsPorAgente`/
 * `entradaWorkflow` no proximo turno. Nunca adivinhada: um agentId+tipo
 * fora desta tabela simplesmente nao recebe auto-preenchimento (o turno
 * segue para NEEDS_CLARIFICATION/pendencia normal do pipeline, nunca um
 * "chute").
 */
// Exportada desde a Missao 034 (Entity Resolution Foundation) —
// `isaEntityResolution.js` reusa esta MESMA tabela para saber sob qual
// nome de argumento injetar um ID recem-resolvido, em vez de duplicar o
// mapeamento tipo->argumento (enunciado, secao 8 — "nao duplicar").
// Exportar uma constante antes privada e puramente aditivo — nenhum
// comportamento existente muda.
export const NOME_ARGUMENTO_POR_TIPO = Object.freeze({
  ICRM: { [ENTIDADES.LEAD]: 'leadId', [ENTIDADES.PROPOSTA]: 'propostaId', [ENTIDADES.ESTUDO_COMERCIAL]: 'estudoComercialId' },
  ICON: { [ENTIDADES.CONTRATO]: 'contratoId' },
  IPAD: { [ENTIDADES.PACIENTE]: 'pacienteId' },
  // Missao POS-053-I (Hardening de Seguranca de Identidade, FRENTE 2 —
  // ROUTING CONTEXTUAL): IESC nunca tinha entrada nesta tabela — a tool
  // `identificarLacunasEscala` sempre aceitou `pacienteId`
  // (`iescAgent.js`/`patientFlowTools.js`) mas nenhum mecanismo de
  // preenchimento por contexto (Mecanismo 1, `resolverArgsComContexto`
  // acima, ou o enriquecimento de roteamento de `isaCore.js`, ETAPA 5.1)
  // sabia que IESC precisa desse argumento. Aditivo: so passa a existir
  // comportamento novo para `agentId === 'IESC'`, nenhuma tool/agente
  // existente muda.
  IESC: { [ENTIDADES.PACIENTE]: 'pacienteId' },
});

// Para o caminho de WORKFLOW (isaWorkflowExamples.js), `entradaWorkflow`
// usa os MESMOS nomes de campo que os agentes de dominio ja esperam
// (`pacienteId`/`propostaId`) — a mesma tabela acima serve para ambos os
// caminhos (DIRECT_TOOL e WORKFLOW), nunca uma segunda tabela paralela.

function agoraISO() {
  return new Date().toISOString();
}

/**
 * Extrai referencias NOVAS de um array `resultadosInvocacao`
 * (`isaOrchestration.js::invocarAgentes`, forma `{agentId, tool, ok,
 * dados}`) de um turno. So considera itens com `ok: true` E
 * `dados.ok === true` (sucesso de TRANSPORTE e de NEGOCIO) — uma
 * falha/acesso negado NUNCA vira uma referencia armazenada.
 */
export function extrairReferencias(resultadosInvocacao = [], turno) {
  const referencias = [];
  for (const resultado of resultadosInvocacao) {
    if (!resultado.ok || !resultado.dados || resultado.dados.ok !== true) continue;
    const chave = `${resultado.agentId}.${resultado.tool}`;
    const extratores = CAMINHOS_EXTRACAO[chave];
    if (!extratores) continue;
    for (const extrator of extratores) {
      const achado = extrator(resultado.dados);
      if (achado) {
        referencias.push(Object.freeze({ ...achado, agentId: resultado.agentId, turno, resolvidoEm: agoraISO() }));
      }
    }
  }
  return referencias;
}

/**
 * Mescla referencias novas com as existentes — dedup por `tipo` (a
 * referencia MAIS RECENTE de um dado tipo substitui a anterior; nunca
 * duas referencias do mesmo tipo simultaneamente, o que eliminaria
 * ambiguidade de "qual proposta" ao reusar), limitado a
 * `MAX_REFERENCIAS` (as mais antigas, por `turno`, sao descartadas
 * primeiro).
 */
export function mesclarReferencias(existentes = [], novas = []) {
  const porTipo = new Map();
  for (const ref of [...existentes, ...novas]) {
    const atual = porTipo.get(ref.tipo);
    if (!atual || ref.turno >= atual.turno) porTipo.set(ref.tipo, ref);
  }
  const ordenado = Array.from(porTipo.values()).sort((a, b) => b.turno - a.turno);
  return ordenado.slice(0, MAX_REFERENCIAS);
}

/**
 * Constroi `argsPorAgente` (caminho DIRECT_TOOL) e `entradaWorkflow`
 * (caminho WORKFLOW) MESCLADOS com o contexto de sessao, para os
 * destinos roteados nesta solicitacao. NUNCA sobrescreve um valor ja
 * explicito fornecido pelo chamador (`argsPorAgenteExplicito`/
 * `entradaWorkflowExplicita`) — so preenche a AUSENCIA, e so quando
 * `entidadesDetectadas` desta solicitacao inclui o `tipo` da referencia
 * (nunca preenche um argumento que a propria classificacao da mensagem
 * nao pediu).
 */
export function resolverArgsComContexto({
  destinosAgentIds = [], entidadesDetectadas = [], referencias = [],
  argsPorAgenteExplicito = {}, entradaWorkflowExplicita = {},
}) {
  const argsPorAgente = { ...argsPorAgenteExplicito };
  const entradaWorkflow = { ...entradaWorkflowExplicita };
  const referenciasUsadas = [];

  for (const agentId of destinosAgentIds) {
    const mapaArgs = NOME_ARGUMENTO_POR_TIPO[agentId];
    if (!mapaArgs) continue;
    for (const referencia of referencias) {
      if (!entidadesDetectadas.includes(referencia.tipo)) continue;
      const nomeArg = mapaArgs[referencia.tipo];
      if (!nomeArg) continue;

      const jaTemArgExplicito = Array.isArray(argsPorAgenteExplicito[agentId])
        && argsPorAgenteExplicito[agentId][0]
        && argsPorAgenteExplicito[agentId][0][nomeArg] !== undefined;
      if (!jaTemArgExplicito && !argsPorAgente[agentId]) {
        argsPorAgente[agentId] = [{ [nomeArg]: referencia.id }];
        referenciasUsadas.push({ agentId, ...referencia });
      }
      if (entradaWorkflowExplicita[nomeArg] === undefined && entradaWorkflow[nomeArg] === undefined) {
        entradaWorkflow[nomeArg] = referencia.id;
        if (!referenciasUsadas.some((r) => r.tipo === referencia.tipo && r.id === referencia.id)) {
          referenciasUsadas.push({ agentId, ...referencia });
        }
      }
    }
  }

  return { argsPorAgente, entradaWorkflow, referenciasUsadas };
}

// ============================================================================
// Missao 053-D (Extensao da Memoria de Sessao) — SECAO ADITIVA.
//
// Tudo acima desta linha e EXATAMENTE o que existia antes da Missao
// 053-D — nenhuma linha foi removida, renomeada ou tem seu comportamento
// alterado. O que segue e uma extensao NOVA e OPCIONAL: um HISTORICO
// estruturado por turno (`intent`/`operation`/`domains`/`entities`/
// `temporal`/`references` de CADA turno), distinto e mais rico que o
// array `context` acima (que so guarda referencias OPACAS `{tipo,id,
// agentId,turno,resolvidoEm}`, deduplicadas por tipo, sem nenhum dado
// semantico do turno). NAO substitui, NAO duplica, NAO altera `context`/
// `MAX_REFERENCIAS`/`extrairReferencias`/`mesclarReferencias`/
// `resolverArgsComContexto` — todos continuam exatamente como estao,
// unica fonte de verdade para preenchimento de `argsPorAgente`/
// `entradaWorkflow` (isso NUNCA muda nesta subetapa).
//
// PRINCIPIO FUNDAMENTAL (aprovacao 053-D, secao 2): esta memoria e
// HISTORICO, nunca autoridade de autorizacao, nunca resolvedor de
// entidade, nunca substituto do Structured Understanding/Entity
// Resolution/Context Builder, nunca mecanismo de inferencia. Nenhuma
// funcao abaixo altera `intent`/`operation`/`domains`/
// `candidateReference`/`resolvedId`/data atual — todas so LEEM o que o
// pipeline ja calculou (Structured Understanding, Missao 053-A/B) e as
// referencias que `isaConversationContext.js` ja mantem (acima).
//
// PERSISTENCIA (importante, decisao desta subetapa): este historico e
// uma ESTRUTURA PURA em memoria (`{turns: [...]}`), sem nenhum campo
// correspondente hoje em `agent_isa_sessoes` (ver `isaSessionStore.js`
// — schema fixo: channel/external_conversation_id/actor_*/status/
// turn_count/started_at/last_activity_at/context/ended_reason; NENHUMA
// coluna nova foi criada nesta subetapa, por desenho — "nao criar banco
// novo"). Por isso, NENHUMA funcao aqui toca `pb`/banco — exatamente
// como o restante deste arquivo. Decidir COMO/SE persistir este
// historico (nova coluna? reaproveitar `context`? migration?) fica para
// uma subetapa futura, explicitamente aprovada — esta subetapa so
// prepara a ESTRUTURA e prova, com testes, que ela e segura/limitada/
// deterministica. Nao integrado a `isaCore.js` (nao instanciado por
// nenhum caminho de producao ainda).
//
// Nenhum import de `isaStructuredUnderstanding.js` e necessario aqui —
// as funcoes abaixo recebem o objeto Structured Understanding ja pronto
// como PARAMETRO (duck-typing sobre `intent`/`operation`/`domains`/
// `entities`/`time`), nunca o constroem nem importam o modulo que o
// constroi (evita acoplamento desnecessario e risco de dependencia
// circular, ja que uma subetapa futura poderia querer o caminho
// inverso).

// Catalogo de dominios REALMENTE implementados — MESMO catalogo (mesmos
// 5 valores) de `isaContextBuilder.js::DOMINIOS_IMPLEMENTADOS`, mantido
// como uma constante INDEPENDENTE aqui (nao importada de la) para evitar
// uma dependencia memoria->builder (o Context Builder e a camada mais
// alta que um dia vai CONSUMIR esta memoria — uma importacao no sentido
// contrario criaria risco de dependencia circular futura). Se um novo
// dominio real for implementado (novo `*Foundation.js`), as DUAS
// constantes (aqui e em `isaContextBuilder.js`) precisam ser atualizadas
// juntas — registrado como debito tecnico pequeno e documentado, nunca
// silencioso (ver relatorio da subetapa 053-D, secao "riscos").
const DOMINIOS_IMPLEMENTADOS_MEMORIA = Object.freeze(['PATIENTS', 'CONTRACTS', 'CRM', 'SCALE', 'OPERATIONS']);

// --- LIMITES (todos derivados, nenhum arbitrario — aprovacao 053-D, secao 6) ---

/**
 * Maximo de turnos retidos no historico. Nao ha um limite equivalente
 * ja existente no projeto para "quantos turnos" (MAX_REFERENCIAS acima
 * limita REFERENCIAS deduplicadas por tipo, um conceito diferente).
 * Escolhido como 2x `MAX_REFERENCIAS` (10): margem suficiente para reter
 * um pequeno historico conversacional real sem crescimento
 * descontrolado, mantendo proporcionalidade com o unico limite de
 * memoria de sessao ja calibrado e em producao nesta base de codigo.
 */
export const MAX_TURNOS_MEMORIA = 10;

/** Maximo de entidades por turno — EXATAMENTE o tamanho do catalogo real `ENTIDADES` (isaEntity.js, 8 tipos) — nunca mais que isso pode genuinamente existir num unico turno. */
export const MAX_ENTIDADES_POR_TURNO = 8;

/** Maximo de referencias por turno — REAPROVEITA `MAX_REFERENCIAS` (acima, mesmo arquivo): mesmo conceito exato (quantas referencias de sessao existem), nao dois problemas diferentes. */
export const MAX_REFERENCIAS_POR_TURNO = MAX_REFERENCIAS;

/**
 * Maximo de entradas de `provenance` por turno — mesma metodologia de
 * 053-B/C (somar o pior caso do proprio schema, nunca um numero
 * arbitrario): intent(1) + operation(1) + domains(1) + temporal(1) +
 * entities (ate 8) + references (ate 5) = 17. Teto com margem: 20.
 */
export const MAX_PROVENANCE_POR_TURNO = 20;

/**
 * Maximo de bytes do historico completo (todos os turnos), aproximado
 * por `JSON.stringify(...).length`. Derivacao MEDIDA (nao estimada):
 * um turno no PIOR CASO real (8 entidades = MAX_ENTIDADES_POR_TURNO, 5
 * referencias = MAX_REFERENCIAS_POR_TURNO, todos os 5 dominios reais,
 * `time`/`operation` preenchidos, 17 entradas de provenance) serializa
 * hoje em ~4701 bytes (medido via `criarRegistroTurno` real nesta
 * subetapa). Teto adotado: 24576 bytes (24KB) ~= 5.2x esse pior caso
 * medido — deliberadamente MENOR que `MAX_TURNOS_MEMORIA` (10) x 4701B
 * (~47KB), para que o teto de TAMANHO seja uma segunda linha de defesa
 * REAL e testavel (protege contra uma sequencia de turnos
 * consistentemente grandes), distinta e mais restritiva que o teto de
 * QUANTIDADE (que protege contra uma conversa longa de turnos
 * pequenos) — nunca um numero arbitrario.
 */
export const MAX_BYTES_MEMORIA = 24576;

// Comprimento maximo de um valor de referencia/entidade individual —
// mesma defesa em profundidade ja usada em `isaContextBuilder.js`
// (IDs reais tem no maximo ~20 caracteres; 64 e margem generosa).
const MAX_TAMANHO_CAMPO = 64;

function normalizarTamanho(valor) {
  return typeof valor !== 'string' || valor.length <= MAX_TAMANHO_CAMPO;
}

/** Memoria vazia — ponto de partida canonico (tambem o retorno de `limparMemoriaDaSessao`). */
export function criarMemoriaVazia() {
  return Object.freeze({ turns: Object.freeze([]) });
}

/**
 * Constroi o REGISTRO ESTRUTURADO de um turno (aprovacao 053-D, secao
 * 4) a partir do Structured Understanding ja calculado (Missao 053-A/B)
 * e das referencias operacionais ja existentes desta sessao (mesmo
 * formato de `extrairReferencias`/`mesclarReferencias` acima — NUNCA um
 * formato novo). NUNCA lanca; nunca consulta banco; nunca decide
 * autorizacao; nunca alucina um campo que o Structured Understanding
 * nao forneceu.
 *
 * @param {object} params
 * @param {number} params.turn - numero do turno (ex.: `sessao.turnCount + 1`).
 * @param {object|null} [params.structuredUnderstanding] - objeto do
 *   contrato 053-A/B (`construirStructuredUnderstanding`). Campos lidos:
 *   `intent`, `operation`, `domains`, `entities`, `time`. NUNCA
 *   escrito de volta.
 * @param {Array} [params.references] - referencias operacionais desta
 *   sessao no formato JA existente (`{tipo,id,agentId,turno,resolvidoEm}`)
 *   — tipicamente o mesmo array que `mesclarReferencias` produziu.
 * @param {Date} [params.agora] - instante fixo para `timestamp`/`ts` de
 *   provenance (default `new Date()`).
 * @returns {object} registro de turno, sempre `Object.freeze`d.
 */
export function criarRegistroTurno(params) {
  const p = params || {};
  const agora = p.agora instanceof Date ? p.agora : new Date();
  const nowIso = agora.toISOString();
  const su = p.structuredUnderstanding || null;

  const provenance = [];
  let provenanceTruncated = false;
  function registrarProvenance(entry) {
    if (provenance.length >= MAX_PROVENANCE_POR_TURNO) { provenanceTruncated = true; return; }
    provenance.push(Object.freeze({
      field: entry.field, value: entry.value ?? null, source: entry.source ?? null,
      expression: entry.expression ?? null, reference: entry.reference ?? null, ts: nowIso,
    }));
  }

  // intent — passagem estrutural do que o Structured Understanding ja
  // calculou, NUNCA recalculado/reinterpretado aqui.
  const intent = su && su.intent
    ? Object.freeze({ value: su.intent.value, source: su.intent.source, confidence: su.intent.confidence })
    : Object.freeze({ value: 'DESCONHECIDA', source: null, confidence: null });
  registrarProvenance({ field: 'intent', value: intent.value, source: intent.source });

  // operation — mesmo formato `{value, source}` do Structured
  // Understanding (053-A/B); nunca inventa `VERIFY` nem qualquer valor
  // fora do catalogo real (o SU ja garante isso — este modulo so copia).
  const operation = su && su.operation
    ? Object.freeze({ value: su.operation.value, source: su.operation.source })
    : Object.freeze({ value: null, source: null });
  if (operation.value !== null) registrarProvenance({ field: 'operation', value: operation.value, source: operation.source });

  // domains — revalidados contra o catalogo REALMENTE implementado
  // (mesma logica/mesmo catalogo conceitual de `isaContextBuilder.js`,
  // ver constante local acima) — nunca aceita FINANCIAL/DOCUMENTS so
  // porque o Structured Understanding os trouxe (achado 053-C).
  const domainsBrutos = su && Array.isArray(su.domains) ? su.domains : [];
  const domains = domainsBrutos.filter((d) => DOMINIOS_IMPLEMENTADOS_MEMORIA.includes(d));
  registrarProvenance({ field: 'domains', value: domains.join(','), source: 'STRUCTURED_UNDERSTANDING' });

  // entities — preserva SOMENTE a informacao estrutural necessaria,
  // nunca um dump. `resolvedId` so pode vir do proprio SU (que so o
  // preenche via Entity Resolution real, nunca aqui, nunca do NLU —
  // Missao 053-A/B) — este modulo NUNCA promove `candidateReference` a
  // `resolvedId` sob nenhuma circunstancia.
  const entidadesBrutas = su && Array.isArray(su.entities) ? su.entities : [];
  const entities = entidadesBrutas.slice(0, MAX_ENTIDADES_POR_TURNO).map((e) => {
    registrarProvenance({ field: `entities[${e.type}]`, value: e.type, source: e.source });
    return Object.freeze({
      type: e.type,
      candidateReference: e.candidateReference ?? null,
      resolvedId: e.resolvedId ?? null, // sempre null hoje, por construcao do 053-B — nunca fabricado aqui.
      source: e.source ?? null,
      confidence: e.confidence ?? null,
      resolution: e.resolution ?? 'PENDING',
    });
  });

  // temporal — passagem DIRETA do campo `time` do Structured
  // Understanding (053-B), sem nenhuma nova interpretacao/parser.
  const temporal = su && su.time ? Object.freeze({ ...su.time }) : null;
  if (temporal) registrarProvenance({ field: 'temporal', value: temporal.resolvedDate, source: temporal.source });

  // references — o formato OPERACIONAL JA EXISTENTE nesta sessao
  // (identico a `extrairReferencias`/`mesclarReferencias` acima — NUNCA
  // renomeado/reformatado), nunca um dump de entidade. Validacao de
  // tamanho igual a `isaContextBuilder.js` (defesa em profundidade).
  const referenciasBrutas = Array.isArray(p.references) ? p.references : [];
  const references = referenciasBrutas
    .filter((r) => r && normalizarTamanho(r.tipo) && normalizarTamanho(r.id))
    .slice(0, MAX_REFERENCIAS_POR_TURNO)
    .map((r) => {
      registrarProvenance({ field: `references[${r.tipo}]`, value: r.id, source: 'SESSION_CONTEXT', reference: r.id });
      return Object.freeze({ tipo: r.tipo, id: r.id, agentId: r.agentId ?? null, turno: r.turno ?? null, resolvidoEm: r.resolvidoEm ?? null });
    });

  // NUNCA armazenados aqui (aprovacao 053-D, secao 5): token/senha/
  // apiKey/telefone bruto/email bruto/senderBruto/payload completo/
  // dados clinicos/financeiros — este modulo simplesmente NUNCA recebe
  // nenhum desses campos como parametro (assinatura da funcao acima so
  // aceita `turn`/`structuredUnderstanding`/`references`/`agora`), entao
  // nao ha caminho de codigo por onde eles poderiam entrar.
  return Object.freeze({
    turn: typeof p.turn === 'number' ? p.turn : null,
    timestamp: nowIso,
    intent,
    operation,
    domains: Object.freeze(domains),
    entities: Object.freeze(entities),
    temporal,
    references: Object.freeze(references),
    provenance: Object.freeze(provenance),
    provenanceTruncated,
  });
}

/**
 * Adiciona um registro de turno (ja construido por `criarRegistroTurno`)
 * a uma memoria existente, aplicando os limites de nivel-memoria
 * (`MAX_TURNOS_MEMORIA`/`MAX_BYTES_MEMORIA`) — remove os turnos MAIS
 * ANTIGOS primeiro quando algum teto e excedido, nunca lanca, sinaliza
 * truncamento. Pura (nunca toca `pb`/sessao real) — API deliberadamente
 * distinta de `isaSession.js::registrarTurno` (que E' assincrona e
 * persiste `context`, um conceito diferente) para nunca ser confundida
 * com ela.
 */
export function registrarTurnoNaMemoria(memoriaAtual, novoTurno) {
  const base = memoriaAtual && Array.isArray(memoriaAtual.turns) ? memoriaAtual.turns : [];
  let turns = [...base, novoTurno];
  let memoryTruncated = false;

  if (turns.length > MAX_TURNOS_MEMORIA) {
    turns = turns.slice(turns.length - MAX_TURNOS_MEMORIA);
    memoryTruncated = true;
  }

  let tamanho = JSON.stringify(turns).length;
  while (tamanho > MAX_BYTES_MEMORIA && turns.length > 0) {
    turns = turns.slice(1); // remove o mais antigo
    memoryTruncated = true;
    tamanho = JSON.stringify(turns).length;
  }

  return Object.freeze({ turns: Object.freeze(turns), memoryTruncated, sizeBytes: tamanho });
}

/**
 * Acessor SEGURO do historico estruturado a partir de um objeto de
 * sessao (ou de uma memoria ja no formato `{turns:[...]}`). Retorna
 * SEMPRE um array (nunca `undefined`/lanca) — inclusive para sessoes
 * anteriores a 053-D, que nunca tiveram este campo (retrocompatibilidade
 * total: `sessao.turnHistory` ausente => `[]`, nunca um erro).
 */
export function obterMemoriaDaSessao(sessaoOuMemoria) {
  const alvo = sessaoOuMemoria || {};
  if (Array.isArray(alvo.turns)) return alvo.turns;
  if (Array.isArray(alvo.turnHistory)) return alvo.turnHistory;
  return [];
}

/** Ultimos `n` turnos (mais recentes), preservando a ordem cronologica original — nunca reordena. Default: `MAX_TURNOS_MEMORIA`. */
export function obterUltimosTurnosDaMemoria(memoriaOuSessao, n = MAX_TURNOS_MEMORIA) {
  const turns = obterMemoriaDaSessao(memoriaOuSessao);
  if (n <= 0) return [];
  return turns.slice(Math.max(0, turns.length - n));
}

/** Memoria vazia — mesmo efeito de `criarMemoriaVazia()`, nome alinhado ao pedido da aprovacao 053-D ("limparMemoriaSessao"). Nunca toca `pb`/sessao real (o reset de SESSAO real continua sendo `isaSession.js::resetarSessao`, que tambem ja zera `context`). */
export function limparMemoriaDaSessao() {
  return criarMemoriaVazia();
}
