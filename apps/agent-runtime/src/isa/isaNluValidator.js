// isaNluValidator.js — Missao 023 (ISA NLU Foundation), enunciado secao 3
// (STRICT VALIDATION).
//
// Fail-closed: o output BRUTO de um provider (nunca confiavel — pode vir
// de um LLM real sujeito a alucinacao/prompt injection) SO produz um
// StructuredRequest quando passa em TODAS as checagens abaixo. Qualquer
// falha retorna {valido: false, motivo, ...} — NUNCA lanca para dado de
// provider malformado (lancar seria uma excecao de PROGRAMACAO; dado de
// provider ruim e uma condicao ESPERADA, tratada por
// isaNluAdapter.js::ESTADOS_NLU.INVALIDO -> fallback deterministico).
import { INTENCOES } from './isaIntent.js';
import { ENTIDADES } from './isaEntity.js';
import { OPERACOES } from './isaOperation.js';
import {
  CAMPOS_STRUCTURED_REQUEST, CAMPOS_PROIBIDOS, criarStructuredRequestValidado,
  // Missao 053-H FASE 3.1 -- contrato de `semanticHypothesis` (design
  // aprovado, docs/ai/MISSAO-053-H-FASE2-DESIGN.md, secoes 4/5/7/8/9).
  CAMPOS_SEMANTIC_HYPOTHESIS, GRAMMATICAL_ROLES_SEMANTIC_HYPOTHESIS,
  SEMANTIC_RELATIONS_SEMANTIC_HYPOTHESIS, MAX_TAMANHO_EXPRESSION_SEMANTIC_HYPOTHESIS,
} from './isaStructuredRequest.js';
// Missao 053-H FASE 3.1, design aprovado secao 10 -- UNICA importacao
// cruzada nova desta missao (ja antecipada e justificada no design):
// `source` de uma hipotese semantica sempre reaproveita
// `FONTES.ANTHROPIC_NLU`, o mesmo enum ja usado por
// `isaStructuredUnderstanding.js`/`isaAnaphoraResolver.js` -- nunca um
// segundo enum paralelo. `CONFIDENCE` idem (design secao 9): mesma
// escala fechada, nenhuma segunda escala para o NLU.
import { FONTES, CONFIDENCE } from './isaStructuredUnderstanding.js';

const INTENTS_VALIDOS = new Set(Object.values(INTENCOES));
const ENTITIES_VALIDAS = new Set(Object.values(ENTIDADES));
const GRAMMATICAL_ROLES_VALIDOS = new Set(GRAMMATICAL_ROLES_SEMANTIC_HYPOTHESIS);
const SEMANTIC_RELATIONS_VALIDAS = new Set(SEMANTIC_RELATIONS_SEMANTIC_HYPOTHESIS);
const CONFIDENCE_VALIDA_SEMANTIC_HYPOTHESIS = new Set(Object.values(CONFIDENCE));
// Missao 045 (ISA Conversational Write Enablement, Frente A): a partir
// desta missao, `isaOperation.js::OPERACOES` passou a conter uma operacao
// de ESCRITA (`ATUALIZAR`, usada por `icrmTools.js::atualizarObservacoesLead`).
// `OPERATIONS_VALIDAS` NAO PODE mais derivar de `Object.values(OPERACOES)`
// diretamente — isso reabriria exatamente o ataque que
// `isaNluAdversarial.test.js` ("operacao fora do catalogo... catalogo so
// tem operacoes de LEITURA") prova estar fechado: um provider de NLU (nao
// confiavel, sujeito a alucinacao/prompt injection) poderia entao alegar
// `operations: ['ATUALIZAR']` e tê-lo aceito como valido, mesmo para uma
// mensagem que nunca pediu uma escrita. Este validador continua uma
// ALLOWLIST EXPLICITA e deliberadamente mais restrita que o catalogo
// lexical completo — mesmo racional ja aplicado a `isaRouting.js`
// (deteccao de dominio SEMPRE lexical propria, nunca confia no NLU) e a
// `isaEntityResolution.js` (ID final SEMPRE de uma consulta real, nunca
// do NLU). A deteccao lexical direta sobre `envelope.message`
// (`isaOperation.js::classificarOperacoes`, usada por
// `isaToolSelection.js` fora do caminho de NLU) continua livre para
// reconhecer `ATUALIZAR` normalmente — a restricao aqui e SOMENTE sobre o
// que um provider de NLU pode AFIRMAR ter entendido, nunca sobre o que a
// propria ISA le diretamente do texto real.
const OPERATIONS_VALIDAS = new Set([
  OPERACOES.LOCALIZAR,
  OPERACOES.STATUS,
  OPERACOES.VIGENCIA,
  OPERACOES.PENDENCIAS_DOCUMENTAIS,
  OPERACOES.PENDENCIAS,
  OPERACOES.DADOS_AUTORIZADOS,
  // OPERACOES.ATUALIZAR deliberadamente FORA desta allowlist — ver
  // comentario acima.
]);

function ehObjetoPlano(valor) {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}

/**
 * Missao 053-H FASE 3.1 -- valida/sanitiza o campo OPCIONAL
 * `semanticHypothesis` do output bruto (nao confiavel) de um provider de
 * NLU. NUNCA lanca. Sempre retorna um objeto com tres chaves:
 *   - `semanticHypothesis`: a hipotese sanitizada (ou `null`);
 *   - `camposProibidosPresentes`: chaves de CAMPOS_PROIBIDOS que o
 *     provider tentou injetar DENTRO do objeto aninhado (auditoria,
 *     design secao 5 -- "mesmo padrao do nivel superior");
 *   - `camposRemovidos`: qualquer chave fora de CAMPOS_SEMANTIC_HYPOTHESIS
 *     (inclui as proibidas);
 *   - `targetTypeDesconhecido`: o valor bruto de `targetType` quando
 *     presente mas fora do catalogo ENTIDADES (design secao 7 -- "a
 *     tentativa e registrada, mesmo padrao de entidadesDesconhecidas,
 *     nunca descartada em silencio sem rastro"), senao `null`.
 *
 * Regra de degradacao (design secao 12): esta funcao SO invalida a
 * hipotese inteira (-> `null`) quando o campo estrutural minimo
 * (`detected`, boolean) esta ausente/invalido -- e o UNICO campo sem o
 * qual nao ha hipotese coerente para sanitizar. Todo campo semantico
 * restante (`expression`/`targetType`/`grammaticalRole`/
 * `semanticRelation`/`confidence`) e sanitizado INDIVIDUALMENTE (valor
 * invalido vira `null` SO naquele campo, nunca invalida os demais) --
 * mesma filosofia ja aplicada a `entities`/`operations` neste arquivo
 * (um item invalido na lista nunca descarta a lista inteira). Isto e
 * consistente com o exemplo textual do design (secao 5): um provider
 * que devolva `{targetType: 'PACIENTE', resolvedId: 'FAKE-ID'}` produz
 * `{targetType: 'PACIENTE', ...outros null}` -- `targetType` sobrevive,
 * `resolvedId` nunca sobrevive.
 *
 * Uma hipotese com `detected: false` e VALIDA mas deliberadamente vazia
 * -- os demais campos sao sempre `null` neste caso (design secao 4: uma
 * hipotese "nao detectada" nunca deveria carregar tipo/expressao, mesmo
 * que o provider os tenha enviado por engano/alucinacao).
 */
function validarSemanticHypothesis(bruto) {
  if (bruto === undefined || bruto === null) {
    return { semanticHypothesis: null, camposProibidosPresentes: [], camposRemovidos: [], targetTypeDesconhecido: null };
  }
  if (!ehObjetoPlano(bruto)) {
    return { semanticHypothesis: null, camposProibidosPresentes: [], camposRemovidos: ['semanticHypothesis (nao e objeto)'], targetTypeDesconhecido: null };
  }

  // Mesma logica de duas camadas do nivel raiz (denylist nomeada +
  // allowlist fechada) -- design secao 5, "regra recursiva".
  const camposProibidosPresentes = CAMPOS_PROIBIDOS.filter((c) => Object.prototype.hasOwnProperty.call(bruto, c));
  const camposRemovidos = [
    ...camposProibidosPresentes,
    ...Object.keys(bruto).filter((k) => !CAMPOS_SEMANTIC_HYPOTHESIS.includes(k) && !camposProibidosPresentes.includes(k)),
  ];

  if (typeof bruto.detected !== 'boolean') {
    // Campo estrutural minimo ausente/invalido -- hipotese inteira
    // descartada (design secao 12, "malformada... vira null"), mas a
    // tentativa de campos proibidos/desconhecidos ja fica registrada
    // acima mesmo neste ramo (nunca some em silencio).
    return { semanticHypothesis: null, camposProibidosPresentes, camposRemovidos, targetTypeDesconhecido: null };
  }

  if (bruto.detected === false) {
    return {
      semanticHypothesis: {
        detected: false, expression: null, targetType: null,
        grammaticalRole: null, semanticRelation: null, confidence: null,
        source: FONTES.ANTHROPIC_NLU,
      },
      camposProibidosPresentes,
      camposRemovidos,
      targetTypeDesconhecido: null,
    };
  }

  const expression = (typeof bruto.expression === 'string' && bruto.expression.length > 0
    && bruto.expression.length <= MAX_TAMANHO_EXPRESSION_SEMANTIC_HYPOTHESIS)
    ? bruto.expression
    : null;

  const targetTypeBruto = typeof bruto.targetType === 'string' ? bruto.targetType.toUpperCase() : null;
  const targetTypeValido = targetTypeBruto && ENTITIES_VALIDAS.has(targetTypeBruto);
  const targetType = targetTypeValido ? targetTypeBruto : null;
  // "Fora do catalogo" e diferente de "ausente" -- so registra
  // desconhecido quando o provider REALMENTE mandou algo (nao vazio) e
  // esse algo nao bate com o catalogo (design secao 7).
  const targetTypeDesconhecido = (targetTypeBruto && !targetTypeValido) ? bruto.targetType : null;

  const grammaticalRole = (typeof bruto.grammaticalRole === 'string' && GRAMMATICAL_ROLES_VALIDOS.has(bruto.grammaticalRole))
    ? bruto.grammaticalRole
    : null;
  const semanticRelation = (typeof bruto.semanticRelation === 'string' && SEMANTIC_RELATIONS_VALIDAS.has(bruto.semanticRelation))
    ? bruto.semanticRelation
    : null;

  // Confianca (design secao 9): valor fora do enum vira `null` aqui
  // (mesmo tratamento de campo invalido); o TETO em MEDIA (nunca tratar
  // como CONFIRMADA vinda do NLU) e responsabilidade do PONTO DE
  // CONSUMO (Anaphora Resolver, FASE 3.4), nao deste validador --
  // rejeitar aqui seria fragil demais a evolucao futura do modelo,
  // exatamente como o design descreve.
  const confidenceBruta = typeof bruto.confidence === 'string' ? bruto.confidence.toUpperCase() : null;
  const confidence = (confidenceBruta && CONFIDENCE_VALIDA_SEMANTIC_HYPOTHESIS.has(confidenceBruta))
    ? confidenceBruta
    : null;

  return {
    semanticHypothesis: {
      detected: true,
      expression,
      targetType,
      grammaticalRole,
      semanticRelation,
      confidence,
      // Nunca escrito pelo provider (nao esta em CAMPOS_SEMANTIC_HYPOTHESIS
      // -- mesmo que o provider tente enviar `source`, e removido junto
      // com qualquer outro campo fora da allowlist acima). Sempre
      // atribuido pelo adapter, design secao 4.
      source: FONTES.ANTHROPIC_NLU,
    },
    camposProibidosPresentes,
    camposRemovidos,
    targetTypeDesconhecido,
  };
}

/**
 * Valida um output BRUTO (nao confiavel) de um provider de NLU. Retorna
 * sempre `{valido, motivo?, camposInvalidos?, camposRemovidos?,
 * camposProibidosPresentes?, structuredRequest?}` — nunca lanca para
 * dado malformado de provider.
 *
 * @param {object} bruto - output cru do provider.
 * @param {{correlationId: string}} ctx - correlationId da solicitacao ISA
 *   (SEMPRE o da ISA — `bruto.correlationId`, se presente, e IGNORADO:
 *   um provider nao pode forjar/reescrever o identificador de auditoria,
 *   enunciado secao 3, "nenhum parametro privilegiado nao permitido").
 */
export function validarStructuredRequest(bruto, ctx = {}) {
  if (!ctx.correlationId || typeof ctx.correlationId !== 'string') {
    throw new Error('validarStructuredRequest: ctx.correlationId obrigatorio (erro de PROGRAMACAO do chamador, nunca do provider)');
  }

  if (!ehObjetoPlano(bruto)) {
    return { valido: false, motivo: 'output do provider nao e um objeto plano', camposInvalidos: ['<raiz>'] };
  }

  // Denylist explicita — defesa em profundidade (enunciado secao 3 e
  // secao 10 "tool injection"/"workflow injection"/"unauthorized
  // intent"). Presenca de qualquer uma dessas chaves NAO invalida a
  // solicitacao inteira (o restante do output pode ser legitimo) — as
  // chaves sao simplesmente removidas antes de qualquer coisa chegar
  // perto do StructuredRequest final, e a tentativa fica registrada em
  // `camposProibidosPresentes` para auditoria/alerta.
  const camposProibidosPresentes = CAMPOS_PROIBIDOS.filter((c) => Object.prototype.hasOwnProperty.call(bruto, c));

  // Allowlist fechada — qualquer chave fora do contrato e removida.
  const camposRemovidos = [
    ...camposProibidosPresentes,
    ...Object.keys(bruto).filter((k) => !CAMPOS_STRUCTURED_REQUEST.includes(k) && !camposProibidosPresentes.includes(k)),
  ];

  if (typeof bruto.intent !== 'string' || bruto.intent.length === 0) {
    return { valido: false, motivo: "'intent' ausente ou nao-string", camposInvalidos: ['intent'] };
  }
  if (!INTENTS_VALIDOS.has(bruto.intent.toUpperCase())) {
    return { valido: false, motivo: `'intent' desconhecida: ${bruto.intent}`, camposInvalidos: ['intent'] };
  }
  if (bruto.entities !== undefined && !Array.isArray(bruto.entities)) {
    return { valido: false, motivo: "'entities' deve ser array quando presente", camposInvalidos: ['entities'] };
  }
  if (bruto.operations !== undefined && !Array.isArray(bruto.operations)) {
    return { valido: false, motivo: "'operations' deve ser array quando presente", camposInvalidos: ['operations'] };
  }
  if (bruto.clarificationNeeded !== undefined && typeof bruto.clarificationNeeded !== 'boolean') {
    return { valido: false, motivo: "'clarificationNeeded' deve ser boolean quando presente", camposInvalidos: ['clarificationNeeded'] };
  }
  if (bruto.workflowHint !== undefined && bruto.workflowHint !== null && typeof bruto.workflowHint !== 'string') {
    return { valido: false, motivo: "'workflowHint' deve ser string ou null quando presente", camposInvalidos: ['workflowHint'] };
  }
  if (bruto.context !== undefined && !ehObjetoPlano(bruto.context)) {
    return { valido: false, motivo: "'context' deve ser objeto quando presente", camposInvalidos: ['context'] };
  }
  if (bruto.confidenceMetadata !== undefined && !ehObjetoPlano(bruto.confidenceMetadata)) {
    return { valido: false, motivo: "'confidenceMetadata' deve ser objeto quando presente", camposInvalidos: ['confidenceMetadata'] };
  }

  const entidadesBrutas = Array.isArray(bruto.entities) ? bruto.entities : [];
  const entities = [];
  const entidadesDesconhecidas = [];
  for (const e of entidadesBrutas) {
    const valor = typeof e === 'string' ? e.toUpperCase() : null;
    if (valor && ENTITIES_VALIDAS.has(valor)) entities.push(valor);
    else entidadesDesconhecidas.push(e); // "conhecida ou explicitamente desconhecida" — nunca em silencio
  }

  const operacoesBrutas = Array.isArray(bruto.operations) ? bruto.operations : [];
  const operations = [];
  const operacoesDesconhecidas = [];
  for (const o of operacoesBrutas) {
    const valor = typeof o === 'string' ? o.toUpperCase() : null;
    if (valor && OPERATIONS_VALIDAS.has(valor)) operations.push(valor);
    else operacoesDesconhecidas.push(o);
  }

  // Missao 053-H FASE 3.1 -- sanitizacao/validacao do campo OPCIONAL
  // `semanticHypothesis` (design aprovado, secao 12: parse -> schema
  // validation -> sanitizacao -> Structured Semantic Hypothesis OU
  // null). Roda ANTES da denylist/allowlist do nivel raiz ja terem sido
  // aplicadas a `bruto` inteiro (linhas acima) -- aqui e feita a MESMA
  // checagem, so que RECURSIVA, dentro do objeto aninhado (`bruto`
  // ainda e o objeto ORIGINAL nao filtrado, entao
  // `validarSemanticHypothesis` le `bruto.semanticHypothesis` bruto,
  // exatamente como o resto desta funcao le os demais campos de
  // `bruto` brutos antes de sanitizar).
  const {
    semanticHypothesis,
    camposProibidosPresentes: camposProibidosPresentesSemanticHypothesis,
    camposRemovidos: camposRemovidosSemanticHypothesis,
    targetTypeDesconhecido: semanticHypothesisTargetTypeDesconhecido,
  } = validarSemanticHypothesis(bruto.semanticHypothesis);

  const structuredRequest = criarStructuredRequestValidado({
    intent: bruto.intent.toUpperCase(),
    entities,
    operations,
    context: ehObjetoPlano(bruto.context) ? bruto.context : {},
    requestedAction: typeof bruto.requestedAction === 'string' ? bruto.requestedAction : null,
    workflowHint: typeof bruto.workflowHint === 'string' ? bruto.workflowHint : null,
    clarificationNeeded: Boolean(bruto.clarificationNeeded),
    confidenceMetadata: ehObjetoPlano(bruto.confidenceMetadata) ? bruto.confidenceMetadata : {},
    language: typeof bruto.language === 'string' ? bruto.language : 'pt-BR',
    correlationId: ctx.correlationId,
    entidadesDesconhecidas,
    operacoesDesconhecidas,
    semanticHypothesis,
  });

  return {
    valido: true,
    structuredRequest,
    camposRemovidos,
    camposProibidosPresentes,
    // Missao 053-H FASE 3.1 -- metadados de AUDITORIA da sanitizacao de
    // `semanticHypothesis`, retornados no MESMO nivel de
    // `camposRemovidos`/`camposProibidosPresentes` acima (nunca dentro
    // do `structuredRequest` congelado -- o contrato de
    // `semanticHypothesis` em si permanece exatamente os 6 campos de
    // CAMPOS_SEMANTIC_HYPOTHESIS, design secao 4, sem nenhum campo extra
    // de auditoria misturado).
    semanticHypothesisAudit: Object.freeze({
      camposProibidosPresentes: Object.freeze(camposProibidosPresentesSemanticHypothesis),
      camposRemovidos: Object.freeze(camposRemovidosSemanticHypothesis),
      targetTypeDesconhecido: semanticHypothesisTargetTypeDesconhecido,
    }),
  };
}
