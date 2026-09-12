// isaAnaphoraResolver.js — Missao 053-E (Resolucao Contextual/Anaforica
// da ISA).
//
// CAMADA NOVA, ADITIVA, ISOLADA — nao integrada a `isaCore.js`/
// `isaConversationalApi.js`/`isaEntityResolution.js` nesta subetapa
// (mesma cautela ja aplicada em 053-B/C/D/D.1: a capacidade nasce
// testada e isolada; a integracao real no pipeline de producao e
// decisao de uma subetapa futura, propria — ver relatorio 053-E, secao
// "recomendacao 053-F"). O ponto de integracao natural, quando decidido,
// e uma nova ETAPA conceitual entre a ETAPA 5.4 (STRUCTURED
// UNDERSTANDING, `isaCore.js`, Missao 053-B) e a ETAPA 5.7 (ENTITY
// RESOLUTION, `isaEntityResolution.js`, Missao 034) — nunca dentro de
// nenhuma delas.
//
// PRINCIPIO CENTRAL (aprovacao 053-E, secoes 1/4): esta camada produz
// APENAS uma HIPOTESE CONTEXTUAL ESTRUTURADA — nunca uma resolucao
// definitiva de entidade. O contrato devolvido por
// `resolverHipoteseContextual` NAO TEM, por construcao, nenhum campo
// `resolvedId` — a unica coisa que esta camada pode produzir e
// `candidateReference` (TEXTO, o MESMO tipo de valor que
// `isaEntityResolution.js::extrairReferenciaDeTexto` ja extrairia de uma
// mensagem que citasse o codigo diretamente). Isso faz a seguranca do
// modulo ser estrutural, nao comportamental: mesmo que a memoria
// historica contenha uma referencia de uma autorizacao antiga, o que sai
// daqui e sempre so TEXTO, que a Entity Resolution real (`isaEntityResolution.js`,
// inalterada nesta subetapa) tera que revalidar do zero, exatamente como
// se o usuario tivesse digitado o codigo agora — nenhum "atalho" de
// autorizacao e sequer POSSIVEL de existir nesta camada.
//
// FONTE DOS CANDIDATOS: exclusivamente `entities[].candidateReference`
// dos turnos da memoria estruturada (`isaConversationContext.js`,
// Missao 053-D) — NUNCA `references[].id` (o array de referencias
// OPACAS ja AUTORIZADAS de `isaConversationContext.js`, secao anterior a
// 053-D, que carregam um id INTERNO ja resolvido). Usar `references[].id`
// aqui seria exatamente o atalho de autorizacao que o enunciado proibe;
// `candidateReference` e so texto, nunca carrega autoridade.
//
// DETECCAO DA EXPRESSAO ANAFORICA: puramente lexica/deterministica
// (mesmo desenho de `isaEntity.js`/`isaIntent.js` — nenhum LLM, nenhuma
// chamada ao provider Anthropic, ver enunciado secao 16). Um pequeno
// catalogo FECHADO de marcadores demonstrativos/anaforicos em portugues
// (`MARCADORES_ANAFORICOS` abaixo). DELIBERADAMENTE EXCLUIDOS `este`/
// `esta`/`estes`/`estas`: apos a normalizacao (remocao de acentos, mesmo
// padrao de `isaEntity.js::normalizarTexto`), a forma "esta" colide com
// o verbo "esta" (de "estar" — ex.: "o paciente ESTA internado"),
// extremamente comum em contexto de Home Care; incluir essas formas
// geraria falsos positivos constantes. Documentado aqui como decisao de
// escopo, nao uma omissao acidental.
//
// DETERMINACAO DO TIPO-ALVO (`targetType`): NUNCA a partir do
// Structured Understanding da mensagem atual isoladamente (uma mensagem
// pode citar VARIAS entidades ao mesmo tempo — ex.: "verifique a ESCALA
// desse PACIENTE" cita ESCALA e PACIENTE simultaneamente; usar "qualquer
// entidade sem candidateReference no SU atual" produziria ambiguidade de
// TIPO falsa nesse caso comum). Em vez disso, o tipo-alvo e determinado
// por uma JANELA PEQUENA de tokens ao redor do marcador encontrado,
// cruzada contra o CATALOGO REAL de entidades (`isaEntity.js::CATALOGO_ENTIDADES`,
// reaproveitado por IMPORTACAO, nunca duplicado) — "esse PACIENTE" casa
// com a palavra-chave 'paciente' na janela, entao `targetType = PACIENTE`,
// independente de "escala" tambem aparecer em outro lugar da mensagem.
// Zero ou mais de um tipo reconhecido na MESMA janela pequena => tipo
// indeterminavel deterministicamente => `NOT_APPLICABLE` (nunca uma
// escolha arbitraria) — cobre tanto pronomes soltos ("ele"/"ela", sem
// nenhum substantivo de entidade por perto, deliberadamente NAO
// resolvidos nesta subetapa — enunciado secao 16, fica para quando o NLU
// puder ajudar com genero/numero) quanto um tipo fora do catalogo real
// (ex.: "esse profissional" — PROFISSIONAL nao existe em `isaEntity.js::ENTIDADES`
// hoje, achado documentado no relatorio 053-E).
//
// PRECEDENCIA DO CONTEXTO ATUAL (enunciado secao 8): se o Structured
// Understanding DA MENSAGEM ATUAL ja tem um `candidateReference`
// NAO-NULO para o `targetType` determinado (ou seja, a mensagem atual ja
// trouxe um codigo explicito para aquele tipo), a hipotese contextual
// NUNCA e produzida a partir do historico — `resolution = NOT_APPLICABLE`,
// com o motivo explicito no provenance. Isso e satisfeito de forma
// estrutural: a extracao lexica de `isaStructuredUnderstanding.js` (053-B)
// ja usa a MESMA heuristica de `extrairReferenciaDeTexto` sobre a
// mensagem inteira — se a mensagem atual citasse o codigo, o SU atual ja
// o teria capturado, tornando a hipotese contextual redundante por
// construcao; esta funcao so formaliza e testa essa precedencia
// explicitamente.
//
// AMBIGUIDADE NUNCA ESCOLHE (enunciado secao 5/6): mais de um
// `candidateReference` DISTINTO do tipo-alvo encontrado no historico =>
// `resolution = AMBIGUOUS`, `selectedReference = null` — recencia
// NUNCA e usada como criterio de desempate (enunciado secao 6 — "nao
// implementar 'pegue simplesmente o ultimo'"). `selectedReference` so e
// preenchido quando existe EXATAMENTE UM candidato distinto.
//
// LIMITES: reaproveita INTEGRALMENTE os limites da memoria estruturada
// (053-D: `MAX_TURNOS_MEMORIA`, via `obterUltimosTurnosDaMemoria`) —
// nenhum novo limite de "quantos turnos olhar" e criado; o teto de
// `provenance` (`MAX_PROVENANCE_ANAFORA` abaixo) segue a MESMA
// metodologia de 053-B/C/D (somar o pior caso do proprio schema).
//
// SEGURANCA: esta funcao NUNCA importa `isaSessionStore.js`/
// `isaConversationMemoryStore.js`/qualquer modulo que fale com `pb` —
// nao ha, por desenho, nenhum parametro `pb` nesta assinatura. So le
// `type`/`candidateReference` de cada entidade historica (nunca
// `agentId`/`resolvedId`/qualquer outro campo eventualmente presente),
// e valida `type` contra o catalogo REAL fechado (`ENTIDADES`) antes de
// considerar um candidato — um campo injetado (`token`/`apiKey`/
// `permissions`/`bypass`/`tool`/`agentId`) nunca e lido, logo nunca pode
// influenciar a selecao.
import { ENTIDADES, CATALOGO_ENTIDADES } from './isaEntity.js';
import { obterUltimosTurnosDaMemoria, MAX_TURNOS_MEMORIA } from './isaConversationContext.js';
import { CONFIDENCE } from './isaStructuredUnderstanding.js';

export const VERSAO_ANAPHORA_RESOLVER = '1';

/** Estados de `resolution` — enumeracao FECHADA (enunciado secao 3: "nao inventar estados desnecessarios"). */
export const RESOLUTION_ANAFORA = Object.freeze({
  RESOLVED_CONTEXTUALLY: 'RESOLVED_CONTEXTUALLY',
  AMBIGUOUS: 'AMBIGUOUS',
  NOT_FOUND: 'NOT_FOUND',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
});

/**
 * `source` do contrato — vocabulario PROPRIO deste modulo (nunca
 * reaproveita `isaStructuredUnderstanding.js::FONTES` por importacao,
 * para nao editar/acoplar um modulo ja fechado de uma subetapa anterior
 * so para adicionar um valor que so esta camada produz — mesmo racional
 * ja registrado em `isaConversationContext.js`/`isaContextBuilder.js`
 * para `DOMINIOS_IMPLEMENTADOS`). `SESSION_CONTEXT` aqui e o MESMO
 * literal ja usado (nao importado, tambem por escolha deliberada
 * daquele modulo) em `isaConversationContext.js::criarRegistroTurno`
 * para o mesmo conceito exato ("este valor veio da memoria de sessao").
 * `DETERMINISTIC_ANAPHORA` e o valor NOVO desta subetapa — nunca usa
 * `ANTHROPIC_NLU` (enunciado secao 3): esta resolucao e 100% local/
 * deterministica.
 */
export const SOURCE_ANAFORA = Object.freeze({
  SESSION_CONTEXT: 'SESSION_CONTEXT',
  DETERMINISTIC_ANAPHORA: 'DETERMINISTIC_ANAPHORA',
  // Missao 053-H FASE 3.4 (NLU Contextual Assistido), design aprovado
  // secao 10 -- valor NOVO, aditivo (nenhum consumidor existente compara
  // `source` contra uma lista fechada/exaustiva; confirmado por busca
  // nesta subetapa). Usado EXCLUSIVAMENTE em uma entrada de
  // `provenance` (nunca no campo `source` de nivel raiz do resultado,
  // que continua significando "o MECANISMO de resolucao e local" --
  // colecao/deduplicacao/selecao de candidatos permanecem 100%
  // deterministicas mesmo quando o `targetType` de entrada veio do
  // hint) -- registra especificamente que o LEXICO nao determinou
  // `targetType` e a hipotese semantica do NLU foi aceita, apos a
  // checagem de autoconsistencia contra `recentEntityTypes`.
  NLU_ASSISTED_TARGET_TYPE: 'NLU_ASSISTED_TARGET_TYPE',
});

// Catalogo FECHADO de marcadores demonstrativos/anaforicos — ver
// cabecalho do arquivo para a decisao de excluir este/esta/estes/estas.
const MARCADORES_ANAFORICOS = Object.freeze([
  'esse', 'essa', 'esses', 'essas',
  'desse', 'dessa', 'desses', 'dessas',
  'nesse', 'nessa', 'nesses', 'nessas',
  'aquele', 'aquela', 'aqueles', 'aquelas',
  'daquele', 'daquela', 'naquele', 'naquela',
  'mesmo', 'mesma', 'anterior',
  'ele', 'ela', 'dele', 'dela',
]);

// Janela de tokens ao redor do marcador usada SOMENTE para reconhecer o
// substantivo de entidade adjacente (nunca para decidir o `targetType` a
// partir do Structured Understanding da mensagem inteira — ver cabecalho).
const JANELA_TOKENS_ANTES = 1;
const JANELA_TOKENS_DEPOIS = 3;

// Mesma defesa de tamanho de campo ja usada em `isaContextBuilder.js`/
// `isaConversationContext.js` (053-C/D) — nunca duplicado como logica,
// so o mesmo valor calibrado (IDs reais tem no maximo ~20 caracteres; 64
// e margem generosa).
const MAX_TAMANHO_CAMPO = 64;

// Pior caso do proprio schema deste contrato (mesma metodologia de
// 053-B/C/D): expression(1) + targetType(1) + candidateReferences (ate
// MAX_TURNOS_MEMORIA, hoje 10, um por turno historico distinto) +
// selectedReference(1) + resolution(1) = MAX_TURNOS_MEMORIA + 4. Teto
// com margem.
export const MAX_PROVENANCE_ANAFORA = MAX_TURNOS_MEMORIA + 8;

function normalizarTexto(texto) {
  return (texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // remove acentos (diacriticos combinantes) — mesmo padrao de isaEntity.js::normalizarTexto
}

function normalizarToken(token) {
  return normalizarTexto(token).replace(/[^a-z]/g, '');
}

/** Encontra o PRIMEIRO marcador anaforico na mensagem. Devolve `{ tokens, indice, expression }` (a `expression` publicada e uma janela ampla so para fins de auditoria/legibilidade humana — a determinacao do `targetType`, abaixo, usa uma janela mais estreita e direcional, nunca este texto agregado). `null` se nenhum marcador for encontrado. */
function detectarMarcador(mensagem) {
  const tokens = (mensagem || '').split(/\s+/).filter(Boolean);
  for (let i = 0; i < tokens.length; i += 1) {
    if (MARCADORES_ANAFORICOS.includes(normalizarToken(tokens[i]))) {
      const inicioJanela = Math.max(0, i - JANELA_TOKENS_ANTES);
      const fimJanela = Math.min(tokens.length, i + JANELA_TOKENS_DEPOIS + 1);
      return { tokens, indice: i, expression: tokens.slice(inicioJanela, fimJanela).join(' ') };
    }
  }
  return null;
}

/** Verifica se o token normalizado (unico) casa com alguma palavra-chave DE UMA PALAVRA SO do catalogo real (`isaEntity.js::CATALOGO_ENTIDADES`) — frases compostas ('estudo comercial'/'historico comercial'/'historico de negociacao') nunca sao alvo de anafora nesta subetapa (raras nesse uso, decisao de escopo). Devolve o `entity` correspondente ou `null`. */
function tipoDoToken(tokenNormalizado) {
  for (const { entity, palavrasChave } of CATALOGO_ENTIDADES) {
    if (palavrasChave.some((p) => !p.includes(' ') && normalizarTexto(p) === tokenNormalizado)) return entity;
  }
  return null;
}

/**
 * Determina o tipo-alvo a partir dos tokens ADJACENTES ao marcador —
 * NUNCA do Structured Understanding da mensagem inteira, nem de uma
 * janela larga simetrica (ver cabecalho do arquivo: "verifique a ESCALA
 * desse PACIENTE" nao pode virar ambiguo so porque ESCALA aparece antes
 * do marcador em outra oracao). Estrategia DIRECIONAL, duas passadas:
 *   1) tokens DEPOIS do marcador (ordem mais comum em portugues para os
 *      demonstrativos deste catalogo — "esse/desse/aquele/nesse PACIENTE") —
 *      se exatamente um tipo casar dentro dessa janela, usa esse tipo;
 *   2) so se a passada 1 nao encontrar nenhum tipo, tenta os tokens
 *      ANTES do marcador (cobre "o CONTRATO anterior"/"a ESCALA mesma",
 *      onde o substantivo vem antes do marcador).
 * Mais de um tipo distinto casando na MESMA passada => indeterminavel
 * (`null`) — nunca uma escolha arbitraria entre eles.
 */
function determinarTargetType(tokens, indiceMarcador) {
  function tiposNaJanela(indices) {
    const tipos = new Set();
    for (const idx of indices) {
      if (idx < 0 || idx >= tokens.length) continue;
      const tipo = tipoDoToken(normalizarToken(tokens[idx]));
      if (tipo) tipos.add(tipo);
    }
    return [...tipos];
  }

  const indicesDepois = [];
  for (let d = 1; d <= JANELA_TOKENS_DEPOIS; d += 1) indicesDepois.push(indiceMarcador + d);
  const tiposDepois = tiposNaJanela(indicesDepois);
  if (tiposDepois.length === 1) return tiposDepois[0];
  if (tiposDepois.length > 1) return null; // ambiguo dentro da propria janela direcional

  const indicesAntes = [];
  for (let d = 1; d <= JANELA_TOKENS_ANTES; d += 1) indicesAntes.push(indiceMarcador - d);
  const tiposAntes = tiposNaJanela(indicesAntes);
  return tiposAntes.length === 1 ? tiposAntes[0] : null;
}

/**
 * Missao 053-H FASE 3.4 (NLU Contextual Assistido) -- decide se o
 * `targetType` sugerido por uma `semanticHypothesis` (ja validada/
 * sanitizada pela FASE 3.1, `isaNluValidator.js::validarSemanticHypothesis`)
 * pode ser ACEITO como o `targetType` desta resolucao. Pura, nunca
 * lanca. Design aprovado (docs/ai/MISSAO-053-H-FASE2-DESIGN.md, secoes
 * 13/18):
 *   1. So considera uma hipotese com `detected === true` e `targetType`
 *      nao-nulo -- qualquer outra forma (incluindo `null`/`undefined`,
 *      o padrao quando o NLU nao rodou ou nao produziu hipotese) e
 *      tratada como "nenhum hint", nunca lanca/loga erro.
 *   2. Defesa em profundidade: revalida `targetType` contra o catalogo
 *      REAL (`ENTIDADES`) mesmo que a FASE 3.1 ja garanta isso -- esta
 *      funcao nunca confia cegamente em nenhum chamador.
 *   3. Autoconsistencia (a checagem mais importante): o tipo sugerido
 *      SO e aceito se estiver presente em `recentEntityTypes` -- os
 *      MESMOS tipos que foram enviados ao NLU em `contextoParaNlu`
 *      (`isaContextBuilder.js::extrairContextoParaNlu`, FASE 3.2). Um
 *      tipo sugerido sem nenhuma atividade recente correspondente e
 *      descartado, NUNCA promovido a hipotese (protege contra
 *      alucinacao/injecao mesmo que a chamada real ao provider nunca
 *      tenha acontecido para aquele tipo).
 * Nunca le/retorna `candidateReference`/`resolvedId` -- so o TIPO,
 * exatamente como `semanticHypothesis` nunca os carrega (FASE 3.1).
 */
function obterTargetTypeDoHintNlu(semanticHypothesis, recentEntityTypes) {
  if (!semanticHypothesis || semanticHypothesis.detected !== true) return null;
  const tipo = semanticHypothesis.targetType;
  if (typeof tipo !== 'string' || !Object.values(ENTIDADES).includes(tipo)) return null;
  const tiposRecentes = Array.isArray(recentEntityTypes) ? recentEntityTypes : [];
  if (!tiposRecentes.includes(tipo)) return null;
  return tipo;
}

/** `true` quando o Structured Understanding DA MENSAGEM ATUAL ja tem candidateReference nao-nulo para `targetType` (enunciado secao 8 — precedencia do contexto atual/informacao explicita). Nunca lanca, nunca assume forma. */
function targetTypeJaResolvidoNaMensagemAtual(structuredUnderstandingAtual, targetType) {
  const entidades = (structuredUnderstandingAtual && Array.isArray(structuredUnderstandingAtual.entities))
    ? structuredUnderstandingAtual.entities : [];
  return entidades.some((e) => e && e.type === targetType && e.candidateReference != null);
}

/** Valida uma string candidata a `candidateReference` (mesma defesa de `isaContextBuilder.js`) — nunca lanca. */
function referenciaValida(valor) {
  return typeof valor === 'string' && valor.length > 0 && valor.length <= MAX_TAMANHO_CAMPO;
}

/**
 * Coleta os `candidateReference` distintos do tipo-alvo, em ordem
 * cronologica de PRIMEIRA aparicao, a partir dos turnos da memoria
 * estruturada (053-D) — nunca de `references[]` (ver cabecalho). Ignora
 * silenciosamente qualquer turno/entidade malformada ou de tipo fora do
 * catalogo REAL (`ENTIDADES`) — nunca lanca (enunciado secao 11, "caso 4"
 * e "caso 3"). So le `type`/`candidateReference` de cada entidade —
 * qualquer outro campo (incluindo campos injetados) e ignorado por
 * construcao.
 */
function coletarCandidatosHistoricos(memoria, targetType) {
  const turnos = obterUltimosTurnosDaMemoria(memoria, MAX_TURNOS_MEMORIA);
  const vistos = new Set();
  const candidatos = [];
  for (const turno of turnos) {
    if (!turno || !Array.isArray(turno.entities)) continue;
    for (const entidade of turno.entities) {
      if (!entidade || typeof entidade !== 'object') continue;
      if (entidade.type !== targetType) continue;
      if (!Object.values(ENTIDADES).includes(entidade.type)) continue; // defesa: tipo fora do catalogo real, nunca usado
      if (!referenciaValida(entidade.candidateReference)) continue;
      if (vistos.has(entidade.candidateReference)) continue;
      vistos.add(entidade.candidateReference);
      candidatos.push({ valor: entidade.candidateReference, turno: turno.turn ?? null });
    }
  }
  return candidatos;
}

function baseResultado(overrides) {
  return Object.freeze({
    detected: false,
    expression: null,
    targetType: null,
    candidateReferences: Object.freeze([]),
    selectedReference: null,
    confidence: null,
    resolution: RESOLUTION_ANAFORA.NOT_APPLICABLE,
    source: null,
    provenance: Object.freeze([]),
    ...overrides,
  });
}

/**
 * Produz uma HIPOTESE CONTEXTUAL ESTRUTURADA (aprovacao 053-E) — NUNCA
 * uma resolucao definitiva. Pura: nunca lanca, nunca toca `pb`/banco,
 * nunca muta `structuredUnderstandingAtual`/`memoria` (so le).
 *
 * @param {object} params
 * @param {string} params.mensagem - mensagem atual do usuario (texto cru).
 * @param {object|null} [params.structuredUnderstandingAtual] - Structured
 *   Understanding (053-A/B) da mensagem ATUAL — usado SOMENTE para a
 *   checagem de precedencia da secao 8 (nunca para determinar o
 *   `targetType`, ver cabecalho).
 * @param {object} [params.memoria] - memoria estruturada da sessao
 *   (053-D, forma `{turns:[...]}` ou um objeto de sessao com essa forma
 *   — normalizado via `obterUltimosTurnosDaMemoria`).
 * @param {Date} [params.agora] - instante fixo para o `ts` do provenance.
 * @param {object|null} [params.semanticHypothesis] - Missao 053-H FASE
 *   3.4 (NLU Contextual Assistido) — hipotese semantica JA VALIDADA/
 *   SANITIZADA (`isaNluValidator.js::validarSemanticHypothesis`, FASE
 *   3.1); NUNCA o output bruto de um provider. Opcional — ausente ou
 *   `null` preserva o comportamento anterior a esta subetapa
 *   byte-a-byte. Consultada SOMENTE quando o lexico
 *   (`determinarTargetType`) nao determina nenhum `targetType` (design
 *   aprovado, secao 13) — nunca quando o lexico determina um tipo que
 *   depois nao encontra candidato (o caso "escala dele", achado
 *   central, deliberadamente fora do escopo desta versao, ver
 *   docs/ai/MISSAO-053-H-FASE2-DESIGN.md item 24).
 * @param {string[]} [params.recentEntityTypes] - Missao 053-H FASE 3.4
 *   — OS MESMOS tipos enviados ao NLU em `contextoParaNlu`
 *   (`isaContextBuilder.js::extrairContextoParaNlu`, FASE 3.2), usados
 *   para a checagem de autoconsistencia (design secao 13/18): um
 *   `targetType` sugerido sem correspondencia aqui e sempre descartado.
 * @returns {object} contrato `{detected, expression, targetType,
 *   candidateReferences, selectedReference, confidence, resolution,
 *   source, provenance}` — SEMPRE `Object.freeze`d, NUNCA contem um
 *   campo `resolvedId`. Contrato INALTERADO por esta subetapa — a
 *   assistencia do NLU so muda COMO `targetType` pode ser determinado
 *   em alguns casos (ver `provenance`), nunca a FORMA do resultado.
 */
export function resolverHipoteseContextual(params) {
  const p = params || {};
  const agora = p.agora instanceof Date ? p.agora : new Date();
  const nowIso = agora.toISOString();
  const provenance = [];
  function registrarProvenance(entry) {
    if (provenance.length >= MAX_PROVENANCE_ANAFORA) return;
    provenance.push(Object.freeze({ ...entry, ts: nowIso }));
  }

  const marcador = detectarMarcador(p.mensagem);
  if (!marcador) {
    return baseResultado({});
  }

  let targetType = determinarTargetType(marcador.tokens, marcador.indice);
  registrarProvenance({ field: 'expression', value: marcador.expression, source: SOURCE_ANAFORA.DETERMINISTIC_ANAPHORA });

  if (!targetType) {
    registrarProvenance({ field: 'targetType', value: null, source: SOURCE_ANAFORA.DETERMINISTIC_ANAPHORA });
    // Missao 053-H FASE 3.4 -- hint do NLU SOMENTE aqui (lexico nao
    // determinou nenhum tipo, design aprovado secao 13). O restante do
    // pipeline abaixo (checagem de precedencia da mensagem atual,
    // colecao de candidatos, ambiguidade, selecao) e IDENTICO,
    // independente de `targetType` ter vindo do lexico ou do hint --
    // nenhuma logica nova em nenhum desses passos, exatamente como o
    // design exige ("Anaphora Resolver... permanece responsavel por
    // localizar/filtrar candidatos/determinar ambiguidade/selecionar
    // candidateReference — NLU nunca pula essa etapa").
    const targetTypeDoHint = obterTargetTypeDoHintNlu(p.semanticHypothesis, p.recentEntityTypes);
    if (!targetTypeDoHint) {
      return baseResultado({ detected: true, expression: marcador.expression, provenance: Object.freeze(provenance) });
    }
    targetType = targetTypeDoHint;
    registrarProvenance({
      field: 'targetType',
      value: targetType,
      source: SOURCE_ANAFORA.NLU_ASSISTED_TARGET_TYPE,
      expression: 'lexico nao determinou targetType; hipotese semantica do NLU aceita apos checagem de autoconsistencia contra recentEntityTypes (design 053-H FASE 2, secao 13/18)',
    });
  } else {
    registrarProvenance({ field: 'targetType', value: targetType, source: SOURCE_ANAFORA.DETERMINISTIC_ANAPHORA });
  }

  if (targetTypeJaResolvidoNaMensagemAtual(p.structuredUnderstandingAtual, targetType)) {
    registrarProvenance({ field: 'resolution', value: RESOLUTION_ANAFORA.NOT_APPLICABLE, source: SOURCE_ANAFORA.DETERMINISTIC_ANAPHORA, expression: 'ja resolvido pela mensagem atual — contexto historico nao necessario' });
    return baseResultado({ detected: true, expression: marcador.expression, targetType, provenance: Object.freeze(provenance) });
  }

  const candidatos = coletarCandidatosHistoricos(p.memoria, targetType);
  for (const c of candidatos) {
    registrarProvenance({ field: 'candidateReferences', value: c.valor, source: SOURCE_ANAFORA.SESSION_CONTEXT, reference: c.turno });
  }

  if (candidatos.length === 0) {
    registrarProvenance({ field: 'resolution', value: RESOLUTION_ANAFORA.NOT_FOUND, source: SOURCE_ANAFORA.DETERMINISTIC_ANAPHORA });
    return baseResultado({
      detected: true, expression: marcador.expression, targetType, resolution: RESOLUTION_ANAFORA.NOT_FOUND,
      source: SOURCE_ANAFORA.DETERMINISTIC_ANAPHORA, provenance: Object.freeze(provenance),
    });
  }

  if (candidatos.length > 1) {
    registrarProvenance({ field: 'resolution', value: RESOLUTION_ANAFORA.AMBIGUOUS, source: SOURCE_ANAFORA.DETERMINISTIC_ANAPHORA });
    return baseResultado({
      detected: true,
      expression: marcador.expression,
      targetType,
      candidateReferences: Object.freeze(candidatos.map((c) => c.valor)),
      resolution: RESOLUTION_ANAFORA.AMBIGUOUS,
      source: SOURCE_ANAFORA.DETERMINISTIC_ANAPHORA,
      provenance: Object.freeze(provenance),
    });
  }

  registrarProvenance({ field: 'selectedReference', value: candidatos[0].valor, source: SOURCE_ANAFORA.SESSION_CONTEXT, reference: candidatos[0].turno });
  registrarProvenance({ field: 'resolution', value: RESOLUTION_ANAFORA.RESOLVED_CONTEXTUALLY, source: SOURCE_ANAFORA.DETERMINISTIC_ANAPHORA });
  return baseResultado({
    detected: true,
    expression: marcador.expression,
    targetType,
    candidateReferences: Object.freeze([candidatos[0].valor]),
    selectedReference: candidatos[0].valor,
    confidence: CONFIDENCE.MEDIA,
    resolution: RESOLUTION_ANAFORA.RESOLVED_CONTEXTUALLY,
    source: SOURCE_ANAFORA.DETERMINISTIC_ANAPHORA,
    provenance: Object.freeze(provenance),
  });
}
