// channelResponse.js — Missao 012 (Omnichannel Foundation), secao 7:
// RESPONSE (contrato de SAIDA do canal).
//
// Traduz o resultado interno da ISA (Missao 011, `isaCore.processarSolicitacao`
// + `isaResponse.consolidarResposta`) — ou um desfecho que nem chegou a
// ISA (auth negada, duplicata, rate limit, entrada de canal invalida) —
// num unico contrato de saida estavel, independente de canal (enunciado:
// "o adaptador do canal converte a resposta para seu formato" — ou seja,
// ESTE contrato e o formato comum; cada adaptador so faz a traducao final
// para HTTP/JSON, texto de WhatsApp, etc., nunca o inverso).
//
// Contrato de saida (enunciado secao 7): messageId, correlationId, status,
// response, actions, approvals, errors, audit reference.
//
// Missao 026 (Response Integrity + Business Outcome Semantics, PD-57,
// enunciado secao 5 — CHANNEL RESPONSE): ate esta missao, `actions` (via
// `resposta.confirmados`) e `response.mensagem` (via `resumoLegivel`)
// eram a UNICA leitura de `resposta` — nunca refletiam corretamente um
// resultado de dominio negativo (PD-56) nem um workflow (PD-57, porque
// `isaCore.js` sempre devolvia `confirmados: []` para workflows). Com
// `isaResponse.js`/`isaCore.js` corrigidos na origem (PD-56/PD-57), este
// arquivo passa a refletir o resultado real SEM nenhuma mudanca estrutural
// nos campos ja existentes (`actions`/`approvals`/`errors`/`response.
// mensagem` continuam exatamente com a MESMA forma) — apenas: (1) dois
// mapeamentos NOVOS em `MAPA_TIPO_RESPOSTA_PARA_STATUS`/`STATUS_SAIDA`
// para os dois `tipo` novos (`NAO_ENCONTRADO`/`NEGADO`), (2) dois campos
// de nivel superior NOVOS, PURAMENTE ADITIVOS (`naoEncontrados`/
// `negados`, mesmo padrao de `pendencias`) para que um consumidor
// programatico veja o resultado sem parsear texto livre. Retrocompatibilidade
// preservada (enunciado secao 5): nenhum campo/valor anterior foi
// renomeado, removido ou teve seu significado alterado.
//
// Missao 036 (Response Delivery Integrity): a Missao "035 - Correcao
// Final" passou a calcular `mensagemNegocio` (uma frase de negocio
// pronta, ja segura) em `isaCore.js::respostaPrecondicaoNegocio`, mas
// este arquivo descartava esse campo (junto de `motivo`/
// `workflowCandidate`) na fronteira do canal — o piloto real reportou
// literalmente o codigo tecnico bruto (`REQUIRED_INPUT_MISSING`) ou um
// resumo generico por contagem ("1 item(ns) nao encontrado(s)") em vez
// da frase de negocio ja pronta. Correcao ADITIVA: `extrairCamposSeguros`
// preserva esses tres campos (nunca `dados`) em TODOS os baldes
// (`naoEncontrados`/`negados`/`erros`/`pendencias`/`ambiguidades` —
// este ultimo tambem NOVO, ver abaixo); `resumoLegivel` prefere a
// `mensagemNegocio` do item, quando presente, ao resumo generico.
// Nenhum campo/valor anterior removido ou renomeado.
import { TIPOS_RESPOSTA } from '../isaResponse.js';
import { ESTADOS_PROCESSAMENTO } from '../isaCore.js';
import { extrairCamposSeguros, extrairErroPublico } from '../isaResultModel.js';

export const STATUS_SAIDA = Object.freeze({
  CONFIRMADO: 'confirmado',
  PARCIAL: 'parcial',
  ERRO: 'erro',
  PENDENTE: 'pendente',
  APROVACAO_NECESSARIA: 'aprovacao_necessaria',
  INFORMACAO_FALTANTE: 'informacao_faltante',
  NEGADO: 'negado',
  ENTRADA_INVALIDA: 'entrada_invalida',
  DUPLICADO: 'duplicado',
  NAO_AUTENTICADO: 'nao_autenticado',
  LIMITE_EXCEDIDO: 'limite_excedido',
  // Missao 014 (WhatsApp Production Readiness + Identity) — adicao
  // ADITIVA: desfecho do gate de AUTORIZACAO por identidade
  // (`iwaAuthorization.js`), distinto de NAO_AUTENTICADO (que e sobre a
  // REQUISICAO, nao sobre quem a enviou).
  NAO_AUTORIZADO: 'nao_autorizado',
  // Missao 026 (PD-56) — resultado de NEGOCIO explicito de uma consulta
  // que a ISA de fato executou (transporte OK). Deliberadamente um
  // STRING diferente de `NEGADO` acima ('negado', Missao 011) — aquele e
  // sobre a PROPRIA solicitacao ISA ter sido barrada pela Policy Layer
  // ANTES de qualquer resultado de dominio (`ESTADOS_PROCESSAMENTO.
  // NEGADO`); este e sobre um agente de dominio ter negado acesso a um
  // recurso especifico DEPOIS de rodar (ex.: ICON `ACESSO_NEGADO`) —
  // conflar os dois sob a mesma string apagaria essa distincao para
  // qualquer consumidor que inspecione `status`.
  ACESSO_NEGADO: 'acesso_negado',
  NAO_ENCONTRADO: 'nao_encontrado',
  // Missao 036 (Response Delivery Integrity) — TIPOS_RESPOSTA.AMBIGUIDADE
  // (ISA se recusa a escolher sozinha, ver isaResponse.js) nunca tinha um
  // STATUS_SAIDA proprio: caia no fallback generico `STATUS_SAIDA.ERRO`
  // (`MAPA_TIPO_RESPOSTA_PARA_STATUS[tipo] || STATUS_SAIDA.ERRO`),
  // indistinguivel de uma falha tecnica para qualquer consumidor que
  // inspecione `status` — mesma categoria de problema ja corrigida para
  // NAO_ENCONTRADO/NEGADO na Missao 026.
  AMBIGUO: 'ambiguo',
});

const MAPA_TIPO_RESPOSTA_PARA_STATUS = Object.freeze({
  [TIPOS_RESPOSTA.CONFIRMADO]: STATUS_SAIDA.CONFIRMADO,
  [TIPOS_RESPOSTA.PARCIAL]: STATUS_SAIDA.PARCIAL,
  [TIPOS_RESPOSTA.ERRO]: STATUS_SAIDA.ERRO,
  [TIPOS_RESPOSTA.PENDENCIA]: STATUS_SAIDA.PENDENTE,
  [TIPOS_RESPOSTA.APROVACAO_NECESSARIA]: STATUS_SAIDA.APROVACAO_NECESSARIA,
  [TIPOS_RESPOSTA.INFORMACAO_FALTANTE]: STATUS_SAIDA.INFORMACAO_FALTANTE,
  // Missao 026 (PD-56) — aditivos.
  [TIPOS_RESPOSTA.NAO_ENCONTRADO]: STATUS_SAIDA.NAO_ENCONTRADO,
  [TIPOS_RESPOSTA.NEGADO]: STATUS_SAIDA.ACESSO_NEGADO,
  // Missao 036 — aditivo, ver STATUS_SAIDA.AMBIGUO acima.
  [TIPOS_RESPOSTA.AMBIGUIDADE]: STATUS_SAIDA.AMBIGUO,
});

const MAPA_ESTADO_PROCESSAMENTO_PARA_STATUS = Object.freeze({
  [ESTADOS_PROCESSAMENTO.NEGADO]: STATUS_SAIDA.NEGADO,
  [ESTADOS_PROCESSAMENTO.ERRO_INGRESS]: STATUS_SAIDA.ENTRADA_INVALIDA,
});

/**
 * Constroi a resposta de canal para um resultado que chegou a ISA
 * (`resultadoIsa` = retorno de `isaCore.processarSolicitacao`), tenha ele
 * sido PROCESSADO, NEGADO (policy) ou ERRO_INGRESS.
 *
 * `correlationId` de NIVEL SUPERIOR (o campo do contrato de saida,
 * enunciado secao 7) e sempre o do ENVELOPE DE CANAL
 * (`envelopeCanal.correlationId`) — o mesmo id que o chamador informou (ou
 * que `channelContract.js` gerou) e que a chave de idempotencia/replay
 * usa. O correlationId INTERNO da ISA (`resultadoIsa.correlationId`,
 * gerado pelo Policy Layer, formato `corr:ISA:...`) e um identificador
 * diferente e deliberadamente NAO e o mesmo — ele fica disponivel dentro
 * de `auditRef.correlationId`, para quem precisar cruzar com
 * `isaAudit.js`. Isto garante que uma resposta de replay (que nunca chega
 * a ISA de novo) ainda devolve o MESMO correlationId de canal da primeira
 * vez, de forma estavel.
 */
export function consolidarRespostaCanal({ envelopeCanal, resultadoIsa }) {
  const base = {
    messageId: envelopeCanal.messageId,
    correlationId: envelopeCanal.correlationId,
    auditRef: { auditId: resultadoIsa.auditId, correlationId: resultadoIsa.correlationId },
  };

  if (resultadoIsa.estado !== ESTADOS_PROCESSAMENTO.PROCESSADO) {
    const status = MAPA_ESTADO_PROCESSAMENTO_PARA_STATUS[resultadoIsa.estado] || STATUS_SAIDA.ERRO;
    // ISA-058, Frente A (Error Boundary): `resultadoIsa.erro` bruto NUNCA
    // mais cruza o boundary publico sem passar por `extrairErroPublico`
    // (ver isaResultModel.js) — mesma disciplina agora aplicada tambem ao
    // balde `errors[]` do branch PROCESSADO, abaixo. A auditoria interna
    // (`registrarAuditoria`, chamada antes deste ponto em isaCore.js)
    // continua recebendo o `erro` original, sem sanitizacao.
    const erroPublico = extrairErroPublico(resultadoIsa.erro);
    return Object.freeze({
      ...base,
      status,
      response: { mensagem: erroPublico?.mensagem || 'solicitacao nao processada', erro: erroPublico },
      actions: Object.freeze([]),
      approvals: Object.freeze([]),
      errors: Object.freeze([erroPublico].filter(Boolean)),
      naoEncontrados: Object.freeze([]),
      negados: Object.freeze([]),
      ambiguidades: Object.freeze([]),
    });
  }

  const resposta = resultadoIsa.resposta;
  const status = MAPA_TIPO_RESPOSTA_PARA_STATUS[resposta.tipo] || STATUS_SAIDA.ERRO;

  const actions = resposta.confirmados.map((r) => Object.freeze({
    dominio: r.dominio, agentId: r.agentId, tool: r.tool, dados: r.dados,
  }));
  const approvals = resposta.aprovacoesNecessarias.map((r) => Object.freeze({
    dominio: r.dominio, agentId: r.agentId, motivo: r.erro?.mensagem || 'aprovacao necessaria',
  }));
  // Missao 036 (Response Delivery Integrity) — cada balde abaixo agora
  // preserva, de forma ADITIVA, os campos de NEGOCIO seguros que a ISA ja
  // calculou (`motivo`/`mensagemNegocio`/`workflowCandidate` — ver
  // `isaCore.js::respostaPrecondicaoNegocio`, Missao "035 - Correcao
  // Final") em vez de descarta-los na fronteira do canal. `dados` (o
  // payload bruto de uma tool) NUNCA e incluido aqui (enunciado secao 9 —
  // "nao revelar dados atraves de mensagens de erro/negacao") — a
  // exclusao de `dados` continua exatamente a mesma de antes desta
  // missao, so os campos SEM `dados` que passam a ser preservados.
  // `extrairCamposSeguros` (abaixo) e a UNICA funcao que decide o que e
  // seguro, reusada por todos os baldes — nunca uma lista de campos
  // duplicada por balde.
  // ISA-058, Frente A (Error Boundary): `r.erro` bruto (achado real da
  // ISA-057, Secao 15 item 4) passa a ser sanitizado por
  // `extrairErroPublico` antes de cruzar o boundary publico — nunca mais
  // o `{nome, mensagem[, detalhe]}` inteiro e sem filtro. `mensagem` so
  // sobrevive verbatim quando `nome` esta na lista fechada de erros cuja
  // mensagem e comprovadamente autoral (ver isaResultModel.js); qualquer
  // outro nome (inclusive o fallback generico de excecao inesperada)
  // recebe uma mensagem generica segura. `detalhe` nunca e repassado.
  const errors = resposta.erros.map((r) => Object.freeze({
    dominio: r.dominio, agentId: r.agentId, erro: extrairErroPublico(r.erro), ...extrairCamposSeguros(r),
  }));
  const pendencias = resposta.pendencias.map((p) => Object.freeze({
    dominio: p.dominio, agentId: p.agentId ?? null, motivo: p.motivo, ...extrairCamposSeguros(p),
  }));
  const naoEncontrados = (resposta.naoEncontrados || []).map((r) => Object.freeze({
    dominio: r.dominio, agentId: r.agentId, tool: r.tool ?? null, ...extrairCamposSeguros(r),
  }));
  const negados = (resposta.negados || []).map((r) => Object.freeze({
    dominio: r.dominio,
    agentId: r.agentId,
    tool: r.tool ?? null,
    motivo: r.mensagemNegocio ? r.motivo || 'acesso negado' : 'acesso negado: autorizacao insuficiente para esta consulta',
    ...extrairCamposSeguros(r),
  }));
  // Missao 036 — balde NOVO (aditivo): `ambiguidades` nunca tinha
  // representacao no contrato de canal, mesmo ja existindo internamente
  // desde `isaResponse.js` (Missao 020) — um consumidor programatico nao
  // tinha como saber, sem parsear `response.mensagem`, que o resultado
  // foi uma ambiguidade (nunca uma escolha arbitraria da ISA) em vez de
  // um erro tecnico generico.
  const ambiguidades = (resposta.ambiguidades || []).map((r) => Object.freeze({
    dominio: r.dominio ?? null, agentId: r.agentId ?? null, tool: r.tool ?? null, ...extrairCamposSeguros(r),
  }));

  return Object.freeze({
    ...base,
    status,
    response: Object.freeze({
      mensagem: resumoLegivel(resposta),
      tipo: resposta.tipo,
      motivo: resposta.motivo || null,
      pendencias: Object.freeze(pendencias),
    }),
    actions: Object.freeze(actions),
    approvals: Object.freeze(approvals),
    errors: Object.freeze(errors),
    naoEncontrados: Object.freeze(naoEncontrados),
    negados: Object.freeze(negados),
    ambiguidades: Object.freeze(ambiguidades),
  });
}

// Missao 036 (Response Delivery Integrity) — lista FECHADA de campos que
// um item de `naoEncontrados`/`negados`/`erros`/`pendencias`/`ambiguidades`
// pode ter e que sao SEGUROS de expor ao consumidor do canal. Missao
// ISA-055, Frente M (Error Propagation) adicionou `failureCode`/`operation`
// a essa lista. Missao ISA-055, Frente N (Observabilidade): a funcao
// `extrairCamposSeguros` em si foi MOVIDA para `../isaResultModel.js`
// (modulo-folha, zero imports) para poder ser reusada tambem por
// `isaCore.js` na fronteira da auditoria persistente, sem criar um import
// circular (este arquivo ja importa `ESTADOS_PROCESSAMENTO` de
// `../isaCore.js`) — ver comentario completo la. Comportamento IDENTICO
// ao anterior, byte-a-byte; apenas importada em vez de definida aqui.

// Missao 036 — primeira mensagem de negocio (Missao "035 - Correcao
// Final") encontrada num balde, quando houver. `resumoLegivel` prefere
// esta frase (construida pela ISA a partir de dados ja seguros — ver
// `isaCore.js::construirMensagemNegocioPrecondicao`) ao resumo generico
// por contagem, sem nunca inventar uma mensagem nova aqui.
function primeiraMensagemNegocio(itens) {
  const item = (itens || []).find((it) => it && it.mensagemNegocio);
  return item ? item.mensagemNegocio : null;
}

function resumoLegivel(resposta) {
  // Missao 048, Parte H (Rich Business Response) — `resposta.mensagemNegocio`
  // e um campo NOVO, aditivo, de nivel de RESPOSTA (nao de item — distinto
  // de `mensagemNegocio` por item, ja tratado por `primeiraMensagemNegocio`
  // abaixo), preenchido HOJE somente por `isaCore.js` para o workflow
  // PATIENT_SCALE_COVERAGE_CHAIN (`isaPatientScaleCoverageResponse.js`) —
  // `undefined` para todo outro caminho/tipo, preservando o switch abaixo
  // byte-a-byte para eles.
  if (resposta.mensagemNegocio) return resposta.mensagemNegocio;
  switch (resposta.tipo) {
    // Missao 046B (Response Delivery Integrity, parte 2 — achado da
    // Missao 046A): esta era a UNICA branch deste switch que nao
    // consultava `mensagemNegocio` antes do resumo generico por
    // contagem — ERRO/PENDENCIA/NAO_ENCONTRADO/NEGADO/AMBIGUIDADE ja
    // seguiam este padrao desde a Missao 036. `mensagemNegocio` para um
    // item CONFIRMADO (escrita bem-sucedida) e um caso novo, introduzido
    // pela Missao 045 (Frente G) — antes dela, nenhum item de
    // `confirmados` carregava essa frase, entao o gap nunca se
    // manifestava. Fallback identico ao anterior quando ausente (ex.:
    // multiplas acoes confirmadas sem mensagem de negocio individual).
    case TIPOS_RESPOSTA.CONFIRMADO:
      return primeiraMensagemNegocio(resposta.confirmados) || `${resposta.confirmados.length} acao(oes) confirmada(s)`;
    case TIPOS_RESPOSTA.PARCIAL: return `resultado parcial: ${resposta.confirmados.length} confirmada(s), ${resposta.pendencias.length} pendente(s), ${resposta.erros.length} erro(s)`;
    // Missao 036 (Response Delivery Integrity) — quando a ISA ja
    // construiu uma frase de negocio seura para o item que causou este
    // resultado (`mensagemNegocio`, Missao "035 - Correcao Final"), ela
    // e preferida ao resumo generico por contagem abaixo. NUNCA inventa
    // uma mensagem nova aqui — so escolhe entre o que ja existe.
    case TIPOS_RESPOSTA.ERRO: return primeiraMensagemNegocio(resposta.erros) || `falha ao processar: ${resposta.erros.length} erro(s)`;
    case TIPOS_RESPOSTA.PENDENCIA: return primeiraMensagemNegocio(resposta.pendencias) || resposta.motivo || `${resposta.pendencias.length} item(ns) pendente(s)`;
    case TIPOS_RESPOSTA.APROVACAO_NECESSARIA: return `${resposta.aprovacoesNecessarias.length} acao(oes) aguardando aprovacao`;
    case TIPOS_RESPOSTA.INFORMACAO_FALTANTE: return resposta.motivo || 'informacao insuficiente para rotear a solicitacao';
    // Missao 026 (PD-56, enunciado secao 3 — exemplos explicitos):
    // "Contrato inexistente -> informar nao encontrado"; "Acesso negado
    // -> informar ausencia de autorizacao adequada, sem revelar dados
    // protegidos" — nenhuma das duas mensagens abaixo referencia `dados`.
    case TIPOS_RESPOSTA.NAO_ENCONTRADO: return primeiraMensagemNegocio(resposta.naoEncontrados) || `${(resposta.naoEncontrados || []).length} item(ns) nao encontrado(s)`;
    case TIPOS_RESPOSTA.NEGADO: return primeiraMensagemNegocio(resposta.negados) || 'acesso negado: autorizacao insuficiente para esta consulta';
    // Missao 036 — caso NOVO (antes caia no `default` generico
    // "solicitacao processada", indistinguivel de qualquer outro tipo
    // nao mapeado — ISA nunca escolhe sozinha entre candidatas, o texto
    // agora reflete isso).
    case TIPOS_RESPOSTA.AMBIGUIDADE: return primeiraMensagemNegocio(resposta.ambiguidades) || `${(resposta.ambiguidades || []).length} possibilidade(s) encontrada(s) — nao e possivel continuar sem indicar qual`;
    default: return 'solicitacao processada';
  }
}

/**
 * Constroi a resposta de canal para um desfecho que NUNCA chegou a ISA —
 * auth negada, duplicata (replay), rate limit excedido, ou entrada de
 * canal invalida (`ChannelValidationError`, anterior a `isaIngress`).
 * `auditRefCanal` referencia `channelAudit.js`, nunca `isaAudit.js` (que
 * nunca foi alcancado nestes casos).
 */
export function respostaRecusadaNoCanal({ status, messageId, correlationId, motivo, auditRefCanal }) {
  return Object.freeze({
    messageId: messageId ?? null,
    correlationId,
    status,
    response: { mensagem: motivo },
    actions: Object.freeze([]),
    approvals: Object.freeze([]),
    errors: Object.freeze([{ motivo }]),
    naoEncontrados: Object.freeze([]),
    negados: Object.freeze([]),
    ambiguidades: Object.freeze([]),
    auditRef: { auditId: auditRefCanal ?? null, correlationId },
  });
}
