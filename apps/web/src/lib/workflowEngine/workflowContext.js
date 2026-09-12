/**
 * workflowEngine/workflowContext.js
 * Importa de: errorCodes.js
 *
 * Contexto único e imutável de execução de um workflow.
 * Todo motor recebe o contexto — nunca busca dados por conta própria.
 *
 * Estrutura canônica do contexto:
 * {
 *   workflowId, workflowNome, workflowRunId,
 *   usuario, timestamp, simulacao,
 *   paciente, contrato, escala, escalaData, gerarConfig,
 *   financeiro, estadoOperacional, eventos, documentos,
 *   competencias, profissional, proposta, reajuste,
 *   metadata,
 *   _resultados,   // resultados de cada etapa (preenchido durante execução)
 *   _erros,        // erros acumulados
 * }
 */

import { resultadoErro, WF_ERROR_CODES } from './errorCodes.js';

// ─── Campos obrigatórios por tipo de workflow ─────────────────────────────────

const CAMPOS_OBRIGATORIOS = {
  IMPLANTACAO_PACIENTE:         ['pacienteData', 'escalaData', 'gerarConfig'],
  CONVERSAO_PROPOSTA:           ['proposta'],
  GERACAO_ESCALA_PADRAO:        ['pacienteId', 'startDate', 'endDate'],
  GERACAO_ESCALA_ALOCACOES:     ['pacienteId', 'startDate', 'endDate'],
  GERACAO_ESCALA_PLANO:         ['pacienteId', 'startDate', 'endDate'],
  SOLICITACAO_COBERTURA:        ['pacienteId', 'data', 'turno'],
  // ADR-LIFECYCLE-001 (ETAPA 9/10)
  CANCELAMENTO_ATENDIMENTO:     ['atendimentoId'],
  ENCERRAMENTO_ATENDIMENTO:     ['atendimentoId'],
  ALTA_PACIENTE:                ['pacienteId', 'motivo'],
  OBITO_PACIENTE:               ['pacienteId', 'dataObito'],
  SUSPENSAO_PACIENTE:           ['pacienteId', 'motivo', 'dataInicio'],
  INTERNACAO_PACIENTE:          ['pacienteId', 'dataInternacao'],
  REATIVACAO_PACIENTE:          ['pacienteId'],
  REGISTRO_PAGAMENTO:           ['cuidadoraId', 'pagamentoId', 'valor', 'data'],
  // TASK-AUD-006: CONSOLIDACAO_RECEBIMENTOS eliminado — ver workflowRegistry.js
  REAJUSTE_CONTRATUAL:          ['pacienteId', 'novoValor', 'dataReajuste'],
  // SDP CUTOVER FINAL (2026-07-22) — GERACAO_CONTRATO removido: existia só
  // para orquestrar validação + DocumentEngine.generate(), ambos absorvidos
  // por gerarDocumentoViaSdp() (validação própria + geração). Único chamador
  // era useContratoDocumentos.js, migrado para chamar gerarDocumentoViaSdp
  // diretamente — ver GerarContratoModal.jsx.
  NOVA_VERSAO_PLANO:            ['contratoId'],
  CANCELAMENTO_CONTRATO:        ['pacienteId', 'contratoId', 'motivoCancelamento'],
  RENOVACAO_CONTRATUAL:         ['pacienteId', 'contratoId'],
};

// ─── Builder ──────────────────────────────────────────────────────────────────

/**
 * Cria um novo contexto de workflow.
 *
 * @param {string} workflowId - ID do workflow (WORKFLOW_IDS)
 * @param {string} workflowNome - Nome legível
 * @param {object} dados - Dados de entrada do workflow
 * @param {object} [opcoes] - Opções adicionais
 * @param {boolean} [opcoes.simulacao] - true = não grava no banco, não publica eventos
 * @param {string} [opcoes.usuario] - ID do usuário que iniciou
 */
export function criarContexto(workflowId, workflowNome, dados = {}, opcoes = {}) {
  const runId = `wf_${workflowId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    // ─── Identificação ──────────────────────────────────────
    workflowId,
    workflowNome,
    workflowRunId: runId,
    timestamp:     new Date().toISOString(),
    simulacao:     opcoes.simulacao === true,
    usuario:       opcoes.usuario || 'sistema',

    // ─── Dados de entrada (preenchidos pelo caller) ──────────
    pacienteId:    dados.pacienteId    || null,
    pacienteData:  dados.pacienteData  || null,   // dados brutos para criação
    paciente:      dados.paciente      || null,   // registro PB (preenchido na etapa carregar_dados)
    contrato:      dados.contrato      || null,
    escala:        dados.escala        || null,
    escalaData:    dados.escalaData    || null,
    gerarConfig:   dados.gerarConfig   || null,
    financeiro:    dados.financeiro    || null,
    estadoOperacional: dados.estadoOperacional || null,
    documentos:    dados.documentos    || [],
    competencias:  dados.competencias  || [],
    profissional:  dados.profissional  || null,
    proposta:      dados.proposta      || null,
    reajuste:      dados.reajuste      || null,
    metadata:      dados.metadata      || {},

    // Campos específicos de alguns workflows
    startDate:     dados.startDate     || null,
    endDate:       dados.endDate       || null,
    // BUGFIX-002 (P0-6/adjacente): `data` também serve como campo canônico
    // de REGISTRO_PAGAMENTO (data do pagamento) — ver nota mais abaixo sobre
    // o alias `dados.data_pagamento` (nome real enviado por
    // `usePagamentos.js`).
    data:          dados.data          || dados.data_pagamento || null,
    turno:         dados.turno         || null,
    // BUGFIX-003 (07/08/2026) — mesma classe de defeito já documentada
    // várias vezes neste arquivo (P0-2/TASK-CRM-005 acima): campos que um
    // chamador real já enviava (`useAtendimentos.js`, workflow
    // SOLICITACAO_COBERTURA) mas que esta lista fechada descartava
    // silenciosamente antes de qualquer handler enxergar. `atendimentoBase`
    // e `candidataEscolhidaId` são novos neste fix (2 modos de
    // Substituição — automático/assistido); `atendimentoId` habilita
    // persistir a substituição sobre um atendimento já existente (update)
    // em vez de sempre criar um novo.
    atendimentoBase: dados.atendimentoBase || null,
    atendimentoId: dados.atendimentoId || null,
    candidataEscolhidaId: dados.candidataEscolhidaId || null,
    motivo:        dados.motivo        || null,
    // C22 (GAP-OSE-001) — `dataEfetiva` é o nome que a TELA usa.
    //
    // `PacienteFormModal` (único disparador de ALTA/OBITO/SUSPENSAO pela UI)
    // envia `dataEfetiva` para os quatro workflows de ciclo de vida. Esta
    // lista é FECHADA: o campo não constava dela e era descartado em silêncio
    // antes de qualquer handler — e, pior, `CAMPOS_OBRIGATORIOS` exige
    // `dataObito` para OBITO_PACIENTE e `dataInicio` para SUSPENSAO_PACIENTE.
    // Resultado medido no C22: `validarContexto` reprovava com WFE004
    // ("campos ausentes: dataObito") e o workflow era CANCELADO antes da
    // primeira etapa — registrar um óbito pela tela falhava sempre. A alta
    // passava, mas perdia a data efetiva.
    //
    // Aceitar as duas grafias aqui restaura o caminho oficial sem alterar
    // nenhum chamador — exatamente o mesmo remédio já aplicado neste arquivo
    // a `data`/`data_pagamento` (BUGFIX-002 P0-6) e a `novoValor`/`valorNovo`.
    dataEfetiva:   dados.dataEfetiva   || null,
    dataInicio:    dados.dataInicio    || dados.dataEfetiva || null,
    dataFim:       dados.dataFim       || null,
    dataObito:     dados.dataObito     || dados.dataEfetiva || null,
    dataInternacao:dados.dataInternacao || dados.dataEfetiva || null,
    // BUGFIX-002 (P0-6/adjacente): `usePagamentos.js#createPagamento` (único
    // chamador real de REGISTRO_PAGAMENTO) sempre enviou `mes` em
    // snake_case idêntico (sem mismatch aqui), mas os 4 campos abaixo
    // (`pagamentoId`/`cuidadoraId`/`valor`/`data`) — nomes CANÔNICOS
    // exigidos por `CAMPOS_OBRIGATORIOS.REGISTRO_PAGAMENTO` — nunca batiam
    // com o que esse chamador de fato envia (`pagamento_id`/`cuidadora_id`/
    // `valor_pagamento`/`data_pagamento`, snake_case). Resultado:
    // `validarContexto()` falhava SEMPRE para este workflow em produção, e
    // `createPagamento` caía incondicionalmente no fallback fail-open
    // (`histSvc.criar` direto, sem nenhuma validação/idempotência da WFE —
    // exatamente o cenário que P0-6 pede para eliminar). Aceitar as duas
    // grafias aqui restaura o caminho oficial sem alterar nenhum chamador.
    mes:           dados.mes           || null,
    novoValor:     dados.novoValor     ?? dados.valorNovo ?? null,
    dataReajuste:  dados.dataReajuste  || null,
    templateId:    dados.templateId    || null,
    contratoId:    dados.contratoId    || null,
    pagamentoId:   dados.pagamentoId   || dados.pagamento_id   || null,
    cuidadoraId:   dados.cuidadoraId   || dados.cuidadora_id   || null,
    valor:         dados.valor         ?? dados.valor_pagamento ?? null,
    // BUGFIX-002 (P0-1/adjacente, mesma cadeia de CANCELAMENTO_CONTRATO):
    // `PacienteFormModal.jsx` (único chamador real deste workflow) envia
    // `motivo`, nunca `motivoCancelamento` (o nome exigido por
    // CAMPOS_OBRIGATORIOS.CANCELAMENTO_CONTRATO) — mesma classe de defeito
    // acima. `contratoId` continua genuinamente ausente nesse chamador (não
    // é um mismatch de nome — o formulário não tem essa informação
    // disponível no momento da transição de status); ver relatório
    // BUGFIX-002 para o achado registrado separadamente.
    motivoCancelamento: dados.motivoCancelamento || dados.motivo || null,
    // BUGFIX-002 (P0-2): estes 3 campos eram lidos por handlers reais
    // (`renovarContrato`/`salvarReajuste`/`atualizarValorDiarioPaciente`/
    // `publicarEventosRenovacao` em workflowExecutor.js, todos via
    // `ctx.percentual`/`ctx.novaDataFim`/`ctx.observacoes`) mas nunca eram
    // copiados de `dados` para o contexto — ficavam sempre `undefined`,
    // mesmo quando o chamador os enviava corretamente. Efeito mais grave:
    // no workflow RENOVACAO_CONTRATUAL, `renovarContrato` sempre gravava
    // `data_fim: null` (nunca a data pretendida) e as 3 etapas condicionadas
    // a `ctx.percentual` (validar_reajuste/salvar_reajuste/
    // atualizar_valor_paciente) eram sempre puladas, mesmo quando o
    // chamador pedia reajuste junto da renovação.
    percentual:    dados.percentual    ?? null,
    novaDataFim:   dados.novaDataFim   || null,
    // `observacao` (singular) é o nome enviado por `usePagamentos.js` — ver
    // nota acima sobre REGISTRO_PAGAMENTO; `observacoes` (plural) é o nome
    // canônico usado por RENOVACAO_CONTRATUAL.
    observacoes:   dados.observacoes   || dados.observacao || null,

    // TASK-HML-004: campos CRM (Lead, EC, Simulação)
    lead:          dados.lead          || null,
    leadId:        dados.leadId        || null,
    operadorId:    dados.operadorId    || opcoes.usuario || null,
    estudoId:      dados.estudoId      || null,
    simulacaoId:   dados.simulacaoId   || null,
    // TASK-HML-006: entrada inicial do workflow GERAR_PROPOSTA_RASCUNHO —
    // o EC já existe (criado numa execução anterior de CONVERSAO_LEAD_EC),
    // então aqui ele entra como dado inicial (não como resultado de etapa
    // anterior, diferente de `estudoId`/`simulacaoId` acima). valorPlantao/
    // tipoPrecificacao vêm do formulário que o operador preenche antes de
    // disparar o workflow.
    estudoComercialId: dados.estudoComercialId || null,
    valorPlantao:  dados.valorPlantao  ?? null,
    tipoPrecificacao: dados.tipoPrecificacao || null,
    // BUG (TASK-CRM-005): faltavam na lista fechada — `dataInicio`/`dataFim`
    // já existiam (linhas acima), mas estes dois eram descartados
    // silenciosamente antes de chegar em qualquer handler, mesmo quando o
    // caller (LeadViewModal) já os enviava corretamente. Fazia
    // GERAR_PROPOSTA_RASCUNHO sempre falhar em "Calcular Pricing" pra
    // dias_personalizados/quantidade_personalizada.
    diasSelecionados: dados.diasSelecionados || null,
    quantidadePersonalizada: dados.quantidadePersonalizada ?? null,

    // ─── Estado interno da execução ─────────────────────────
    _resultados:   {},   // { etapaId: resultadoSucesso/Erro }
    _erros:        [],   // lista de erros acumulados (etapas opcionais)
    _avisos:       [],   // avisos não fatais
    _rollbacks:    [],   // { etapaId, handler } — para compensação

    // ─── Dados intermediários (preenchidos pelas etapas) ────
    _disponiveis:  null, // CoverageEngine.buscarDisponiveis()
    _rankingResult: null,
    _documentoAnterior: null,
    _planoVigente:  null,
    _escalaGerada:  null,
    _projecao:      null,
    // BUGFIX-003 — Substituições (SOLICITACAO_COBERTURA, 2 modos).
    _modoSubstituicao:      null, // 'automatico' | 'assistido' | 'sem_candidatas'
    _candidataAutomaticaId: null,
    _atendimentoPersistido: null,
  };
}

// ─── Imutabilidade: atualizar resultado de etapa ─────────────────────────────

/**
 * Registra o resultado de uma etapa no contexto.
 * Retorna NOVO objeto de contexto (não muta o original).
 */
export function registrarResultadoEtapa(ctx, etapaId, resultado) {
  return {
    ...ctx,
    _resultados: {
      ...ctx._resultados,
      [etapaId]: resultado,
    },
  };
}

/**
 * Adiciona dado intermediário ao contexto (retorna novo objeto).
 */
export function atualizarContexto(ctx, patch) {
  return { ...ctx, ...patch };
}

/**
 * Registra rollback pendente para compensação em caso de erro.
 */
export function registrarRollback(ctx, etapaId, handlerRollback, dadosCompensacao) {
  return {
    ...ctx,
    _rollbacks: [
      ...ctx._rollbacks,
      { etapaId, handler: handlerRollback, dados: dadosCompensacao },
    ],
  };
}

// ─── Validação ────────────────────────────────────────────────────────────────

/**
 * Valida que o contexto possui os campos obrigatórios para o workflow.
 */
export function validarContexto(ctx) {
  if (!ctx || typeof ctx !== 'object') {
    return resultadoErro(WF_ERROR_CODES.WFE004, 'Contexto nulo ou inválido');
  }

  if (!ctx.workflowId) {
    return resultadoErro(WF_ERROR_CODES.WFE004, 'workflowId ausente no contexto');
  }

  const camposReq = CAMPOS_OBRIGATORIOS[ctx.workflowId] || [];
  const faltando = camposReq.filter(campo => {
    const v = ctx[campo];
    return v === null || v === undefined || v === '';
  });

  if (faltando.length > 0) {
    return resultadoErro(
      WF_ERROR_CODES.WFE004,
      `Contexto incompleto para ${ctx.workflowId}: campos ausentes: ${faltando.join(', ')}`,
      { faltando },
    );
  }

  return { ok: true };
}

// ─── Snapshot (para explainability e histórico) ───────────────────────────────

/**
 * Retorna snapshot do contexto sem dados internos sensíveis.
 */
export function snapshotContexto(ctx) {
  const { _resultados, _erros, _avisos, _rollbacks, _disponiveis,
    _rankingResult, _documentoAnterior, _planoVigente, _escalaGerada, _projecao,
    ...publico } = ctx;
  return {
    ...publico,
    etapasExecutadas: Object.keys(_resultados || {}),
    totalErros: (_erros || []).length,
    totalAvisos: (_avisos || []).length,
  };
}
