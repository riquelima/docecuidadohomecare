// isaStructuredUnderstanding.js — Missao 053-B (NLU Structured Output +
// Structured Understanding).
//
// Agregador PURO e ADITIVO: le valores JA calculados e JA validados pelo
// pipeline existente (`isaCore.js`, ETAPAS 3/3.5/5) e monta o objeto
// Structured Understanding definido no contrato da Missao 053-A
// (`docs/ai/MISSAO-053-A-CONTRATO-STRUCTURED-UNDERSTANDING.md`). Este
// modulo:
//   - NUNCA consulta o banco de dados;
//   - NUNCA chama nenhuma tool/agente/workflow;
//   - NUNCA decide autorizacao/RBAC/politica;
//   - NUNCA preenche `resolvedId` (permanece `null` ate a Entity
//     Resolution real rodar, mais adiante no pipeline, fora deste
//     modulo);
//   - NUNCA move/reimplementa Entity Resolution, Authorization, Decision
//     Engine ou Workflow Engine — so LE o resultado que a ETAPA 3/3.5/5
//     ja produziu.
//
// Fonte de verdade dos enums/decisoes abaixo: contrato 053-A + aprovacao
// 053-B (ver relatorio da subetapa para o texto completo das decisoes).
import { ENTIDADES } from './isaEntity.js';
import { extrairReferenciaDeTexto } from './isaEntityResolution.js';
import { resolverDataStrDaMensagem, ORIGEM_DATA } from './isaRelativeDateResolver.js';

// Mapa ORIGEM_DATA -> texto de `expression` exibido no Structured
// Understanding. Deriva SEMPRE do enum real exportado pelo resolvedor
// (nunca de uma nova varredura de regex sobre o texto, o que poderia
// divergir da deteccao real feita internamente por
// `extrairExpressaoRelativaDoTexto`, que nao e exportada para uso em
// producao fora de `isaRelativeDateResolver.js`).
const EXPRESSAO_POR_ORIGEM = Object.freeze({
  [ORIGEM_DATA.RELATIVA_HOJE]: 'hoje',
  [ORIGEM_DATA.RELATIVA_AMANHA]: 'amanhã',
  [ORIGEM_DATA.RELATIVA_ONTEM]: 'ontem',
});

export const VERSAO_STRUCTURED_UNDERSTANDING = '1';

// `source` — enum FECHADO em 053-A (secao 3), replicado aqui sem
// alteracao. `ROUTING` nao existe como valor separado: `domains` usa
// `LEXICO` porque vem sempre de `isaRouting.js::rotear()`, que e
// deterministico/lexical por natureza (053-A, secao 5, tabela).
export const FONTES = Object.freeze({
  ANTHROPIC_NLU: 'ANTHROPIC_NLU',
  LEXICO: 'LEXICO',
  LEXICO_FALLBACK: 'LEXICO_FALLBACK',
  DETERMINISTIC_RESOLVER: 'DETERMINISTIC_RESOLVER',
  ENTITY_RESOLUTION: 'ENTITY_RESOLUTION',
  SESSION_CONTEXT: 'SESSION_CONTEXT',
  SYSTEM_DEFAULT: 'SYSTEM_DEFAULT',
});

// `confidence` — 053-A fechou o enum em CONFIRMADA/MEDIA/BAIXA (valores
// reais de `isaIntent.js:89,95,102,107`). Durante o diagnostico de 053-B
// foi encontrado um QUARTO valor real, ja existente em producao, nao
// capturado em 053-A: `isaCore.js:709` atribui literalmente
// `confianca: 'NLU'` quando a ETAPA 3.5 substitui o resultado lexico
// pelo NLU. Nao e um valor inventado por este modulo — e o valor REAL
// que `intencao.confianca` ja assume hoje nesse caminho. Registrado
// nesta subetapa como correcao aditiva ao enum de 053-A (nunca removendo
// os 3 valores originais), seguindo a mesma regra de "usar valores reais
// existentes, nunca inventar" ja aplicada as decisoes de `ALTA`/`VERIFY`.
export const CONFIDENCE = Object.freeze({
  CONFIRMADA: 'CONFIRMADA',
  MEDIA: 'MEDIA',
  BAIXA: 'BAIXA',
  NLU: 'NLU',
});

// `resolution` — mapeamento 1:1 de `ESTADOS_RESOLUCAO` (isaEntityResolution.js:90-94)
// + submotivos de FALHOU, exatamente como fechado em 053-A, secao 3.
export const RESOLUTION = Object.freeze({
  PENDING: 'PENDING',
  RESOLVED: 'RESOLVED',
  NOT_FOUND: 'NOT_FOUND',
  AMBIGUOUS: 'AMBIGUOUS',
  UNAUTHORIZED: 'UNAUTHORIZED',
});

export const TIME_TYPES = Object.freeze({ ABSOLUTE: 'ABSOLUTE', RELATIVE: 'RELATIVE' });

// Teto de `provenance` por solicitacao — JUSTIFICATIVA TECNICA (aprovacao
// 053-B exige justificativa nesta subetapa, proibindo reaproveitar
// `MAX_REFERENCIAS=5` de `isaConversationContext.js`, que governa reuso
// de referencia ENTRE TURNOS, um problema diferente de tamanho de
// provenance DENTRO de um unico turno/solicitacao).
//
// Derivacao, a partir do schema fechado em 053-A (nunca um numero
// arbitrario):
//   - `intent`: no maximo 1 entrada "valor final" + 1 entrada de
//     conflito (quando NLU substitui o lexico) = 2
//   - `operation`: mesma logica de `intent` = 2
//   - `domains`: sempre exatamente 1 fonte (`isaRouting.js::rotear`,
//     nunca disputado por duas fontes) = 1
//   - `time`: sempre exatamente 1 fonte (`DETERMINISTIC_RESOLVER`,
//     nunca disputado) = 1
//   - `entities[]`: ate 2 entradas por tipo de entidade (uma para
//     `type`, outra para `candidateReference`) x 8 tipos hoje
//     cadastrados em `ENTIDADES` (isaEntity.js:35-44) = 16, mais 1
//     entrada de conflito agregada no nivel do array (nunca por tipo,
//     para nao multiplicar) = 17
//   Subtotal exato do pior caso hoje possivel: 2 + 2 + 1 + 1 + 17 = 23.
// Teto adotado: 32 (arredondado para cima com ~40% de margem sobre o
// pior caso hoje calculavel, cobrindo evolucao incremental do schema sem
// exigir mudar a constante a cada ajuste pequeno; nunca ilimitado).
// Excedente e truncado, nunca lancado como erro (fail-closed): os
// campos principais do objeto NUNCA sao afetados pelo truncamento, so o
// HISTORICO forense adicional alem do teto — sinalizado explicitamente
// por `provenanceTruncated: true` (campo aditivo, nunca presente em
// silencio).
export const MAX_PROVENANCE_ENTRIES = 32;

function normalizarCandidateReference(texto) {
  if (typeof texto !== 'string') return null;
  const limpo = texto.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  return limpo.length > 0 ? limpo : null;
}

/**
 * Constroi o objeto Structured Understanding (Missao 053-A/B).
 *
 * NUNCA lanca — em qualquer entrada incompleta/inesperada, produz o
 * objeto mais conservador possivel (equivalente ao "Exemplo 3" do
 * contrato 053-A: intent DESCONHECIDA, arrays vazios), nunca undefined.
 *
 * @param {object} params
 * @param {string} params.correlationId - mesmo correlationId ja gerado
 *   pelo canal (`autorizacaoIsa.correlationId`).
 * @param {string} params.mensagem - `envelope.message` cru (usado
 *   apenas para as DUAS chamadas deterministicas adicionais definidas
 *   abaixo — nunca para nenhuma nova classificacao/decisao).
 * @param {Date} [params.agora] - instante fixo usado nas chamadas
 *   deterministicas (time/candidateReference) E nos timestamps de
 *   `provenance` desta construcao — evita duas chamadas independentes a
 *   `new Date()` divergirem entre si (mesmo instante para tudo que este
 *   modulo produz). Default: `new Date()`.
 * @param {object} params.lexico - baseline PURAMENTE lexico, capturado
 *   em `isaCore.js` ANTES da ETAPA 3.5 (NLU) rodar/substituir nada.
 * @param {object} params.lexico.intent - retorno de `classificarIntencao`.
 * @param {string[]} params.lexico.entities - retorno de `classificarEntidades`.
 * @param {string[]} params.lexico.operations - retorno de `classificarOperacoes`.
 * @param {object} params.final - valores FINAIS que o restante do
 *   pipeline de fato usa (identicos a `intencao`/`entidadesDetectadas`/
 *   `operacoesDetectadas` logo apos a ETAPA 3.5 em `isaCore.js` — podem
 *   ser os mesmos objetos de `lexico` quando NLU nao substituiu nada).
 * @param {object} params.final.intent
 * @param {string[]} params.final.entities
 * @param {string[]} params.final.operations
 * @param {object|null} params.nlu - `{ resultadoNlu, structuredRequest }`
 *   exatamente como calculados na ETAPA 3.5; `null`/campos `null` quando
 *   `opts.usarNlu` nao foi ativado nesta solicitacao.
 * @param {string[]} params.domains - dominios ja roteados
 *   (`decisaoRoteamento.destinos.map(d => d.dominio)`, ETAPA 5,
 *   `isaRouting.js::rotear`) — nunca calculado de novo aqui.
 * @returns {object} Structured Understanding (ver 053-A secao 1), sempre
 *   `Object.freeze`d (incluindo sub-objetos relevantes), nunca `null`.
 */
export function construirStructuredUnderstanding(params) {
  const p = params || {};
  const correlationId = p.correlationId || null;
  const mensagem = typeof p.mensagem === 'string' ? p.mensagem : '';
  const agora = p.agora instanceof Date ? p.agora : new Date();
  const nowIso = agora.toISOString();

  const lexico = p.lexico || {};
  const final = p.final || {};
  const nlu = p.nlu || {};
  const domains = Array.isArray(p.domains) ? p.domains : [];

  const finalIntent = final.intent || { intent: 'DESCONHECIDA', origem: 'LEXICAL', confianca: CONFIDENCE.BAIXA };
  const lexicoIntent = lexico.intent || finalIntent;
  const finalEntities = Array.isArray(final.entities) ? final.entities : [];
  const lexicoEntities = Array.isArray(lexico.entities) ? lexico.entities : finalEntities;
  const finalOperations = Array.isArray(final.operations) ? final.operations : [];
  const lexicoOperations = Array.isArray(lexico.operations) ? lexico.operations : finalOperations;

  // NLU foi de fato TENTADO nesta solicitacao (opts.usarNlu === true),
  // independente do resultado — distingue LEXICO (NLU nunca tentado) de
  // LEXICO_FALLBACK (NLU tentado, mas rejeitado/indisponivel/invalido).
  const nluTentado = Boolean(nlu && nlu.resultadoNlu);
  // O pipeline (isaCore.js, ETAPA 3.5) so substitui intent/entities/
  // operations quando o NLU retornou OK e nao pediu esclarecimento — a
  // MESMA condicao e refletida aqui lendo `finalIntent.origem`, em vez
  // de recalcula-la, para nunca divergir da decisao ja tomada pelo
  // pipeline (fonte unica da verdade).
  const nluGanhou = finalIntent.origem === 'NLU';

  const provenance = [];
  const unknownFields = [];
  let provenanceTruncated = false;
  function registrarProvenance(entry) {
    if (provenance.length >= MAX_PROVENANCE_ENTRIES) {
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

  // --- intent ---------------------------------------------------------
  const intentSource = nluGanhou
    ? FONTES.ANTHROPIC_NLU
    : (nluTentado ? FONTES.LEXICO_FALLBACK : FONTES.LEXICO);
  const intent = Object.freeze({
    value: finalIntent.intent,
    source: intentSource,
    confidence: finalIntent.confianca,
  });
  registrarProvenance({ field: 'intent', value: intent.value, source: intent.source });
  // Caso 4 do merge (conflito NLU-vs-lexico): a DECISAO em si ja foi
  // tomada pelo pipeline (ETAPA 3.5 de isaCore.js — tudo-ou-nada, nunca
  // re-decidida aqui); este modulo apenas REGISTRA, para auditoria e
  // explicabilidade, qual teria sido o valor lexico quando ele diverge
  // do valor final vencedor.
  if (nluGanhou && lexicoIntent.intent && lexicoIntent.intent !== intent.value) {
    registrarProvenance({
      field: 'intent',
      value: lexicoIntent.intent,
      source: FONTES.LEXICO,
      expression: 'CONFLITO (nao aplicado): NLU substituiu o valor lexico — regra ja aplicada em isaCore.js ETAPA 3.5 (NLU OK + !clarificationNeeded => NLU sempre prevalece); entrada mantida so para auditoria.',
    });
  }

  // --- entities ---------------------------------------------------------
  // candidateReference: SEMPRE via extracao lexica deterministica
  // (`extrairReferenciaDeTexto`, ja exportada, chamada aqui pela SEGUNDA
  // vez de forma aditiva — a chamada REAL usada por Entity Resolution
  // continua exatamente onde esta, dentro de isaEntityResolution.js, sem
  // ser movida). Decisao explicita desta subetapa (ver relatorio, secao
  // CANDIDATE REFERENCE): a Anthropic Messages API (isaNluProviderAnthropic.js)
  // so retorna `entities` como array de NOMES DE TIPO hoje — nunca texto
  // candidato — e `isaNluValidator.js` descarta qualquer elemento que
  // nao seja string antes mesmo de chegar aqui. Por isso,
  // `candidateReference` sourced de ANTHROPIC_NLU esta APROVADO EM
  // PRINCIPIO (aprovacao 053-B) mas e ESTRUTURALMENTE INALCANCAVEL hoje
  // sem alterar aquele arquivo (fora do escopo desta subetapa) — nao
  // implementado como caminho morto especulativo, para nao violar "nao
  // invente capacidades".
  const candidateReferenceLexico = normalizarCandidateReference(extrairReferenciaDeTexto(mensagem));
  const entitiesSource = nluGanhou
    ? FONTES.ANTHROPIC_NLU
    : (nluTentado ? FONTES.LEXICO_FALLBACK : FONTES.LEXICO);
  const entityConfidence = nluGanhou ? CONFIDENCE.NLU : finalIntent.confianca;

  // Regra de validacao 2 (053-A, secao 4): valor fora do enum declarado
  // nunca e aceito como string livre — defesa em profundidade (o valor
  // ja deveria ter sido filtrado por `isaNluValidator.js`/`isaEntity.js`
  // antes de chegar aqui; este filtro nunca deveria remover nada na
  // pratica, mas nunca confia apenas na camada anterior).
  finalEntities
    .filter((tipo) => !Object.values(ENTIDADES).includes(tipo))
    .forEach((tipo) => unknownFields.push(`entities[].type=${String(tipo)}`));

  const entities = finalEntities
    .filter((tipo) => Object.values(ENTIDADES).includes(tipo))
    .map((tipo) => {
      registrarProvenance({ field: `entities[${tipo}].type`, value: tipo, source: entitiesSource });
      if (candidateReferenceLexico) {
        registrarProvenance({
          field: `entities[${tipo}].candidateReference`,
          value: candidateReferenceLexico,
          source: FONTES.LEXICO,
          reference: candidateReferenceLexico,
        });
      }
      return Object.freeze({
        type: tipo,
        candidateReference: candidateReferenceLexico,
        // Regra de validacao 3 (053-A, secao 4) e imutabilidade (regra
        // 6): `resolvedId` SO pode ser preenchido por
        // `source: ENTITY_RESOLUTION`, que roda depois deste modulo —
        // aqui e SEMPRE `null`, sem excecao.
        resolvedId: null,
        source: candidateReferenceLexico ? FONTES.LEXICO : entitiesSource,
        confidence: entityConfidence,
        resolution: RESOLUTION.PENDING,
      });
    });

  // Conflito de conjunto (NLU produziu tipos diferentes do que o lexico
  // teria produzido) — 1 entrada agregada, nunca por tipo (respeita o
  // teto de provenance).
  if (nluGanhou) {
    const setFinal = new Set(finalEntities);
    const soLexico = lexicoEntities.filter((t) => !setFinal.has(t));
    if (soLexico.length > 0) {
      registrarProvenance({
        field: 'entities',
        value: soLexico.join(','),
        source: FONTES.LEXICO,
        expression: 'CONFLITO (nao aplicado): tipos que o lexico detectou e o NLU nao mencionou — mantidos fora de entities[] porque o pipeline (ETAPA 3.5) ja decidiu usar o array do NLU por inteiro; registrado so para auditoria.',
      });
    }
  }

  // --- domains ---------------------------------------------------------
  // Sempre e somente de isaRouting.js::rotear() (053-A, secao 3/5) —
  // nunca do NLU, que nao tem campo de dominio na saida hoje.
  registrarProvenance({ field: 'domains', value: domains.join(','), source: FONTES.LEXICO });

  // --- time --------------------------------------------------------------
  // Chamada ADITIVA (segunda chamada) da MESMA funcao pura ja usada pela
  // camada de canal (`isaConversationalApi.js`) — nunca reimplementada,
  // nunca move a chamada real. Usa o MESMO `agora` do restante desta
  // construcao (parametro `params.agora`), eliminando a divergencia
  // teorica entre duas chamadas independentes a `new Date()` perto da
  // virada de um dia.
  let time = null;
  if (mensagem) {
    const resolvido = resolverDataStrDaMensagem(mensagem, { agora });
    // `resolvido.origem` (ORIGEM_DATA) distingue RELATIVA_HOJE/
    // RELATIVA_AMANHA/RELATIVA_ONTEM/ABSOLUTA_TEXTO/FALLBACK_HOJE — esse
    // detalhe fica em `provenance` (conforme 053-A, secao 1, nota do
    // campo `time`), nao duplicado no campo `time` em si.
    const eAbsoluta = resolvido.origem === ORIGEM_DATA.ABSOLUTA_TEXTO;
    const expressaoRelativa = EXPRESSAO_POR_ORIGEM[resolvido.origem] || null;
    // FALLBACK_HOJE (nenhuma data absoluta OU relativa reconhecida no
    // texto) nao e informacao de tempo REAL da mensagem — nao populamos
    // `time` nesse caso (equivalente ao Exemplo 2/3 do contrato 053-A,
    // `"time": null`), para nao inventar que o usuario mencionou uma
    // data quando na verdade so o fallback interno do resolvedor rodou.
    if (eAbsoluta || expressaoRelativa) {
      time = Object.freeze({
        type: eAbsoluta ? TIME_TYPES.ABSOLUTE : TIME_TYPES.RELATIVE,
        expression: eAbsoluta ? null : expressaoRelativa,
        resolvedDate: resolvido.dataStr,
        source: FONTES.DETERMINISTIC_RESOLVER,
      });
      registrarProvenance({
        field: 'dataStr',
        value: resolvido.dataStr,
        source: FONTES.DETERMINISTIC_RESOLVER,
        expression: eAbsoluta ? null : expressaoRelativa,
      });
    }
  }

  // --- operation -----------------------------------------------------
  // 053-A, secao 5: `operation.value` = primeiro elemento do array final
  // (ordem deterministica: CATALOGO_OPERACOES para LEXICO, ordem de
  // retorno ja validada por OPERATIONS_VALIDAS para ANTHROPIC_NLU) —
  // `null` quando o array final estiver vazio (ex.: "verificar", que nao
  // tem equivalente em OPERACOES hoje — 053-A/053-B, decisao confirmada).
  const operationSource = finalOperations.length === 0
    ? null
    : (nluGanhou ? FONTES.ANTHROPIC_NLU : (nluTentado ? FONTES.LEXICO_FALLBACK : FONTES.LEXICO));
  const operation = Object.freeze({
    value: finalOperations.length > 0 ? finalOperations[0] : null,
    source: operationSource,
  });
  if (operation.value !== null) {
    registrarProvenance({ field: 'operation', value: operation.value, source: operation.source });
    if (nluGanhou && lexicoOperations.length > 0 && lexicoOperations[0] !== operation.value) {
      registrarProvenance({
        field: 'operation',
        value: lexicoOperations[0],
        source: FONTES.LEXICO,
        expression: 'CONFLITO (nao aplicado): valor lexico alternativo, substituido pelo NLU na ETAPA 3.5; mantido so para auditoria.',
      });
    }
  }

  // --- clarificationNeeded / ambiguity ------------------------------
  // Este modulo so roda (ver isaCore.js) quando o curto-circuito de
  // esclarecimento do NLU (`structuredRequest.clarificationNeeded`) NAO
  // foi acionado (esse ramo retorna mais cedo, antes da ETAPA 5). Logo,
  // aqui e sempre `false` na pratica hoje — calculado de forma
  // defensiva, nunca hardcoded, para continuar correto se um chamador
  // futuro decidir construir o SU em outro ponto do pipeline.
  const clarificationNeeded = Boolean(nlu && nlu.structuredRequest && nlu.structuredRequest.clarificationNeeded);

  // `ambiguity`: maquinaria de deteccao multi-referencia ainda nao
  // existe (053-A, secao 9, Exemplo 4; deferido para 053-D/E) — sempre
  // vazio nesta subetapa, exatamente como o contrato ja previa.
  const ambiguity = [];

  // `unknownFields`: por esta altura do pipeline, `structuredRequest` JA
  // passou pela allowlist/denylist fail-closed de `isaNluValidator.js`
  // (que roda ANTES deste modulo, dentro de `isaNluAdapter.js`) — na
  // pratica nenhum campo desconhecido deveria sobreviver ate aqui. A
  // UNICA populacao real nesta subetapa e a defesa em profundidade do
  // filtro de `entities[].type` acima (nunca deveria disparar, mas nunca
  // confia soh na camada anterior).

  return Object.freeze({
    version: VERSAO_STRUCTURED_UNDERSTANDING,
    correlationId,
    intent,
    entities: Object.freeze(entities),
    domains: Object.freeze([...domains]),
    time,
    operation,
    clarificationNeeded,
    ambiguity: Object.freeze(ambiguity),
    unknownFields: Object.freeze(unknownFields),
    provenance: Object.freeze(provenance),
    provenanceTruncated,
  });
}
