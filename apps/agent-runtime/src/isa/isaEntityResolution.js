// isaEntityResolution.js — Missao 034 (Entity Resolution Foundation +
// Pilot Environment Correction).
//
// PROBLEMA (diagnosticado na Missao do "primeiro erro real do piloto",
// docs/ai/PILOT-NOTES-034.md): a mensagem "isa me mostre o status do
// lead GL003 Lead 002" falhava com CRITERIO_AUSENTE porque NENHUM ponto
// do pipeline convertia a referencia em TEXTO LIVRE ("GL003 Lead 002")
// no `leadId` interno (PocketBase) que `consultarStatusLead` exige. A
// classificacao de entidade (`isaEntity.js`) so detecta a CATEGORIA
// ("lead" apareceu na mensagem) — nunca extrai VALORES; a NLU, quando
// ativa, pode informar intent/entidade/operacao mas NUNCA um ID (ver
// abaixo). Este modulo preenche exatamente essa lacuna, como um passo
// NOVO entre ROUTING e AGENT INVOCATION.
//
// MODELO (enunciado Missao 034, secao 3):
//   TEXT REFERENCE -> ENTITY TYPE -> RESOLUTION STRATEGY -> MATCHES ->
//   RESOLVED ENTITY ID
// com estados explicitos RESOLVIDO/NAO_ENCONTRADO/AMBIGUO/NAO_TENTADO
// (sem referencia extraivel — pipeline segue exatamente como antes desta
// missao) — nunca uma escolha arbitraria entre candidatas.
//
// ESCOPO FECHADO, NUNCA POR SIMETRIA (enunciado secao 8): RESOLVEDORES
// abaixo lista SOMENTE os casos reais e ja auditados nos Services
// (`icrmAgent.js::localizarLead`, `iconAgent.js::localizarContratos`,
// `ipadAgent.js::localizarPaciente`) — generalizar para um novo caso
// exige uma nova decisao explicita, nunca uma extrapolacao automatica.
//
// IPAD/PACIENTE (Missao 052-D, decisao explicita — Missoes 050D/051/
// 052-A/B/C ja tinham criado, populado e indexado de forma unica
// `pacientes.codigo`, exatamente para preencher esta lacuna): ATE a
// Missao 052-D, PACIENTE ficou DELIBERADAMENTE ausente desta tabela
// porque `pacientes` nao tinha NENHUM identificador seguro/nao-pessoal
// para busca (so nome/CPF/telefone, que o enunciado do IPAD sempre
// proibiu usar) — `ipadAgent.js::localizarPaciente` so aceitava
// `pacienteId` ja resolvido. A partir da 052-D, `pacientes.codigo`
// (formato PAC-NNNNN, indice UNICO real — Missao 052-C) cumpre para
// PACIENTE o MESMO papel que `leads.codigo` ja cumpria para LEAD e
// `contratos.numero` para CONTRATO: um criterio de busca exato, nunca
// parcial (`localizarPaciente` usa igualdade estrita `codigo = "..."`,
// nunca `~`, diferente de LEAD/CONTRATO — justificado no cabecalho de
// `ipadAgent.js::localizarPacientePorCodigo`). Autorizacao de ENTIDADE
// (`ipadAuthorization.js::autorizarAcessoPaciente` — paciente so acessa
// o PROPRIO registro) continua OBRIGATORIA e roda DEPOIS da resolucao,
// reusando `buscarEAutorizar`, sem nenhum bypass — ver
// `ipadAgent.js::localizarPacientePorCodigo`.
//
// NLU NUNCA FABRICA ID (enunciado secao 5): a extracao de referencia
// (`extrairReferenciaDeTexto`) e puramente lexica/deterministica sobre a
// mensagem crua do usuario — nunca usa `structuredRequest`/resultado de
// NLU. O ID final SEMPRE vem de uma consulta real ao dominio
// (`localizarLead`/`localizarContratos`, via `executarAcaoDeAgente`),
// nunca de inferencia de texto.
//
// ZERO BYPASS DE AUTORIZACAO (enunciado secao 3 — ordem obrigatoria
// USER IDENTITY -> DOMAIN AUTHORIZATION -> ENTITY RESOLUTION -> TOOL
// AUTHORIZATION -> EXECUTION): a resolucao reusa INTEGRALMENTE
// `isaOrchestration.js::invocarAgentes` (mesmo Tool Capability Model,
// mesmo `executarAcaoDeAgente`, mesma Policy Layer, mesma autorizacao de
// entidade dentro do agente de dominio via `buscarEAutorizar`) — forcando
// `operacoesDetectadas: ['LOCALIZAR']` apenas para garantir que a TOOL DE
// LOCALIZACAO seja escolhida (nunca a tool de negocio original), nunca
// hardcoding do nome da tool aqui nem um segundo caminho de invocacao.
// Resolucao NUNCA escapa do agente: so e tentada quando o destino ja
// roteado (`isaRouting.js`) tem o MESMO `agentId` do resolvedor daquele
// tipo de entidade.
//
// NUNCA SOBRESCREVE (mesma regra de `construirArgsComIdentidade`/
// `isaConversationContext.js::resolverArgsComContexto`): so tenta
// resolver quando o chamador (argumento explicito OU contexto
// multi-turn ja aplicado por `isaConversationContext.js` ANTES desta
// etapa) ainda NAO forneceu o argumento esperado — nunca substitui um
// valor ja presente.
//
// AMBIGUIDADE NUNCA ESCOLHE (enunciado secao 4): quando o resolvedor
// devolve `AMBIGUO` (mais de um match), ou `NAO_ENCONTRADO`, ou
// `ACESSO_NEGADO`/`IDENTIDADE_OBRIGATORIA`/`CRITERIO_AUSENTE`/`ERRO`,
// esse resultado real (obtido pela MESMA cadeia autorizada) e devolvido
// como o resultado FINAL daquele destino — nunca uma tentativa adicional
// de chamar a tool de negocio original com um ID ausente/adivinhado.
// Como o resultado ja vem no formato `resultadosInvocacao[i]` de
// `invocarAgentes`, a classificacao existente
// (`isaResultModel.js::classificarNegocio`, `isaResponse.js::
// consolidarResposta`) o encaixa automaticamente em
// naoEncontrados/ambiguidades/negados/erros — ZERO codigo novo de
// classificacao.
import { ENTIDADES } from './isaEntity.js';
import { invocarAgentes, STATUS_INVOCACAO } from './isaOrchestration.js';
import { NOME_ARGUMENTO_POR_TIPO } from './isaConversationContext.js';
// Missao 053-F (Integracao Controlada da Resolucao Contextual) — usado
// SOMENTE para reconhecer o enum de resultado do Anaphora Resolver
// (053-E); este arquivo NUNCA importa/chama `resolverHipoteseContextual`
// nem qualquer outra funcao de `isaAnaphoraResolver.js` — quem decide
// SE uma hipotese contextual se aplica a um destino e o CHAMADOR
// (`isaCore.js`), nunca este modulo.
import { RESOLUTION_ANAFORA } from './isaAnaphoraResolver.js';

export const ESTADOS_RESOLUCAO = Object.freeze({
  RESOLVIDO: 'RESOLVIDO',
  NAO_TENTADO: 'NAO_TENTADO',
  FALHOU: 'FALHOU',
});

/**
 * Tabela ESTATICA e FECHADA (tipo de entidade -> resolvedor). Ver
 * cabecalho do arquivo — adicionar uma entrada e uma decisao EXPLICITA,
 * nunca automatica, e exige um caso real e ja auditado em
 * `docs/ai/ENTITY-RESOLUTION-ICRM.md`.
 */
// `argumentoResolvido` NUNCA e um valor hardcoded aqui — vem SEMPRE de
// `isaConversationContext.js::NOME_ARGUMENTO_POR_TIPO` (a MESMA tabela
// que ja mapeia tipo->nome de argumento para o mecanismo de reuso
// multi-turn, Missao 025), para nao duplicar esse conhecimento em dois
// lugares (enunciado Missao 034, secao 8 — "nao duplicar"). Um
// `agentId`/tipo aqui presente mas ausente daquela tabela e tratado como
// NAO_TENTADO (ver `resolverReferenciaParaDestino`) — nunca um nome de
// argumento adivinhado.
export const RESOLVEDORES = Object.freeze({
  [ENTIDADES.LEAD]: Object.freeze({ agentId: 'ICRM', campoCriterio: 'codigo', campoResultado: 'leads' }),
  [ENTIDADES.CONTRATO]: Object.freeze({ agentId: 'ICON', campoCriterio: 'numero', campoResultado: 'contratos' }),
  // Missao 052-D — terceiro caso real, decisao explicita (ver cabecalho
  // do arquivo). `campoResultado: 'pacientes'` casa com o formato de
  // retorno de `ipadAgent.js::localizarPacientePorCodigo`
  // (`{ ok, estado, pacientes: [...] }`), mesmo contrato generico ja
  // usado por LEAD/CONTRATO acima.
  [ENTIDADES.PACIENTE]: Object.freeze({ agentId: 'IPAD', campoCriterio: 'codigo', campoResultado: 'pacientes' }),
});

function temDigito(token) {
  return /\d/.test(token);
}

/**
 * Extrai UMA referencia textual candidata da mensagem do usuario.
 * Heuristica puramente lexica/deterministica (nunca NLU/LLM — ver
 * cabecalho): localiza o primeiro token com digito e estende o span
 * enquanto os tokens seguintes tiverem digito OU forem uma palavra curta
 * puramente alfabetica (o "meio" de um codigo composto, ex.: "Lead" em
 * "GL003 Lead 002" — `fim` so avanca de fato quando um token com digito
 * e encontrado; palavras sem digito depois delas ficam de fora do span
 * final). Normaliza para MAIUSCULO, remove qualquer caractere que nao
 * seja letra/digito/hifen, e junta os tokens do span com hifen —
 * cobrindo tanto "GL003 Lead 002" (forma falada) quanto "GL003-LEAD-002"
 * (forma ja no padrao de `codigo`/`numero` do banco) com o MESMO
 * resultado final. Retorna `null` quando nenhum token com digito existe
 * — nunca inventa uma referencia.
 */
export function extrairReferenciaDeTexto(mensagem) {
  const tokens = (mensagem || '').split(/\s+/).filter(Boolean);
  const inicio = tokens.findIndex(temDigito);
  if (inicio === -1) return null;

  let fim = inicio;
  for (let i = inicio + 1; i < tokens.length; i += 1) {
    if (temDigito(tokens[i])) { fim = i; continue; }
    if (/^[A-Za-z]{2,15}$/.test(tokens[i])) continue; // possivel "meio" do codigo
    break;
  }

  const span = tokens
    .slice(inicio, fim + 1)
    .map((t) => t.toUpperCase().replace(/[^A-Z0-9-]/g, ''))
    .filter(Boolean);
  if (span.length === 0) return null;
  return span.join('-').replace(/-{2,}/g, '-');
}

/**
 * Tenta resolver, para UM destino ja roteado, uma referencia textual da
 * mensagem em um ID interno. Nunca lanca. Retorna:
 *   - `{ estado: NAO_TENTADO }` — fora do escopo, argumento ja fornecido,
 *     ou nenhuma referencia extraivel (pipeline segue IDENTICO ao
 *     comportamento anterior a esta missao).
 *   - `{ estado: RESOLVIDO, argumentoResolvido, entityId, registroAuditoria }`
 *     — exatamente um match; chamador deve injetar
 *     `{ [argumentoResolvido]: entityId }` em `argsPorAgente[destino.agentId]`.
 *   - `{ estado: FALHOU, resultadoInvocacao, registroAuditoria }` —
 *     NAO_ENCONTRADO/AMBIGUO/ACESSO_NEGADO/IDENTIDADE_OBRIGATORIA/ERRO;
 *     `resultadoInvocacao` ja esta no formato de
 *     `isaOrchestration.js::invocarAgentes` e deve ser usado DIRETO como
 *     o resultado final daquele destino (nunca uma tentativa adicional
 *     de chamar a tool de negocio original sem ID).
 */
export async function resolverReferenciaParaDestino({
  destino, tipo, mensagem, identidade, argsPorAgenteExplicito = {}, timeoutMs,
  // Missao 053-F, secao 6/9 — OPCIONAL/ADITIVO. Nunca preenchido por este
  // arquivo: SEMPRE vem do `selectedReference` de uma hipotese do
  // Anaphora Resolver (053-E) ja filtrada pelo CHAMADOR (`isaCore.js`)
  // quanto a `targetType`/`resolution === RESOLVED_CONTEXTUALLY`. Usado
  // SOMENTE como fallback de `extrairReferenciaDeTexto(mensagem)` — a
  // referencia EXPLICITA da mensagem atual SEMPRE tem precedencia (secao
  // 9 do enunciado: "mensagem atual explicita > resolucao contextual >
  // historico antigo"). Continua sendo texto livre nao autorizado — a
  // MESMA cadeia de autorizacao abaixo (`invocarAgentes`) e quem decide
  // se vira um `entityId` real; nunca um bypass.
  referenciaContextual,
} = {}) {
  const resolvedor = RESOLVEDORES[tipo];
  if (!resolvedor || !destino || destino.agentId !== resolvedor.agentId || !destino.registrado) {
    return { estado: ESTADOS_RESOLUCAO.NAO_TENTADO };
  }

  const argumentoResolvido = (NOME_ARGUMENTO_POR_TIPO[resolvedor.agentId] || {})[tipo];
  if (!argumentoResolvido) {
    return { estado: ESTADOS_RESOLUCAO.NAO_TENTADO };
  }

  // Missao 053-G.1 (Correcao da Precedencia e Contexto Unificado) —
  // `argsPorAgenteExplicito` volta a significar EXATAMENTE o que
  // significava na Missao 034 (rank 0, mais alto que a propria mensagem
  // atual): um argumento que o CHAMADOR de `isaCore.js` forneceu
  // diretamente (`opts.argsPorAgente`, tipicamente vindo do CORPO da
  // requisicao — nunca inferido de `sessao.context`). Continua nunca
  // sendo sobrescrito, exatamente como antes (contrato original,
  // `isaEntityResolution.test.js`/`isaCoreEntityResolution.e2e.test.js`,
  // preservado sem alteracao de comportamento).
  //
  // O QUE MUDOU (relatorio 053-G, secoes 3/4, e enunciado 053-G.1, secao
  // 3): ANTES desta subetapa, o CANAL (`isaConversationalApi.js`)
  // misturava, no MESMO campo `opts.argsPorAgente`, dois sinais bem
  // diferentes — (a) o que o chamador forneceu de verdade, e (b) um
  // pre-preenchimento derivado de `sessao.context` (Mecanismo 1,
  // historico de turnos anteriores). Isso causava um bug real e
  // comprovado por teste
  // (`isaContextGovernance053G.contract.test.js`, cenario 5): uma
  // referencia EXPLICITA NOVA digitada pelo usuario na mensagem atual
  // era silenciosamente ignorada sempre que `sessao.context` ja tinha
  // uma referencia do mesmo tipo, porque os dois sinais eram
  // indistinguiveis aqui.
  //
  // A CORRECAO: o pre-preenchimento historico agora chega por um canal
  // SEPARADO (`argsPorAgenteHistorico`, ver `resolverEntidadesParaDestinos`
  // abaixo neste arquivo, e `isaConversationalApi.js`/`isaCore.js`) que
  // NUNCA bloqueia esta funcao — so serve de valor de fallback, aplicado
  // pelo CHAMADOR quando este modulo devolve NAO_TENTADO. A ordem de
  // precedencia final (secao 3 do enunciado 053-G.1) fica:
  //   0. argumento verdadeiramente explicito do CHAMADOR  (`argsPorAgenteExplicito`, este bloco)
  //   1. referencia EXPLICITA da mensagem atual            (`extrairReferenciaDeTexto`)
  //   2. hipotese CONTEXTUAL do turno atual                (`referenciaContextual`, Mecanismo 2)
  //   3. referencia HISTORICA da sessao (Mecanismo 1)       (`argsPorAgenteHistorico`, aplicado pelo CHAMADOR)
  //   4. nenhuma referencia                                 (NAO_TENTADO)
  // "Referencia ja resolvida no turno atual" (item 2 da politica formal
  // do relatorio desta subetapa) nao tem implementacao propria aqui:
  // dentro de uma unica chamada de
  // `resolverEntidadesParaDestinos`/`ParaWorkflow`, cada tipo de
  // entidade so e resolvido uma vez (nao ha caminho de codigo onde o
  // MESMO tipo compita duas vezes no mesmo turno) — documentado no
  // relatorio, nunca fabricado aqui como logica nova.
  const argsExistentes = argsPorAgenteExplicito[destino.agentId];
  const jaTemArgExplicito = Array.isArray(argsExistentes)
    && argsExistentes[0]
    && argsExistentes[0][argumentoResolvido] !== undefined;
  if (jaTemArgExplicito) {
    return { estado: ESTADOS_RESOLUCAO.NAO_TENTADO };
  }

  // Nunca ha bypass de autorizacao por essa mudanca: toda resolucao
  // (explicita OU contextual) abaixo continua passando integralmente por
  // `invocarAgentes`/Policy/Permission, exatamente como antes — a unica
  // coisa que muda e QUAL referencia historica chega a competir aqui.
  const referenciaExplicita = extrairReferenciaDeTexto(mensagem);
  const referenciaContextualAplicavel = (typeof referenciaContextual === 'string' && referenciaContextual) ? referenciaContextual : null;
  const referencia = referenciaExplicita || referenciaContextualAplicavel;
  const origemReferencia = referenciaExplicita ? 'EXPLICITA' : (referenciaContextualAplicavel ? 'CONTEXTUAL' : null);
  if (!referencia) {
    // Nenhuma referencia NOVA (nem explicita, nem contextual) — a
    // referencia historica de `sessao.context`, se existir em
    // `argsPorAgenteHistorico`, permanece intocada: e a ultima
    // prioridade da cadeia (item 3 acima), preservada pelo CHAMADOR sem
    // nenhuma acao deste modulo.
    return { estado: ESTADOS_RESOLUCAO.NAO_TENTADO };
  }

  const opts = {
    acao: 'localizar_via_resolucao_entidade',
    nivelAcao: 'LOW',
    argsPorAgente: { [destino.agentId]: [{ identidade, criterio: { [resolvedor.campoCriterio]: referencia } }] },
    identidade,
    intent: 'CONSULTAR',
    entidadesDetectadas: [tipo],
    operacoesDetectadas: ['LOCALIZAR'],
  };
  if (timeoutMs) opts.timeoutMs = timeoutMs;

  const resultados = await invocarAgentes([destino], opts);
  const resultado = resultados[0];

  const sucesso = Boolean(
    resultado
    && resultado.status === STATUS_INVOCACAO.OK
    && resultado.ok
    && resultado.dados
    && resultado.dados.ok === true
    && resultado.dados.estado === 'OK'
    && Array.isArray(resultado.dados[resolvedor.campoResultado])
    && resultado.dados[resolvedor.campoResultado].length === 1,
  );

  const estadoResultado = (resultado && resultado.dados && resultado.dados.estado)
    || (resultado && resultado.erro && resultado.erro.nome)
    || 'ERRO';

  if (sucesso) {
    const entityId = resultado.dados[resolvedor.campoResultado][0].id;
    return {
      estado: ESTADOS_RESOLUCAO.RESOLVIDO,
      argumentoResolvido,
      entityId,
      registroAuditoria: {
        tipo, agentId: destino.agentId, referenciaResolvida: referencia, estado: estadoResultado, entityIdResolvido: entityId,
        // Missao 053-F, secao 12 — de onde veio a referencia usada nesta
        // tentativa: 'EXPLICITA' (extraida da mensagem atual) ou
        // 'CONTEXTUAL' (hipotese do Anaphora Resolver, 053-E). Nunca
        // atribui a origem contextual a NLU/Structured Understanding.
        origemReferencia,
      },
    };
  }

  return {
    estado: ESTADOS_RESOLUCAO.FALHOU,
    resultadoInvocacao: resultado,
    registroAuditoria: {
      tipo, agentId: destino.agentId, referenciaResolvida: referencia, estado: estadoResultado,
      // Missao 053-F, secao 12 — ver comentario equivalente no ramo RESOLVIDO acima.
      origemReferencia,
    },
  };
}

/**
 * Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 7 — Contrato). Decisao
 * EXPLICITA (nunca extrapolacao automatica — mesma disciplina do
 * cabecalho deste arquivo) registrada no relatorio da missao de
 * hardening anterior (`docs/ai/ISA-POS-053I-HARDENING-RELATORIO.md`,
 * secao D.2, "Opcao 1") e agora autorizada por enunciado explicito desta
 * missao ("o contexto do paciente seja aproveitado; a tool correta seja
 * escolhida").
 *
 * ACHADO REAL (confirmado por leitura de codigo e por execucao real do
 * piloto 053-I, `docs/ai/ISA-PILOTO-053I-RELATORIO-FINAL.md`, secao 5):
 * "Agora consulte o contrato dela" (so PACIENTE em contexto, nenhum
 * CONTRATO mencionado antes ou depois) nao tem NENHUMA referencia
 * textual extraivel para `extrairReferenciaDeTexto` — a resolucao normal
 * de `resolverReferenciaParaDestino` (acima) sempre devolve NAO_TENTADO
 * neste caso, e a tool padrao selecionada por
 * `isaToolSelection.js::selecionarToolPorCapability` para o dominio
 * CONTRATO sem operacao detectada e sempre `consultarContrato`, que
 * exige `contratoId` direto — nunca aceita `pacienteId`. Resultado
 * ANTES desta correcao: `CRITERIO_AUSENTE` ("contratoId obrigatorio"),
 * mesmo quando o paciente certo ja era conhecido pela conversa.
 *
 * CORRECAO (Opcao 1 do relatorio, a mais cirurgica das duas la
 * propostas): quando a resolucao normal de CONTRATO para um destino ICON
 * nao encontrou NENHUMA referencia (`NAO_TENTADO`) E existe EXATAMENTE
 * UM paciente ja validado na sessao (nunca dois ou mais — nunca escolhe
 * arbitrariamente, mesmo principio ja usado pela ETAPA 5.1 de
 * `isaCore.js`, FRENTE 2 da missao anterior), tenta
 * `iconAgent.js::localizarContratos` (JA EXISTENTE, JA TESTADO, JA COM
 * AUTORIZACAO PROPRIA CORRETA — `ehProprio`, nunca alterado por esta
 * correcao) com `criterio: { pacienteId }` — a MESMA tool/capability
 * (`operation: 'LOCALIZAR'`) que a resolucao normal ja usa para
 * LEAD/CONTRATO-por-numero/PACIENTE-por-codigo, nunca uma tool nova nem
 * um segundo caminho de invocacao.
 *
 * NUNCA escolhe arbitrariamente entre varios contratos: se
 * `localizarContratos` devolver `AMBIGUO` (2+ contratos do mesmo
 * paciente) ou `NAO_ENCONTRADO` (paciente sem nenhum contrato), o
 * resultado real (ja classificado corretamente por
 * `isaResultModel.js::ESTADOS_DOMINIO_AMBIGUO`/`_NAO_ENCONTRADO`, sem
 * nenhuma mudanca la) e devolvido como o resultado FINAL do destino —
 * exatamente a mesma garantia de `resolverReferenciaParaDestino` acima.
 *
 * NUNCA roda quando a resolucao normal ja resolveu OU quando ja existe
 * QUALQUER `contratoId` em `argsPorAgente[destino.agentId]` (explicito
 * OU historico) — o chamador (`resolverEntidadesParaDestinos`) so invoca
 * esta funcao no MESMO ponto (NAO_TENTADO) onde hoje nao fazia nada,
 * nunca sobrescrevendo uma referencia real ja encontrada.
 *
 * @returns mesma forma de `resolverReferenciaParaDestino`:
 *   `{estado: NAO_TENTADO}` | `{estado: RESOLVIDO, argumentoResolvido, entityId, registroAuditoria}` | `{estado: FALHOU, resultadoInvocacao, registroAuditoria}`
 */
async function resolverContratoPorPacienteContextual({ destino, identidade, referenciasSessaoBrutas = [], timeoutMs }) {
  const candidatosPaciente = new Set(
    referenciasSessaoBrutas
      .filter((r) => r && r.tipo === ENTIDADES.PACIENTE && r.id != null)
      .map((r) => r.id),
  );
  if (candidatosPaciente.size !== 1) {
    // Zero candidatos: nada a tentar (mesmo resultado de hoje). Dois ou
    // mais: NUNCA escolhe arbitrariamente — mesma regra de FRENTE 2.
    return { estado: ESTADOS_RESOLUCAO.NAO_TENTADO };
  }
  const pacienteId = [...candidatosPaciente][0];

  const opts = {
    acao: 'localizar_contrato_via_paciente_contextual',
    nivelAcao: 'LOW',
    argsPorAgente: { [destino.agentId]: [{ identidade, criterio: { pacienteId } }] },
    identidade,
    intent: 'CONSULTAR',
    entidadesDetectadas: [ENTIDADES.CONTRATO],
    operacoesDetectadas: ['LOCALIZAR'],
  };
  if (timeoutMs) opts.timeoutMs = timeoutMs;

  const resultados = await invocarAgentes([destino], opts);
  const resultado = resultados[0];

  const sucesso = Boolean(
    resultado
    && resultado.status === STATUS_INVOCACAO.OK
    && resultado.ok
    && resultado.dados
    && resultado.dados.ok === true
    && resultado.dados.estado === 'OK'
    && Array.isArray(resultado.dados.contratos)
    && resultado.dados.contratos.length === 1,
  );

  const estadoResultado = (resultado && resultado.dados && resultado.dados.estado)
    || (resultado && resultado.erro && resultado.erro.nome)
    || 'ERRO';

  if (sucesso) {
    const entityId = resultado.dados.contratos[0].id;
    return {
      estado: ESTADOS_RESOLUCAO.RESOLVIDO,
      argumentoResolvido: (NOME_ARGUMENTO_POR_TIPO[destino.agentId] || {})[ENTIDADES.CONTRATO],
      entityId,
      registroAuditoria: {
        tipo: ENTIDADES.CONTRATO, agentId: destino.agentId, referenciaResolvida: `paciente:${pacienteId}`,
        estado: estadoResultado, entityIdResolvido: entityId,
        // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 7) — origem NOVA,
        // distinta de 'EXPLICITA'/'CONTEXTUAL' (Anaphora Resolver, 053-F):
        // esta referencia nunca veio de texto/anafora, veio de um tipo de
        // entidade DIFERENTE (PACIENTE) ja validado na sessao — nunca
        // atribuida a NLU/Structured Understanding nem a anafora.
        origemReferencia: 'CONTEXTUAL_PACIENTE',
      },
    };
  }

  return {
    estado: ESTADOS_RESOLUCAO.FALHOU,
    resultadoInvocacao: resultado,
    registroAuditoria: {
      tipo: ENTIDADES.CONTRATO, agentId: destino.agentId, referenciaResolvida: `paciente:${pacienteId}`,
      estado: estadoResultado, origemReferencia: 'CONTEXTUAL_PACIENTE',
    },
  };
}

/**
 * Aplica a resolucao de entidade a TODOS os destinos de uma decisao de
 * roteamento, de uma vez — usada por `isaCore.js` no unico ponto em que
 * `argsPorAgente` e finalizado antes de `invocarAgentes` (Missao 034).
 * Nunca reordena nem filtra os destinos por conta propria alem de
 * excluir aqueles cuja resolucao FALHOU (ja tem um resultado final).
 *
 * Retorna `{ destinosParaInvocacao, argsPorAgente, resultadosResolucaoFalha,
 * resolucoesEntidade }` — `resolucoesEntidade` e a lista (pode ser vazia)
 * de registros PURAMENTE ADITIVOS para a auditoria (Missao 034 — ver
 * `isaAudit.js::registrarAuditoria`, campo opcional `resolucoesEntidade`,
 * seguindo o MESMO padrao aditivo de todo campo novo desde a Missao 020).
 */
export async function resolverEntidadesParaDestinos({
  destinos = [], entidadesDetectadas = [], mensagem, identidade, argsPorAgenteExplicito = {}, timeoutMs,
  // Missao 053-F, secao 6 — OPCIONAL/ADITIVO (`null`/ausente preserva
  // exatamente o comportamento anterior a esta missao). Quando presente,
  // e a hipotese devolvida por `isaAnaphoraResolver.js::resolverHipoteseContextual`
  // (053-E) para a mensagem atual; usada SOMENTE como fallback dentro de
  // `resolverReferenciaParaDestino` (nunca escreve `entityId` direto).
  hipoteseContextual,
  // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 7 — Contrato) —
  // NOVO/OPCIONAL/ADITIVO: contexto de sessao BRUTO (mesma forma de
  // `opts.sessao.context`, `isaCore.js`) repassado para permitir a
  // resolucao ASSIMETRICA "CONTRATO a partir de PACIENTE contextual"
  // (`resolverContratoPorPacienteContextual`, acima neste arquivo) —
  // deliberadamente DIFERENTE do enriquecimento de roteamento da ETAPA
  // 5.1 de `isaCore.js` (que so copia um ID quando o TIPO exigido pelo
  // agente ja bate com o TIPO presente no contexto; ICON so declara
  // precisar de `CONTRATO`/`contratoId` em `NOME_ARGUMENTO_POR_TIPO`,
  // nunca `PACIENTE` — os tipos NUNCA coincidem, entao aquele mecanismo
  // nunca ajuda aqui). Ausente/`[]` preserva o comportamento anterior a
  // esta subetapa byte-a-byte.
  referenciasSessaoBrutas = [],
  // Missao 053-G.1 (Correcao da Precedencia e Contexto Unificado) —
  // NOVO/OPCIONAL/ADITIVO: pre-preenchimento derivado de `sessao.context`
  // (Mecanismo 1), calculado pelo CANAL
  // (`isaConversationContext.js::resolverArgsComContexto`) e agora
  // repassado SEPARADO de `argsPorAgenteExplicito` (que volta a
  // significar exclusivamente "o chamador forneceu isto de verdade",
  // contrato original da Missao 034 -- ver `resolverReferenciaParaDestino`
  // acima). `argsPorAgenteHistorico` NUNCA bloqueia uma tentativa de
  // resolucao (diferente de `argsPorAgenteExplicito`) -- e usado
  // SOMENTE como valor de ultimo recurso, semeado abaixo, e sobrescrito
  // sem hesitacao sempre que a resolucao desta chamada encontra uma
  // referencia NOVA (explicita ou contextual) para o mesmo destino.
  // Ausente/`{}` preserva o comportamento anterior a esta subetapa
  // byte-a-byte.
  argsPorAgenteHistorico = {},
} = {}) {
  // Missao 053-G.1 — ordem do spread importa: o historico entra
  // PRIMEIRO (pode ser sobrescrito por uma resolucao nova abaixo, ou
  // pelo proprio explicito), o explicito entra DEPOIS e nunca e
  // sobrescrito por nada (nem aqui, nem dentro do loop -- nenhuma
  // resolucao roda para um destino cujo argumento ja e explicito, ver
  // `jaTemArgExplicito` em `resolverReferenciaParaDestino`).
  const argsPorAgente = { ...argsPorAgenteHistorico, ...argsPorAgenteExplicito };
  const destinosParaInvocacao = [];
  const resultadosResolucaoFalha = [];
  const resolucoesEntidade = [];

  for (const destino of destinos) {
    const tipoAplicavel = entidadesDetectadas.find((tipo) => RESOLVEDORES[tipo] && RESOLVEDORES[tipo].agentId === destino.agentId);
    if (!tipoAplicavel) {
      destinosParaInvocacao.push(destino);
      continue;
    }

    // Missao 053-F, secao 6 — a hipotese contextual so e repassada quando
    // seu `targetType` e EXATAMENTE o tipo de entidade que este destino
    // espera E seu `resolution` e `RESOLVED_CONTEXTUALLY` (nunca AMBIGUOUS
    // nem NOT_FOUND/NOT_APPLICABLE) — nunca aplicada "por proximidade" a
    // um destino de outro tipo.
    const referenciaContextualAplicavel = (
      hipoteseContextual
      && hipoteseContextual.resolution === RESOLUTION_ANAFORA.RESOLVED_CONTEXTUALLY
      && hipoteseContextual.targetType === tipoAplicavel
      && typeof hipoteseContextual.selectedReference === 'string'
      && hipoteseContextual.selectedReference
    ) ? hipoteseContextual.selectedReference : undefined;

    // eslint-disable-next-line no-await-in-loop -- destinos multi-dominio ja sao sequenciais em isaOrchestration.js::invocarAgentes; manter a mesma disciplina aqui.
    const resolucao = await resolverReferenciaParaDestino({
      destino, tipo: tipoAplicavel, mensagem, identidade, argsPorAgenteExplicito, timeoutMs,
      referenciaContextual: referenciaContextualAplicavel,
    });

    let resolucaoFinal = resolucao;

    // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 7 — Contrato). SOMENTE
    // quando a resolucao "normal" acima (explicita OU contextual do
    // Anaphora Resolver, ambas de tipo CONTRATO) nao encontrou NADA a
    // tentar (`NAO_TENTADO`) — nunca substitui uma tentativa que ja
    // rodou (RESOLVIDO/FALHOU permanecem intocados) — e SOMENTE para o
    // destino "dono" de CONTRATO (`RESOLVEDORES[ENTIDADES.CONTRATO]`,
    // mesma tabela fechada), tenta a via ASSIMETRICA "paciente
    // contextual -> contrato real" (ver cabecalho da funcao acima).
    // "Nunca sobrescreve": um `contratoId` VERDADEIRAMENTE explicito
    // (`argsPorAgenteExplicito`, rank 0 — ver cabecalho de
    // `resolverReferenciaParaDestino`) nunca deve ser substituido por
    // esta via nova, mesmo que a resolucao normal acima tenha devolvido
    // NAO_TENTADO exatamente POR CAUSA desse explicito ja presente
    // (mesmo gate `jaTemArgExplicito` daquela funcao, repetido aqui pois
    // aquela funcao nao expoe o motivo do NAO_TENTADO ao chamador).
    const argumentoContrato = (NOME_ARGUMENTO_POR_TIPO[destino.agentId] || {})[ENTIDADES.CONTRATO];
    const argsExplicitosContrato = argsPorAgenteExplicito[destino.agentId];
    const jaTemContratoIdExplicito = Boolean(
      argumentoContrato
      && Array.isArray(argsExplicitosContrato)
      && argsExplicitosContrato[0]
      && argsExplicitosContrato[0][argumentoContrato] !== undefined,
    );

    // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 7 — Contrato). SOMENTE
    // quando a resolucao "normal" acima (explicita OU contextual do
    // Anaphora Resolver, ambas de tipo CONTRATO) nao encontrou NADA a
    // tentar (`NAO_TENTADO`) — nunca substitui uma tentativa que ja
    // rodou (RESOLVIDO/FALHOU permanecem intocados) —, o destino for o
    // "dono" de CONTRATO (`RESOLVEDORES[ENTIDADES.CONTRATO]`, mesma
    // tabela fechada) E nao houver `contratoId` explicito ja presente,
    // tenta a via ASSIMETRICA "paciente contextual -> contrato real"
    // (ver cabecalho da funcao acima).
    if (
      resolucaoFinal.estado === ESTADOS_RESOLUCAO.NAO_TENTADO
      && tipoAplicavel === ENTIDADES.CONTRATO
      && RESOLVEDORES[ENTIDADES.CONTRATO]
      && destino.agentId === RESOLVEDORES[ENTIDADES.CONTRATO].agentId
      && !jaTemContratoIdExplicito
    ) {
      // eslint-disable-next-line no-await-in-loop -- mesma disciplina sequencial do restante deste loop, acima.
      resolucaoFinal = await resolverContratoPorPacienteContextual({
        destino, identidade, referenciasSessaoBrutas, timeoutMs,
      });
    }

    if (resolucaoFinal.estado === ESTADOS_RESOLUCAO.RESOLVIDO) {
      argsPorAgente[destino.agentId] = [{ [resolucaoFinal.argumentoResolvido]: resolucaoFinal.entityId }];
      resolucoesEntidade.push(resolucaoFinal.registroAuditoria);
      destinosParaInvocacao.push(destino);
    } else if (resolucaoFinal.estado === ESTADOS_RESOLUCAO.FALHOU) {
      resolucoesEntidade.push(resolucaoFinal.registroAuditoria);
      resultadosResolucaoFalha.push(resolucaoFinal.resultadoInvocacao);
    } else {
      destinosParaInvocacao.push(destino);
    }
  }

  return { destinosParaInvocacao, argsPorAgente, resultadosResolucaoFalha, resolucoesEntidade };
}

/**
 * Aplica resolucao de entidade ao caminho WORKFLOW (Missao "035 —
 * Correcao Final", ENTITY RESOLUTION NO WORKFLOW) — mesmo desenho de
 * `resolverEntidadesParaDestinos` acima, reusando INTEGRALMENTE
 * `resolverReferenciaParaDestino` (mesma tabela `RESOLVEDORES`, mesma
 * cadeia de autorizacao via `invocarAgentes`/Policy/Permission/
 * identidade, mesma extracao lexica `extrairReferenciaDeTexto` — NLU
 * nunca fabrica ID —, mesma regra "ambiguidade nunca escolhe"). A UNICA
 * diferenca e o formato de saida: aqui o alvo do merge e `entradaWorkflow`
 * (objeto PLANO, um campo por nome de argumento — ex.: `{ leadId: '...' }`,
 * o mesmo formato que `isaConversationContext.js::resolverArgsComContexto`
 * ja produz para o caminho WORKFLOW), nao `argsPorAgente` (objeto por
 * agente, formato de `invocarAgentes`, usado pelo caminho DIRECT_TOOL) —
 * por isso uma funcao propria em vez de reusar
 * `resolverEntidadesParaDestinos` diretamente, mas ZERO logica de
 * resolucao/autorizacao nova: so o formato do resultado muda.
 *
 * NUNCA SOBRESCREVE (mesma regra do resto deste arquivo): so tenta
 * resolver um argumento que `entradaWorkflow` (explicito OU ja
 * preenchido por `isaConversationContext.js` no turno, ANTES desta
 * etapa) ainda nao tem.
 *
 * Retorna `{ entradaWorkflow, resultadosResolucaoFalha, resolucoesEntidade }`:
 *   - `entradaWorkflow`: a MESMA entrada recebida, com os argumentos
 *     resolvidos (RESOLVIDO) mesclados.
 *   - `resultadosResolucaoFalha`: array (formato
 *     `isaOrchestration.js::invocarAgentes`) — quando NAO-VAZIO, o
 *     workflow NUNCA deve ser avaliado quanto a pre-condicoes nem
 *     executado; deve ser usado DIRETO como resultado final (mesma regra
 *     de `resolverEntidadesParaDestinos`, ver `isaCore.js`).
 *   - `resolucoesEntidade`: o mesmo registro aditivo de auditoria de
 *     `resolverEntidadesParaDestinos` (`isaAudit.js::registrarAuditoria`,
 *     campo `resolucoesEntidade`).
 */
export async function resolverEntidadesParaWorkflow({
  destinos = [], entidadesDetectadas = [], mensagem, identidade, entradaWorkflow = {}, timeoutMs,
  // Missao 053-F, secao 6 — mesmo campo opcional/aditivo de
  // `resolverEntidadesParaDestinos`, acima neste arquivo; mesma regra de
  // aplicabilidade (ver comentario no loop abaixo).
  hipoteseContextual,
  // Missao 053-G.1 — MESMA correcao/mesmo motivo de
  // `resolverEntidadesParaDestinos` acima: `entradaWorkflow` volta a
  // significar exclusivamente "o chamador forneceu isto de verdade"
  // (contrato original da Missao 035); o pre-preenchimento historico de
  // `sessao.context` chega agora por este canal SEPARADO, nunca bloqueia
  // uma resolucao nova, e so serve de ultimo recurso.
  entradaWorkflowHistorico = {},
} = {}) {
  // Missao 053-G.1 — mesma ordem de spread de `resolverEntidadesParaDestinos`:
  // historico primeiro (pode ser sobrescrito), explicito depois (nunca
  // sobrescrito por nada).
  const entradaWorkflowEnriquecida = { ...entradaWorkflowHistorico, ...entradaWorkflow };
  const resultadosResolucaoFalha = [];
  const resolucoesEntidade = [];

  for (const destino of destinos) {
    const tipoAplicavel = entidadesDetectadas.find((tipo) => RESOLVEDORES[tipo] && RESOLVEDORES[tipo].agentId === destino.agentId);
    if (!tipoAplicavel) continue;

    const resolvedor = RESOLVEDORES[tipoAplicavel];
    const argumentoResolvido = (NOME_ARGUMENTO_POR_TIPO[resolvedor.agentId] || {})[tipoAplicavel];
    // Missao 053-G.1 — o gate de "ja tem valor" agora verifica SO o
    // explicito verdadeiro (`entradaWorkflow`), nunca o historico
    // (`entradaWorkflowHistorico`, que fica em
    // `entradaWorkflowEnriquecida` mas nunca em `entradaWorkflow`) —
    // exatamente o mesmo bug/correcao documentado em
    // `resolverReferenciaParaDestino`, so que aqui o gate vivia FORA
    // daquela funcao (que sempre recebia `argsPorAgenteExplicito: {}`
    // fixo no caminho de workflow, nunca foi o ponto do bug aqui).
    if (!argumentoResolvido || entradaWorkflow[argumentoResolvido] !== undefined) continue;

    // Missao 053-F, secao 6 — ver comentario equivalente em
    // `resolverEntidadesParaDestinos`, acima neste arquivo.
    const referenciaContextualAplicavel = (
      hipoteseContextual
      && hipoteseContextual.resolution === RESOLUTION_ANAFORA.RESOLVED_CONTEXTUALLY
      && hipoteseContextual.targetType === tipoAplicavel
      && typeof hipoteseContextual.selectedReference === 'string'
      && hipoteseContextual.selectedReference
    ) ? hipoteseContextual.selectedReference : undefined;

    // eslint-disable-next-line no-await-in-loop -- mesma disciplina sequencial de resolverEntidadesParaDestinos, acima neste arquivo.
    const resolucao = await resolverReferenciaParaDestino({
      destino, tipo: tipoAplicavel, mensagem, identidade, argsPorAgenteExplicito: {}, timeoutMs,
      referenciaContextual: referenciaContextualAplicavel,
    });

    if (resolucao.estado === ESTADOS_RESOLUCAO.RESOLVIDO) {
      entradaWorkflowEnriquecida[resolucao.argumentoResolvido] = resolucao.entityId;
      resolucoesEntidade.push(resolucao.registroAuditoria);
    } else if (resolucao.estado === ESTADOS_RESOLUCAO.FALHOU) {
      resolucoesEntidade.push(resolucao.registroAuditoria);
      resultadosResolucaoFalha.push(resolucao.resultadoInvocacao);
    }
    // NAO_TENTADO: nenhuma referencia extraivel, ou fora de escopo (tipo
    // sem resolvedor, ou resolvedor sem entrada em NOME_ARGUMENTO_POR_TIPO)
    // -- entradaWorkflow segue inalterada para este destino.
  }

  return {
    entradaWorkflow: Object.freeze(entradaWorkflowEnriquecida),
    resultadosResolucaoFalha,
    resolucoesEntidade,
  };
}
