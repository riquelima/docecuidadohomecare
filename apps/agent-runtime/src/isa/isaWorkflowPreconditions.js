// isaWorkflowPreconditions.js — Missao 035 (Workflow Preconditions +
// Business Absence Semantics).
//
// PROBLEMA (diagnosticado no "segundo erro real do piloto",
// docs/ai/PILOT-NOTES-034.md / relatorio "SECOND ISA PILOT ERROR
// DIAGNOSED"): a mensagem "ISA, me mostre a proposta do lead GL003 Lead
// 002 e verifique se existe um contrato correspondente" selecionava
// corretamente o workflow 'ICRM_CONTRATO_VIA_PROPOSTA' (Missao 021) —
// mas esse workflow sempre exigiu `ctx.inputInicial.propostaId`, um dado
// que a conversa nunca tinha (so `leadId`, resolvido via contexto
// multi-turno, Missao 025). O resultado era uma cascata TECNICA de dois
// erros (`EntradaInvalidaError` -> `DependenciaFalhou`) reportada como
// "falha ao processar: 2 erro(s)" — quando a causa real era uma AUSENCIA
// DE NEGOCIO legitima e conhecida ANTES de qualquer tentativa de
// execucao: este lead, especificamente, nao tem proposta (fato
// verificavel por uma leitura real, nunca inventado).
//
// PRINCIPIO CENTRAL (enunciado Missao 035): nao basta
// INTENT+ENTITY+DOMAIN -> WORKFLOW; e preciso
// INTENT+ENTITY+CONTEXT+CAPABILITIES+REQUIRED INPUTS+PRECONDITIONS ->
// WORKFLOW ELEGIVEL. Este modulo implementa essa camada NOVA, entre a
// escolha do workflow (`isaDecisionEngine.js`, byte-a-byte INALTERADO
// por esta missao) e sua execucao (`isaWorkflowEngine.js::
// executarWorkflow`, tambem INALTERADO) — nunca substitui nenhum dos
// dois motores existentes (mesma regra ja aplicada a
// `isaDecisionEngine.js` desde a Missao 022: "criar a camada de decisao
// ENTRE os motores existentes, nunca substitui-los").
//
// DUAS FASES DELIBERADAMENTE SEPARADAS (enunciado secao 7 — "nao fazer
// leituras de dominio desnecessarias antes do workflow ser considerado
// elegivel; mas tambem nao assumir que toda pre-condicao pode ser
// checada sem consultar o dominio"):
//
//   FASE 1 — `avaliarElegibilidadeEstatica` — PURA, SINCRONA, NUNCA
//   invoca nenhum agente. So compara NOMES de argumento: cada
//   `requiredInputs` do capability do workflow (metadado declarativo,
//   Missao 035 — ver `isaWorkflowCapability.js`) esta presente em
//   `entradaWorkflow` (`availableInputs` — ja preenchido por dado
//   explicito OU por contexto multi-turno,
//   `isaConversationContext.js::resolverArgsComContexto`, ANTES desta
//   camada) OU tem uma ESTRATEGIA DE DERIVACAO registrada (tabela
//   fechada `ESTRATEGIAS_DERIVACAO` abaixo) cujo input de ORIGEM ja esta
//   disponivel. So quando NENHUM dos dois e verdade para algum
//   requiredInput a decisao e, ja aqui, `WORKFLOW_INELIGIBLE` — sem
//   nenhuma leitura de dominio (ex.: pedir "cobertura da escala do
//   paciente" sem NUNCA ter mencionado paciente nenhum — input
//   estruturalmente impossivel para esta conversa).
//
//   FASE 2 — `resolverPrecondicoesWorkflow` — so roda para
//   `requiredInputs` que a FASE 1 marcou "tem estrategia de derivacao E
//   o input de origem esta disponivel". Ai sim, uma invocacao REAL e
//   AUTORIZADA (reusa `isaOrchestration.js::invocarAgentes` — MESMA
//   Policy Layer/Permission Model/auditoria de sempre, nunca um segundo
//   caminho de invocacao, mesmo racional de `isaEntityResolution.js`,
//   Missao 034) decide se o dado e RESOLVED (exatamente 1 resultado),
//   NOT_FOUND (zero — AUSENCIA DE NEGOCIO real, nunca um erro tecnico),
//   AMBIGUOUS (2+, nunca escolhido arbitrariamente) ou
//   UNAUTHORIZED/TECHNICAL_ERROR (a mesma leitura negada ou uma falha
//   tecnica de transporte/dominio).
//
// ZERO BYPASS (mesma garantia de isaEntityResolution.js): a leitura de
// FASE 2 passa integralmente por IDENTITY -> POLICY -> PERMISSION ->
// TOOL -> AUDIT via `executarAcaoDeAgente` (dentro de `invocarAgentes`)
// — nunca um Service chamado diretamente, nunca uma segunda forma de
// autorizacao.
//
// NUNCA INICIA O WORKFLOW SE INELEGIVEL (enunciado secoes 9/11): este
// modulo NUNCA chama `executarWorkflow` — ele so devolve um veredito
// (`WORKFLOW_ELIGIBLE`/`WORKFLOW_INELIGIBLE`) para `isaCore.js` decidir.
// Quando `WORKFLOW_INELIGIBLE`, NENHUM step do workflow roda — em
// particular, nenhum agente "downstream" (ex.: ICON, no caso real desta
// missao) e jamais invocado, eliminando a falsa cascata de "2 erros".
//
// ESCOPO FECHADO, NUNCA POR SIMETRIA (mesmo racional de
// `isaEntityResolution.js::RESOLVEDORES`): `ESTRATEGIAS_DERIVACAO` lista
// SOMENTE o caso real e ja diagnosticado desta missao (`propostaId` <-
// `leadId`, via a nova tool `ICRM.localizarPropostasPorLead` —
// icrmAgent.js — que por sua vez usa um Service (`propostas.listar`) e
// um escopo (`propostas: ['read']`) que JA existiam antes desta missao —
// nenhuma collection nova, nenhum Service novo, nenhuma elevacao de
// autonomia). Generalizar para um terceiro caso exige uma nova decisao
// explicita, nunca uma extrapolacao automatica.
import { obterAgente } from 'agent-os-core';
import { invocarAgentes, STATUS_INVOCACAO } from './isaOrchestration.js';

export const ELEGIBILIDADE_WORKFLOW = Object.freeze({
  WORKFLOW_ELIGIBLE: 'WORKFLOW_ELIGIBLE',
  WORKFLOW_INELIGIBLE: 'WORKFLOW_INELIGIBLE',
});

/**
 * Categorias de resultado POR requiredInput (enunciado secao 3) — nunca
 * colapsadas em um "ERRO" generico.
 */
export const RESULTADO_PRECONDICAO = Object.freeze({
  RESOLVED: 'RESOLVED',
  NOT_FOUND: 'NOT_FOUND',
  AMBIGUOUS: 'AMBIGUOUS',
  PRECONDITION_FAILED: 'PRECONDITION_FAILED',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
  UNAUTHORIZED: 'UNAUTHORIZED',
  TECHNICAL_ERROR: 'TECHNICAL_ERROR',
});

/**
 * Tabela FECHADA (nome do requiredInput -> estrategia de derivacao a
 * partir de OUTRO input, ja disponivel, via uma tool de LOCALIZAR ja
 * registrada). Ver cabecalho — adicionar uma entrada e uma decisao
 * EXPLICITA, nunca automatica.
 */
// Missao "035 - Correcao Final" (ENTITY RESOLUTION NO WORKFLOW) -- exportada
// (antes privada) para que isaCore.js possa, ANTES de tentar qualquer
// resolucao de entidade, saber exatamente qual origemInput (ex.: 'leadId')
// resolveria um requiredInput AUSENTE (ex.: 'propostaId') -- nunca uma
// segunda copia desta tabela, a MESMA fonte de verdade.
export const ESTRATEGIAS_DERIVACAO = Object.freeze({
  propostaId: Object.freeze({
    origemInput: 'leadId',
    agentId: 'ICRM',
    tool: 'localizarPropostasPorLead',
    argOrigem: 'leadId',
    campoResultado: 'propostas',
    entidadeDetectada: 'PROPOSTA',
    modoResultado: 'LISTA',
    // Entidade/operacao EXATAS registradas para esta tool no Tool
    // Registry (`icrmTools.js`) -- e o que `invocarAgentes` usa para
    // ESCOLHER a tool (roteamento generico por entidade+operacao,
    // `isaToolSelection.js`), nunca `estrategia.tool` acima (que e so
    // documentacao). Para esta entrada, coincide com `entidadeDetectada`
    // -- para `pacienteId` abaixo, NAO coincide (ver comentario la).
    entidadeRoteamento: 'PROPOSTA',
    operacaoRoteamento: 'LOCALIZAR',
  }),
  // Missao 041, Frente C (Patient Entity Resolution -- generalizacao
  // autorizada como IMPLEMENT; desenhada na Missao 037B, reafirmada na
  // Missao 038 (`PATIENT-ENTITY-RESOLUTION.md`, Opcao B) como o caminho
  // recomendado de curto prazo). `pacientes` nao tem NENHUM identificador
  // falavel (sem CPF/codigo -- migration 1781320942_001) -- a UNICA forma
  // legitima de chegar a um `pacienteId` a partir da conversa e via um
  // `contratoId` ja conhecido (nunca por nome/CPF/telefone). Isto NAO cria
  // bypass do IPAD: o `pacienteId` aqui derivado so alimenta um
  // `requiredInput` de outro workflow -- qualquer consulta real ao IPAD
  // sobre esse paciente continua passando pelo proprio gate de autorizacao
  // do IPAD, como sempre. `consultarContrato` e uma tool de "resultado
  // unico" (busca por ID exato -- nunca lista, nunca pode ser ambigua),
  // por isso `modoResultado: 'UNICO'` (ver FASE 2 abaixo) -- o modo
  // 'LISTA' (propostaId acima) permanece byte-a-byte inalterado.
  pacienteId: Object.freeze({
    origemInput: 'contratoId',
    agentId: 'ICON',
    tool: 'consultarContrato',
    argOrigem: 'contratoId',
    campoResultado: 'contrato',
    campoValor: 'pacienteId',
    entidadeDetectada: 'PACIENTE',
    modoResultado: 'UNICO',
    // Diferente de `propostaId`: a tool real (`iconTools.js`) registra
    // `consultarContrato` como `{entity:'CONTRATO', operation:'CONSULTAR'}`
    // -- o roteamento generico precisa dessa entidade/operacao EXATA (a do
    // CONTRATO consultado), nao da entidade CONCEITUAL que este modulo
    // deriva no final (PACIENTE, so usada em `entidadeDetectada` para
    // relatorio/semantica de negocio). Achado direto de leitura de codigo
    // (Missao 041, Frente C) -- sem isto, `invocarAgentes` nao encontra
    // nenhuma tool de ICON para 'PACIENTE'/'LOCALIZAR' e toda chamada cai
    // em TOOL_NAO_IMPLEMENTADO -> TECHNICAL_ERROR (nunca testado com
    // silencio -- pego pela propria suite de testes desta missao).
    entidadeRoteamento: 'CONTRATO',
    operacaoRoteamento: 'CONSULTAR',
  }),
});

function inputDisponivel(valor) {
  return valor !== undefined && valor !== null && valor !== '';
}

/**
 * FASE 1 (ver cabecalho) — nunca invoca nada. Classifica cada
 * `requiredInput` do workflow em um de tres baldes:
 *   - DISPONIVEL: ja esta em `entradaWorkflow` (explicito ou de contexto
 *     multi-turno) — nada mais a fazer, RESOLVED direto.
 *   - LOOKUP_PENDENTE: ausente, mas ha uma `ESTRATEGIAS_DERIVACAO` cujo
 *     `origemInput` esta disponivel — FASE 2 decide o resultado real.
 *   - AUSENTE (`PRECONDITION_FAILED`): ausente e sem NENHUM caminho
 *     plausivel — `WORKFLOW_INELIGIBLE` imediato, sem nenhuma leitura.
 *
 * `requiredInputs` vazio (workflow sem nenhum requisito declarado) e
 * SEMPRE `WORKFLOW_ELIGIBLE`, com `reason: 'NOT_APPLICABLE'` (enunciado
 * secao 3 — "nao ha precondicao a checar", distinto de "checamos e
 * confirmamos", mas igualmente elegivel).
 */
export function avaliarElegibilidadeEstatica({ requiredInputs = [], entradaWorkflow = {} } = {}) {
  const detalhes = requiredInputs.map((nome) => {
    if (inputDisponivel(entradaWorkflow[nome])) {
      return Object.freeze({ input: nome, origem: 'DISPONIVEL', resultado: RESULTADO_PRECONDICAO.RESOLVED });
    }
    const estrategia = ESTRATEGIAS_DERIVACAO[nome];
    if (estrategia && inputDisponivel(entradaWorkflow[estrategia.origemInput])) {
      return Object.freeze({ input: nome, origem: 'LOOKUP_PENDENTE', resultado: null, estrategia });
    }
    return Object.freeze({
      input: nome, origem: 'AUSENTE', resultado: RESULTADO_PRECONDICAO.PRECONDITION_FAILED, motivo: 'REQUIRED_INPUT_MISSING',
    });
  });

  const semCaminho = detalhes.filter((d) => d.resultado === RESULTADO_PRECONDICAO.PRECONDITION_FAILED);
  const elegibilidade = semCaminho.length === 0 ? ELEGIBILIDADE_WORKFLOW.WORKFLOW_ELIGIBLE : ELEGIBILIDADE_WORKFLOW.WORKFLOW_INELIGIBLE;

  return Object.freeze({
    elegibilidade,
    requiredInputs: Object.freeze([...requiredInputs]),
    availableInputs: Object.freeze(Object.keys(entradaWorkflow).filter((k) => inputDisponivel(entradaWorkflow[k]))),
    missingInputs: Object.freeze(detalhes.filter((d) => d.origem !== 'DISPONIVEL').map((d) => d.input)),
    detalhes: Object.freeze(detalhes),
    reason: requiredInputs.length === 0
      ? 'NOT_APPLICABLE'
      : (semCaminho.length > 0 ? 'REQUIRED_INPUT_MISSING' : 'STATIC_SATISFIED_OR_LOOKUP_PENDING'),
  });
}

/**
 * FASE 2 (ver cabecalho) — so executa uma leitura REAL para os
 * `requiredInputs` que a FASE 1 marcou `LOOKUP_PENDENTE`. Reusa
 * `invocarAgentes` (nunca um segundo caminho de invocacao) — cada
 * leitura passa por Policy/Permission/Audit exatamente como qualquer
 * outra invocacao da ISA. Nunca lanca.
 *
 * Retorna `entradaWorkflowResolvida` — a MESMA `entradaWorkflow` recebida,
 * com os inputs derivados (RESOLVED) mesclados — para `isaCore.js`
 * repassar a `executarWorkflow` SOMENTE quando `elegibilidade ===
 * WORKFLOW_ELIGIBLE` (nunca usada quando ineligivel).
 */
export async function resolverPrecondicoesWorkflow({ avaliacaoEstatica, entradaWorkflow = {}, identidade, timeoutMs } = {}) {
  const pendentes = avaliacaoEstatica.detalhes.filter((d) => d.origem === 'LOOKUP_PENDENTE');
  if (pendentes.length === 0) {
    return Object.freeze({
      elegibilidade: avaliacaoEstatica.elegibilidade,
      entradaWorkflowResolvida: Object.freeze({ ...entradaWorkflow }),
      detalhes: avaliacaoEstatica.detalhes,
      resultadosLookup: Object.freeze([]),
      reason: avaliacaoEstatica.reason,
      primeiroFalho: null,
    });
  }

  const entradaResolvida = { ...entradaWorkflow };
  const detalhesFinais = [];
  const resultadosLookup = [];

  for (const detalhe of avaliacaoEstatica.detalhes) {
    if (detalhe.origem !== 'LOOKUP_PENDENTE') {
      detalhesFinais.push(detalhe);
      continue;
    }
    const { estrategia, input } = detalhe;
    const destino = Object.freeze({
      agentId: estrategia.agentId,
      dominio: estrategia.agentId,
      registrado: Boolean(obterAgente(estrategia.agentId)),
    });

    // eslint-disable-next-line no-await-in-loop -- mesma disciplina sequencial de isaEntityResolution.js::resolverEntidadesParaDestinos.
    const resultados = await invocarAgentes([destino], {
      acao: 'precondicao_workflow_via_isa',
      nivelAcao: 'LOW',
      timeoutMs,
      identidade,
      argsPorAgente: { [estrategia.agentId]: [{ [estrategia.argOrigem]: entradaWorkflow[estrategia.origemInput] }] },
      intent: 'CONSULTAR',
      // Roteamento generico (`isaToolSelection.js`, via `invocarAgentes`)
      // precisa da entidade/operacao EXATAS registradas para a tool alvo
      // (`entidadeRoteamento`/`operacaoRoteamento`) -- nunca a entidade
      // CONCEITUAL derivada (`entidadeDetectada`), que so serve para
      // semantica de negocio/relatorio (ver comentarios em
      // `ESTRATEGIAS_DERIVACAO`, Missao 041 Frente C).
      entidadesDetectadas: [estrategia.entidadeRoteamento],
      operacoesDetectadas: [estrategia.operacaoRoteamento],
    });
    const resultado = resultados[0];
    resultadosLookup.push(resultado);

    const domainEstado = (resultado && resultado.dados && resultado.dados.estado)
      || (resultado && resultado.erro && resultado.erro.nome)
      || 'ERRO';
    const naoAutorizado = domainEstado === 'ACESSO_NEGADO'
      || domainEstado === 'IDENTIDADE_OBRIGATORIA'
      || (resultado && resultado.erro && (resultado.erro.nome === 'PolicyDenyError' || resultado.erro.nome === 'PermissaoNegadaError'));
    const modoResultado = estrategia.modoResultado || 'LISTA';

    if (modoResultado === 'LISTA') {
      // Modo original (Missao 035) -- byte-a-byte inalterado desde entao.
      // `campoResultado` e um ARRAY; RESOLVED exige exatamente 1 item E
      // `dados.ok === true` (convencao do ICRM: NAO_ENCONTRADO/AMBIGUO
      // tambem tem `ok: true` -- sao estados de negocio validos, nunca
      // falha tecnica).
      const listaResultado = resultado && resultado.ok && resultado.dados && Array.isArray(resultado.dados[estrategia.campoResultado])
        ? resultado.dados[estrategia.campoResultado]
        : null;
      const domainOk = Boolean(resultado && resultado.status === STATUS_INVOCACAO.OK && resultado.ok && resultado.dados && resultado.dados.ok === true);

      if (domainOk && domainEstado === 'OK' && listaResultado && listaResultado.length === 1) {
        entradaResolvida[input] = listaResultado[0].id;
        detalhesFinais.push(Object.freeze({ ...detalhe, resultado: RESULTADO_PRECONDICAO.RESOLVED, valorResolvido: listaResultado[0].id }));
      } else if (domainOk && domainEstado === 'NAO_ENCONTRADO') {
        detalhesFinais.push(Object.freeze({ ...detalhe, resultado: RESULTADO_PRECONDICAO.NOT_FOUND, motivo: 'REQUIRED_ENTITY_NOT_FOUND' }));
      } else if (domainOk && domainEstado === 'AMBIGUO') {
        detalhesFinais.push(Object.freeze({
          ...detalhe, resultado: RESULTADO_PRECONDICAO.AMBIGUOUS, motivo: 'REQUIRED_ENTITY_AMBIGUOUS', total: resultado.dados.total,
        }));
      } else if (naoAutorizado) {
        detalhesFinais.push(Object.freeze({ ...detalhe, resultado: RESULTADO_PRECONDICAO.UNAUTHORIZED, motivo: 'REQUIRED_ENTITY_UNAUTHORIZED' }));
      } else {
        detalhesFinais.push(Object.freeze({ ...detalhe, resultado: RESULTADO_PRECONDICAO.TECHNICAL_ERROR, motivo: domainEstado }));
      }
    } else {
      // Modo 'UNICO' (Missao 041, Frente C) -- `campoResultado` e um
      // OBJETO SO (busca por ID exato, nunca lista/ambiguidade possivel).
      // Diferenca real de convencao encontrada por leitura de codigo (nao
      // presumida por simetria com o modo LISTA): tools de "um resultado
      // so" como `iconAgent.js::consultarContrato` devolvem `ok: false`
      // TANTO para NAO_ENCONTRADO quanto para ACESSO_NEGADO -- `ok` alí
      // significa "contrato obtido E autorizado", nao "resposta de
      // negocio valida" (que e o que `ok: true` significa nas tools de
      // lista do ICRM). Por isso a classificacao aqui usa SOMENTE
      // `estado` (nunca `dados.ok`) para diferenciar OK/NAO_ENCONTRADO/
      // ACESSO_NEGADO -- usar `dados.ok` aqui classificaria incorretamente
      // uma AUSENCIA DE NEGOCIO real (contrato inexistente) como ERRO
      // TECNICO, exatamente o que o enunciado da Missao 041 (Frente O)
      // proibe.
      const chamadaOk = Boolean(resultado && resultado.status === STATUS_INVOCACAO.OK && resultado.ok && resultado.dados);
      const objetoResultado = chamadaOk && resultado.dados[estrategia.campoResultado] && typeof resultado.dados[estrategia.campoResultado] === 'object'
        ? resultado.dados[estrategia.campoResultado]
        : null;
      const valorDerivado = objetoResultado ? objetoResultado[estrategia.campoValor] : null;

      if (chamadaOk && domainEstado === 'OK' && objetoResultado && inputDisponivel(valorDerivado)) {
        entradaResolvida[input] = valorDerivado;
        detalhesFinais.push(Object.freeze({ ...detalhe, resultado: RESULTADO_PRECONDICAO.RESOLVED, valorResolvido: valorDerivado }));
      } else if (chamadaOk && domainEstado === 'NAO_ENCONTRADO') {
        detalhesFinais.push(Object.freeze({ ...detalhe, resultado: RESULTADO_PRECONDICAO.NOT_FOUND, motivo: 'REQUIRED_ENTITY_NOT_FOUND' }));
      } else if (chamadaOk && domainEstado === 'AMBIGUO') {
        detalhesFinais.push(Object.freeze({
          ...detalhe, resultado: RESULTADO_PRECONDICAO.AMBIGUOUS, motivo: 'REQUIRED_ENTITY_AMBIGUOUS', total: resultado.dados.total,
        }));
      } else if (naoAutorizado) {
        detalhesFinais.push(Object.freeze({ ...detalhe, resultado: RESULTADO_PRECONDICAO.UNAUTHORIZED, motivo: 'REQUIRED_ENTITY_UNAUTHORIZED' }));
      } else {
        detalhesFinais.push(Object.freeze({ ...detalhe, resultado: RESULTADO_PRECONDICAO.TECHNICAL_ERROR, motivo: domainEstado }));
      }
    }
  }

  const primeiroFalho = detalhesFinais.find((d) => d.resultado && d.resultado !== RESULTADO_PRECONDICAO.RESOLVED) || null;
  const elegibilidade = primeiroFalho ? ELEGIBILIDADE_WORKFLOW.WORKFLOW_INELIGIBLE : ELEGIBILIDADE_WORKFLOW.WORKFLOW_ELIGIBLE;

  return Object.freeze({
    elegibilidade,
    entradaWorkflowResolvida: Object.freeze(entradaResolvida),
    detalhes: Object.freeze(detalhesFinais),
    resultadosLookup: Object.freeze(resultadosLookup),
    reason: primeiroFalho ? primeiroFalho.resultado : 'RESOLVED',
    primeiroFalho,
  });
}
