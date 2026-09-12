// isaResponse.js — Missao 011 (ISA Foundation), etapa 8/8 (parte 1):
// RESPONSE.
//
// Consolida os resultados de `isaOrchestration.invocarAgentes` (ou a
// ausencia deles, quando o roteamento nem chegou a invocar nada) em
// categorias EXCLUSIVAS e auditaveis (enunciado secao 9): confirmado,
// erro, pendencia, aprovacao necessaria, informacao faltante e, desde a
// Missao 020, ambiguidade. "Nao afirmar execucao sem evidencia" — um item
// so entra em `confirmados` se `ok===true` E houver `dados` retornados
// pela tool real (nunca por suposicao).
//
// Missao 020 (Intent -> Tool Routing + ISA Orchestration, enunciado secao
// 9 — RESULTADO): a ISA precisa distinguir, entre outros, "tool
// inexistente" e "ambiguidade" de um erro de execucao generico. Dois
// tratamentos novos, ambos PURAMENTE aditivos:
//   - `STATUS_INVOCACAO.TOOL_NAO_IMPLEMENTADO` recebe o MESMO tratamento
//     que `AGENTE_NAO_IMPLEMENTADO`/`SEM_TOOL_DISPONIVEL` ja recebiam —
//     todos os tres sao, do ponto de vista do usuario da ISA, "a
//     solicitacao e legitima mas nao ha, hoje, capacidade real para
//     atende-la" (`pendencias`).
//   - `STATUS_INVOCACAO.NEEDS_CLARIFICATION` (mais de uma tool candidata,
//     nenhuma escolhida arbitrariamente) ganha uma categoria PROPRIA
//     (`ambiguidades`) e um novo `TIPOS_RESPOSTA.AMBIGUIDADE` — nunca
//     tratado como erro (nao houve falha nenhuma; a ISA agiu corretamente
//     ao recusar-se a adivinhar, enunciado secao 4).
//
// Missao 026 (Response Integrity + Business Outcome Semantics, PD-56/
// PD-57): ate esta missao, um item so era classificado pelo sucesso de
// TRANSPORTE (`resultado.status===OK && resultado.ok && dados!==undefined`)
// — nunca pelo sucesso de NEGOCIO dentro de `resultado.dados` (o `{ok,
// estado}` que ICRM/ICON/IPAD ja devolvem desde as Missoes 015-019). Uma
// consulta com transporte OK mas ACESSO_NEGADO/NAO_ENCONTRADO no dominio
// caia em `confirmados` e a resposta afirmava "confirmado" para uma
// operacao que, de fato, foi negada ou nao encontrou nada (PD-56 — prova
// documentada em `iconIsa.e2e.test.js`/`icrmIsa.e2e.test.js`, comentario
// "isaResponse.js nao entende semantica de dominio", desde a Missao 015).
// Corrigido usando `isaResultModel.js::classificarNegocio` — nenhum
// estado novo inventado, apenas a leitura do `estado` que os agentes de
// dominio ja emitem. Dois baldes NOVOS, PURAMENTE ADITIVOS
// (`naoEncontrados`, `negados`) e dois `TIPOS_RESPOSTA` novos
// (`NAO_ENCONTRADO`, `NEGADO`) — nenhum balde/tipo anterior foi removido
// ou renomeado (retrocompatibilidade preservada, enunciado secao 5).
// Tools da convencao antiga sem `estado` (IESC/IOPS) continuam caindo em
// `confirmados` exatamente como antes (`classificarDominio` documenta
// esse fallback) — zero regressao para elas.
import { ESTADOS_ROTEAMENTO } from './isaRouting.js';
import { STATUS_INVOCACAO } from './isaOrchestration.js';
import { classificarNegocio, BUSINESS_OUTCOME, construirMensagemNegocioConfirmacao } from './isaResultModel.js';

export const TIPOS_RESPOSTA = Object.freeze({
  CONFIRMADO: 'CONFIRMADO',
  PARCIAL: 'PARCIAL',
  ERRO: 'ERRO',
  PENDENCIA: 'PENDENCIA',
  AMBIGUIDADE: 'AMBIGUIDADE',
  APROVACAO_NECESSARIA: 'APROVACAO_NECESSARIA',
  INFORMACAO_FALTANTE: 'INFORMACAO_FALTANTE',
  // Missao 026 (PD-56) — resultado de negocio explicito, nunca mascarado
  // atras de CONFIRMADO/ERRO genericos (enunciado secao 3).
  NAO_ENCONTRADO: 'NAO_ENCONTRADO',
  NEGADO: 'NEGADO',
});

function temAprovacaoPendente(resultado) {
  return Boolean(
    resultado &&
    resultado.erro &&
    resultado.erro.nome === 'PolicyDenyError' &&
    typeof resultado.erro.mensagem === 'string' &&
    resultado.erro.mensagem.includes('solicitacao registrada:')
  );
}

/**
 * Deriva o `tipo` de resposta a partir das CONTAGENS de cada balde
 * (enunciado secao 3/4 — um unico desfecho de negocio no topo). Extraido
 * como funcao PURA e COMPARTILHADA entre `consolidarResposta`
 * (DIRECT_TOOL) e `consolidarRespostaDeWorkflow` (WORKFLOW, Missao 026)
 * para que as duas trilhas nunca divirjam na mesma regra de prioridade —
 * exatamente a logica que ja estava em producao (Missoes 011-020), apenas
 * generalizada com duas contagens novas (`naoEncontrados`/`negados`) que,
 * quando zero (todo chamador anterior a esta missao), reproduzem
 * BIT-A-BIT o comportamento anterior.
 */
function derivarTipo({ total, confirmados, naoEncontrados, negados, erros, pendencias, ambiguidades, aprovacoesNecessarias }) {
  if (total === 0) return TIPOS_RESPOSTA.PENDENCIA;
  if (confirmados === total) return TIPOS_RESPOSTA.CONFIRMADO;
  if (naoEncontrados === total) return TIPOS_RESPOSTA.NAO_ENCONTRADO;
  if (negados === total) return TIPOS_RESPOSTA.NEGADO;
  if (ambiguidades > 0 && confirmados === 0 && erros === 0 && pendencias === 0 && aprovacoesNecessarias === 0 && naoEncontrados === 0 && negados === 0) {
    return TIPOS_RESPOSTA.AMBIGUIDADE;
  }
  if (aprovacoesNecessarias > 0 && confirmados === 0 && erros === 0 && pendencias === 0 && ambiguidades === 0 && naoEncontrados === 0 && negados === 0) {
    return TIPOS_RESPOSTA.APROVACAO_NECESSARIA;
  }
  if (confirmados === 0 && pendencias > 0 && erros === 0 && ambiguidades === 0 && aprovacoesNecessarias === 0 && naoEncontrados === 0 && negados === 0) {
    return TIPOS_RESPOSTA.PENDENCIA;
  }
  if (confirmados === 0 && erros > 0 && naoEncontrados === 0 && negados === 0 && pendencias === 0 && ambiguidades === 0 && aprovacoesNecessarias === 0) {
    return TIPOS_RESPOSTA.ERRO;
  }
  return TIPOS_RESPOSTA.PARCIAL;
}

/**
 * Consolida a resposta final de uma solicitacao. `decisaoRoteamento` e o
 * retorno de `isaRouting.rotear`; `resultadosInvocacao` e o retorno de
 * `isaOrchestration.invocarAgentes` (array vazio se o roteamento nao
 * chegou a essa etapa — NEEDS_CLARIFICATION/UNSUPPORTED).
 */
export function consolidarResposta(decisaoRoteamento, resultadosInvocacao = []) {
  if (decisaoRoteamento.estado === ESTADOS_ROTEAMENTO.NEEDS_CLARIFICATION) {
    return Object.freeze({
      tipo: TIPOS_RESPOSTA.INFORMACAO_FALTANTE,
      motivo: decisaoRoteamento.motivo,
      confirmados: Object.freeze([]),
      naoEncontrados: Object.freeze([]),
      negados: Object.freeze([]),
      erros: Object.freeze([]),
      pendencias: Object.freeze([]),
      ambiguidades: Object.freeze([]),
      aprovacoesNecessarias: Object.freeze([]),
    });
  }

  if (decisaoRoteamento.estado === ESTADOS_ROTEAMENTO.UNSUPPORTED) {
    return Object.freeze({
      tipo: TIPOS_RESPOSTA.PENDENCIA,
      motivo: decisaoRoteamento.motivo,
      confirmados: Object.freeze([]),
      naoEncontrados: Object.freeze([]),
      negados: Object.freeze([]),
      erros: Object.freeze([]),
      pendencias: Object.freeze(decisaoRoteamento.destinos.map((d) => ({ dominio: d.dominio, motivo: 'dominio nao suportado por agente ISA nesta missao' }))),
      ambiguidades: Object.freeze([]),
      aprovacoesNecessarias: Object.freeze([]),
    });
  }

  const confirmados = [];
  const naoEncontrados = [];
  const negados = [];
  const erros = [];
  const pendencias = [];
  const ambiguidades = [];
  const aprovacoesNecessarias = [];

  for (const resultado of resultadosInvocacao) {
    if (resultado.status === STATUS_INVOCACAO.OK && resultado.ok && resultado.dados !== undefined) {
      // Missao 026 (PD-56) — sucesso de TRANSPORTE nao e mais suficiente;
      // classifica tambem o resultado de NEGOCIO dentro de `dados`.
      const negocio = classificarNegocio(resultado);
      if (negocio === BUSINESS_OUTCOME.NOT_FOUND) {
        naoEncontrados.push(resultado);
      } else if (negocio === BUSINESS_OUTCOME.DENIED) {
        negados.push(resultado);
      } else if (negocio === BUSINESS_OUTCOME.AMBIGUOUS) {
        // Ambiguidade de DOMINIO (ex.: ICON `AMBIGUO`, varios contratos
        // possiveis) — mesmo balde de ambiguidade de ROTEAMENTO: em
        // ambos os casos a ISA se recusa a escolher sozinha (enunciado
        // secao 4), o consumidor trata identicamente.
        ambiguidades.push(resultado);
      } else if (negocio === BUSINESS_OUTCOME.SUCCESS) {
        // Missao 040 (Rich Business Response) — enriquece com
        // `mensagemNegocio` SOMENTE quando `resultado.dados` bate um dos
        // formatos fechados e ja comprovados (ver
        // isaResultModel.js::construirMensagemNegocioConfirmacao). Nunca
        // adiciona um campo generico/inventado para formatos
        // desconhecidos — item permanece EXATAMENTE como antes desta
        // missao nesse caso (nenhuma regressao).
        const mensagemNegocio = construirMensagemNegocioConfirmacao(resultado.dados);
        confirmados.push(mensagemNegocio ? Object.freeze({ ...resultado, mensagemNegocio }) : resultado);
      } else {
        // FAILED/TIMEOUT de DOMINIO dentro de um transporte OK (ex.:
        // CRITERIO_AUSENTE, estado de erro explicito).
        erros.push(resultado);
      }
    } else if (
      resultado.status === STATUS_INVOCACAO.AGENTE_NAO_IMPLEMENTADO ||
      resultado.status === STATUS_INVOCACAO.SEM_TOOL_DISPONIVEL ||
      resultado.status === STATUS_INVOCACAO.TOOL_NAO_IMPLEMENTADO
    ) {
      pendencias.push(resultado);
    } else if (resultado.status === STATUS_INVOCACAO.NEEDS_CLARIFICATION) {
      ambiguidades.push(resultado);
    } else if (temAprovacaoPendente(resultado)) {
      aprovacoesNecessarias.push(resultado);
    } else {
      erros.push(resultado);
    }
  }

  const tipo = derivarTipo({
    total: resultadosInvocacao.length,
    confirmados: confirmados.length,
    naoEncontrados: naoEncontrados.length,
    negados: negados.length,
    erros: erros.length,
    pendencias: pendencias.length,
    ambiguidades: ambiguidades.length,
    aprovacoesNecessarias: aprovacoesNecessarias.length,
  });

  return Object.freeze({
    tipo,
    confirmados: Object.freeze(confirmados),
    naoEncontrados: Object.freeze(naoEncontrados),
    negados: Object.freeze(negados),
    erros: Object.freeze(erros),
    pendencias: Object.freeze(pendencias),
    ambiguidades: Object.freeze(ambiguidades),
    aprovacoesNecessarias: Object.freeze(aprovacoesNecessarias),
  });
}

/**
 * Extrai as unidades "folha" de um `resultadoWorkflow` (`isaWorkflowEngine
 * .executarWorkflow`) para classificacao de negocio: um step comum e sua
 * propria folha; um step de fan-out (`step.filhos` nao-vazio) contribui
 * uma folha POR FILHO (o resultado agregado sintetico do pai —
 * `{ok, filhos}` — nunca carrega `dados` de dominio, so os filhos tem).
 */
function folhasDoWorkflow(resultadoWorkflow) {
  const folhas = [];
  for (const step of resultadoWorkflow.steps || []) {
    if (Array.isArray(step.filhos) && step.filhos.length > 0) {
      for (const filho of step.filhos) {
        folhas.push({ ...filho, dominio: step.agentId, stepId: filho.stepId });
      }
    } else {
      folhas.push(step);
    }
  }
  return folhas;
}

/**
 * Consolida a resposta final de uma execucao de WORKFLOW (Missao 026,
 * PD-57) — ate esta missao, `isaCore.js::consolidarRespostaDecisao`
 * sempre devolvia `confirmados: []` para QUALQUER workflow, mesmo um
 * totalmente bem-sucedido, e `channelResponse.js` nunca leu
 * `resultadoWorkflow` (raiz do PD-57: o canal nunca soube o que um
 * workflow de fato produziu). Aqui o resultado de CADA folha (step ou
 * filho de fan-out) e classificado pela MESMA regra de negocio de
 * `consolidarResposta` (`isaResultModel.js::classificarNegocio`) e
 * agregado nos MESMOS baldes/tipo — um workflow e, do ponto de vista da
 * resposta, indistinguivel de uma sequencia de invocacoes diretas.
 * Um step CANCELLED (cancelamento cooperativo, enunciado
 * `isaWorkflowEngine.js` secao 9) vira `pendencias` (nunca tentou rodar —
 * nao e uma falha de negocio, e trabalho ainda nao feito). Um step
 * FAILED por erro de EXECUCAO (dependencia falhou, input invalido,
 * timeout/erro tecnico — `step.result` e `null`) vira `erros`.
 */
export function consolidarRespostaDeWorkflow(resultadoWorkflow) {
  if (!resultadoWorkflow) {
    return Object.freeze({
      tipo: TIPOS_RESPOSTA.ERRO,
      confirmados: Object.freeze([]),
      naoEncontrados: Object.freeze([]),
      negados: Object.freeze([]),
      erros: Object.freeze([{ dominio: null, agentId: null, erro: { nome: 'WorkflowIndisponivel', mensagem: 'nenhum resultado de workflow disponivel' } }]),
      pendencias: Object.freeze([]),
      ambiguidades: Object.freeze([]),
      aprovacoesNecessarias: Object.freeze([]),
    });
  }

  if ((!resultadoWorkflow.steps || resultadoWorkflow.steps.length === 0) && resultadoWorkflow.error) {
    // Workflow nunca chegou a ter uma folha para classificar (ex.:
    // `WorkflowNaoEncontrado` — missionId adulterado entre a decisao e a
    // execucao) mas TEM um erro proprio — reportado como ERRO explicito,
    // nunca uma PENDENCIA silenciosa (enunciado: "nao mascarar estados").
    return Object.freeze({
      tipo: TIPOS_RESPOSTA.ERRO,
      confirmados: Object.freeze([]),
      naoEncontrados: Object.freeze([]),
      negados: Object.freeze([]),
      erros: Object.freeze([{ dominio: null, agentId: null, erro: resultadoWorkflow.error }]),
      pendencias: Object.freeze([]),
      ambiguidades: Object.freeze([]),
      aprovacoesNecessarias: Object.freeze([]),
    });
  }

  const folhas = folhasDoWorkflow(resultadoWorkflow);
  const confirmados = [];
  const naoEncontrados = [];
  const negados = [];
  const erros = [];
  const pendencias = [];
  const ambiguidades = [];

  for (const folha of folhas) {
    const item = Object.freeze({
      dominio: folha.dominio ?? folha.agentId,
      agentId: folha.agentId,
      tool: folha.tool,
      stepId: folha.stepId,
      dados: folha.result?.dados ?? null,
      erro: folha.error || null,
    });

    if (folha.status === 'CANCELLED') {
      pendencias.push(item);
      continue;
    }
    if (!folha.result) {
      // Execucao nunca completou de fato (dependencia falhou, input
      // invalido, erro tecnico de transporte) — nunca houve resultado de
      // dominio para classificar.
      erros.push(item);
      continue;
    }

    const negocio = classificarNegocio(folha.result);
    if (negocio === BUSINESS_OUTCOME.NOT_FOUND) naoEncontrados.push(item);
    else if (negocio === BUSINESS_OUTCOME.DENIED) negados.push(item);
    else if (negocio === BUSINESS_OUTCOME.AMBIGUOUS) ambiguidades.push(item);
    else if (negocio === BUSINESS_OUTCOME.SUCCESS) confirmados.push(item);
    else erros.push(item);
  }

  const tipo = derivarTipo({
    total: folhas.length,
    confirmados: confirmados.length,
    naoEncontrados: naoEncontrados.length,
    negados: negados.length,
    erros: erros.length,
    pendencias: pendencias.length,
    ambiguidades: ambiguidades.length,
    aprovacoesNecessarias: 0,
  });

  return Object.freeze({
    tipo,
    confirmados: Object.freeze(confirmados),
    naoEncontrados: Object.freeze(naoEncontrados),
    negados: Object.freeze(negados),
    erros: Object.freeze(erros),
    pendencias: Object.freeze(pendencias),
    ambiguidades: Object.freeze(ambiguidades),
    aprovacoesNecessarias: Object.freeze([]),
  });
}
