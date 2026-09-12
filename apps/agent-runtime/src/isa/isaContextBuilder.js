// isaContextBuilder.js — Missao 053-C (Context Builder).
//
// COMPOSICAO, nunca DECISAO. Este modulo:
//   - NUNCA consulta o banco de dados (`pb.collection(...)` ou
//     equivalente nao existe em nenhum caminho deste arquivo);
//   - NUNCA autoriza, nunca decide RBAC/Policy, nunca concede permissao;
//   - NUNCA resolve entidade (Entity Resolution continua exclusiva de
//     `isaEntityResolution.js`, nunca reimplementada aqui);
//   - NUNCA executa tool/agente/workflow;
//   - NUNCA altera `intent`/`domains`/`operation`/`resolvedId` do
//     Structured Understanding que recebe — so LE, nunca escreve de
//     volta nele;
//   - NUNCA cria uma segunda memoria de sessao paralela — `references`
//     vem EXCLUSIVAMENTE do parametro `sessao` (o mesmo
//     `isaConversationContext.js`/`isaSession.js` ja em producao),
//     nunca de `structuredUnderstanding` (cujo `entities[].resolvedId` e
//     sempre `null` de qualquer forma, Missao 053-B) — nenhum caminho de
//     codigo aqui sequer LE `structuredUnderstanding.entities[].resolvedId`.
//
// Fonte de verdade dos enums/decisoes abaixo: aprovacao da subetapa
// 053-C (ver relatorio da subetapa para o texto completo).
import { ENTIDADES } from './isaEntity.js';
import { resolverDataStrDaMensagem, TIMEZONE_OPERACIONAL } from './isaRelativeDateResolver.js';

export const CONTEXT_VERSION = '1';

// Catalogo de dominios REALMENTE implementados hoje — deliberadamente
// INDEPENDENTE de `isaRouting.js::MAPA_DOMINIO_AGENTE`. Achado desta
// subetapa: `MAPA_DOMINIO_AGENTE` (isaRouting.js:30-38) inclui
// `DOCUMENTS: 'IDOC'` e `FINANCE: 'IFIN'` como entradas REAIS do mapa
// (nao apenas comentario) — uma mensagem contendo a palavra-chave
// "financeiro"/"documento" HOJE faz `rotear()` retornar esses dominios
// em `destinos` (com `registrado: false`, pois nenhum `registrarIDOC`/
// `registrarIFIN` existe em lugar nenhum do codigo — confirmado por
// busca nesta subetapa). Ou seja, `structuredUnderstanding.domains`
// poderia teoricamente conter "FINANCE"/"DOCUMENTS" hoje sem que isso
// signifique dominio autorizado/implementado. Por isso este modulo NUNCA
// confia cegamente em `domainsPermitidos`/`structuredUnderstanding.domains`
// — valida contra este catalogo, definido pelos 5 arquivos
// `*Foundation.js` que realmente existem hoje (ipadFoundation.js,
// iconFoundation.js, icrmFoundation.js, iescFoundation.js,
// iopsFoundation.js — confirmado por listagem de diretorio nesta
// subetapa). `FINANCIAL`/`DOCUMENTS` NUNCA entram aqui, exatamente como
// ja classificado no relatorio master da Missao 053 (contexto categoria
// E — proibido) e reafirmado na aprovacao desta subetapa.
export const DOMINIOS_IMPLEMENTADOS = Object.freeze(['PATIENTS', 'CONTRACTS', 'CRM', 'SCALE', 'OPERATIONS']);

// Mapa tipo de entidade -> dominio, derivado de duas fontes reais ja
// existentes (nunca inventado): `NOME_ARGUMENTO_POR_TIPO`
// (isaConversationContext.js — ICRM: LEAD/PROPOSTA/ESTUDO_COMERCIAL;
// ICON: CONTRATO; IPAD: PACIENTE) mais o catalogo completo de
// `ENTIDADES` (isaEntity.js), que tambem inclui HISTORICO_COMERCIAL
// (dominio CRM, mesmo agente ICRM) e ESCALA/COBERTURA (dominios
// SCALE/OPERATIONS, adicionados na Missao 022/PD-50 junto com os agentes
// IESC/IOPS). 1:1 com os 5 dominios de `DOMINIOS_IMPLEMENTADOS` acima —
// nenhum tipo mapeia para FINANCIAL/DOCUMENTS.
const DOMINIO_POR_TIPO_ENTIDADE = Object.freeze({
  [ENTIDADES.LEAD]: 'CRM',
  [ENTIDADES.PROPOSTA]: 'CRM',
  [ENTIDADES.ESTUDO_COMERCIAL]: 'CRM',
  [ENTIDADES.HISTORICO_COMERCIAL]: 'CRM',
  [ENTIDADES.CONTRATO]: 'CONTRACTS',
  [ENTIDADES.PACIENTE]: 'PATIENTS',
  [ENTIDADES.ESCALA]: 'SCALE',
  [ENTIDADES.COBERTURA]: 'OPERATIONS',
});

// Limite de referencias no contexto — REAPROVEITA deliberadamente
// `isaConversationContext.js::MAX_REFERENCIAS` (=5). Diferente do caso
// de 053-B (onde reaproveitar aquele numero para o teto de `provenance`
// teria sido ERRADO, por serem conceitos diferentes): aqui e o MESMO
// conceito exato — quantas referencias de sessao existem no turno — a
// sessao (`isaConversationContext.js::mesclarReferencias`) JA aplica
// esse teto antes de qualquer dado chegar aqui; este modulo so
// reforca defensivamente o mesmo limite no seu proprio output, nunca
// confiando cegamente no chamador.
export const MAX_REFERENCIAS_CONTEXTO = 5;

// Comprimento maximo de um `type`/`resolvedId` de referencia — defesa em
// profundidade (nunca deveria disparar): IDs reais do PocketBase tem 15
// caracteres fixos; codigos de negocio como "PAC-00001" tem bem menos de
// 20. 64 e uma margem generosa que rejeita qualquer valor anomalamente
// grande sem jamais rejeitar um ID legitimo.
export const MAX_TAMANHO_CAMPO_REFERENCIA = 64;

// Teto de `provenance` deste modulo — MESMA METODOLOGIA de 053-B
// (derivar do proprio schema, nunca um numero arbitrario), schema
// PROPRIO e menor que o de Structured Understanding:
//   - `identity`: 1 entrada
//   - `session`: 1 entrada
//   - `references[]`: ate `MAX_REFERENCIAS_CONTEXTO` (5) entradas, uma
//     por referencia efetivamente incluida
//   - `temporal`: 1 entrada
//   - `domainsPermitidos`: 1 entrada para os aceitos + ate 5 entradas
//     para dominios rejeitados (nunca mais que o tamanho tipico de
//     `domainsPermitidos` de entrada, que na pratica nunca excede os 5
//     dominios reais de `DOMINIOS_IMPLEMENTADOS`)
//   - `currentUnderstanding`: 1 entrada
//   Subtotal do pior caso hoje: 1+1+5+1+1+5+1 = 15. Teto adotado: 20
//   (margem para evolucao incremental, nunca ilimitado).
export const MAX_CONTEXT_PROVENANCE_ENTRIES = 20;

// Teto de tamanho total do contexto serializado (aproximado por
// `JSON.stringify(...).length`) — defesa em profundidade final contra
// crescimento descontrolado, alem dos limites estruturais individuais
// acima (que ja deveriam, por construcao, manter o total bem abaixo
// disto). Derivacao: identity (~120B) + session (~60B) + ate 5
// referencias (~200B cada = 1000B) + temporal (~90B) + domainsPermitidos
// (ate 5 strings, ~90B) + provenance (ate 20 entradas, ~180B cada =
// 3600B) + currentUnderstanding (o proprio Structured Understanding,
// ja limitado pelo seu teto de 053-B a no maximo ~32 entradas de
// provenance + campos fixos, ~7000B no pior caso) = ~12000B. Teto
// adotado: 16384 bytes (16KB), arredondado com margem sobre o pior caso
// calculado, nunca ilimitado.
export const MAX_CONTEXT_BYTES = 16384;

// Missao 053-H FASE 3.2, design aprovado secao 22 -- reaproveita o MESMO
// valor de `isaConversationContext.js::MAX_ENTIDADES_POR_TURNO` (8,
// privado naquele modulo -- por isso o VALOR e reproduzido aqui, nunca
// importado, evitando acoplamento novo entre os dois arquivos por causa
// de uma unica constante). Usado exclusivamente por
// `extrairContextoParaNlu` para limitar `recentEntityTypes`.
const MAX_ENTIDADES_POR_TURNO_CONTEXTO_NLU = 8;

function normalizarTamanho(valor) {
  return typeof valor === 'string' && valor.length <= MAX_TAMANHO_CAMPO_REFERENCIA;
}

/**
 * Constroi o contexto determinado (Missao 053-C) a partir de entradas JA
 * autorizadas/calculadas por etapas anteriores do pipeline. NUNCA lanca
 * — qualquer entrada incompleta produz o contexto mais conservador
 * possivel (identidade PENDENTE, sem referencias, sem dominios).
 *
 * @param {object} params
 * @param {object} params.identidade - retorno de `resolverIdentidade`
 *   (isaIdentity.js) — `{status, tipo, id, anonimo, ...}`.
 * @param {object} [params.sessao] - sessao ja resolvida (forma de
 *   `isaSession.js::resolverSessao`/projecao): `{sessionId, turnCount,
 *   context: [{tipo, id, agentId, turno, resolvidoEm}, ...]}`. Este
 *   modulo NUNCA chama `resolverSessao`/toca o banco — so LE o objeto
 *   ja resolvido que o chamador passou.
 * @param {object|null} [params.structuredUnderstanding] - objeto do
 *   contrato 053-A/B, usado SOMENTE para filtrar quais referencias de
 *   sessao sao relevantes a este turno (nunca para ler `resolvedId`,
 *   que e sempre `null` ali de qualquer forma) e para popular
 *   `currentUnderstanding` (passagem direta, nunca clonado/alterado).
 * @param {string[]} [params.domainsPermitidos] - dominios que o
 *   chamador autoriza para este turno (tipicamente
 *   `decisaoRoteamento.destinos.filter(d => d.registrado).map(d =>
 *   d.dominio)` — a responsabilidade de so passar dominios REALMENTE
 *   registrados e do CHAMADOR; este modulo AINDA ASSIM revalida contra
 *   `DOMINIOS_IMPLEMENTADOS`, nunca confiando cegamente).
 * @param {Date} [params.agora] - instante fixo para os timestamps de
 *   `provenance` e para `temporal.currentDate` (default `new Date()`).
 * @param {object|null} [params.memoriaConversacional] - Missao 053-G.1:
 *   memoria conversacional ja carregada pelo chamador (forma de
 *   `isaConversationMemoryStore.js`/`isaConversationContext.js::
 *   criarMemoriaVazia`), passada ADIANTE sem alteracao no campo
 *   `conversationMemory` do retorno -- este modulo continua sem ler
 *   `pb`/banco e sem produzir `resolvedId`; a UNICA razao de aceitar
 *   este parametro e permitir que `isaAnaphoraResolver.js` receba
 *   memoria conversacional EXCLUSIVAMENTE atraves do Context Builder,
 *   nunca diretamente de `isaCore.js`.
 * @returns {object} contexto determinado, sempre `Object.freeze`d.
 */
export function construirContexto(params) {
  const p = params || {};
  const agora = p.agora instanceof Date ? p.agora : new Date();
  const nowIso = agora.toISOString();
  const identidade = p.identidade || {};
  const sessao = p.sessao || {};
  const su = p.structuredUnderstanding || null;
  const domainsPermitidosEntrada = Array.isArray(p.domainsPermitidos) ? p.domainsPermitidos : [];
  // Missao 053-G.1 (Correcao da Precedencia e Contexto Unificado) --
  // PASSAGEM DIRETA, nunca clonada/alterada/filtrada aqui, do historico
  // ja construido por `isaConversationContext.js::registrarTurnoNaMemoria`
  // (Missao 053-D). O Context Builder passa a ser o UNICO ponto pelo
  // qual `isaCore.js` entrega memoria conversacional ao Anaphora
  // Resolver (que deixa de receber `opts.memoriaConversacional`
  // diretamente) -- sem que isso signifique reinterpretar o conteudo:
  // nenhuma nova filtragem/ordenacao/deduplicacao e aplicada aqui alem
  // da que `registrarTurnoNaMemoria` ja garante (MAX_TURNOS_MEMORIA/
  // MAX_BYTES_MEMORIA). Continua sendo, em espirito, uma FONTE que este
  // modulo compoe, nunca uma memoria propria ("nao deve virar fonte de
  // memoria", aprovacao 053-C, secao 2).
  const memoriaConversacionalEntrada = p.memoriaConversacional ?? null;

  const provenance = [];
  const unknownFields = [];
  let provenanceTruncated = false;
  function registrarProvenance(entry) {
    if (provenance.length >= MAX_CONTEXT_PROVENANCE_ENTRIES) {
      provenanceTruncated = true;
      return;
    }
    provenance.push(Object.freeze({
      field: entry.field,
      value: entry.value ?? null,
      source: entry.source ?? null,
      expression: entry.expression ?? null,
      reference: entry.reference ?? null,
      ts: nowIso,
    }));
  }

  // --- identity ---------------------------------------------------------
  // Somente atributos necessarios e NUNCA sensiveis (nunca token/senha/
  // API key/secret/credenciais — `resolverIdentidade` nunca produz esses
  // campos de qualquer forma, mas este modulo tambem nunca leria um
  // campo com esse nome mesmo que existisse). `senderBruto` (telefone/
  // e-mail cru, quando presente) e deliberadamente EXCLUIDO — nao e
  // necessario a interpretacao e e o unico campo de
  // `resolverIdentidade` que carrega dado potencialmente identificavel
  // de contato.
  const identity = Object.freeze({
    actorId: identidade.id ?? null,
    actorTipo: identidade.tipo ?? null,
    actorStatus: identidade.status ?? null,
    actorAnonimo: Boolean(identidade.anonimo),
  });
  registrarProvenance({ field: 'identity', value: identity.actorId, source: 'IDENTITY' });

  // --- domainsPermitidos ---------------------------------------------
  // Revalida cada dominio recebido contra `DOMINIOS_IMPLEMENTADOS`
  // (catalogo proprio deste modulo, independente de
  // `isaRouting.js::MAPA_DOMINIO_AGENTE` — ver comentario da constante
  // acima). Nunca adiciona FINANCIAL/DOCUMENTS "porque apareceram no
  // mapa conceitual".
  const domainsPermitidos = [];
  for (const dominio of domainsPermitidosEntrada) {
    if (DOMINIOS_IMPLEMENTADOS.includes(dominio)) {
      domainsPermitidos.push(dominio);
    } else {
      unknownFields.push(`domainsPermitidos[]=${String(dominio)}`);
    }
  }
  registrarProvenance({ field: 'domainsPermitidos', value: domainsPermitidos.join(','), source: 'ROUTING_INPUT' });
  if (unknownFields.length > 0) {
    registrarProvenance({
      field: 'domainsPermitidos',
      value: unknownFields.join(','),
      source: 'REJECTED',
      expression: 'dominio(s) recebido(s) nao pertence(m) ao catalogo realmente implementado (DOMINIOS_IMPLEMENTADOS) — descartado(s), nunca aceito(s) por estarem no mapa conceitual de isaRouting.js.',
    });
  }

  // --- references ---------------------------------------------------
  // EXCLUSIVAMENTE de `sessao.context` (nunca de
  // `structuredUnderstanding`). Filtradas por relevancia usando o MESMO
  // criterio ja em producao (`isaConversationContext.js::resolverArgsComContexto`):
  // so uma referencia cujo `tipo` esta entre os `entities[].type` do
  // Structured Understanding deste turno e candidata — reaproveita o
  // criterio existente, nunca inventa uma heuristica nova. Quando nao
  // ha Structured Understanding (`su === null`), nenhuma referencia e
  // incluida (default mais conservador — minimo contexto necessario).
  const tiposRelevantes = su && Array.isArray(su.entities) ? new Set(su.entities.map((e) => e.type)) : new Set();
  const referenciasBrutas = Array.isArray(sessao.context) ? sessao.context : [];
  const references = [];
  for (const ref of referenciasBrutas) {
    if (references.length >= MAX_REFERENCIAS_CONTEXTO) break;
    if (!ref || !tiposRelevantes.has(ref.tipo)) continue;
    // Revalida tambem contra o dominio autorizado do TIPO da referencia
    // (secao 7 da aprovacao — nunca expor referencia de um dominio nao
    // autorizado neste turno, mesmo que a sessao a tenha guardado).
    const dominioDoTipo = DOMINIO_POR_TIPO_ENTIDADE[ref.tipo];
    if (!dominioDoTipo || !domainsPermitidos.includes(dominioDoTipo)) continue;
    if (!normalizarTamanho(ref.tipo) || !normalizarTamanho(ref.id)) {
      unknownFields.push(`references[].id ou type excede ${MAX_TAMANHO_CAMPO_REFERENCIA} caracteres — descartado`);
      continue;
    }
    const referenciaContexto = Object.freeze({
      type: ref.tipo,
      resolvedId: ref.id,
      agentId: ref.agentId ?? null,
      turn: ref.turno ?? null,
      resolvidoEm: ref.resolvidoEm ?? null,
      // Secao 5 da aprovacao — registrado EXPLICITAMENTE: reusar esta
      // referencia num turno futuro NUNCA pula reautorizacao. Este
      // modulo nao decide autorizacao (nao e sua responsabilidade) —
      // so torna esse requisito um FATO explicito no dado, nunca
      // implicito/assumido por quem consumir este contexto depois.
      requiresRevalidation: true,
    });
    references.push(referenciaContexto);
    registrarProvenance({
      field: `references[${ref.tipo}]`,
      value: ref.id,
      source: 'SESSION_CONTEXT',
      reference: ref.id,
    });
  }

  // --- session -----------------------------------------------------------
  // Metadados minimos (nunca embute o array de referencias aqui de novo
  // — `references` ja e campo proprio no nivel raiz, conforme contrato
  // desta subetapa).
  const session = Object.freeze({
    sessionId: sessao.sessionId ?? null,
    turnCount: typeof sessao.turnCount === 'number' ? sessao.turnCount : null,
  });
  registrarProvenance({ field: 'session', value: session.sessionId, source: 'SESSION_CONTEXT' });

  // --- temporal -----------------------------------------------------
  // Metadados temporais SEGUROS apenas — timezone operacional (mesma
  // constante ja exportada por `isaRelativeDateResolver.js`, nunca
  // duplicada) e a data corrente NESSE timezone, obtida reusando a MESMA
  // funcao pura ja existente (`resolverDataStrDaMensagem`) com uma
  // mensagem vazia — caminho FALLBACK_HOJE do resolvedor real, que e
  // exatamente "hoje no timezone operacional", nunca um novo parser.
  const hoje = resolverDataStrDaMensagem('', { agora });
  const temporal = Object.freeze({
    timezone: TIMEZONE_OPERACIONAL,
    currentDate: hoje.dataStr,
  });
  registrarProvenance({ field: 'temporal.currentDate', value: temporal.currentDate, source: 'DETERMINISTIC_RESOLVER' });

  // --- currentUnderstanding -------------------------------------------
  // Passagem DIRETA do objeto recebido (mesma referencia, nunca clonado
  // nem alterado) — o Context Builder nunca reescreve intent/domains/
  // operation/resolvedId que o Structured Understanding ja calculou.
  if (su) {
    registrarProvenance({ field: 'currentUnderstanding', value: su.intent ? su.intent.value : null, source: 'STRUCTURED_UNDERSTANDING' });
  }

  // --- conversationMemory (Missao 053-G.1) -----------------------------
  // Ver comentario de `memoriaConversacionalEntrada` acima -- passagem
  // direta, nunca somada ao orcamento de tamanho de `MAX_CONTEXT_BYTES`
  // abaixo (que continua medindo exclusivamente `references`, exatamente
  // como antes desta subetapa): a memoria conversacional ja tem seu
  // PROPRIO orcamento, imposto rio-acima por
  // `isaConversationContext.js::MAX_BYTES_MEMORIA` (24576 bytes, maior
  // que `MAX_CONTEXT_BYTES` deste modulo, 16384) -- duplicar essa
  // contagem aqui truncaria `references` por causa do tamanho de um
  // campo que nao tem relacao com elas.
  if (memoriaConversacionalEntrada) {
    registrarProvenance({
      field: 'conversationMemory',
      value: Array.isArray(memoriaConversacionalEntrada.turns) ? String(memoriaConversacionalEntrada.turns.length) : null,
      source: 'CONVERSATION_MEMORY',
    });
  }

  const contexto = {
    contextVersion: CONTEXT_VERSION,
    identity,
    session,
    currentUnderstanding: su,
    references: Object.freeze(references),
    temporal,
    domainsPermitidos: Object.freeze(domainsPermitidos),
    provenance: Object.freeze(provenance),
    provenanceTruncated,
    unknownFields: Object.freeze(unknownFields),
  };

  // --- limite de tamanho total (defesa em profundidade final) -------
  // Aproximacao por `JSON.stringify(...).length` — se o total exceder o
  // teto (o que, por construcao dos limites estruturais acima, nunca
  // deveria acontecer na pratica), remove referencias a partir da mais
  // ANTIGA (`turn` menor primeiro) ate voltar ao limite, nunca lanca,
  // sinaliza `contextTruncated: true`.
  let referenciasFinal = contexto.references;
  let contextTruncated = false;
  let tamanhoAproximado = JSON.stringify(contexto).length;
  if (tamanhoAproximado > MAX_CONTEXT_BYTES && referenciasFinal.length > 0) {
    const ordenadas = [...referenciasFinal].sort((a, b) => (b.turn ?? 0) - (a.turn ?? 0));
    while (ordenadas.length > 0 && tamanhoAproximado > MAX_CONTEXT_BYTES) {
      ordenadas.pop(); // remove a mais antiga (menor `turn`, ultima apos sort desc)
      contextTruncated = true;
      tamanhoAproximado = JSON.stringify({ ...contexto, references: ordenadas }).length;
    }
    referenciasFinal = Object.freeze(ordenadas);
  }

  return Object.freeze({
    ...contexto,
    references: referenciasFinal,
    contextTruncated,
    contextSizeBytes: tamanhoAproximado,
    // Missao 053-G.1 -- ver comentario acima; `null` quando o chamador
    // nao passou `params.memoriaConversacional` (mesmo padrao opt-in de
    // todo campo aditivo deste arquivo).
    conversationMemory: memoriaConversacionalEntrada,
  });
}

/**
 * Extrai um subconjunto DELIBERADAMENTE minimo do contexto determinado,
 * arquiteturalmente separado (secao 11 da aprovacao 053-C) do que
 * poderia um dia ser exposto ao provider Anthropic
 * (`isaNluProviderAnthropic.js`) — NAO usado por nenhum caminho de
 * producao nesta subetapa (o provider nao e alterado; esta funcao existe
 * so para tornar a separacao arquitetural um FATO no codigo, nao apenas
 * uma intencao documentada). Deliberadamente pequeno — nunca inclui
 * `references[].resolvedId` (dado interno de sessao, nunca pensado para
 * sair da ISA) nem `provenance` (auditoria interna).
 */
export function extrairContextoParaNlu(contextoDeterminado) {
  const c = contextoDeterminado || {};
  const referencias = Array.isArray(c.references) ? c.references : [];
  // Missao 053-H FASE 3.2 (NLU Contextual Assistido) -- `recentEntityTypes`
  // NOVO, design aprovado (docs/ai/MISSAO-053-H-FASE2-DESIGN.md, secao 3):
  // SOMENTE os TIPOS (nunca `resolvedId`/codigo/valor de candidato) das
  // referencias de sessao relevantes a este turno -- lidas do MESMO
  // campo `references[].type` que `hasSessionReferences` abaixo ja lia
  // (nenhuma fonte nova), deduplicadas, na ordem em que aparecem,
  // limitadas a `MAX_ENTIDADES_POR_TURNO` (8, reaproveitado de
  // `isaConversationContext.js` -- mesmo teto, nunca um numero novo).
  // Decisao mais importante desta extensao (design secao 3): isto NUNCA
  // inclui `references[].resolvedId` -- o provider de NLU pode saber
  // que existe uma referencia recente do tipo "PACIENTE", nunca qual
  // PACIENTE.
  const tiposVistos = [];
  for (const ref of referencias) {
    if (tiposVistos.length >= MAX_ENTIDADES_POR_TURNO_CONTEXTO_NLU) break;
    if (ref && typeof ref.type === 'string' && !tiposVistos.includes(ref.type)) {
      tiposVistos.push(ref.type);
    }
  }
  return Object.freeze({
    contextVersion: c.contextVersion ?? CONTEXT_VERSION,
    domainsPermitidos: Object.freeze([...(c.domainsPermitidos || [])]),
    temporal: c.temporal ? Object.freeze({ ...c.temporal }) : null,
    hasSessionReferences: referencias.length > 0,
    recentEntityTypes: Object.freeze(tiposVistos),
    // Missao 053-H FASE 3.2 -- NOVO, design aprovado secao 3: SOMENTE a
    // contagem do turno atual (nunca conteudo do turno) -- lido de
    // `session.turnCount` quando o chamador o incluiu no
    // `contextoDeterminado` (producao real, ETAPA 5.4b de `isaCore.js`)
    // OU de um campo `turnoAtual` de nivel raiz passado diretamente
    // (uso isolado/sintetico, ETAPA 3.5 de `isaCore.js`, antes do
    // Context Builder real rodar -- ver FASE 3.5). `null` quando
    // nenhuma das duas fontes esta disponivel, nunca inventado.
    turnoAtual: (c.session && typeof c.session.turnCount === 'number')
      ? c.session.turnCount
      : (typeof c.turnoAtual === 'number' ? c.turnoAtual : null),
  });
}
