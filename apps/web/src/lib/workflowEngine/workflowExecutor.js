/**
 * workflowEngine/workflowExecutor.js
 * Importa de: todos os módulos do WE + engines externos via lazy import
 *
 * ORQUESTRADOR CENTRAL do WorkflowEngine.
 *
 * Princípios:
 * - Nunca calcula, nunca decide regras de negócio.
 * - Apenas coordena: chama engines na ordem declarada, passa contexto.
 * - Toda comunicação com engines é via APIs públicas.
 * - Falhas são tratadas (rollback, aviso, cancelamento) sem relançar.
 *
 * Cada handler recebe (ctx) e retorna resultadoSucesso/resultadoErro.
 */

import { resultadoSucesso, resultadoErro, resultadoAviso, WF_ERROR_CODES, WF_WARNING_CODES, WF_STATUS } from './errorCodes.js';
import { logInicio, logConclusao, logCancelamento, logEtapaInicio, logEtapaConcluida, logEtapaIgnorada, logEtapaErro, logRollback, iniciarTimer } from './workflowLogger.js';
import { workflowExiste, getWorkflowInfo, WORKFLOW_IDS } from './workflowRegistry.js';
import { getEtapas } from './workflowDefinitions.js';
import { criarContexto, atualizarContexto, registrarResultadoEtapa, registrarRollback } from './workflowContext.js';
import { validarPreExecucao, validarEtapa } from './workflowValidator.js';
import { iniciarRun, finalizarRun, registrarInicioEtapa, registrarFimEtapa, getResumoRun } from './workflowHistory.js';
import { publicarWorkflowIniciado, publicarWorkflowEtapaConcluida, publicarWorkflowConcluido, publicarWorkflowCancelado, publicarWorkflowErro } from './workflowEvents.js';
import { simularWorkflow } from './workflowSimulator.js';
import { explicarRun, explicarDefinicao } from './workflowExplainer.js';
// C24: ver a nota em `_pbClient` — o import precisa ser estático para que
// concorrência seja testável.
import pbEstatico from '@/lib/pocketbaseClient';
import { isUniqueConstraintViolation } from '@/lib/pbErrorMessage';

// ─── CONCURRENCY-HARDENING-IMPLEMENTATION-001 (CONC-004/CONC-001/CONC-002) ────
//
// Detecta se um erro de escrita no PocketBase é uma violação de índice único
// (SQLite) — usado para distinguir "outra chamada concorrente já criou este
// mesmo registro" (resultado ESPERADO sob concorrência, não deve assustar o
// operador nem ser tratado como falha técnica genérica) de qualquer outro
// erro real. Delega para `isUniqueConstraintViolation` (lib/pbErrorMessage.js)
// — infraestrutura ÚNICA e compartilhada com `competenciaGeracaoFinanceiraService`
// (CONC-005) e `competenciaService` — evita reimplementar a mesma detecção em
// cada ponto de escrita protegido por índice único.
const _isViolacaoIndiceUnico = isUniqueConstraintViolation;

// ─── API pública do executor ──────────────────────────────────────────────────

/**
 * Executa um workflow completo.
 *
 * @param {string} workflowId - ID do workflow (WORKFLOW_IDS)
 * @param {object} dados - Dados de entrada do workflow
 * @param {object} [opcoes]
 * @param {string} [opcoes.usuario] - ID do usuário
 * @param {boolean} [opcoes.simulacao] - Dry-run (sem gravar/publicar)
 */
export async function executarWorkflow(workflowId, dados = {}, opcoes = {}) {
  // 1. Criar contexto
  const info = getWorkflowInfo(workflowId);
  if (!info) {
    return resultadoErro(WF_ERROR_CODES.WFE001, `Workflow "${workflowId}" não encontrado`);
  }

  const ctx = criarContexto(workflowId, info.nome, dados, {
    usuario:   opcoes.usuario || 'sistema',
    simulacao: opcoes.simulacao === true,
  });

  // 2. Validar pré-condições
  const preCheck = validarPreExecucao(workflowId, ctx);
  if (!preCheck.ok) return preCheck;

  // 3. Modo simulação
  if (ctx.simulacao) {
    return simularWorkflow(workflowId, ctx, { handlers: _handlers });
  }

  // 4. Iniciar histórico e logs
  iniciarRun(ctx);
  logInicio(ctx.workflowRunId, ctx.workflowNome, { pacienteId: ctx.pacienteId });
  const pararTimer = iniciarTimer();

  await publicarWorkflowIniciado(ctx);

  // EPIC-CORE-001 — CONVERSAO_PROPOSTA é a porta única oficial de criação de
  // Paciente/Contrato/Plano a partir de uma Proposta. Publica o evento de
  // domínio dedicado (WorkflowConversaoIniciado, ver domainEvents/eventTypes.js)
  // ADITIVO — não substitui `publicarWorkflowIniciado` (genérico, todos os
  // workflows) nem altera nenhuma das 7 etapas já existentes deste workflow.
  if (workflowId === WORKFLOW_IDS.CONVERSAO_PROPOSTA) {
    try {
      const { eventBus, workflowConversaoIniciado } = await import('@/lib/domainEvents');
      eventBus.publish(workflowConversaoIniciado({
        propostaId: dados.propostaId || dados.proposta?.id,
        operadorId: opcoes.usuario,
      }));
    } catch (e) {
      // Fail-open — mesmo princípio de todos os outros publicadores deste executor.
      console.error('[EPIC-CORE-001] Falha ao publicar WorkflowConversaoIniciado:', e);
    }
  }

  // 5. Executar etapas
  let ctxAtual = ctx;
  const etapas = getEtapas(workflowId);

  // A0.1: guard — workflow registrado mas sem etapas definidas → erro explícito
  if (!etapas || etapas.length === 0) {
    const duracao = pararTimer();
    finalizarRun(ctx.workflowRunId, WF_STATUS.ERRO, duracao, 'Workflow sem etapas definidas');
    return resultadoErro(
      WF_ERROR_CODES.WFE001,
      `Workflow "${info.nome}" (${workflowId}) não possui etapas definidas.`,
      { workflowRunId: ctx.workflowRunId },
    );
  }

  for (const etapa of etapas) {
    ctxAtual = await _executarEtapa(etapa, ctxAtual);

    // Se etapa não-opcional falhou, cancelar workflow
    if (!ctxAtual._ultimaEtapaOk && !etapa.opcional) {
      const duracao = pararTimer();
      const erroMsg = ctxAtual._ultimoErro || 'Etapa falhou';
      logEtapaErro(ctx.workflowRunId, ctx.workflowNome, etapa.id, etapa.motor, erroMsg);
      await publicarWorkflowErro(ctxAtual, etapa, erroMsg);
      await _executarRollbacks(ctxAtual);
      finalizarRun(ctx.workflowRunId, WF_STATUS.ERRO, duracao, erroMsg);
      await publicarWorkflowCancelado(ctxAtual, `Erro na etapa "${etapa.nome}": ${erroMsg}`);

      return resultadoErro(
        WF_ERROR_CODES.WFE012,
        `Workflow "${info.nome}" cancelado na etapa "${etapa.nome}": ${erroMsg}`,
        { workflowRunId: ctx.workflowRunId, etapaId: etapa.id },
      );
    }
  }

  // 6. Concluir
  const duracao = pararTimer();
  finalizarRun(ctx.workflowRunId, WF_STATUS.CONCLUIDO, duracao);
  logConclusao(ctx.workflowRunId, ctx.workflowNome, duracao);

  const resumo = getResumoRun(ctx.workflowRunId);
  await publicarWorkflowConcluido(ctxAtual, duracao, { totalEtapas: etapas.length });

  return resultadoSucesso({
    workflowRunId: ctx.workflowRunId,
    workflowId,
    workflowNome:  info.nome,
    duracao,
    resumo:        resumo.ok ? resumo.dados : null,
    contexto:      ctxAtual,
  });
}

/**
 * Executa uma única etapa pelo nome (para reprocessamento ou debug).
 */
export async function executarPasso(workflowId, etapaId, ctx) {
  const etapas = getEtapas(workflowId);
  if (!etapas) return resultadoErro(WF_ERROR_CODES.WFE001, `Workflow "${workflowId}" não encontrado`);

  const etapa = etapas.find(e => e.id === etapaId);
  if (!etapa) return resultadoErro(WF_ERROR_CODES.WFE003, `Etapa "${etapaId}" não encontrada`);

  return _executarEtapa(etapa, ctx);
}

/**
 * Retorna status de um run.
 */
export function statusRun(workflowRunId) {
  return getResumoRun(workflowRunId);
}

/**
 * Explica um run já executado.
 */
export function explicar(workflowRunId) {
  const resumo = getResumoRun(workflowRunId);
  if (!resumo.ok) return resumo;
  return explicarRun(resumo.dados);
}

/**
 * Explica o que um workflow fará (antes de executar).
 */
export function explicarDefinicaoWorkflow(workflowId, ctx = {}) {
  const info   = getWorkflowInfo(workflowId);
  const etapas = getEtapas(workflowId);
  if (!info || !etapas) {
    return resultadoErro(WF_ERROR_CODES.WFE001, `Workflow "${workflowId}" não encontrado`);
  }
  return explicarDefinicao(workflowId, info.nome, etapas, ctx);
}

/**
 * Simula um workflow sem gravar.
 */
export async function simular(workflowId, dados = {}, opcoes = {}) {
  return executarWorkflow(workflowId, dados, { ...opcoes, simulacao: true });
}

// ─── Execução interna de uma etapa ───────────────────────────────────────────

async function _executarEtapa(etapa, ctx) {
  // Validar etapa (inclui condição)
  const validacao = validarEtapa(etapa, ctx);
  if (!validacao.ok && validacao.contexto?.ignorar) {
    logEtapaIgnorada(ctx.workflowRunId, ctx.workflowNome, etapa.id, 'Condição não atendida');
    const entradaId = registrarInicioEtapa(ctx, etapa);
    registrarFimEtapa(ctx, entradaId, 'ignorada', 0, null);
    return atualizarContexto(ctx, { _ultimaEtapaOk: true, _ultimoErro: null });
  }

  // Handler existe?
  const handler = _handlers[etapa.handler];
  if (!handler) {
    logEtapaErro(ctx.workflowRunId, ctx.workflowNome, etapa.id, etapa.motor, `Handler "${etapa.handler}" não implementado`);
    const ctxErr = atualizarContexto(ctx, {
      _ultimaEtapaOk: false,
      _ultimoErro: `Handler "${etapa.handler}" não implementado`,
    });
    return ctxErr;
  }

  logEtapaInicio(ctx.workflowRunId, ctx.workflowNome, etapa.id, etapa.motor);
  const entradaId = registrarInicioEtapa(ctx, etapa);
  const pararTimer = iniciarTimer();

  try {
    const resultado = await handler(ctx);
    const duracao   = pararTimer();

    if (resultado && resultado.ok) {
      logEtapaConcluida(ctx.workflowRunId, ctx.workflowNome, etapa.id, etapa.motor, duracao);
      registrarFimEtapa(ctx, entradaId, WF_STATUS.CONCLUIDO, duracao, resultado);
      await publicarWorkflowEtapaConcluida(ctx, etapa, duracao);

      // Registrar rollback se declarado
      let ctxNext = registrarResultadoEtapa(ctx, etapa.id, resultado);
      if (etapa.rollback) {
        ctxNext = registrarRollback(ctxNext, etapa.id, etapa.rollback, resultado.dados);
      }

      // Mesclar dados intermediários retornados pelo handler
      if (resultado.dados && typeof resultado.dados === 'object') {
        ctxNext = atualizarContexto(ctxNext, resultado.dados);
      }

      // GAP-WF-001 (CICLO 21) — projetar `resultadoAviso` em `_avisos`.
      //
      // `resultadoAviso()` existe desde o inicio do motor (errorCodes.js) e é
      // usado em 62 pontos deste arquivo para o padrão fail-open: a etapa
      // conclui (`ok: true`), mas alguma consequência NÃO aconteceu — o
      // documento não foi gerado, a escala saiu vazia, o Lead não foi
      // congelado, os atendimentos não foram suspensos.
      //
      // O objeto devolvido sempre chegou inteiro ao chamador (fica em
      // `ctx._resultados[etapaId].aviso`, medido no C21) — mas NUNCA foi
      // projetado no canal que a interface lê. Resultado: 62 produtores,
      // zero mensagens visíveis. Mesma patologia do `gera_cobranca` (C19):
      // um campo escrito para um leitor que não existia.
      //
      // A projeção acontece DEPOIS do merge de `resultado.dados` de
      // propósito: `atualizarContexto` é merge raso, então um handler que
      // devolva `_avisos` em `dados` sobrescreveria a lista. Acumulando aqui,
      // no fim, nenhuma das duas formas se perde.
      //
      // Isto NÃO transforma aviso em erro: `_ultimaEtapaOk` continua `true` e
      // o workflow segue. Quem decide o que mostrar é a camada de
      // apresentação (`uiFeedbackService.avisosDeWorkflow`).
      if (resultado.aviso) {
        ctxNext = atualizarContexto(ctxNext, {
          _avisos: [
            ...(ctxNext._avisos || []),
            `Etapa "${etapa.nome}" concluiu com aviso: ${resultado.aviso}`,
          ],
        });
      }

      return atualizarContexto(ctxNext, { _ultimaEtapaOk: true, _ultimoErro: null });
    } else {
      // Handler retornou erro
      const erroMsg = resultado?.erro || 'Handler retornou falha sem mensagem';
      logEtapaErro(ctx.workflowRunId, ctx.workflowNome, etapa.id, etapa.motor, erroMsg);
      registrarFimEtapa(ctx, entradaId, WF_STATUS.ERRO, pararTimer(), resultado, erroMsg);

      if (etapa.opcional) {
        return atualizarContexto(ctx, {
          _ultimaEtapaOk: true,
          _ultimoErro: null,
          _avisos: [...(ctx._avisos || []), `Etapa opcional "${etapa.nome}" falhou: ${erroMsg}`],
        });
      }

      return atualizarContexto(ctx, { _ultimaEtapaOk: false, _ultimoErro: erroMsg });
    }
  } catch (e) {
    const duracao = pararTimer();
    logEtapaErro(ctx.workflowRunId, ctx.workflowNome, etapa.id, etapa.motor, e.message);
    registrarFimEtapa(ctx, entradaId, WF_STATUS.ERRO, duracao, null, e.message);

    if (etapa.opcional) {
      return atualizarContexto(ctx, {
        _ultimaEtapaOk: true,
        _ultimoErro: null,
        _avisos: [...(ctx._avisos || []), `Etapa opcional "${etapa.nome}" lançou: ${e.message}`],
      });
    }

    return atualizarContexto(ctx, { _ultimaEtapaOk: false, _ultimoErro: e.message });
  }
}

// ─── Rollback ─────────────────────────────────────────────────────────────────

async function _executarRollbacks(ctx) {
  const pendentes = [...(ctx._rollbacks || [])].reverse(); // LIFO
  for (const rb of pendentes) {
    const handler = _handlers[rb.handler];
    if (!handler) {
      logRollback(ctx.workflowRunId, ctx.workflowNome, rb.etapaId, false, `Handler "${rb.handler}" não encontrado`);
      continue;
    }
    try {
      await handler({ ...ctx, _rollbackDados: rb.dados });
      logRollback(ctx.workflowRunId, ctx.workflowNome, rb.etapaId, true, 'ok');
    } catch (e) {
      logRollback(ctx.workflowRunId, ctx.workflowNome, rb.etapaId, false, e.message);
    }
  }
}

// ─── Dry-run real (BUGFIX-002, P0-8) ──────────────────────────────────────────
//
// `executarWorkflow(id, dados, { simulacao: true })` delega inteiramente para
// `simularWorkflow()` (workflowSimulator.js), que por sua vez chama os MESMOS
// handlers reais abaixo (`opcoes.handlers[etapa.handler](ctxSim)`) para
// aproveitar a validação/dados reais na prévia — mas nenhum desses handlers
// checava `ctx.simulacao` antes de gravar no PocketBase ou publicar eventos.
// Resultado documentado pela TEST-COVERAGE-001 (D1): `simulacao: true`
// gravava de verdade (historico_pagamentos, reajustes_contratos,
// planos_assistenciais, atendimentos, contratos) e publicava eventos reais —
// o oposto do que o JSDoc de `executarWorkflow` e o cabeçalho de
// workflowSimulator.js prometem.
//
// Fix centralizado (em vez de editar individualmente cada um dos ~60 pontos
// de escrita): todo handler obtém o client do PocketBase via `_pbClient(ctx)`
// e o barramento de eventos via `_eventos(ctx)` — nunca mais via
// `import(...)` direto. Em execução real (`ctx.simulacao` falsy), o
// comportamento é IDÊNTICO ao anterior (mesmo client/bus reais, zero
// mudança de comportamento). Em simulação, leituras (getOne/getList/
// getFullList) continuam reais — etapas de validação/preview (ex.:
// `buscarPlanoVigente`, checagem de duplicidade de pagamento) precisam de
// dados verdadeiros para produzir uma prévia fiel — mas create/update/delete
// nunca chegam ao banco (retornam um eco sintético dos dados enviados, o
// suficiente para etapas seguintes que leem `resultado.dados` sem quebrar), e
// `eventBus.publish` vira no-op.
//
// Cobertura: todos os handlers que leem/escrevem PocketBase ou publicam
// DomainEvents DIRETAMENTE neste arquivo passam a respeitar `ctx.simulacao`
// — o que cobre integralmente os 5 workflows financeiro/contratuais
// (REGISTRO_PAGAMENTO, REAJUSTE_CONTRATUAL, NOVA_VERSAO_PLANO,
// CANCELAMENTO_CONTRATO, RENOVACAO_CONTRATUAL) e as transições de estado do
// paciente (ALTA/OBITO/SUSPENSAO_PACIENTE) — o escopo coberto pelos defeitos
// identificados na TEST-COVERAGE-001. Handlers que delegam a OUTRO motor com
// import próprio do PocketBase (ex.: EscalaEngine para geração de
// atendimentos, document-workflow para arquivamento,
// commercialProjectionEngine para o funil comercial) não são cobertos por
// este wrapper — ver ressalva registrada no relatório desta sprint
// (BUGFIX-002): estender dry-run a esses motores exigiria alterá-los
// individualmente, fora do escopo desta correção (workflowEngine/
// financialEngine).

async function _pbClient(ctx) {
  // C24 (GAP-OSE-006) — import ESTÁTICO, não dinâmico.
  //
  // Mesma lição do CICLO 17 (`competenciaFechamentoService`): sob execução
  // concorrente, o `await import(...)` dentro da função faz o Vitest resolver
  // o módulo MOCKADO para uma chamada e o REAL para a outra — a segunda morre
  // com "Ambiente TESTE bloqueado". Não é defeito de produção, mas torna
  // impossível TESTAR concorrência, que é exatamente o que este ciclo precisa
  // provar. Sem ciclo de import: `pocketbaseClient` não importa nada daqui.
  const pbReal = pbEstatico;
  if (!ctx || ctx.simulacao !== true) return pbReal;
  return {
    filter: pbReal.filter ? (...args) => pbReal.filter(...args) : undefined,
    collection(nome) {
      const real = pbReal.collection(nome);
      return {
        getOne:      (...args) => real.getOne(...args),
        getList:     (...args) => real.getList(...args),
        getFullList: (...args) => real.getFullList(...args),
        // Escritas em modo simulação nunca tocam o banco — ecoam os dados
        // enviados com um id sintético, suficiente para etapas seguintes
        // que leem `resultado.dados.<algo>.id`.
        create: async (dados = {}) => ({ id: `sim_${nome}_${Math.random().toString(36).slice(2, 12)}`, ...dados, _simulado: true }),
        update: async (id, dados = {}) => ({ id, ...dados, _simulado: true }),
        delete: async () => true,
      };
    },
  };
}

async function _eventos(ctx) {
  const mod = await import('@/lib/domainEvents');
  if (!ctx || ctx.simulacao !== true) return mod;
  // Mantém os event-builders reais (funções puras, sem efeito colateral) —
  // troca só `eventBus` por um stub cujo `publish` é no-op.
  return { ...mod, eventBus: { ...mod.eventBus, publish: () => {} } };
}

// ─── CORREÇÃO 26 (2026-08-20) — Cardinalidade "1 EC = 1 Proposta ativa" ──────
/**
 * Devolve a Proposta ATIVA de um Estudo Comercial, ou `null` se o slot estiver
 * livre.
 *
 * CONTEXTO (auditoria `AUDITORIA_CONSOLIDACAO_PROPOSTA_CENARIOS_2026-08-20.md`):
 * `criarPropostaRascunhoWF` criava uma Proposta nova a CADA execução, sem
 * nenhuma verificação de existência — reproduzido pelo PO (1 Lead → 3
 * Propostas em rascunho). Como os Cenários são vinculados ao
 * `estudo_comercial_id` (nunca a uma Proposta — migrations 041/106/210), as
 * Propostas-irmãs passavam a compartilhar FISICAMENTE o mesmo conjunto de
 * Cenários, e `marcarEscolhaCliente` (unicidade por EC) fazia uma interferir
 * na escolha da outra.
 *
 * A definição de "ativa" NÃO é inventada aqui: vem de `ehPropostaAtiva`
 * (`propostaVersioningEngine`), derivada do mesmo `MAPA_STATUS` que já governa
 * `decidirAcao`/`edicaoBloqueada`. Terminais (aprovada/rejeitada/expirada/
 * convertida/historica) LIBERAM o slot — reabrir uma negociação encerrada
 * continua permitido, como sempre foi.
 *
 * ⚠️ Esta é a camada de DOMÍNIO/WORKFLOW. Ela NÃO substitui o guarda
 * server-side (`pb_hooks/bloqueio-proposta-duplicada.pb.js`), que é quem
 * protege contra `POST /api/collections/propostas/records` direto e contra a
 * janela TOCTOU de duas execuções concorrentes — mesma divisão de
 * responsabilidades já usada em `bloqueio-conflito-escala.pb.js`.
 */
async function _buscarPropostaAtivaDoEstudo(pb, estudoComercialId) {
  if (!estudoComercialId) return null;
  const { ehPropostaAtiva } = await import('@/lib/propostaVersioningEngine');
  // Consulta pelo MESMO cliente `pb` que fará o `create` (recebido por
  // parâmetro), e NÃO pelo helper `listaLimitada` do DAL. Dois motivos:
  //   1. coerência — checagem e escrita enxergam exatamente a mesma
  //      instância/autenticação, sem chance de olharem estados diferentes;
  //   2. `listaLimitada` é compartilhado com o gerador de `numero_proposta`
  //      DENTRO destes mesmos handlers, e os testes existentes o controlam com
  //      `mockResolvedValueOnce`/`mockRejectedValueOnce`. Consumi-lo aqui
  //      sequestraria o valor destinado ao gerador de número — regressão real,
  //      pega por `workflowExecutor.gapsCobertura.test.js` durante esta
  //      correção e corrigida aqui.
  // Interpolação (e não binding `{:ecId}`) DE PROPÓSITO: é o estilo já usado em
  // todo este arquivo, e `pbClient.resolverOpcoes` só aciona `pb.filter()`
  // quando há `params` — método que os mocks de `@/lib/pocketbaseClient` dos
  // testes de workflow não implementam. O valor é um id interno do PocketBase,
  // nunca entrada livre do usuário.
  const resultado = await pb.collection('propostas').getList(1, 200, {
    filter: `estudo_comercial_id = "${estudoComercialId}"`,
    sort: '-created',
    $autoCancel: false,
  });
  return (resultado?.items || []).find((p) => ehPropostaAtiva(p.status)) || null;
}

// ─── Handlers — ponte entre definições e engines ──────────────────────────────
/**
 * Map de handlerName → async function(ctx) → resultado
 *
 * Cada handler:
 * - Recebe o contexto completo
 * - Chama a API pública do motor via lazy import
 * - Retorna resultadoSucesso/resultadoErro
 * - Nunca contém regras de negócio
 */

// ─── GAP-VENCIMENTO-001 (CICLO 20) ───────────────────────────────────────────
//
// A ativação avisa quando a configuração de faturamento nasce sem dia de
// vencimento utilizável.
//
// Auditado no C20: o valor NÃO se perde na ativação. `espelharPropostaNoContrato`
// não o inventa (a Proposta não tem campo de vencimento — só `periodicidade`,
// `ciclo` e `valor_por_ciclo`) e `espelharContratoNoFinanceiro` copia fielmente
// `contrato.dia_vencimento`. Se o operador preencher o dia no Contrato em
// rascunho (`ContratoFormModal`, min 1 max 31), a ativação o preserva. A config
// nasce sem o dia porque ninguém o informou em lugar nenhum do funil.
//
// `0` não é um valor: é como o PocketBase representa "campo numérico
// não-obrigatório vazio" — comprovado gravando `null` e recebendo `0` de volta,
// e gravando `0` num campo cujo schema declara `min: 1`. Por isso a faixa usada
// aqui é a que o PRÓPRIO schema de `contratos.dia_vencimento` declara (1..31),
// e não um número escolhido por conveniência.
//
// Não bloqueia e não inventa default: a Conferência já barra o fechamento
// (VENCIMENTO_AUSENTE, C12), mas só na hora de fechar — muito depois. Este aviso
// chega no instante em que o operador ainda está na tela do Contrato.
// ─── C24 (GAP-OSE-006) — porta única de transição de estado do paciente ─────
//
// Os cinco handlers de ciclo de vida (alta, óbito, suspensão, internação,
// reativação) faziam `pb.collection('pacientes').update({ status })` DIRETO:
// sem ler o estado anterior, sem idempotência, sem arbitragem. Medido no C24:
//
//   ALTA × ÓBITO simultâneos → ambas gravam, o estado final é o da última, e
//                              os DOIS eventos saem. O sistema afirma que o
//                              paciente teve alta E faleceu.
//   ALTA × ALTA simultâneos  → estado final certo por acaso, evento DUPLICADO.
//   estadoAnterior           → literal 'ativo' hardcoded nos publicadores,
//                              falso sempre que o paciente não estava ativo.
//
// Três camadas, na ordem em que se aplicam:
//
//   1. IDEMPOTÊNCIA — já está no estado alvo? Não faz nada e NÃO publica.
//      Cobre repetição sequencial, retry e duplo clique.
//   2. REIVINDICAÇÃO ATÔMICA — cria `(paciente_id, estado_anterior)` na
//      migration 262. O índice único deixa passar UMA transição por estado de
//      origem; é um compare-and-set emulado. A perdedora decide pelo
//      `estado_novo` da vencedora: igual → idempotente; diferente → recusa.
//   3. ESCRITA — com o estado anterior REAL em mãos, para o evento e a
//      auditoria deixarem de mentir.
//
// Liberação: ao ENTRAR no estado X, apaga-se a reivindicação `(paciente, X)`.
// Reentrar num estado libera a saída futura dele — sem expiração por relógio,
// pela mesma razão registrada no C17 (expirar reabre a janela).
//
// `status` é a fonte canônica (decisão de PO do C23). Este helper NÃO escreve
// `estado_operacional`.
const _CLAIM_TRANSICAO = 'paciente_transicao_estado';

/**
 * Executa uma transição de estado de paciente com idempotência e arbitragem.
 *
 * @returns {Promise<{ok:boolean, estadoAnterior?:string, mudou?:boolean, erro?:string, conflitoCom?:string}>}
 */
async function _transicaoEstadoPaciente(ctx, estadoNovo, camposExtras = {}) {
  const pb = await _pbClient(ctx);

  // 1. Estado anterior REAL — nunca mais o literal 'ativo'.
  let estadoAnterior = 'ativo';
  try {
    const atual = await pb.collection('pacientes').getOne(ctx.pacienteId, { $autoCancel: false });
    estadoAnterior = atual?.status || 'ativo';
  } catch (e) {
    return { ok: false, erro: `Paciente não encontrado: ${e.message}` };
  }

  // 2. Idempotência — a mesma operação, de novo, não é uma transição.
  if (estadoAnterior === estadoNovo) {
    return { ok: true, estadoAnterior, mudou: false };
  }

  // 3. Reivindicação atômica sobre o estado de ORIGEM.
  try {
    await pb.collection(_CLAIM_TRANSICAO).create({
      paciente_id:     ctx.pacienteId,
      estado_anterior: estadoAnterior,
      estado_novo:     estadoNovo,
      workflow_id:     ctx.workflowId || null,
      executado_por:   ctx.operadorId || 'sistema',
    }, { $autoCancel: false });
  } catch (e) {
    // Colisão: outra transição partiu do MESMO estado, simultaneamente.
    let dono = null;
    try {
      dono = await pb.collection(_CLAIM_TRANSICAO).getFirstListItem(
        `paciente_id="${ctx.pacienteId}" && estado_anterior="${estadoAnterior}"`,
        { $autoCancel: false },
      );
    } catch { /* corrida na leitura da própria colisão — trata como recusa */ }

    if (dono?.estado_novo === estadoNovo) {
      // Mesma operação: a outra execução já está fazendo exatamente isto.
      return { ok: true, estadoAnterior, mudou: false };
    }
    return {
      ok: false,
      conflitoCom: dono?.estado_novo || null,
      erro: dono?.estado_novo
        ? `Outra mudança de estado deste paciente ("${dono.estado_novo}") está em andamento. `
          + 'Recarregue o cadastro antes de tentar de novo.'
        : 'Outra mudança de estado deste paciente está em andamento.',
    };
  }

  // 4. Escrita — status + auditoria + campos próprios do evento.
  try {
    await pb.collection('pacientes').update(ctx.pacienteId, {
      status: estadoNovo,
      ...camposExtras,
      // C23 (GAP-OSE-005) — as 4 colunas já existem em `pacientes` e são
      // preenchidas por outros handlers deste arquivo.
      workflow_id:     ctx.workflowId || null,
      origem_execucao: 'workflow',
      executado_por:   ctx.operadorId || 'sistema',
      executado_em:    new Date().toISOString(),
    }, { $autoCancel: false });
  } catch (e) {
    return { ok: false, estadoAnterior, erro: e.message };
  }

  // 5. Liberação: reentrar em `estadoNovo` desobstrui a saída futura dele.
  try {
    const antiga = await pb.collection(_CLAIM_TRANSICAO).getFirstListItem(
      `paciente_id="${ctx.pacienteId}" && estado_anterior="${estadoNovo}"`,
      { $autoCancel: false },
    );
    if (antiga?.id) await pb.collection(_CLAIM_TRANSICAO).delete(antiga.id, { $autoCancel: false });
  } catch { /* não havia reivindicação antiga deste estado — caso comum */ }

  return { ok: true, estadoAnterior, mudou: true };
}

// ─── C22 (GAP-OSE-001) — data efetiva de um evento de ciclo de vida ─────────
//
// Alta, Óbito, Suspensão e Internação sao eventos com DATA PROPRIA, que pode
// ser retroativa. Cada workflow herdou um nome diferente para ela
// (`dataObito`, `dataInicio`, `dataInternacao`) enquanto a unica tela que os
// dispara — `PacienteFormModal` — sempre enviou `dataEfetiva`. O contexto
// aceita as duas grafias desde o C22; esta funcao resolve a data uma unica
// vez, na mesma ordem de precedencia, para todos eles.
//
// O fallback para "hoje" e deliberado e conservador: nenhum evento fica sem
// data, e o comportamento anterior (sempre hoje) e preservado quando nenhuma
// data efetiva foi informada.
const _dataEfetiva = (ctx) =>
  ctx?.dataEfetiva
  || ctx?.dataObito
  || ctx?.dataInternacao
  || ctx?.dataInicio
  || new Date().toISOString().slice(0, 10);

// C22 (GAP-OSE-001) — única validação de transição que o domínio declara.
//
// `resolverEstadoPaciente` devolve o registro do catálogo, ou o ESTADO_PADRAO
// marcado com `_naoEncontrado` quando o código não existe — era assim que o
// `alterarEstadoPaciente` (validator.js) decidia bloquear, antes de ser
// aposentado no C25. Hoje aquela função recusa antes de chegar a esse passo;
// esta checagem aqui é a única sobrevivente da ideia.
// Aqui a mesma checagem é feita SEM bloquear: o mandato do C22 exige que alta
// e óbito sejam sempre registráveis.
async function _validarEstadoAlvoNoCatalogo(estadoAlvo) {
  try {
    const { resolverEstadoPaciente } = await import('@/lib/operationalStateEngine');
    const estado = await resolverEstadoPaciente(estadoAlvo);
    if (!estado || estado._naoEncontrado || estado.codigo !== estadoAlvo) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002,
        // C26 (PD-03): "documentos" saiu desta lista. O gate documental
        // baseado em `estado_operacional` foi removido do produto, então
        // prometer que ele "não será aplicado" passou a ser falso — ele não
        // se aplica a estado nenhum, existente ou não.
        `Estado "${estadoAlvo}" não existe no catálogo de estados de paciente — `
        + 'o evento é registrado, mas as regras operacionais desse estado '
        + '(bloqueio de escala e faturamento) não serão aplicadas.');
    }
    return resultadoSucesso({ _estadoAlvoValidado: estadoAlvo });
  } catch (e) {
    return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Catálogo de estados indisponível: ${e.message}`);
  }
}

const _diaVencimentoUtilizavel = (dia) =>
  Number.isInteger(Number(dia)) && Number(dia) >= 1 && Number(dia) <= 31;

function _avisoVencimentoAusente(ctx, config) {
  if (_diaVencimentoUtilizavel(config?.dia_vencimento)) return {};
  return {
    _avisos: [
      ...(ctx._avisos || []),
      'Configuração de faturamento criada sem dia de vencimento. Os Recebimentos '
      + 'desta competência nascerão sem data de vencimento, e o fechamento será '
      + 'bloqueado até que ele seja informado em Financeiro → Configuração '
      + 'Financeira → Editar faturamento.',
    ],
  };
}

const _handlers = {

  // ── BRE: Validações ───────────────────────────────────────────────────────

  async validarDadosPaciente(ctx) {
    try {
      const { bre } = await import('@/lib/businessRulesEngine');
      const res = await bre.avaliar('VALIDAR_PACIENTE', ctx.pacienteData || {});
      // BUGFIX-002 (P0-1): mesma causa raiz documentada em `validarProposta`
      // abaixo — o resultado do BRE é `{permitido, motivo, regra, observacoes}`
      // (ver businessRulesEngine/errorCodes.js), nunca `{ok, dados}`. `res.ok`
      // era sempre `undefined` e `res.dados` sempre `undefined`, então esta
      // validação SEMPRE bloqueava a implantação de qualquer paciente,
      // independente do BRE. "VALIDAR_PACIENTE" também não está cadastrada no
      // catálogo do BRE (registry.js só tem códigos "BR-NNN") — "regra não
      // encontrada" (BRW001) é tratada como não-bloqueante pelo mesmo motivo
      // já documentado em `validarProposta`: não existe hoje nenhuma regra de
      // negócio real implementada para esta validação.
      const regraNaoEncontrada = res.observacoes?.some((o) => o.codigo === 'BRW001');
      if (!res.permitido && !regraNaoEncontrada) {
        return resultadoErro(WF_ERROR_CODES.WFE030, res.motivo || 'Dados inválidos');
      }
      return resultadoSucesso({ _breValidacaoPaciente: 'ok' });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `BRE indisponível — validação ignorada: ${e.message}`);
    }
  },

  async validarProposta(ctx) {
    try {
      // W1.1: carregar itens da proposta para uso posterior em criarPlanoAssistencial
      if (ctx.proposta?.id) {
        const pb = await _pbClient(ctx);
        const itensPage = await pb.collection('proposta_itens')
          .getList(1, 100, { filter: `proposta_id="${ctx.proposta.id}"`, sort: 'created', $autoCancel: false })
          .catch(() => ({ items: [] }));
        // Injeta no contexto para uso pelo handler criarPlanoAssistencial
        Object.assign(ctx, { _propostaItens: itensPage.items });
      }

      const { bre } = await import('@/lib/businessRulesEngine');
      const res = await bre.avaliar('VALIDAR_PROPOSTA', ctx.proposta || {});
      // BUG (Fluxo 001): esta etapa nunca passava, para NENHUMA proposta,
      // bloqueando toda conversão Proposta→Contrato do sistema. Duas causas
      // empilhadas: (1) o resultado do BRE é `{permitido, motivo, regra,
      // observacoes}` (ver businessRulesEngine/errorCodes.js), não `{ok, erro}`
      // — `res.ok` é sempre `undefined`, então `!res.ok` era sempre `true`;
      // (2) "VALIDAR_PROPOSTA" nunca foi cadastrada como regra no catálogo
      // (registry.js só tem códigos "BR-NNN"), então o BRE responde "regra
      // não encontrada" e bloqueia por padrão de segurança (evaluator.js).
      // Como não existe de fato nenhuma regra de negócio implementada aqui
      // hoje, "regra não encontrada" é tratado como não-bloqueante — a
      // validação real de "proposta pode virar contrato" já é feita antes
      // disso, pelo requisito de status === 'aprovada' (ver PropostasPage/
      // PropostaViewModal). Se uma regra "VALIDAR_PROPOSTA" for cadastrada no
      // futuro no catálogo do BRE, ela passa a ser aplicada normalmente aqui.
      const regraNaoEncontrada = res.observacoes?.some((o) => o.codigo === 'BRW001');
      if (!res.permitido && !regraNaoEncontrada) {
        return resultadoErro(WF_ERROR_CODES.WFE033, res.motivo || 'Proposta inválida');
      }
      return resultadoSucesso({ _breValidacaoProposta: 'ok', _propostaItens: ctx._propostaItens || [] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `BRE indisponível: ${e.message}`);
    }
  },

  // Funil progressivo (2026-07-16) — Gate 2 (Proposta → Contrato). Não repete
  // a checagem de contato do Gate 1 (isso é responsabilidade do Lead, já
  // validada em GERAR_PROPOSTA_RASCUNHO) — aqui só o que falta para
  // FORMALIZAR o contrato: modalidade (tipo_atendimento) e valor mensal. Sem
  // isso, `criarContratoRascunhoWF` (via `espelharPropostaNoContrato`) hoje
  // aceita silenciosamente `base_calculo` no fallback e `valor_fixo: null`,
  // gerando um Contrato Rascunho comercialmente incompleto.
  async validarDadosContratuaisWF(ctx) {
    const proposta = ctx.proposta || {};
    const faltando = [];
    if (!proposta.tipo_atendimento || !String(proposta.tipo_atendimento).trim()) {
      faltando.push('modalidade/tipo de atendimento');
    }
    // BUG-E2E-015: `valor_mensal` (preenchido pelo Pricing Engine, via
    // tipo_precificacao) era a ÚNICA prova de valor comercial aceita aqui —
    // mas nem toda Proposta é precificada por ele. Propostas cotadas
    // inteiramente por itens manuais (proposta_itens: quantidade ×
    // valor_unitario, o mesmo total já exibido em PropostaViewModal via
    // `totalProposta()`) nunca têm `valor_mensal`, mesmo com um valor
    // comercial real e definido — caso natural de "Plantões Avulsos"
    // cobrados por item avulso em vez de uma mensalidade fixa. Sem este
    // fallback, essas Propostas ficavam permanentemente travadas em
    // "Aprovada", sem NENHUM caminho válido para virar Contrato (BUG-E2E-015).
    // `ctx._propostaItens` já é carregado pela etapa anterior
    // (`validar_proposta` → `validarProposta`, acima) — nenhuma IO nova aqui.
    const { totalProposta } = await import('@/lib/propostasShared');
    const valorMensal = Number(proposta.valor_mensal) || 0;
    const valorItens  = totalProposta(ctx._propostaItens || []);
    if (valorMensal <= 0 && valorItens <= 0) {
      faltando.push('valor mensal');
    }
    if (faltando.length) {
      return resultadoErro(
        WF_ERROR_CODES.WFE047,
        `Não é possível converter em Contrato: falta${faltando.length > 1 ? 'm' : ''} ${faltando.join(' e ')} na Proposta. Edite a Proposta antes de converter.`,
      );
    }
    return resultadoSucesso({});
  },

  async verificarDuplicataPaciente(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const nome = ctx.proposta?.nome_paciente || ctx.pacienteData?.nome || '';
      if (!nome) return resultadoSucesso({});
      const page = await pb.collection('pacientes').getList(1, 1, {
        // `nome` é texto digitado pelo usuário. Interpolá-lo direto na string
        // de filtro (como era feito aqui) quebra com qualquer nome que contenha
        // aspas — "Maria \"Santos\"" produzia `nome ~ "Maria "Santos""`, filtro
        // malformado, 400 do PocketBase, e a verificação de duplicata caía no
        // catch abaixo virando aviso "Verificação de duplicata falhou".
        // `pb.filter()` é o helper oficial do SDK e escapa o valor.
        filter: pb.filter('nome ~ {:nome}', { nome: nome.slice(0, 30) }),
        $autoCancel: false,
      });
      if (page.items.length > 0) {
        return resultadoAviso(
          { _duplicatasPossiveis: page.items },
          WF_WARNING_CODES.WFW002,
          `Possível paciente duplicado: ${page.items[0].nome}`,
        );
      }
      return resultadoSucesso({ _duplicatasPossiveis: [] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Verificação de duplicata falhou: ${e.message}`);
    }
  },

  async validarReajuste(ctx) {
    try {
      const { bre } = await import('@/lib/businessRulesEngine');
      const res = await bre.avaliar('VALIDAR_REAJUSTE', {
        dataReajuste: ctx.dataReajuste,
        novoValor:    ctx.novoValor,
        pacienteId:   ctx.pacienteId,
      });
      // BUGFIX-002 (P0-1): mesma causa raiz de `validarProposta`/
      // `validarDadosPaciente` — o BRE retorna `{permitido, motivo,
      // observacoes}`, nunca `{ok, erro}`. `res.ok` era sempre `undefined`,
      // então esta validação SEMPRE bloqueava qualquer reajuste contratual.
      // "VALIDAR_REAJUSTE" não está cadastrada no catálogo do BRE
      // (registry.js só tem códigos "BR-NNN") — "regra não encontrada"
      // (BRW001) é tratada como não-bloqueante pelo mesmo motivo já
      // documentado em `validarProposta`.
      const regraNaoEncontrada = res.observacoes?.some((o) => o.codigo === 'BRW001');
      if (!res.permitido && !regraNaoEncontrada) {
        return resultadoErro(WF_ERROR_CODES.WFE043, res.motivo || 'Reajuste inválido');
      }
      return resultadoSucesso({});
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `BRE indisponível: ${e.message}`);
    }
  },

  async validarCancelamentoContrato(ctx) {
    try {
      const { bre } = await import('@/lib/businessRulesEngine');
      const res = await bre.avaliar('VALIDAR_CANCELAMENTO_CONTRATO', {
        contratoId: ctx.contratoId,
        motivo:     ctx.motivoCancelamento,
      });
      // BUGFIX-002 (P0-1): mesma causa raiz de `validarProposta`/
      // `validarDadosPaciente`/`validarReajuste` — o BRE retorna
      // `{permitido, motivo, observacoes}`, nunca `{ok, erro}`. `res.ok` era
      // sempre `undefined`, então esta validação SEMPRE bloqueava qualquer
      // cancelamento de contrato. "VALIDAR_CANCELAMENTO_CONTRATO" não está
      // cadastrada no catálogo do BRE (registry.js só tem códigos "BR-NNN")
      // — "regra não encontrada" (BRW001) é tratada como não-bloqueante pelo
      // mesmo motivo já documentado em `validarProposta`.
      const regraNaoEncontrada = res.observacoes?.some((o) => o.codigo === 'BRW001');
      if (!res.permitido && !regraNaoEncontrada) {
        return resultadoErro(WF_ERROR_CODES.WFE045, res.motivo || 'Cancelamento bloqueado');
      }
      return resultadoSucesso({});
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `BRE indisponível: ${e.message}`);
    }
  },

  // ── PocketBase: Criação de entidades ─────────────────────────────────────

  async criarPaciente(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const dados = ctx.pacienteData || {};
      const pac = await pb.collection('pacientes').create({
        nome:                    dados.nome,
        status:                  'ativo',
        tipo_atendimento:        dados.tipo_atendimento || '',
        valor_diario:            dados.valor_diario ? parseFloat(dados.valor_diario.toString().replace(',', '.')) : null,
        tipo_cobranca:           dados.tipo_cobranca || '',
        valor_contrato_mensal:   dados.valor_contrato_mensal ? parseFloat(dados.valor_contrato_mensal.toString().replace(',', '.')) : null,
        responsavel_financeiro:  dados.responsavel_financeiro || '',
        data_inicio_contrato:    dados.data_inicio_contrato || null,
        dia_faturamento:         dados.dia_faturamento || null,
        dia_vencimento:          dados.dia_vencimento || null,
        observacoes:             dados.observacoes || '',
        // CERT-ASSIST-001 (achado corrigido): auditoria padrão do projeto
        // (migration 098, mesmo padrão já usado por `criarPacienteDeAtivacaoWF`
        // linha ~3577) — a coluna existe desde a migration 098 especificamente
        // para a Implantação Automática do Paciente, mas este handler nunca a
        // escrevia. Correção puramente técnica/localizada: preenche colunas de
        // metadado já declaradas no schema, sem alterar nenhuma regra de
        // negócio nem o formato do retorno do handler.
        workflow_id:      ctx.workflowId || 'IMPLANTACAO_PACIENTE',
        origem_execucao:  'workflow',
        executado_por:    ctx.operadorId || 'sistema',
        executado_em:     new Date().toISOString(),
      }, { $autoCancel: false });
      return resultadoSucesso({ paciente: pac, pacienteId: pac.id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE030, `Falha ao criar paciente: ${e.message}`);
    }
  },

  async rollbackCriarPaciente(ctx) {
    try {
      const id = ctx._rollbackDados?.paciente?.id || ctx.paciente?.id;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('pacientes').delete(id, { $autoCancel: false });
      return resultadoSucesso({ rollback: 'paciente_excluido', id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback paciente falhou: ${e.message}`);
    }
  },

  async criarPacienteFromProposta(ctx) {
    const proposta = ctx.proposta || {};
    return _handlers.criarPaciente({
      ...ctx,
      pacienteData: {
        nome:             proposta.nome_paciente,
        tipo_atendimento: proposta.tipo_atendimento,
        valor_diario:     proposta.valor_diario,
        tipo_cobranca:    proposta.tipo_cobranca,
        observacoes:      proposta.observacoes,
      },
    });
  },

  // TASK-COMERCIAL-002: substitui os antigos handlers separados criarContrato/
  // criarConfigFaturamento (corrigidos pontualmente em TASK-COMERCIAL-001) por uma
  // única chamada ao comercialEngine — a mesma implementação usada por
  // ConfigFinanceiraPage.jsx e PacienteFormModal.jsx. Elimina a 3ª cópia da lógica
  // de criação de contrato/config que existia neste arquivo.
  async criarContratoEFaturamento(ctx) {
    try {
      const { comercialEngine } = await import('@/lib/comercialEngine');
      const pac = ctx.paciente || {};
      const resultado = await comercialEngine.criarContratoCompleto({
        pacienteId: pac.id || ctx.pacienteId,
        contrato:   ctx.contrato || {},
        config:     ctx.config || {},
        origem:     'proposta',
      });
      if (!resultado.ok) {
        return resultadoErro(WF_ERROR_CODES.WFE033, `Falha ao criar contrato/faturamento: ${resultado.erro.mensagem}`, resultado.erro);
      }
      return resultadoSucesso({
        contrato: resultado.contrato, contratoId: resultado.contrato.id,
        configFaturamento: resultado.config,
      });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE033, `Falha ao criar contrato/faturamento: ${e.message}`);
    }
  },

  // Basta apagar o contrato — config_faturamento.contrato_id tem cascadeDelete:true
  // (migration 1781321014_006_created_config_faturamento.js), então a config
  // associada é removida automaticamente pelo PocketBase.
  async rollbackCriarContratoEFaturamento(ctx) {
    try {
      const id = ctx._rollbackDados?.contrato?.id || ctx.contrato?.id;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('contratos').delete(id, { $autoCancel: false });
      return resultadoSucesso({ rollback: 'contrato_e_config_excluidos', id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback contrato/config falhou: ${e.message}`);
    }
  },

  async criarPlanoAssistencial(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const proposta = ctx.proposta || {};
      const plano = await pb.collection('planos_assistenciais').create({
        contrato_id:      ctx.contrato?.id || ctx.contratoId,
        paciente_id:      ctx.paciente?.id || ctx.pacienteId,
        versao:           1,
        status:           'vigente',
        vigencia_inicio:  ctx.contrato?.vigencia_inicio || new Date().toISOString().slice(0, 10),
        tipo_atendimento: proposta.tipo_atendimento || '',
        observacoes:      '',
        origem:           proposta.id ? 'proposta' : 'manual',
      }, { $autoCancel: false });

      // W1.1: criar plano_itens a partir da proposta (se disponível)
      // BUGFIX-001 (CLEAN-002, achado #3): caminho de import corrigido —
      // `mapItemPropostaParaPlano` nunca existiu em '@/lib/propostasShared'
      // (só em '@/hooks/useConverterProposta', ver comentário no topo daquele
      // arquivo: "Exportado para uso no workflowExecutor.js"). Este handler
      // (`criarPlanoAssistencial`) não é mais referenciado por nenhuma
      // definição de workflow ativa (a criação de Plano na Ativação de
      // Contrato usa `criarPlanoDeAtivacaoWF`, corrigido separadamente nesta
      // mesma sprint) — corrigido aqui por correção/consistência, caso volte
      // a ser usado no futuro.
      if (proposta.id && ctx._propostaItens?.length) {
        const { mapItemPropostaParaPlano } = await import('@/hooks/useConverterProposta').catch(() => ({ mapItemPropostaParaPlano: null }));
        if (mapItemPropostaParaPlano) {
          await Promise.all(ctx._propostaItens.map(it =>
            pb.collection('plano_itens').create(
              mapItemPropostaParaPlano(it, plano.id, proposta.tipo_atendimento),
              { $autoCancel: false }
            ).catch(() => null)
          ));
        }
      }

      return resultadoSucesso({ planoAssistencial: plano });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE033, `Falha ao criar plano: ${e.message}`);
    }
  },

  async rollbackCriarPlano(ctx) {
    try {
      const id = ctx._rollbackDados?.planoAssistencial?.id;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('planos_assistenciais').delete(id, { $autoCancel: false });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback plano falhou: ${e.message}`);
    }
  },

  async marcarPropostaConvertida(ctx) {
    try {
      const pb = await _pbClient(ctx);
      await pb.collection('propostas').update(ctx.proposta?.id, {
        status:      'convertida',
        paciente_id: ctx.paciente?.id || ctx.pacienteId,
      }, { $autoCancel: false });
      return resultadoSucesso({ propostaConvertida: true });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Falha ao marcar proposta: ${e.message}`);
    }
  },

  // ── Modalidade ────────────────────────────────────────────────────────────

  async salvarModalidade(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const id = ctx.paciente?.id || ctx.pacienteId;
      const pd = ctx.pacienteData || {};
      await pb.collection('pacientes').update(id, {
        tipo_atendimento:           pd.tipo_atendimento,
        dias_semana_personalizado:  pd.dias_semana_personalizado || [],
        turno_personalizado:        pd.turno_personalizado || '',
      }, { $autoCancel: false });
      return resultadoSucesso({ modalidadeSalva: true });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE030, `Falha ao salvar modalidade: ${e.message}`);
    }
  },

  // ── EscalaEngine ──────────────────────────────────────────────────────────

  async salvarEscalaPadrao(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const pacienteId = ctx.paciente?.id || ctx.pacienteId;
      const ed = ctx.escalaData || {};
      const existing = await pb.collection('escalas_padrao').getList(1, 1, {
        filter: `paciente_id = "${pacienteId}"`, $autoCancel: false,
      });
      const payload = {
        paciente_id:       pacienteId,
        diurno_modo:       ed.diurno_modo  || 'nenhum',
        diurno_cuidadoras: ed.diurno_cuidadoras || [],
        diurno_mapa:       ed.diurno_mapa  || {},
        noturno_modo:      ed.noturno_modo || 'nenhum',
        noturno_cuidadoras: ed.noturno_cuidadoras || [],
        noturno_mapa:      ed.noturno_mapa || {},
      };
      const ep = existing.items.length > 0
        ? await pb.collection('escalas_padrao').update(existing.items[0].id, payload, { $autoCancel: false })
        : await pb.collection('escalas_padrao').create(payload, { $autoCancel: false });
      return resultadoSucesso({ escalaPadrao: ep, _escalaId: ep.id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE031, `Falha ao salvar escala padrão: ${e.message}`);
    }
  },

  async rollbackSalvarEscalaPadrao(ctx) {
    try {
      const id = ctx._rollbackDados?.escalaPadrao?.id;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('escalas_padrao').delete(id, { $autoCancel: false });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback escala padrão: ${e.message}`);
    }
  },

  async gerarEscalaInicial(ctx) {
    try {
      const { gerarEscala } = await import('@/hooks/useGerarEscala');
      // useGerarEscala é um hook — aqui chamamos a função de geração diretamente
      // Em W1.1, migraremos para EscalaEngine.gerar() da API pública
      const gc = ctx.gerarConfig || {};
      const pid = ctx.paciente?.id || ctx.pacienteId;
      if (!pid || !gc.dataInicio) return resultadoAviso({}, WF_WARNING_CODES.WFW001, 'gerarConfig incompleto');
      // Delegação — EscalaEngine puro sem hook
      const { EscalaEngine } = await import('@/lib/escalaEngine');
      const res = await EscalaEngine.gerarPorEscalaPadrao(pid, gc.dataInicio, gc.dataFim || gc.dataInicio);
      return resultadoSucesso({ _escalaGerada: res });
    } catch (e) {
      return resultadoAviso({ _escalaGerada: null }, WF_WARNING_CODES.WFW002, `Geração de escala: ${e.message}`);
    }
  },

  async validarParametrosGeracao(ctx) {
    if (!ctx.pacienteId) return resultadoErro(WF_ERROR_CODES.WFE035, 'pacienteId ausente');
    if (!ctx.startDate)  return resultadoErro(WF_ERROR_CODES.WFE035, 'startDate ausente');
    if (!ctx.endDate)    return resultadoErro(WF_ERROR_CODES.WFE035, 'endDate ausente');
    return resultadoSucesso({});
  },

  async carregarDadosGeracao(ctx) {
    // W1.2: branch por workflowId para carregar dados específicos de cada modo
    try {
      const pb = await _pbClient(ctx);
      const wfId = ctx.workflowId || '';

      const [pacPage, cuidsPage] = await Promise.all([
        pb.collection('pacientes').getOne(ctx.pacienteId, { $autoCancel: false }),
        pb.collection('cuidadoras').getList(1, 1000, { filter: 'status="ativo"', sort: 'nome', $autoCancel: false }),
      ]);

      const base = { paciente: pacPage, _cuidadoras: cuidsPage.items };

      // Modo ALOCACOES: carregar profissional_clientes ativos
      if (wfId === 'GERACAO_ESCALA_ALOCACOES') {
        const alocPage = await pb.collection('profissional_clientes')
          .getList(1, 100, { filter: `paciente_id="${ctx.pacienteId}" && ativo=true`, $autoCancel: false })
          .catch(() => ({ items: [] }));
        if (!alocPage.items.length) {
          return resultadoErro(WF_ERROR_CODES.WFE035, 'Paciente não possui Alocações ativas. Cadastre as alocações na ficha das profissionais (aba Alocações) ou gere por Escala Padrão.');
        }
        return resultadoSucesso({ ...base, _alocacoes: alocPage.items });
      }

      // Modo PLANO: carregar plano vigente + itens de modalidade
      if (wfId === 'GERACAO_ESCALA_PLANO') {
        const planosPage = await pb.collection('planos_assistenciais')
          .getList(1, 1, { filter: `paciente_id="${ctx.pacienteId}" && status="vigente"`, sort: '-vigencia_inicio', $autoCancel: false })
          .catch(() => ({ items: [] }));
        if (!planosPage.items.length) {
          return resultadoErro(WF_ERROR_CODES.WFE035, 'Paciente não possui Plano Assistencial vigente.');
        }
        const plano = planosPage.items[0];
        const itensPage = await pb.collection('plano_itens')
          .getList(1, 200, { filter: `plano_assistencial_id="${plano.id}" && natureza="modalidade_assistencial"`, $autoCancel: false })
          .catch(() => ({ items: [] }));
        if (!itensPage.items.length) {
          return resultadoErro(WF_ERROR_CODES.WFE035, 'O Plano vigente não possui itens de modalidade (cuidado contínuo).');
        }
        return resultadoSucesso({ ...base, _plano: plano, _itensMod: itensPage.items });
      }

      // Modo PADRAO (default): retorna apenas paciente + cuidadoras
      return resultadoSucesso(base);
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE035, `Falha ao carregar dados: ${e.message}`);
    }
  },

  async verificarPeriodoGerado(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const page = await pb.collection('atendimentos').getList(1, 1, {
        filter: `paciente_id="${ctx.pacienteId}" && data>="${ctx.startDate}" && data<="${ctx.endDate}"`,
        $autoCancel: false,
      });
      if (page.totalItems > 0) {
        return resultadoAviso({ _existentes: page.totalItems }, WF_WARNING_CODES.WFW002, `${page.totalItems} atendimentos já existem no período`);
      }
      return resultadoSucesso({ _existentes: 0 });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Verificação de período: ${e.message}`);
    }
  },

  async construirMapaAlocadasParaGeracao(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const { ce } = await import('@/lib/coverageEngine');
      // BUGFIX-005 (BUG-E2E-017): `estado != "cancelado"` — sem este filtro,
      // um atendimento CANCELADO continuava "ocupando" a cuidadora no
      // pre-check de conflito, mesmo o hook de bloqueio real
      // (pb_hooks/bloqueio-conflito-escala.pb.js) e `_verificarConflitoAlocacao`
      // (ADR-LIFECYCLE-001 ETAPA 8: "atendimento cancelado libera a agenda")
      // já tratando cancelado como agenda livre. Mesma categoria de defeito
      // do cross-turno corrigido acima: pre-check mais restritivo que a
      // regra oficial, podia falso-bloquear dias válidos e reduzir/zerar a
      // geração ao reaproveitar uma cuidadora com atendimentos cancelados
      // no período.
      const page = await pb.collection('atendimentos').getList(1, 5000, {
        filter: `data>="${ctx.startDate}" && data<="${ctx.endDate}" && estado != "cancelado"`,
        fields: 'id,data,cuidadora_diurno_id,cuidadora_noturno_id',
        $autoCancel: false,
      });
      const mapa = ce.construirMapaAlocadas(page.items);
      return resultadoSucesso({ _mapaAlocadas: mapa });
    } catch (e) {
      return resultadoAviso({ _mapaAlocadas: new Map() }, WF_WARNING_CODES.WFW002, `Mapa alocadas: ${e.message}`);
    }
  },

  async gerarAtendimentos(ctx) {
    // W1.1/W1.2: branch por workflowId para usar a pure function correta do EscalaEngine
    try {
      const pb = await _pbClient(ctx);
      const {
        gerarPayloadsAtendimento,
        gerarPayloadsAtendimentoPorAlocacoes,
        gerarPayloadsAtendimentoPorPlano,
      } = await import('@/lib/escalaEngine');
      const { acharVinculo, resolverCustoPlantao, faturamentoDiarioPaciente, getGradeDoPacienteAsync } = await import('@/lib/escalaShared');
      const { construirMapaAlocadas, verificarConflitoMapa } = await import('@/lib/coverageEngine');
      const { calcMargemBruta } = await import('@/lib/financialEngine');

      const paciente   = ctx.paciente;
      const pacienteId = ctx.pacienteId || paciente?.id;
      const startDate  = ctx.startDate;
      const endDate    = ctx.endDate;
      const wfId       = ctx.workflowId || '';

      if (!pacienteId || !startDate || !endDate) {
        return resultadoErro(WF_ERROR_CODES.WFE035, 'pacienteId, startDate e endDate são obrigatórios');
      }

      // TASK-FIN-005: pré-resolve a configuração comercial UMA VEZ (já em
      // contexto assíncrono, pacienteId já conhecido) e monta uma versão de
      // `paciente` com os campos legados de cobrança sobrescritos quando o
      // financeiroAdapter encontrar um contrato/config comercial utilizável.
      // Mantém `faturamentoDiarioPaciente`/`escalaEngine/generator.js`
      // 100% síncronos e inalterados — só o dado de entrada muda, nunca a
      // fórmula (mesma estratégia validada em AtendimentoFormModal, TASK-FIN-002,
      // e recomendada para este seam na análise TASK-FIN-003). Modo PLANO não
      // usa faturamentoDiario nesta função — não precisa desta resolução.
      let pacienteParaFaturamento = paciente;
      if (wfId !== 'GERACAO_ESCALA_PLANO') {
        try {
          const { resolverConfiguracaoFinanceira, sobrescreverCamposLegados } = await import('@/lib/financeiroAdapter');
          const resolvidoComercial = await resolverConfiguracaoFinanceira(pacienteId, paciente);
          pacienteParaFaturamento = sobrescreverCamposLegados(paciente, resolvidoComercial);
        } catch (e) {
          // financeiroAdapter indisponível — mantém o paciente legado original,
          // mesmo comportamento de antes desta migração.
          pacienteParaFaturamento = paciente;
        }
      }

      // Datas já existentes no período (comum a todos os modos)
      const existentesPage = await pb.collection('atendimentos').getList(1, 2000, {
        filter: `paciente_id="${pacienteId}" && data>="${startDate} 00:00:00" && data<="${endDate} 23:59:59"`,
        fields: 'data', $autoCancel: false,
      });
      const datasExistentes = new Set(
        existentesPage.items.map(a => new Date(a.data).toISOString().slice(0, 10))
      );

      let result;

      // ── MODO: ALOCAÇÕES ──────────────────────────────────────────────────
      if (wfId === 'GERACAO_ESCALA_ALOCACOES') {
        const alocacoes  = ctx._alocacoes || [];
        const cuidadoras = ctx._cuidadoras || [];
        const cuidById   = Object.fromEntries(cuidadoras.map(c => [c.id, c]));
        const { grade }  = await getGradeDoPacienteAsync(paciente);
        const custoTurno = (vinculo, turno) => resolverCustoPlantao({ vinculo, cuidadora: cuidById[vinculo?.profissional_id], turno });

        // CERT-OPS-03C (07/08/2026) — INV-E01: `ctx._mapaAlocadas` já é
        // construído pela etapa `construir_mapa_alocadas` de
        // `GERACAO_ESCALA_BASE` para os 3 modos (workflowDefinitions.js) —
        // até esta correção, só o modo Escala Padrão de fato o usava. Mesmo
        // fallback defensivo do modo Padrão abaixo, para o caso (fora do
        // Workflow Engine, ex. chamada direta em teste) de `ctx._mapaAlocadas`
        // não estar presente.
        const mapaAlocadasAloc = ctx._mapaAlocadas instanceof Map
          ? ctx._mapaAlocadas
          : construirMapaAlocadas(
              // BUGFIX-005 (BUG-E2E-017): `estado != "cancelado"` — ver nota
              // em construirMapaAlocadasParaGeracao acima; mesmo fallback
              // defensivo (chamada direta fora do Workflow Engine) precisa
              // da mesma regra pra não divergir do caminho principal.
              (await pb.collection('atendimentos').getList(1, 5000, {
                filter: `data>="${startDate} 00:00:00" && data<="${endDate} 23:59:59" && estado != "cancelado"`,
                fields: 'data,cuidadora_diurno_id,cuidadora_noturno_id', $autoCancel: false,
              })).items
            );

        result = gerarPayloadsAtendimentoPorAlocacoes({
          paciente, grade, startDate, endDate,
          alocacoes, cuidById, datasExistentes,
          custoTurno,
          // TASK-FIN-005: usa o paciente pré-resolvido pelo financeiroAdapter
          // (ver acima) em vez do `pac` que o gerador passaria — mesmo objeto,
          // só com os campos comerciais atualizados quando aplicável.
          faturamentoDiario: (_pac, date, cfg) => faturamentoDiarioPaciente(pacienteParaFaturamento, date, cfg),
          margemBruta: (fat, custo) => calcMargemBruta(fat, custo),
          mapaAlocadas:      mapaAlocadasAloc,
          verificarConflito: (cId, dStr, t, mapa, outro) => verificarConflitoMapa(cId, dStr, t, mapa, outro),
        });

      // ── MODO: PLANO ASSISTENCIAL ─────────────────────────────────────────
      } else if (wfId === 'GERACAO_ESCALA_PLANO') {
        const plano    = ctx._plano;
        const itensMod = ctx._itensMod || [];
        if (!plano) {
          return resultadoErro(WF_ERROR_CODES.WFE035, 'Plano assistencial não disponível no contexto');
        }
        result = gerarPayloadsAtendimentoPorPlano({
          paciente, plano, itensMod, startDate, endDate, datasExistentes,
        });

      // ── MODO: ESCALA PADRÃO (default) ────────────────────────────────────
      } else {
        const escalas = await pb.collection('escalas_padrao').getList(1, 1, {
          filter: `paciente_id="${pacienteId}"`, $autoCancel: false,
        });
        const escala = escalas.items[0] || null;
        if (!escala) {
          return resultadoErro(WF_ERROR_CODES.WFE035, 'Escala padrão não encontrada para o paciente');
        }

        const todasCuidadoras = ctx._cuidadoras || (await pb.collection('cuidadoras')
          .getList(1, 1000, { filter: 'status="ativo"', $autoCancel: false }).then(p => p.items));
        const cuidadorasMap = Object.fromEntries(todasCuidadoras.map(c => [c.id, c]));

        const vinculos = await pb.collection('profissional_clientes')
          .getList(1, 100, { filter: `paciente_id="${pacienteId}" && ativo=true`, $autoCancel: false })
          .then(p => p.items).catch(() => []);

        const mapaAlocadas = ctx._mapaAlocadas instanceof Map
          ? ctx._mapaAlocadas
          : construirMapaAlocadas(
              // BUGFIX-005 (BUG-E2E-017): `estado != "cancelado"` — ver nota
              // em construirMapaAlocadasParaGeracao acima; mesmo fallback
              // defensivo (chamada direta fora do Workflow Engine) precisa
              // da mesma regra pra não divergir do caminho principal.
              (await pb.collection('atendimentos').getList(1, 5000, {
                filter: `data>="${startDate} 00:00:00" && data<="${endDate} 23:59:59" && estado != "cancelado"`,
                fields: 'data,cuidadora_diurno_id,cuidadora_noturno_id', $autoCancel: false,
              })).items
            );

        const custoTurno = (cuidadoraId, turno) => resolverCustoPlantao({
          vinculo:   acharVinculo(vinculos, cuidadoraId, pacienteId),
          cuidadora: cuidadorasMap[cuidadoraId],
          turno,
        });
        const vincIdDe = (cuidadoraId) => acharVinculo(vinculos, cuidadoraId, pacienteId)?.id || null;

        result = gerarPayloadsAtendimento({
          paciente, escala, startDate, endDate,
          cuidadorasMap, datasExistentes, mapaAlocadas,
          custoTurno,
          // TASK-FIN-005: idem ao modo ALOCACOES acima — paciente pré-resolvido.
          faturamentoDiario: (_pac, date, cfg) => faturamentoDiarioPaciente(pacienteParaFaturamento, date, cfg),
          margemBruta:       (fat, custo) => calcMargemBruta(fat, custo),
          verificarConflito: (cId, dStr, t, mapa, outro) => verificarConflitoMapa(cId, dStr, t, mapa, outro),
          vincIdDe,
        });
      }

      const { payloads, gerados, pulados, erros, conflitos = [] } = result;

      // Persistir em PocketBase — PERF-N+1: criação em paralelo (mesmo padrão de
      // usePlanoAssistencial.js), em vez de sequencial (evita 1 round-trip por dia).
      // ADR-LIFECYCLE-001: `estado:'previsto'` gravado explicitamente (não só
      // inferido por fallback em resolverEstadoAtendimento) — o registro em si
      // carrega o vocabulário oficial desde a criação, mesmo padrão já usado
      // por pacientes.estado_operacional (nunca fica ambíguo no dado bruto).
      // CONCURRENCY-HARDENING-IMPLEMENTATION-001 (CONC-004): `idx_atend_pac_data_unique`
      // (migration 177) agora rejeita, no próprio banco, uma segunda geração
      // concorrente para o mesmo paciente/data — antes, `datasExistentes.has()`
      // só checava em memória (TOCTOU), permitindo duplicidade real sob
      // concorrência (CERT-PERF-001/CERT-X02-FINAL-001). O catch abaixo já
      // existia (não falha o workflow inteiro por 1 dia conflitante) — a
      // mudança é detectar e rotular especificamente o caso "outra chamada
      // concorrente já gerou este dia", em vez de reportar como erro técnico
      // genérico.
      let conflitosConcorrencia = 0;
      const errosCriacao = [];
      const registrosCriados = [];
      const resultadosCriacao = await Promise.all(payloads.map(payload =>
        pb.collection('atendimentos').create({ ...payload, estado: 'previsto' }, { $autoCancel: false })
          .then(rec => { registrosCriados.push(rec); return true; })
          .catch(e => {
            if (_isViolacaoIndiceUnico(e)) {
              conflitosConcorrencia++;
              errosCriacao.push(`${payload.data?.slice(0, 10)}: já gerado por outra geração concorrente (conflito de concorrência controlado)`);
            } else {
              errosCriacao.push(`${payload.data?.slice(0, 10)}: ${e.message}`);
            }
            return false;
          })
      ));
      const criados = resultadosCriacao.filter(Boolean).length;

      if (criados === 0 && payloads.length === 0) {
        return resultadoAviso(
          { _gerados: 0, _pulados: pulados, _conflitos: conflitos },
          WF_WARNING_CODES.WFW002,
          `Nenhum atendimento gerado — ${pulados} dias pulados`,
        );
      }

      return resultadoSucesso({
        _gerados:               criados,
        _pulados:               pulados,
        _conflitos:             conflitos,
        _conflitosConcorrencia: conflitosConcorrencia,
        _erros:                 [...(erros || []), ...errosCriacao],
        _geradosPeloWE:         true,
        // ADR-LIFECYCLE-001 (ETAPA 6): religa AtendimentoCriado (fábrica já
        // existia, nunca publicada — ver domainEvents/eventFactory.js) sem
        // duplicar EscalaGerada (evento agregado, já publicado por
        // publicarEventosGeracao) — um por atendimento individual criado.
        _atendimentosGeradosNovos: registrosCriados.map(r => ({ id: r.id, paciente_id: r.paciente_id, data: r.data })),
      });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE032, `Geração de atendimentos falhou: ${e.message}`);
    }
  },

  // ── CoverageEngine ────────────────────────────────────────────────────────

  async validarSlotCobertura(ctx) {
    if (!ctx.pacienteId) return resultadoErro(WF_ERROR_CODES.WFE037, 'pacienteId ausente');
    if (!ctx.data)       return resultadoErro(WF_ERROR_CODES.WFE037, 'data ausente');
    if (!ctx.turno)      return resultadoErro(WF_ERROR_CODES.WFE037, 'turno ausente');
    return resultadoSucesso({ slotValido: true });
  },

  async buscarDisponiveisCobertura(ctx) {
    try {
      const { ce } = await import('@/lib/coverageEngine');
      const pb = await _pbClient(ctx);
      const [paciente, cuidsPage, vinculosPage, atendExistentesPage] = await Promise.all([
        pb.collection('pacientes').getOne(ctx.pacienteId, { $autoCancel: false }),
        pb.collection('cuidadoras').getList(1, 500, { filter: 'status="ativo"', $autoCancel: false }),
        pb.collection('profissional_clientes').getList(1, 500, {
          filter: `paciente_id="${ctx.pacienteId}"`, $autoCancel: false,
        }),
        // BUGFIX-003 (achado durante a execução real, diretamente relacionado
        // ao fluxo de Substituições): sem isto, `verificarDisponibilidade`
        // sempre recebia `atendExistentes=[]` (default), então
        // `_verificarConflitoAlocacao` NUNCA disparava — uma cuidadora já
        // escalada em outro paciente na mesma data/turno podia ser oferecida
        // (e até auto-selecionada, no modo automático) como substituta.
        // Reaproveita o mesmo filtro por data (INV-E01) já usado no resto do
        // Processo Operacional para prevenção de conflito.
        pb.collection('atendimentos').getList(1, 500, {
          filter: `data >= "${ctx.data} 00:00:00" && data <= "${ctx.data} 23:59:59"`,
          $autoCancel: false,
        }),
      ]);
      const res = await ce.buscarDisponiveis({
        paciente,
        data:      ctx.data,
        turno:     ctx.turno,
        cuidadoras: cuidsPage.items,
        vinculos:  vinculosPage.items,
        atendExistentes: atendExistentesPage.items,
      });
      if (!res.ok) return resultadoErro(WF_ERROR_CODES.WFE037, res.erro);
      return resultadoSucesso({ _disponiveis: res.dados, paciente });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE037, `CoverageEngine falhou: ${e.message}`);
    }
  },

  async rankearCandidatasCobertura(ctx) {
    try {
      const { ce } = await import('@/lib/coverageEngine');
      const disponiveis = ctx._disponiveis || [];
      if (!disponiveis.length) {
        return resultadoErro(WF_ERROR_CODES.WFE037, 'Nenhuma cuidadora disponível para rankear');
      }
      const res = ce.calcularRanking({
        candidatas: disponiveis,
        paciente:   ctx.paciente,
        data:       ctx.data,
        turno:      ctx.turno,
      });
      return resultadoSucesso({ _rankingResult: res.ok ? res.dados : [] });
    } catch (e) {
      return resultadoAviso({ _rankingResult: [] }, WF_WARNING_CODES.WFW002, `Ranking: ${e.message}`);
    }
  },

  // BUGFIX-003 (07/08/2026) — Substituições Operacionais. Decisão de PO:
  // MODO AUTOMÁTICO quando há 1 única candidata elegível OU a configuração
  // `substituicao_automatica_habilitada` (system_settings, reaproveitando
  // settingsService já existente) está ligada; MODO ASSISTIDO nos demais
  // casos com candidatas; `sem_candidatas` quando a busca não achou ninguém
  // (etapas anteriores já são puladas nesse caso — `ctx._disponiveis` vem
  // vazio ou ausente).
  async decidirModoSubstituicao(ctx) {
    try {
      const disponiveis = ctx._disponiveis || [];
      if (disponiveis.length === 0) {
        return resultadoSucesso({ _modoSubstituicao: 'sem_candidatas', _candidataAutomaticaId: null });
      }

      const { getSystemSetting } = await import('@/services/settingsService');
      const autoConfigRaw = await getSystemSetting('substituicao_automatica_habilitada');
      const autoConfig = autoConfigRaw === true || autoConfigRaw === 'true';

      const ehAutomatico = disponiveis.length === 1 || autoConfig === true;
      if (!ehAutomatico) {
        return resultadoSucesso({ _modoSubstituicao: 'assistido', _candidataAutomaticaId: null });
      }

      const ranking = ctx._rankingResult || [];
      const melhorId = ranking[0]?.cuidadora?.id || disponiveis[0]?.id || null;
      return resultadoSucesso({ _modoSubstituicao: 'automatico', _candidataAutomaticaId: melhorId });
    } catch (e) {
      // Falha ao ler configuração não pode travar a substituição — cai para
      // o caminho mais seguro (assistido, exige confirmação humana).
      return resultadoAviso(
        { _modoSubstituicao: 'assistido', _candidataAutomaticaId: null },
        WF_WARNING_CODES.WFW002,
        `Decisão de modo de substituição: ${e.message}`,
      );
    }
  },

  // BUGFIX-003 — grava de fato a substituição. Roda quando `ctx.candidataEscolhidaId`
  // já veio preenchido (2ª chamada, pós-confirmação do modo assistido) OU
  // quando `decidirModoSubstituicao` concluiu 'automatico' (mesma chamada).
  // Reaproveita `resolverCustoPlantao` (FinancialEngine, o mesmo usado pela
  // geração de escala) para o reflexo financeiro, e o padrão oficial de
  // auditoria do projeto (workflow_id/origem_execucao/executado_por/
  // executado_em — migration 172, mesmo padrão da migration 098).
  async persistirSubstituicao(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const candidataId = ctx.candidataEscolhidaId || ctx._candidataAutomaticaId;
      if (!candidataId) {
        return resultadoErro(WF_ERROR_CODES.WFE048, 'Nenhuma candidata válida para persistir a substituição');
      }
      const turno = ctx.turno;
      if (turno !== 'diurno' && turno !== 'noturno') {
        return resultadoErro(WF_ERROR_CODES.WFE048, `Turno inválido para substituição: "${turno}"`);
      }

      const cuidadora = await pb.collection('cuidadoras').getOne(candidataId, { $autoCancel: false });

      const { resolverCustoPlantao, faturamentoDiarioPaciente } = await import('@/lib/escalaShared');
      const custo = resolverCustoPlantao({ vinculo: null, cuidadora, turno }) || 0;

      const camposTurno = turno === 'diurno'
        ? {
            cuidadora_diurno_id: candidataId,
            tipo_diurno: 'substituicao',
            cuidadora_diurno_titular_id: ctx.cuidadoraId || ctx.atendimentoBase?.cuidadora_diurno_titular_id || null,
          }
        : {
            cuidadora_noturno_id: candidataId,
            tipo_noturno: 'substituicao',
            cuidadora_noturno_titular_id: ctx.cuidadoraId || ctx.atendimentoBase?.cuidadora_noturno_titular_id || null,
          };

      const camposAuditoria = {
        workflow_id:      ctx.workflowId || 'SOLICITACAO_COBERTURA',
        origem_execucao:  'workflow',
        executado_por:    ctx.operadorId || 'sistema',
        executado_em:     new Date().toISOString(),
      };

      let atendimento;
      let eraNovo;
      let camposAnteriores = null;

      if (ctx.atendimentoId) {
        // Substituição sobre um atendimento JÁ existente — guarda o estado
        // anterior do(s) campo(s) deste turno para permitir rollback fiel.
        const atual = await pb.collection('atendimentos').getOne(ctx.atendimentoId, { $autoCancel: false });
        // Inclui também os campos financeiros agregados no snapshot de
        // rollback — a etapa de reflexo financeiro (abaixo) reescreve
        // custo_total/faturamento/lucro do atendimento inteiro, então um
        // rollback fiel precisa devolvê-los ao valor anterior também.
        camposAnteriores = turno === 'diurno'
          ? {
              cuidadora_diurno_id: atual.cuidadora_diurno_id,
              tipo_diurno: atual.tipo_diurno,
              cuidadora_diurno_titular_id: atual.cuidadora_diurno_titular_id,
              custo_total: atual.custo_total,
              faturamento: atual.faturamento,
              lucro: atual.lucro,
            }
          : {
              cuidadora_noturno_id: atual.cuidadora_noturno_id,
              tipo_noturno: atual.tipo_noturno,
              cuidadora_noturno_titular_id: atual.cuidadora_noturno_titular_id,
              custo_total: atual.custo_total,
              faturamento: atual.faturamento,
              lucro: atual.lucro,
            };
        atendimento = await pb.collection('atendimentos').update(
          ctx.atendimentoId, { ...camposTurno, ...camposAuditoria }, { $autoCancel: false },
        );
        eraNovo = false;
      } else {
        const base = ctx.atendimentoBase || {};
        const payload = {
          paciente_id: ctx.pacienteId,
          data:        ctx.data,
          semana:      base.semana,
          origem:      'substituicao',
          ...base,
          ...camposTurno,
          ...camposAuditoria,
        };
        // CONCURRENCY-HARDENING-IMPLEMENTATION-001 (CONC-001): `idx_atend_pac_data_unique`
        // (migration 177) agora rejeita, no próprio banco, uma segunda criação
        // concorrente de atendimento para o mesmo paciente/data (CERT-PERF-001/
        // CERT-X02-FINAL-001 confirmaram 2 atendimentos duplicados, cada um com
        // custo/faturamento próprios, sob 2 chamadas simultâneas sem
        // `atendimentoId`). Em vez de deixar a segunda chamada falhar com um
        // erro técnico genérico, ela CONVERGE para o mesmo registro que a
        // primeira já criou — aplicando os campos do SEU turno sobre a linha
        // existente (idempotência real: 2 chamadas concorrentes, mesmo alvo,
        // terminam em 1 único atendimento com o resultado determinístico de
        // quem chegou por último, sem duplicar dado nem lançamento financeiro).
        try {
          atendimento = await pb.collection('atendimentos').create(payload, { $autoCancel: false });
          eraNovo = true;
        } catch (eCreate) {
          if (!_isViolacaoIndiceUnico(eCreate)) throw eCreate;
          // Achado real (mandato §19, corrigido autonomamente): o campo
          // `data` do PocketBase é normalizado na gravação para
          // "YYYY-MM-DD HH:mm:ss.SSSZ" (ex.: geração de escala grava
          // "2026-08-13 15:00:00.000Z" a partir de um input "2026-08-13") —
          // um filtro por igualdade exata de string (`data="${ctx.data}"`)
          // praticamente nunca bate com o valor realmente persistido, o que
          // fazia esta busca de convergência sempre retornar vazio e
          // relançar o erro original (mascarando a violação de unicidade
          // como uma falha técnica genérica). Corrigido para um filtro por
          // faixa do dia — mesmo padrão já usado em
          // `competenciaGeracaoFinanceiraService.js#_resolverAdiantadoPorProfissional`.
          const diaStr = String(ctx.data).slice(0, 10);
          const existentesPage = await pb.collection('atendimentos').getList(1, 1, {
            filter: `paciente_id="${ctx.pacienteId}" && data >= "${diaStr} 00:00:00" && data <= "${diaStr} 23:59:59"`,
            $autoCancel: false,
          });
          const existente = existentesPage.items[0];
          if (!existente) throw eCreate; // violação não explicada por esta chave — não mascarar
          // Mesmo snapshot de rollback fiel usado no branch `ctx.atendimentoId`
          // acima — a convergência por concorrência é, na prática, uma
          // atualização, e o rollback precisa poder desfazê-la da mesma forma.
          camposAnteriores = turno === 'diurno'
            ? {
                cuidadora_diurno_id: existente.cuidadora_diurno_id,
                tipo_diurno: existente.tipo_diurno,
                cuidadora_diurno_titular_id: existente.cuidadora_diurno_titular_id,
                custo_total: existente.custo_total,
                faturamento: existente.faturamento,
                lucro: existente.lucro,
              }
            : {
                cuidadora_noturno_id: existente.cuidadora_noturno_id,
                tipo_noturno: existente.tipo_noturno,
                cuidadora_noturno_titular_id: existente.cuidadora_noturno_titular_id,
                custo_total: existente.custo_total,
                faturamento: existente.faturamento,
                lucro: existente.lucro,
              };
          atendimento = await pb.collection('atendimentos').update(
            existente.id, { ...camposTurno, ...camposAuditoria }, { $autoCancel: false },
          );
          eraNovo = false;
        }
      }

      // Reflexo financeiro (mandato PO: "atualizar os reflexos financeiros
      // quando aplicável"). `custo_total`/`faturamento`/`lucro` são campos
      // agregados por atendimento (não por turno), então recalculamos os 3
      // considerando o estado FINAL dos dois turnos após a troca — reaproveita
      // exatamente as mesmas funções do FinancialEngine já usadas pela geração
      // de escala (generator.js): resolverCustoPlantao, faturamentoDiarioPaciente,
      // calcMargemBruta. Não duplica fórmula nenhuma.
      try {
        const { calcMargemBruta } = await import('@/lib/financialEngine');
        const paciente = await pb.collection('pacientes').getOne(ctx.pacienteId, { $autoCancel: false });

        const cuidDiurnoIdFinal  = turno === 'diurno' ? candidataId : atendimento.cuidadora_diurno_id;
        const cuidNoturnoIdFinal = turno === 'noturno' ? candidataId : atendimento.cuidadora_noturno_id;
        const is24x24   = !!cuidDiurnoIdFinal && cuidDiurnoIdFinal === cuidNoturnoIdFinal;
        const temDiurno  = !!cuidDiurnoIdFinal;
        const temNoturno = !!cuidNoturnoIdFinal && !is24x24;

        let custoTotalFinal = custo; // custo do turno recém-trocado, já calculado acima
        const outroTurno   = turno === 'diurno' ? 'noturno' : 'diurno';
        const outroCuidId  = turno === 'diurno' ? cuidNoturnoIdFinal : cuidDiurnoIdFinal;
        if (outroCuidId && outroCuidId !== candidataId) {
          const outraCuidadora = await pb.collection('cuidadoras').getOne(outroCuidId, { $autoCancel: false }).catch(() => null);
          if (outraCuidadora) {
            custoTotalFinal += resolverCustoPlantao({ vinculo: null, cuidadora: outraCuidadora, turno: outroTurno }) || 0;
          }
        }
        custoTotalFinal = Math.round(custoTotalFinal * 100) / 100;

        const fat   = faturamentoDiarioPaciente(paciente, new Date(atendimento.data), { temDiurno, temNoturno, is24x24 });
        const lucro = Math.round(calcMargemBruta(fat, custoTotalFinal).valor * 100) / 100;

        atendimento = await pb.collection('atendimentos').update(atendimento.id, {
          custo_total: custoTotalFinal,
          faturamento: fat,
          lucro,
        }, { $autoCancel: false });
      } catch (eFin) {
        // Não bloqueia a substituição por falha no recálculo financeiro —
        // o atendimento/troca de cuidadora já está persistido e correto;
        // registra aviso para investigação, mas não desfaz a operação.
        console.warn('[BUGFIX-003] Falha ao recalcular reflexo financeiro da substituição:', eFin.message);
      }

      return resultadoSucesso({
        _atendimentoPersistido:         atendimento,
        _atendimentoEraNovo:            eraNovo,
        _camposAnterioresSubstituicao:  camposAnteriores,
        _custoSubstituicao:             custo,
      });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE048, `Falha ao persistir substituição: ${e.message}`);
    }
  },

  // BUGFIX-003 — rollback fiel: exclui se era um atendimento novo, ou
  // restaura os campos anteriores do turno se era uma atualização.
  async rollbackPersistirSubstituicao(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const dados = ctx._rollbackDados || {};
      if (dados._atendimentoEraNovo && dados._atendimentoPersistido?.id) {
        await pb.collection('atendimentos').delete(dados._atendimentoPersistido.id, { $autoCancel: false });
        return resultadoSucesso({ rollback: 'atendimento_substituicao_excluido', id: dados._atendimentoPersistido.id });
      }
      if (!dados._atendimentoEraNovo && dados._atendimentoPersistido?.id && dados._camposAnterioresSubstituicao) {
        await pb.collection('atendimentos').update(
          dados._atendimentoPersistido.id, dados._camposAnterioresSubstituicao, { $autoCancel: false },
        );
        return resultadoSucesso({ rollback: 'atendimento_substituicao_revertido', id: dados._atendimentoPersistido.id });
      }
      return resultadoSucesso({ rollback: 'nada_a_reverter' });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback de substituição falhou: ${e.message}`);
    }
  },

  // BUGFIX-003 — reaproveita o timelineService oficial (mesmo usado por
  // Lead/Cliente/Contrato/etc.) — não inventa um mecanismo novo. Etapa
  // opcional (soft-fail): uma falha de timeline não pode reverter uma
  // substituição que já foi persistida com sucesso.
  async registrarTimelineSubstituicao(ctx) {
    try {
      const { registrarEvento, ENTITY_TYPES } = await import('@/services/timelineService');
      const atendimento = ctx._atendimentoPersistido;
      const res = await registrarEvento({
        entity_type: ENTITY_TYPES.ATENDIMENTO,
        entity_id:   atendimento.id,
        event_type:  'substituicao_cuidadora',
        actor:       ctx.operadorId || 'sistema',
        payload: {
          pacienteId:            ctx.pacienteId,
          data:                  ctx.data,
          turno:                 ctx.turno,
          cuidadoraSubstitutaId: ctx.candidataEscolhidaId || ctx._candidataAutomaticaId,
          modo:                  ctx._modoSubstituicao || (ctx.candidataEscolhidaId ? 'assistido_confirmado' : 'automatico'),
        },
      });
      if (!res.ok) {
        return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Timeline substituição: ${res.erro?.mensagem}`);
      }
      return resultadoSucesso({ _timelineRegistrada: true });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Timeline substituição: ${e.message}`);
    }
  },

  // ── ADR-LIFECYCLE-001 (ETAPA 9/10) — Cancelamento avulso / Encerramento ──────
  // Handlers finos: toda a regra (validar catálogo, bloquear reabertura de
  // finalizado, gravar, publicar evento, logar) mora em
  // OperationalStateEngine.alterarEstadoAtendimento — não duplicada aqui.
  // Este handler só adapta o contrato (ctx → chamada → resultadoSucesso/Erro)
  // e captura o estado anterior para permitir rollback fiel.

  async cancelarAtendimentoAvulso(ctx) {
    try {
      if (!ctx.atendimentoId) return resultadoErro(WF_ERROR_CODES.WFE044, 'atendimentoId obrigatório para cancelamento');
      const pb = await _pbClient(ctx);
      const antes = await pb.collection('atendimentos').getOne(ctx.atendimentoId, { $autoCancel: false });
      const estadoAnterior = antes.estado || 'previsto';

      if (ctx.simulacao) {
        // Modo simulação: não muta o banco real (mesmo contrato de dry-run
        // usado pelos demais handlers via _pbClient), mas ainda valida as
        // MESMAS invariantes do caminho real — para que o preview não minta
        // sobre o que aconteceria (LIFECYCLE-IMPLEMENTATION-001: espelha a
        // checagem de `permite_cancelamento` do catálogo, adicionada ao
        // caminho real em `alterarEstadoAtendimento`).
        if (estadoAnterior === 'finalizado') {
          return resultadoErro(WF_ERROR_CODES.WFE044, 'Atendimento finalizado não pode ser reaberto/cancelado.');
        }
        const { resolverEstadoAtendimento, avaliarPermissao } = await import('@/lib/operationalStateEngine');
        const estadoAnteriorRecord = await resolverEstadoAtendimento(estadoAnterior);
        const { permitido, motivo: motivoBloqueio } = avaliarPermissao(estadoAnteriorRecord, 'cancelamento');
        if (!permitido) {
          return resultadoErro(WF_ERROR_CODES.WFE044, motivoBloqueio || `Atendimento em '${estadoAnterior}' não pode ser cancelado.`);
        }
        return resultadoSucesso({ _atendimentoEstadoAnterior: estadoAnterior, _atendimentoTransicionadoId: ctx.atendimentoId, _simulado: true });
      }

      const { alterarEstadoAtendimento } = await import('@/services/operationalStateService');
      const res = await alterarEstadoAtendimento(ctx.atendimentoId, 'cancelado', ctx.motivo, ctx.operadorId);
      if (!res.permitido) {
        return resultadoErro(WF_ERROR_CODES.WFE044, res.motivo || 'Cancelamento de atendimento não permitido');
      }
      return resultadoSucesso({ _atendimentoEstadoAnterior: estadoAnterior, _atendimentoTransicionadoId: ctx.atendimentoId });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE044, `Falha ao cancelar atendimento: ${e.message}`);
    }
  },

  async rollbackCancelarAtendimentoAvulso(ctx) {
    try {
      const dados = ctx._rollbackDados || {};
      if (!dados._atendimentoTransicionadoId || dados._simulado) return resultadoSucesso({ rollback: 'nada_a_reverter' });
      const pb = await _pbClient(ctx);
      await pb.collection('atendimentos').update(
        dados._atendimentoTransicionadoId, { estado: dados._atendimentoEstadoAnterior || 'previsto' }, { $autoCancel: false },
      );
      return resultadoSucesso({ rollback: 'atendimento_estado_restaurado', id: dados._atendimentoTransicionadoId });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback cancelamento avulso: ${e.message}`);
    }
  },

  async registrarTimelineCancelamentoAtendimento(ctx) {
    try {
      const { registrarEvento, ENTITY_TYPES } = await import('@/services/timelineService');
      const res = await registrarEvento({
        entity_type: ENTITY_TYPES.ATENDIMENTO,
        entity_id:   ctx.atendimentoId,
        event_type:  'cancelamento_atendimento',
        actor:       ctx.operadorId || 'sistema',
        payload: { motivo: ctx.motivo || null, estadoAnterior: ctx._atendimentoEstadoAnterior || 'previsto' },
      });
      if (!res.ok) return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Timeline cancelamento: ${res.erro?.mensagem}`);
      return resultadoSucesso({ _timelineRegistrada: true });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Timeline cancelamento: ${e.message}`);
    }
  },

  async encerrarAtendimentoManual(ctx) {
    try {
      if (!ctx.atendimentoId) return resultadoErro(WF_ERROR_CODES.WFE044, 'atendimentoId obrigatório para encerramento');
      const pb = await _pbClient(ctx);
      const antes = await pb.collection('atendimentos').getOne(ctx.atendimentoId, { $autoCancel: false });
      const estadoAnterior = antes.estado || 'previsto';

      if (ctx.simulacao) {
        if (estadoAnterior === 'finalizado') {
          return resultadoErro(WF_ERROR_CODES.WFE044, 'Atendimento finalizado não pode ser reaberto.');
        }
        return resultadoSucesso({ _atendimentoEstadoAnterior: estadoAnterior, _atendimentoTransicionadoId: ctx.atendimentoId, _simulado: true });
      }

      const { alterarEstadoAtendimento } = await import('@/services/operationalStateService');
      const res = await alterarEstadoAtendimento(ctx.atendimentoId, 'finalizado', ctx.motivo, ctx.operadorId);
      if (!res.permitido) {
        return resultadoErro(WF_ERROR_CODES.WFE044, res.motivo || 'Encerramento de atendimento não permitido');
      }
      return resultadoSucesso({ _atendimentoEstadoAnterior: estadoAnterior, _atendimentoTransicionadoId: ctx.atendimentoId });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE044, `Falha ao encerrar atendimento: ${e.message}`);
    }
  },

  async rollbackEncerrarAtendimentoManual(ctx) {
    try {
      const dados = ctx._rollbackDados || {};
      if (!dados._atendimentoTransicionadoId || dados._simulado) return resultadoSucesso({ rollback: 'nada_a_reverter' });
      const pb = await _pbClient(ctx);
      await pb.collection('atendimentos').update(
        dados._atendimentoTransicionadoId, { estado: dados._atendimentoEstadoAnterior || 'previsto' }, { $autoCancel: false },
      );
      return resultadoSucesso({ rollback: 'atendimento_estado_restaurado', id: dados._atendimentoTransicionadoId });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback encerramento manual: ${e.message}`);
    }
  },

  async registrarTimelineEncerramentoAtendimento(ctx) {
    try {
      const { registrarEvento, ENTITY_TYPES } = await import('@/services/timelineService');
      const res = await registrarEvento({
        entity_type: ENTITY_TYPES.ATENDIMENTO,
        entity_id:   ctx.atendimentoId,
        event_type:  'encerramento_atendimento',
        actor:       ctx.operadorId || 'sistema',
        payload: { motivo: ctx.motivo || null, estadoAnterior: ctx._atendimentoEstadoAnterior || 'previsto' },
      });
      if (!res.ok) return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Timeline encerramento: ${res.erro?.mensagem}`);
      return resultadoSucesso({ _timelineRegistrada: true });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Timeline encerramento: ${e.message}`);
    }
  },

  // ── FinancialEngine ───────────────────────────────────────────────────────

  async calcularProjecaoImplantacao(ctx) {
    try {
      const { fe } = await import('@/lib/financialEngine');
      // BUGFIX-002 (P0-5): `fe.projetarReceita` não existia — a chamada era
      // sempre um no-op silencioso (`res` ficava `undefined`, `res.ok`
      // lançava e caía no catch). Além de existir agora, o shape de retorno
      // do FinancialEngine é `{sucesso, valor, detalhes, erro}` — nunca
      // `{ok, dados}` (esse é o contrato do workflowEngine/coverageEngine,
      // não do financialEngine).
      const res = fe.projetarReceita({
        paciente:   ctx.paciente || ctx.pacienteData,
        meses:      1,
        startDate:  ctx.gerarConfig?.dataInicio,
      });
      if (!res.sucesso) {
        return resultadoAviso({ _projecao: null }, WF_WARNING_CODES.WFW002, `Projeção: ${res.erro}`);
      }
      return resultadoSucesso({ _projecao: res.detalhes });
    } catch (e) {
      return resultadoAviso({ _projecao: null }, WF_WARNING_CODES.WFW002, `Projeção: ${e.message}`);
    }
  },

  async validarDadosPagamento(ctx) {
    const _valorPagamentoNum = parseFloat(ctx.valor);
    if (!ctx.valor || isNaN(_valorPagamentoNum)) {
      return resultadoErro(WF_ERROR_CODES.WFE038, 'Valor de pagamento inválido');
    }
    // HARDENING-FIN-002 (RF-002): `valor_pagamento` de `historico_pagamentos`
    // representa quanto foi efetivamente pago à cuidadora nesta ocasião. Não
    // existe, em nenhum ponto do domínio (services/hooks/UI deste fluxo), um
    // conceito de "estorno"/"crédito"/"ajuste negativo" registrado nesta
    // coleção — busca no código confirmou zero ocorrências de "estorno"
    // relacionadas a pagamentos. Um valor negativo, zero ou não-finito
    // (Infinity) aqui é sempre matematicamente/semanticamente inválido,
    // nunca um caso legítimo do domínio. A checagem acima (`!ctx.valor`) já
    // bloqueia 0/null/undefined/'' por acidente de truthiness do JS, mas
    // deixava passar qualquer negativo (`-100` é truthy) e `Infinity` (não é
    // NaN). A UI (`PagamentoFormModal.jsx`) já impõe `valor > 0` no
    // cliente — esta etapa só estava desalinhada com uma regra já existente
    // e já em vigor, deixando qualquer OUTRO chamador (script, tela futura,
    // reprocessamento) sem a mesma proteção. Não é uma política financeira
    // nova, nem um bloqueio genérico de valores negativos no sistema — é
    // uma checagem restrita a este campo específico deste domínio.
    if (_valorPagamentoNum <= 0 || !isFinite(_valorPagamentoNum)) {
      return resultadoErro(WF_ERROR_CODES.WFE038, 'Valor de pagamento deve ser um número finito maior que zero');
    }
    if (!ctx.cuidadoraId) {
      return resultadoErro(WF_ERROR_CODES.WFE038, 'cuidadoraId ausente');
    }
    if (!ctx.pagamentoId) {
      return resultadoErro(WF_ERROR_CODES.WFE038, 'pagamentoId ausente');
    }
    // BUGFIX-002 (P0-6): `mes` é campo obrigatório do schema real de
    // historico_pagamentos (pb_migrations/…_002_created_historico_pagamentos.js)
    // mas nunca era validado aqui nem gravado corretamente por
    // `criarHistoricoPagamento` (ver abaixo) — a etapa gravava sempre com o
    // nome de campo errado.
    if (!ctx.mes) {
      return resultadoErro(WF_ERROR_CODES.WFE038, 'mes (competência) ausente');
    }
    // BUGFIX-002 (P0-6): idempotência real. A descrição desta etapa em
    // workflowDefinitions.js já prometia "detecta possível duplicata", mas
    // nenhuma consulta era feita — duas execuções com os mesmos dados
    // (duplo clique, retry de rede) criavam dois registros de histórico
    // para o mesmo pagamento/competência. `dry-run` (ctx.simulacao) também
    // consulta normalmente aqui: checar duplicidade não tem efeito colateral.
    try {
      const pb = await _pbClient(ctx);
      const existente = await pb.collection('historico_pagamentos').getList(1, 1, {
        filter: `pagamento_id="${ctx.pagamentoId}" && mes="${ctx.mes}"`,
        fields: 'id', $autoCancel: false,
      });
      if (existente.items.length > 0) {
        return resultadoErro(WF_ERROR_CODES.WFE038, `Pagamento duplicado: já existe histórico para este pagamento na competência ${ctx.mes}`);
      }
    } catch (e) {
      // Indisponibilidade da checagem de duplicidade não deve travar um
      // pagamento legítimo — mas fica visível como aviso não fatal, nunca
      // silenciosa.
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Checagem de duplicidade indisponível: ${e.message}`);
    }
    return resultadoSucesso({});
  },

  async criarHistoricoPagamento(ctx) {
    try {
      const pb = await _pbClient(ctx);
      // BUGFIX-002 (P0-6): nomes de campo corrigidos para o schema REAL de
      // `historico_pagamentos` (pagamento_id, cuidadora_id, mes,
      // valor_pagamento, data_pagamento, observacoes — confirmado via
      // pb_migrations). A versão anterior gravava `valor`/`data`/`usuario`/
      // `observacao`, nenhum dos quais existe no schema: `cuidadora_id` e
      // `mes` (ambos obrigatórios) nunca eram enviados.
      const hist = await pb.collection('historico_pagamentos').create({
        pagamento_id:    ctx.pagamentoId,
        cuidadora_id:    ctx.cuidadoraId,
        mes:             ctx.mes,
        valor_pagamento: parseFloat(ctx.valor),
        data_pagamento:  ctx.data || new Date().toISOString().slice(0, 10),
        observacoes:     ctx.observacoes || ctx.metadata?.observacao || '',
      }, { $autoCancel: false });
      return resultadoSucesso({ historicoPagamento: hist });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE038, `Falha ao criar histórico: ${e.message}`);
    }
  },

  async rollbackHistoricoPagamento(ctx) {
    try {
      const id = ctx._rollbackDados?.historicoPagamento?.id;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('historico_pagamentos').delete(id, { $autoCancel: false });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback histórico: ${e.message}`);
    }
  },

  async recalcularConsolidadoPagamento(ctx) {
    try {
      const { fe } = await import('@/lib/financialEngine');
      // BUGFIX-002 (P0-5): `fe.recalcularPagamento` não existia — a chamada
      // sempre lançava "is not a function", capturada e convertida em aviso
      // (ok:true) — a etapa (não-opcional!) era, na prática, um no-op
      // silencioso, deixando `pagamentos_cuidadoras.total_pago/status`
      // sempre desatualizados a cada novo pagamento registrado via WFE.
      // Agora que o método existe de verdade, uma falha REAL dele deve
      // continuar bloqueando a etapa (ela já era `opcional:false` na
      // definição do workflow) — "não permitir falhas silenciosas".
      //
      // BUGFIX-002 (P0-8): `fe.recalcularPagamento` grava em
      // `pagamentos_cuidadoras` através do PRÓPRIO import do PocketBase do
      // financialEngine — não passa por `_pbClient(ctx)` (esse wrapper só
      // cobre acessos feitos diretamente neste arquivo). Guarda explícita
      // de `ctx.simulacao` para não escrever de verdade em modo dry-run.
      if (ctx.simulacao) {
        return resultadoSucesso({ consolidadoAtualizado: true, _simulado: true });
      }
      const res = await fe.recalcularPagamento(ctx.pagamentoId);
      if (!res.sucesso) {
        return resultadoErro(WF_ERROR_CODES.WFE016, `Recalculo consolidado: ${res.erro}`);
      }
      return resultadoSucesso({ consolidadoAtualizado: true, ...res.detalhes });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE016, `Recalculo consolidado: ${e.message}`);
    }
  },

  // TASK-AUD-006: buscarPacientesAtivos, buscarAtendimentosMes,
  // calcularValoresRecebimento, upsertRecebimentos removidos junto com o
  // workflow CONSOLIDACAO_RECEBIMENTOS (geração legada de recebimentos_clientes
  // fora do pipeline de Competência).

  async calcularAcertosCancelamento(ctx) {
    try {
      const { fe } = await import('@/lib/financialEngine');
      // BUGFIX-002 (P0-5): `fe.calcularAcertosCancelamento` não existia — a
      // chamada opcional (`?.`) sempre retornava `undefined`, mascarada pelo
      // fallback `|| resultadoSucesso({ acertos: 0 })`: esta etapa
      // (não-opcional em CANCELAMENTO_CONTRATO) SEMPRE "sucedia" reportando
      // zero acertos, mesmo quando o paciente tinha saldo real em aberto.
      // Agora o método existe e calcula o saldo real; uma falha genuína
      // (paciente/contrato não localizável) usa o código já reservado para
      // isso (WFE045 — "Cancelamento sem acertos financeiros"), bloqueando
      // o cancelamento em vez de segui-lo cegamente.
      const res = await fe.calcularAcertosCancelamento({
        contratoId: ctx.contratoId,
        pacienteId: ctx.pacienteId,
        motivo:     'cancelamento',
      });
      if (!res.sucesso) {
        return resultadoErro(WF_ERROR_CODES.WFE045, `Falha ao calcular acertos financeiros do cancelamento: ${res.erro}`);
      }
      return resultadoSucesso({ _acertosCancelamento: res.detalhes });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE045, `Acertos cancelamento: ${e.message}`);
    }
  },



  async salvarReajuste(ctx) {
    try {
      const pb = await _pbClient(ctx);
      // CONCURRENCY-HARDENING-IMPLEMENTATION-001 (CONC-002) + achado real
      // relacionado ao mecanismo de concorrência (mandato §19, corrigido
      // autonomamente): `ctx.paciente` NUNCA é populado para este workflow
      // — nem por nenhuma etapa anterior de REAJUSTE_CONTRATUAL (não existe
      // `buscar_paciente` na definição), nem pelo único chamador real
      // (`useReajustes.js#saveReajuste`, que envia `valorAnterior` solto no
      // payload do WFE, mas este handler sempre leu `ctx.paciente?.valor_diario`
      // — nunca `ctx.valorAnterior`). Efeito em produção: `valor_anterior`
      // era gravado como `null` em 100% dos reajustes feitos via workflow, o
      // que também anularia silenciosamente a proteção de concorrência
      // abaixo (índice único não colide em NULLs — SQLite trata cada NULL
      // como distinto). Correção mínima e diretamente ligada ao mecanismo de
      // hardening: o próprio handler busca o paciente pelo id, com o valor
      // mais fresco possível (lido imediatamente antes da escrita, reduz a
      // janela de corrida) — em vez de depender de um campo que nunca é
      // preenchido.
      const pacienteAtual = await pb.collection('pacientes').getOne(ctx.pacienteId, { $autoCancel: false });
      const valorAnterior = pacienteAtual?.valor_diario ?? null;
      const reaj = await pb.collection('reajustes_contratos').create({
        paciente_id:    ctx.pacienteId,
        data_reajuste:  ctx.dataReajuste,
        valor_anterior: valorAnterior,
        valor_novo:     parseFloat(ctx.novoValor),
        observacao:     ctx.metadata?.observacao || '',
      }, { $autoCancel: false });
      // `valorAnterior` é mesclado no ctx da PRÓXIMA etapa
      // (atualizarValorDiarioPaciente) pelo merge automático de
      // `resultado.dados` feito pelo executor — ver workflowExecutor.js.
      return resultadoSucesso({ reajuste: reaj, valorAnterior });
    } catch (e) {
      // Optimistic lock via índice único idx_reaj_pac_data_valorant_unique
      // (migration 178) sobre (paciente_id, data_reajuste, valor_anterior).
      // Duas chamadas concorrentes que leem o MESMO valor_diario como base
      // disputam a mesma "versão" — a segunda é rejeitada pelo SQLite de
      // forma atômica (sem TOCTOU), evitando last-write-wins silencioso e
      // auditoria duplicada. Como atualizar_valor_paciente só roda depois de
      // salvar_reajuste no workflow, o lost update em pacientes.valor_diario
      // também é evitado transitivamente.
      if (_isViolacaoIndiceUnico(e)) {
        return resultadoErro(
          WF_ERROR_CODES.WFE049,
          'Reajuste concorrente detectado: outro reajuste já foi aplicado a partir do mesmo valor base. Releia o valor atual do paciente e tente novamente.'
        );
      }
      return resultadoErro(WF_ERROR_CODES.WFE043, `Falha ao salvar reajuste: ${e.message}`);
    }
  },

  async rollbackSalvarReajuste(ctx) {
    try {
      const id = ctx._rollbackDados?.reajuste?.id;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('reajustes_contratos').delete(id, { $autoCancel: false });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback reajuste: ${e.message}`);
    }
  },

  async atualizarValorDiarioPaciente(ctx) {
    try {
      const pb = await _pbClient(ctx);
      // CONCURRENCY-HARDENING-IMPLEMENTATION-001 (CONC-002): `ctx.valorAnterior`
      // chega do merge automático do resultado de `salvarReajuste` quando as
      // duas etapas rodam na mesma execução do workflow (caminho normal de
      // REAJUSTE_CONTRATUAL/RENOVACAO_CONTRATUAL) — esse é o valor fresco e
      // confiável. `ctx.paciente?.valor_diario` fica como fallback para
      // qualquer chamador legado que já popule esse campo. Antes desta
      // correção, nenhum dos dois existia de fato (ver nota em
      // salvarReajuste) e esta checagem nunca chegava a executar em
      // produção — o que também explica por que `rollbackValorPaciente`
      // nunca revertia de verdade (mesmo `undefined` propagado).
      const valorAnterior = ctx.valorAnterior ?? ctx.paciente?.valor_diario ?? null;
      // Defesa em profundidade: revalida imediatamente antes de escrever que
      // ninguém alterou o valor do paciente desde que `valorAnterior` foi
      // capturado — cobre tanto o fluxo normal do workflow (proteção real já
      // vem do índice único em salvarReajuste) quanto uma chamada direta
      // deste handler fora da sequência do workflow. Se já mudou, é
      // conflito de concorrência: não sobrescreve silenciosamente
      // (last-write-wins).
      if (valorAnterior !== null && valorAnterior !== undefined) {
        const atual = await pb.collection('pacientes').getOne(ctx.pacienteId, { $autoCancel: false });
        if (Number(atual.valor_diario) !== Number(valorAnterior)) {
          return resultadoErro(
            WF_ERROR_CODES.WFE049,
            'Reajuste concorrente detectado: o valor do paciente já foi alterado por outra operação. Releia o valor atual e tente novamente.'
          );
        }
      }
      await pb.collection('pacientes').update(ctx.pacienteId, {
        valor_diario: parseFloat(ctx.novoValor),
      }, { $autoCancel: false });
      return resultadoSucesso({ valorAnterior, valorNovo: ctx.novoValor });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE043, `Falha ao atualizar valor: ${e.message}`);
    }
  },

  async rollbackValorPaciente(ctx) {
    try {
      const valorAnterior = ctx._rollbackDados?.valorAnterior;
      if (valorAnterior === null || valorAnterior === undefined) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('pacientes').update(ctx.pacienteId, {
        valor_diario: valorAnterior,
      }, { $autoCancel: false });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback valor paciente: ${e.message}`);
    }
  },

  // SDP CUTOVER FINAL (2026-07-22) — `validarParametrosDocumento`,
  // `gerarDocumento` e `arquivarVersaoAnterior` (handlers do extinto
  // workflow GERACAO_CONTRATO) removidos. Motivo: só existiam para
  // orquestrar `DocumentEngine.generate()` + arquivamento em torno dele —
  // ambas as responsabilidades já são cobertas por `gerarDocumentoViaSdp()`
  // (validação/geração) e pela camada `document-workflow` (Etapa 3.3,
  // arquivamento), sem precisar de um workflow intermediário. Único
  // chamador (`useContratoDocumentos.js`) migrado para chamar
  // `gerarDocumentoViaSdp()` diretamente.

  // Sprint Fluxo 001 (CRM → Proposta → Contrato): geração automática do
  // documento da Proposta Comercial no momento em que o rascunho é criado
  // — "o usuário nunca cria documentos manualmente, o documento é
  // consequência da evolução do fluxo". Etapa OPCIONAL/não-fatal: se falhar
  // (ex.: template ainda não cadastrado), a Proposta em si não é revertida —
  // o usuário pode gerar o documento manualmente depois, como já é possível
  // hoje via GERACAO_CONTRATO/GerarContratoModal. O template é resolvido de
  // forma determinística pelo nome oficial do catálogo Go-Live (migration
  // 070) — nunca por escolha implícita entre múltiplos candidatos.
  // B13 — Cutover Final: template fixo e conhecido — migrado para a
  // fachada pública da SDP (`gerarDocumentoViaSdp`), mesmo `codigo`
  // (`proposta-comercial` — renomeado nesta rodada, removido o prefixo
  // `piloto-` herdado do nome interno do piloto B13) e mesma decisão de
  // `representanteEmpresa` em branco usados em `PropostaViewModal.jsx`
  // (ver B13_CUTOVER_FINAL.md).
  async gerarDocumentoPropostaWF(ctx) {
    // SDP-PO-014: a geração automática passou a usar a camada documental
    // premium, o MESMO caminho da tela de Propostas. Antes desta rodada
    // este executor montava a Proposta por conta própria (mapper + extras
    // + template legado) e emitia um documento estruturalmente diferente
    // do gerado pela tela, com o mesmo código de template. Agora só existe
    // um caminho: `emitirDocumentoPremium`.
    //
    // Continua OPCIONAL/não-fatal por design: falhar aqui não reverte a
    // Proposta, apenas registra aviso no histórico do workflow.
    try {
      if (!ctx._propostaId) return resultadoSucesso({});
      const { emitirDocumentoPremium } = await import('@/lib/documentos-premium/emissao.js');
      const { MODALIDADE } = await import('@/lib/documentos-premium/blocos.js');

      const lead = ctx.lead || {};
      const documento = await emitirDocumentoPremium({
        propostaId: ctx._propostaId,
        modalidade: MODALIDADE.COMPLETA,
        leadId: lead.id || ctx.leadId || null,
        titulo: `Proposta Comercial — ${lead.nome || lead.responsavel_nome || ctx._propostaId}`,
        motivo: 'Gerado automaticamente por GERAR_PROPOSTA_RASCUNHO (Fluxo 001)',
      });

      return resultadoSucesso({ documentoPropostaId: documento.id });
    } catch (e) {
      // Não-fatal por design (ver comentário acima) — mas visível no
      // histórico do workflow, nunca engolido em console.warn silencioso.
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Geração automática do documento da Proposta falhou: ${e.message}`);
    }
  },

  // Sprint Fluxo 001: geração automática do documento do Contrato quando ele
  // vira Vigente (ATIVACAO_CONTRATO) — só neste ponto Paciente e Contrato já
  // existem de fato (criados nas etapas anteriores deste mesmo workflow),
  // por isso não é feita em CONVERSAO_PROPOSTA. Mesma política de
  // não-fatal/template determinístico da geração automática da Proposta.
  // B13 — Cutover Final: template fixo e conhecido — migrado para a
  // fachada pública da SDP (`gerarDocumentoViaSdp`), mesmo `codigo`
  // (`contrato-particular-servicos`) e mesma derivação de `numero`/`ano`/
  // `signatarios` usados em `ContratoViewModal.jsx` (ver B13_CUTOVER_FINAL.md).
  async gerarDocumentoContratoWF(ctx) {
    const NOME_TEMPLATE_CONTRATO = 'Contrato Particular de Prestação de Serviços';
    const CODIGO_SDP_CONTRATO = 'contrato-particular-servicos';
    try {
      if (!ctx.contratoId || !ctx.pacienteId) return resultadoSucesso({});
      const { gerarDocumentoViaSdp } = await import('@/lib/documentos-sdp/geracao-consumidor/index.js');
      const { mapearContextoContratoParticularServicos } = await import('@/lib/documentos-sdp/context-builder/mappers/contrato-particular-servicos.js');

      const contrato = ctx.contrato || {};
      const m = /^(\d{4})\/(\d+)$/.exec(String(contrato.numero || '').trim());
      const { ano, numero } = m
        ? { ano: m[1], numero: m[2] }
        : { ano: String(new Date().getFullYear()), numero: contrato.numero || '' };

      const documento = await gerarDocumentoViaSdp({
        codigoSdp:          CODIGO_SDP_CONTRATO,
        mapper:             mapearContextoContratoParticularServicos,
        nomeTemplateLegado: NOME_TEMPLATE_CONTRATO,
        pacienteId:         ctx.pacienteId,
        contratoId:         ctx.contratoId,
        leadId:             ctx.lead?.id || null,
        titulo:             `Contrato — ${contrato.numero || ctx.contratoId}`,
        motivo:             'Gerado automaticamente por ATIVACAO_CONTRATO (Fluxo 001)',
        // extras como função: nome do responsável financeiro vem do MESMO
        // `contextoRaw.responsavel_financeiro` já resolvido pelo Context
        // Builder oficial (DEC-009) — mesma lógica de ContratoViewModal.jsx.
        extras: (contextoRaw) => ({
          numero,
          ano,
          responsavelRg: '',
          valorDiario: contrato.valor_diario ?? 0,
          signatarios: [
            { nome: contextoRaw?.responsavel_financeiro?.nome || '', papel: 'Contratante' },
            { papel: 'empresa' },
            { papel: 'Testemunha 1' },
            { nome: 'William Galeno Mansur', papel: 'Testemunha 2' },
          ],
        }),
      });

      return resultadoSucesso({ documentoContratoId: documento.id });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Geração automática do documento do Contrato falhou: ${e.message}`);
    }
  },

  // ── OSE: Estado Operacional ───────────────────────────────────────────────

  // C22 (GAP-OSE-001) — a validação de transição passa a existir de verdade.
  //
  // O handler chamava `const { ose } = await import('@/lib/operationalStateEngine')`
  // e depois `ose.validarTransicao?.(...)`. O módulo NUNCA exportou `ose` (só o
  // singleton `OperationalStateEngine` e funções nomeadas) e NUNCA teve
  // `validarTransicao`. O acesso a `ose.validarTransicao` lançava TypeError
  // ANTES do `?.()`, o catch absorvia, e a etapa devolvia sempre
  // `resultadoAviso('OSE indisponível: ...')`. Resultado: o guard-rail estava
  // desligado para todo paciente, em todo estado, desde que foi escrito.
  //
  // O que ele passa a validar é SOMENTE o que o domínio declara: que o estado
  // alvo existe no catálogo `estados_paciente` (migration 025). NÃO existe
  // matriz de transições para pacientes — o catálogo declara `permite_*` por
  // operação, e nenhuma dessas flags fala sobre mudança de estado. Inventar
  // uma matriz aqui seria criar regra de negócio, o que o mandato do C22
  // proíbe.
  //
  // Por isso a etapa NÃO bloqueia: devolve aviso. É o suficiente para tornar
  // visível (via GAP-WF-001/C21) o fato de que `alta` não é um estado do
  // catálogo — o catálogo tem `alta_temporaria` e `encerrado`, e qual deles
  // representa a alta definitiva é decisão de produto ainda não tomada.
  async validarTransicaoAlta(ctx) {
    return _validarEstadoAlvoNoCatalogo('alta');
  },

  // C22 (GAP-OSE-001) — ver a nota em `validarTransicaoAlta`. Para o óbito o
  // estado EXISTE no catálogo (`obito`, migration 025), então esta etapa passa
  // limpa e sem aviso — é a prova de que a validação agora roda de verdade.
  async validarTransicaoObito(ctx) {
    return _validarEstadoAlvoNoCatalogo('obito');
  },

  async validarTransicaoSuspensao(ctx) {
    if (!ctx.motivo) return resultadoErro(WF_ERROR_CODES.WFE044, 'Motivo de suspensão obrigatório');
    if (!ctx.dataInicio) return resultadoErro(WF_ERROR_CODES.WFE044, 'Data de início obrigatória');
    return resultadoSucesso({});
  },

  async atualizarEstadoPacienteAlta(ctx) {
    try {
      const pb = await _pbClient(ctx);
      // C22 (GAP-OSE-001): a data da alta e a DATA EFETIVA informada pelo
      // operador, nao o instante em que o botao foi clicado. Gravar
      // `new Date()` fazia toda alta valer "hoje" — e, com o cancelamento de
      // atendimentos futuros filtrando pela mesma referencia, uma alta
      // retroativa deixava intactos os atendimentos entre a data real do
      // evento e hoje. `_dataEfetiva` resolve a data uma unica vez e e
      // reusado pelas etapas seguintes.
      // C22 (GAP-OSE-001) — gravar em campos que EXISTEM.
      //
      // Medido contra o PocketBase real no C22: `pacientes` tem 68 campos e
      // NENHUM deles se chama `data_alta`, `data_obito` ou `motivo_alta`. O
      // PocketBase aceita campos desconhecidos em silencio (a escrita passa,
      // o valor volta `undefined`) — entao a data efetiva do evento NUNCA foi
      // persistida, desde que estes handlers foram escritos.
      //
      // O campo oficial de data de saida do paciente ja existe e e `data_saida`
      // (tipo date, lido por `HistoricoPage`) e nao tinha nenhum escritor. O
      // §9 do mandato do C22 manda reutilizar o campo oficial quando ele
      // existir — e e o que se faz aqui. Junto de `status` (select que aceita
      // 'alta' e 'obito'), a dupla expressa o evento inteiro: QUAL foi e QUANDO.
      const dataEfetiva = _dataEfetiva(ctx);
      // C24 (GAP-OSE-006): a escrita passa pela porta única, que lê o estado
      // anterior REAL, é idempotente e arbitra corridas. A auditoria do C23
      // vive lá dentro.
      const r = await _transicaoEstadoPaciente(ctx, 'alta', { data_saida: dataEfetiva });
      if (!r.ok) return resultadoErro(WF_ERROR_CODES.WFE044, r.erro);
      return resultadoSucesso({
        estadoAtualizado: 'alta',
        _dataEfetivaEvento: dataEfetiva,
        _estadoAnteriorReal: r.estadoAnterior,
        _estadoMudou: r.mudou,
      });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE044, `Falha ao atualizar estado: ${e.message}`);
    }
  },

  async rollbackEstadoPaciente(ctx) {
    try {
      const estadoAnterior = ctx._rollbackDados?.estadoAnterior || 'ativo';
      const pb = await _pbClient(ctx);
      await pb.collection('pacientes').update(ctx.pacienteId, { status: estadoAnterior }, { $autoCancel: false });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback estado: ${e.message}`);
    }
  },

  async atualizarEstadoPacienteObito(ctx) {
    try {
      const pb = await _pbClient(ctx);
      // C22 (GAP-OSE-001): mesma resolucao unica da alta. `ctx.dataObito` ja
      // aceita `dataEfetiva` como grafia alternativa desde o C22
      // (workflowContext.js) — antes disso a tela nunca conseguia registrar
      // obito, porque `dataObito` e campo OBRIGATORIO do contexto e o
      // formulario so enviava `dataEfetiva`.
      // C22 (GAP-OSE-001) — ver a nota em `atualizarEstadoPacienteAlta`:
      // `data_obito` tambem nao existe no schema. O campo oficial e `data_saida`.
      const dataEfetiva = _dataEfetiva(ctx);
      // C24 (GAP-OSE-006): ver a nota em `atualizarEstadoPacienteAlta`.
      const r = await _transicaoEstadoPaciente(ctx, 'obito', { data_saida: dataEfetiva });
      if (!r.ok) return resultadoErro(WF_ERROR_CODES.WFE044, r.erro);
      return resultadoSucesso({
        estadoAtualizado: 'obito',
        _dataEfetivaEvento: dataEfetiva,
        _estadoAnteriorReal: r.estadoAnterior,
        _estadoMudou: r.mudou,
      });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE044, `Falha ao registrar óbito: ${e.message}`);
    }
  },

  async atualizarEstadoSuspensao(ctx) {
    try {
      const pb = await _pbClient(ctx);
      // C24 (GAP-OSE-006): ver a nota em `atualizarEstadoPacienteAlta`.
      // `data_suspensao`/`data_retorno`/`motivo_suspensao` NÃO existem em
      // `pacientes` (68 campos, medidos no C22/C24) — o PocketBase os descarta
      // em silêncio. Preservados aqui sem alteração de comportamento; a falta
      // de destino para essas datas está registrada como GAP-OSE-011.
      const r = await _transicaoEstadoPaciente(ctx, 'suspenso', {
        data_suspensao:   ctx.dataInicio,
        data_retorno:     ctx.dataFim || null,
        motivo_suspensao: ctx.motivo || '',
      });
      if (!r.ok) return resultadoErro(WF_ERROR_CODES.WFE044, r.erro);
      return resultadoSucesso({
        estadoAtualizado: 'suspenso',
        _estadoAnteriorReal: r.estadoAnterior,
        _estadoMudou: r.mudou,
      });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE044, `Falha ao suspender: ${e.message}`);
    }
  },

  async encerrarContrato(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const cid = ctx.contrato?.id || ctx.contratoId;
      if (!cid) return resultadoSucesso({});
      // BUGFIX-002 (P0-4): captura status/data_fim ANTERIORES antes de
      // sobrescrever, para permitir rollback real do encerramento (ver
      // `rollbackEncerrarContratoCancelamento` abaixo). Falha ao buscar o
      // estado anterior não impede o encerramento em si (fica só sem
      // rollback fiel — cai no fallback 'vigente'/null).
      const anterior = await pb.collection('contratos')
        .getOne(cid, { fields: 'id,status,data_fim', $autoCancel: false })
        .catch(() => null);
      // GAP-SCHEMA-002 (C25) — REGISTRADO, NÃO CORRIGIDO: decisão semântica.
      //
      // `contratos` NÃO tem o campo `data_fim` (39 campos, medidos contra o
      // banco real no C25). O PocketBase aceita campo desconhecido em silêncio,
      // então **a data de encerramento do contrato nunca foi persistida** — em
      // alta, óbito e cancelamento de contrato. O `status: 'encerrado'` grava;
      // a data desaparece. O `getOne` acima também pede `data_fim` e sempre
      // recebe `undefined`, o que torna o rollback parcialmente cego.
      //
      // Existe um campo oficial de fim: `vigencia_fim`. Não foi repontado aqui
      // de propósito: `vigencia_fim` é o fim CONTRATADO, e sobrescrevê-lo no
      // encerramento antecipado trocaria o prazo previsto pelo prazo real,
      // perdendo o original. Isso é decisão de produto sobre o que o contrato
      // deve registrar, não conserto mecânico — o mandato proíbe inventar.
      await pb.collection('contratos').update(cid, {
        status:   'encerrado',
        data_fim: new Date().toISOString().slice(0, 10),
      }, { $autoCancel: false });
      return resultadoSucesso({
        contratoEncerrado: cid,
        _contratoAnteriorEncerramento: anterior ? { status: anterior.status, data_fim: anterior.data_fim } : null,
      });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Encerrar contrato: ${e.message}`);
    }
  },

  async encerrarContratoDefinitivo(ctx) {
    // BUGFIX-002 (P0-3): handlers são invocados como função solta a partir
    // de `_handlers[etapa.handler](ctx)` (ver `_executarEtapa`/
    // `_executarRollbacks` acima) — `this` é `undefined` em modo estrito
    // ESM, então `this.encerrarContrato(ctx)` sempre lançava `TypeError:
    // Cannot read properties of undefined (reading 'encerrarContrato')`,
    // derrubando incondicionalmente o workflow OBITO_PACIENTE (etapa não
    // opcional). Chamar `_handlers.encerrarContrato` diretamente, mesmo
    // padrão já usado em `criarPacienteFromProposta` (linha ~468).
    return _handlers.encerrarContrato(ctx);
  },

  async encerrarContratoCancelamento(ctx) {
    // BUGFIX-002 (P0-3): mesma causa raiz de `encerrarContratoDefinitivo`
    // acima — derrubava incondicionalmente o workflow CANCELAMENTO_CONTRATO.
    return _handlers.encerrarContrato(ctx);
  },

  // BUGFIX-002 (P0-4): rollback real do encerramento de contrato, específico
  // da cadeia CANCELAMENTO_CONTRATO (nome próprio para não colidir com o
  // workflow OBITO_PACIENTE, que não declara rollback nesta etapa — encerrar
  // contrato por óbito não é uma ação que o sistema hoje reverte). Restaura
  // o status/data_fim capturados por `encerrarContrato` antes da alteração;
  // sem esse dado (ex.: falha ao buscar o estado anterior), assume o
  // fallback pragmático 'vigente'/sem data_fim — mesmo espírito do fallback
  // hardcoded já usado em `rollbackEstadoPaciente`.
  async rollbackEncerrarContratoCancelamento(ctx) {
    try {
      const cid = ctx.contrato?.id || ctx.contratoId;
      if (!cid) return resultadoSucesso({});
      const anterior = ctx._rollbackDados?._contratoAnteriorEncerramento;
      const pb = await _pbClient(ctx);
      await pb.collection('contratos').update(cid, {
        status:   anterior?.status || 'vigente',
        data_fim: anterior?.data_fim ?? null,
      }, { $autoCancel: false });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback encerrar contrato: ${e.message}`);
    }
  },

  // ADR-LIFECYCLE-001: `atendimentos.status` nunca existiu (ver OPS-LIFECYCLE-001/
  // BPS-ENC-001) — a query abaixo falhava com HTTP 400, engolida pelo catch,
  // que sempre devolvia `cancelados:0` como aviso "de sucesso". Corrigido para
  // `atendimentos.estado` (migration 174, vocabulário único do OSE).
  //
  // GO-LIVE-BLOCKER-OPS-002 (BUG-008): mesmo após a correção acima, QUALQUER
  // falha técnica (rede, PocketBase indisponível, etc.) ainda caía no catch
  // abaixo e virava `resultadoAviso({cancelados:0}, ...)` — ok:true. Isso
  // permitia que ALTA_PACIENTE/OBITO_PACIENTE reportassem sucesso total
  // (paciente com status já atualizado) com os atendimentos futuros
  // continuando "fantasma" (não cancelados) — reproduzido com baseline real
  // antes desta correção (paciente.status:'alta', atendimento.estado
  // permanecendo vazio, workflow ok:true). Mesma classe de defeito já
  // corrigida em GO-LIVE-BLOCKER-FIN-001 (fail-open silencioso).
  //
  // Corrigido: (1) qualquer falha agora vira `resultadoErro` (WFE054), nunca
  // mais um aviso; (2) como o `Promise.all` pode falhar PARCIALMENTE (alguns
  // updates já commitados quando outro rejeita), a etapa se autocorrige —
  // reverte, na própria falha, os atendimentos que chegou a cancelar, para
  // nunca deixar um cancelamento parcial e silencioso. Combinado com o
  // rollback dedicado (`rollbackCancelarAtendimentos`, agora também wired em
  // ALTA_PACIENTE/OBITO_PACIENTE — ver workflowDefinitions.js), uma falha
  // aqui reverte também `atualizar_estado_paciente`: a Alta/Óbito não fica
  // "meio concluída".
  async cancelarAtendimentosFuturos(ctx) {
    const pb = await _pbClient(ctx);
    let page;
    try {
      // C22 (GAP-OSE-001): a janela de cancelamento comeca na DATA EFETIVA do
      // evento, nao em "hoje".
      //
      //   alta efetiva 03/09, executada em 08/09
      //     antes  → cancelava a partir de 08/09; 03–07/09 ficavam ativos,
      //              contradizendo o proprio registro de alta
      //     agora  → cancela a partir de 03/09
      //
      // A decisao de produto do C22 e explicita (§9): o proibido e
      // `atendimento.data > dataEfetiva`. O atendimento DO DIA do evento e
      // preservado — pode ter sido prestado antes do obito/alta e continua
      // faturavel pela cadeia normal de Competencia. Por isso o filtro usa
      // `>` e nao `>=`. `_dataEfetivaEvento` vem da etapa de estado, que roda
      // antes desta; o fallback para hoje preserva o comportamento antigo se
      // esta etapa for reexecutada isolada.
      const corte = ctx._dataEfetivaEvento || _dataEfetiva(ctx);
      page = await pb.collection('atendimentos').getList(1, 2000, {
        filter: `paciente_id="${ctx.pacienteId}" && data>"${corte}" && estado!="cancelado"`,
        fields: 'id,estado', $autoCancel: false,
      });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE054, `Buscar atendimentos futuros: ${e.message}`);
    }
    // BUGFIX-002 (P0-4): captura o estado ANTERIOR de cada atendimento antes
    // de sobrescrever, para permitir rollback real (ver
    // `rollbackCancelarAtendimentos` abaixo). O filtro `estado!="cancelado"`
    // também torna a etapa idempotente: reexecuções não recontam
    // atendimentos já cancelados como recém-cancelados.
    const anteriores = page.items.map(a => ({ id: a.id, estado: a.estado }));
    const resultados = await Promise.allSettled(page.items.map(a =>
      pb.collection('atendimentos').update(a.id, { estado: 'cancelado' }, { $autoCancel: false })
    ));
    const falhas = resultados.filter(r => r.status === 'rejected');
    if (falhas.length > 0) {
      // Autocorreção: reverte os que chegaram a ser cancelados nesta mesma
      // execução, para não deixar cancelamento parcial mascarado por um
      // erro reportado como "tudo ou nada" ao chamador.
      const sucesso = page.items.filter((_, i) => resultados[i].status === 'fulfilled');
      await Promise.all(sucesso.map(a => {
        const prev = anteriores.find(x => x.id === a.id);
        return pb.collection('atendimentos')
          .update(a.id, { estado: prev?.estado || '' }, { $autoCancel: false })
          .catch(() => {});
      }));
      return resultadoErro(
        WF_ERROR_CODES.WFE054,
        `Cancelamento de atendimentos futuros falhou (${falhas.length}/${page.items.length}) — revertido: ${falhas[0].reason?.message || falhas[0].reason}`
      );
    }
    return resultadoSucesso({ cancelados: page.items.length, _atendimentosCanceladosAnteriores: anteriores });
  },

  // BUGFIX-002 (P0-4): rollback real do workflow CANCELAMENTO_CONTRATO.
  // Reverte cada atendimento ao estado que tinha ANTES do cancelamento
  // (capturado em `_atendimentosCanceladosAnteriores`), em vez de assumir um
  // valor fixo — evita perder distinções reais que existiam antes da etapa
  // forward rodar. ADR-LIFECYCLE-001: campo `estado` (não mais `status`).
  async rollbackCancelarAtendimentos(ctx) {
    try {
      const anteriores = ctx._rollbackDados?._atendimentosCanceladosAnteriores || [];
      if (!anteriores.length) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await Promise.all(anteriores.map(a =>
        pb.collection('atendimentos').update(a.id, { estado: a.estado }, { $autoCancel: false })
      ));
      return resultadoSucesso({ restaurados: anteriores.length });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback cancelar atendimentos: ${e.message}`);
    }
  },

  // ADR-LIFECYCLE-001: vocabulário "suspenso" eliminado (nunca existiu como
  // estado real do atendimento — só do paciente). "Suspender" atendimentos
  // passa a ser, tecnicamente, o mesmo estado reversível `cancelado` (ver
  // `reativarAtendimentos`, que já reverte para `previsto`) — decisão de
  // unificação de vocabulário do PO (ADR-LIFECYCLE-001 §2). Antes desta
  // correção, o `update({status:'suspenso'})` era aceito e descartado
  // silenciosamente pelo PocketBase (campo fora do schema) — reportava
  // contagem correta sem persistir nada (achado BPS-ENC-001).
  async suspenderAtendimentosPeriodo(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const inicio = ctx.dataInicio;
      const fim    = ctx.dataFim;
      if (!inicio) return resultadoAviso({}, WF_WARNING_CODES.WFW001, 'dataInicio não informada');
      const filter = fim
        ? `paciente_id="${ctx.pacienteId}" && data>="${inicio}" && data<="${fim}"`
        : `paciente_id="${ctx.pacienteId}" && data>="${inicio}"`;
      const page = await pb.collection('atendimentos').getList(1, 2000, {
        filter, fields: 'id,estado', $autoCancel: false,
      });
      // Mesma técnica de rollback fiel já usada em `cancelarAtendimentosFuturos`
      // — agora que a escrita passa a ser real, a etapa precisa de compensação
      // real também (antes era um no-op, não precisava).
      const anteriores = page.items.map(a => ({ id: a.id, estado: a.estado }));
      await Promise.all(page.items.map(a =>
        pb.collection('atendimentos').update(a.id, { estado: 'cancelado' }, { $autoCancel: false })
      ));
      return resultadoSucesso({ suspensos: page.items.length, _atendimentosSuspensosAnteriores: anteriores });
    } catch (e) {
      return resultadoAviso({ suspensos: 0 }, WF_WARNING_CODES.WFW002, `Suspender atendimentos: ${e.message}`);
    }
  },

  // ADR-LIFECYCLE-001: rollback real da suspensão em lote — antes inexistente
  // porque a etapa forward era um no-op silencioso (nada a reverter). Agora
  // que `suspenderAtendimentosPeriodo` grava de verdade, uma falha em etapa
  // posterior de SUSPENSAO_PACIENTE/INTERNACAO_PACIENTE precisa devolver os
  // atendimentos ao estado anterior — mesmo padrão de
  // `rollbackCancelarAtendimentos`.
  async rollbackSuspenderAtendimentosPeriodo(ctx) {
    try {
      const anteriores = ctx._rollbackDados?._atendimentosSuspensosAnteriores || [];
      if (!anteriores.length) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await Promise.all(anteriores.map(a =>
        pb.collection('atendimentos').update(a.id, { estado: a.estado }, { $autoCancel: false })
      ));
      return resultadoSucesso({ restaurados: anteriores.length });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback suspender atendimentos: ${e.message}`);
    }
  },

  // ── Plano Assistencial ────────────────────────────────────────────────────

  async buscarPlanoVigente(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const page = await pb.collection('planos_assistenciais').getList(1, 1, {
        filter: `contrato_id="${ctx.contratoId}" && status="vigente"`,
        sort:   '-versao',
        $autoCancel: false,
      });
      if (!page.items.length) {
        return resultadoErro(WF_ERROR_CODES.WFE042, 'Nenhum plano assistencial vigente encontrado');
      }
      // GO-LIVE-BLOCKER-CRM-001 (CRM-001/G13): a etapa seguinte de Aditivo
      // automático (criarAditivoAutomaticoMudancaEscopo) precisa saber se o
      // Contrato já está Vigente — busca aqui, uma vez, e propaga via ctx
      // (mesmo padrão de _planoVigente já usado pelas etapas seguintes).
      const contrato = await pb.collection('contratos').getOne(ctx.contratoId, { $autoCancel: false });
      return resultadoSucesso({ _planoVigente: page.items[0], _contrato: contrato });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE042, `Buscar plano vigente: ${e.message}`);
    }
  },

  async criarNovaVersaoPlano(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const base = ctx._planoVigente;
      if (!base) return resultadoErro(WF_ERROR_CODES.WFE042, 'Plano vigente não disponível no contexto');
      const itensPage = await pb.collection('plano_itens').getList(1, 200, {
        filter: `plano_assistencial_id="${base.id}"`, $autoCancel: false,
      });
      const hoje = new Date().toISOString().slice(0, 10);
      const novaVersao = await pb.collection('planos_assistenciais').create({
        contrato_id:               base.contrato_id,
        paciente_id:               base.paciente_id,
        versao:                    (Number(base.versao) || 0) + 1,
        status:                    'vigente',
        vigencia_inicio:           hoje,
        grau_complexidade:         base.grau_complexidade,
        criticidade:               base.criticidade,
        prioridade:                base.prioridade,
        requisitos_assistenciais:  base.requisitos_assistenciais || [],
        observacoes:               base.observacoes || '',
        origem:                    'versao',
      }, { $autoCancel: false });
      await Promise.all(itensPage.items.map(it =>
        pb.collection('plano_itens').create({
          plano_assistencial_id:       novaVersao.id,
          natureza:                    it.natureza,
          modalidade:                  it.modalidade,
          servico:                     it.servico,
          recurso:                     it.recurso,
          descricao:                   it.descricao,
          perfil_profissional_requerido: it.perfil_profissional_requerido,
          frequencia:                  it.frequencia,
          intervalo_dias:              it.intervalo_dias,
          dias_semana:                 it.dias_semana,
          turno:                       it.turno,
          carga_horaria:               it.carga_horaria,
          quantidade_profissionais:    it.quantidade_profissionais,
          observacoes:                 it.observacoes || '',
        }, { $autoCancel: false })
      ));
      return resultadoSucesso({ _novaVersao: novaVersao, versaoAnterior: base.id });
    } catch (e) {
      // GO-LIVE-BLOCKER-CRM-001 (achado adjacente, mesma família de
      // CONC-001/CONC-004): duas execuções concorrentes deste workflow para o
      // MESMO contrato competem para criar a nova linha "vigente" —
      // `idx_pa_contrato_vigente_unique` (migration 180) rejeita a segunda
      // atomicamente no banco. Sem esta distinção, a colisão cairia no WFE042
      // genérico ("sem plano vigente"), que é enganoso — o plano vigente
      // existe, o problema é concorrência, não ausência de dado.
      if (_isViolacaoIndiceUnico(e)) {
        return resultadoErro(WF_ERROR_CODES.WFE051);
      }
      return resultadoErro(WF_ERROR_CODES.WFE042, `Criar nova versão: ${e.message}`);
    }
  },

  async rollbackNovaVersaoPlano(ctx) {
    try {
      const id = ctx._rollbackDados?._novaVersao?.id;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('planos_assistenciais').delete(id, { $autoCancel: false });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback nova versão: ${e.message}`);
    }
  },

  // GO-LIVE-BLOCKER-CRM-001 (fechamento de CRM-001/G13, Princípio 8 do
  // ADR-CRM-004: "mudança pós-Contrato-vigente é sempre via Aditivo, nunca
  // edição direta"). Não bloqueia a criação da nova versão do Plano — só
  // Contrato JÁ Vigente (Cenário 1 do mandato: antes da ativação, nenhuma
  // formalização é exigida, etapa vira no-op). Reaproveita integralmente o
  // schema/ciclo de vida do Aditivo manual (rascunho → emitido → assinado →
  // vigente, aditivosShared.js) — nasce em "rascunho", cabe ao Comercial/
  // Coordenação formalizá-lo depois. Etapa NÃO opcional: se falhar, o
  // executor reverte também `criar_nova_versao` (rollbackNovaVersaoPlano) —
  // nunca se persiste a troca de plano sem o Aditivo correspondente.
  async criarAditivoAutomaticoMudancaEscopo(ctx) {
    try {
      const contrato = ctx._contrato;
      if (!contrato || contrato.status !== 'vigente') {
        return resultadoSucesso({ _aditivoAutomatico: null, _aditivoIgnorado: true });
      }
      const novaVersao = ctx._novaVersao;
      if (!novaVersao) return resultadoErro(WF_ERROR_CODES.WFE050, 'Nova versão do plano não disponível no contexto');
      const pb = await _pbClient(ctx);
      // Numeração própria do Aditivo (mesmo padrão de contratosService.
      // aditivos.proximoNumero — não importado aqui: workflowExecutor.js não
      // depende da camada de services/, todos os handlers deste arquivo
      // usam _pbClient(ctx) diretamente, inclusive para simulação/rollback
      // consistentes; duplicar esta única leitura evita quebrar esse padrão).
      const d = new Date();
      const prefixo = `AD-${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}-`;
      let numero = `${prefixo}001`;
      try {
        const existentes = await pb.collection('contrato_aditivos').getList(1, 1, {
          filter: `numero ~ "${prefixo}"`, sort: '-numero', $autoCancel: false,
        });
        if (existentes.items.length) {
          const seq = parseInt(existentes.items[0].numero.split('-').pop(), 10) || 0;
          numero = `${prefixo}${String(seq + 1).padStart(3, '0')}`;
        }
      } catch { /* fallback já definido acima */ }
      const { montarAditivoAutomaticoMudancaEscopo } = await import('@/lib/aditivosShared');
      const payload = montarAditivoAutomaticoMudancaEscopo({
        contratoId: ctx.contratoId,
        planoId:    novaVersao.id,
        numero,
        dataVigencia: novaVersao.vigencia_inicio || new Date().toISOString().slice(0, 10),
      });
      const aditivo = await pb.collection('contrato_aditivos').create(payload, { $autoCancel: false });
      return resultadoSucesso({ _aditivoAutomatico: aditivo });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE050, `Criar Aditivo automático (mudança de escopo): ${e.message}`);
    }
  },

  async rollbackAditivoAutomaticoMudancaEscopo(ctx) {
    try {
      const id = ctx._rollbackDados?._aditivoAutomatico?.id;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('contrato_aditivos').delete(id, { $autoCancel: false });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback Aditivo automático: ${e.message}`);
    }
  },

  // GO-LIVE-BLOCKER-CRM-001 (achado crítico, descoberto pelo teste real do
  // Cenário 5/concorrência de CRM-001/G13 — NÃO fazia parte do escopo
  // original de "só adicionar o Aditivo automático"): W1.2 originalmente
  // rodava esta etapa DEPOIS de `criar_nova_versao` — ou seja, a nova linha
  // 'vigente' era inserida ENQUANTO a antiga ainda estava 'vigente'. Isso
  // sempre funcionou antes da migration 180 porque não havia nenhuma
  // restrição de banco impedindo 2 linhas 'vigente' simultâneas para o mesmo
  // contrato (a invariante "só uma vigente" era garantida só por aplicação,
  // depois-de-criar). Com `idx_pa_contrato_vigente_unique` (índice único
  // parcial), essa ordem QUEBRA o caminho feliz inteiro, não só a
  // concorrência real: a simples chamada sequencial, sem nenhuma concorrência,
  // já viola o índice ao tentar inserir a 2ª linha 'vigente'. Corrigido
  // reordenando esta etapa para rodar LOGO APÓS `buscar_plano_vigente` (ver
  // workflowDefinitions.js) — a antiga é rebaixada para 'substituido' ANTES
  // de qualquer tentativa de criar a nova como 'vigente', nunca havendo duas
  // linhas 'vigente' coexistindo nem por um instante. Ganha rollback próprio
  // (abaixo) porque agora roda ANTES de etapas que podem falhar depois dela.
  async substituirVersaoAnteriorPlano(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const idAnterior = ctx._planoVigente?.id;
      if (!idAnterior) return resultadoSucesso({});
      const ontem = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); })();
      await pb.collection('planos_assistenciais').update(idAnterior, {
        status:       'substituido',
        vigencia_fim: ontem,
      }, { $autoCancel: false });
      return resultadoSucesso({ substituido: idAnterior });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Substituir plano anterior: ${e.message}`);
    }
  },

  // GO-LIVE-BLOCKER-CRM-001: rollback simétrico de `substituirVersaoAnteriorPlano`
  // — necessário agora que esta etapa roda ANTES de `criar_nova_versao`/
  // `criar_aditivo_automatico` no fluxo reordenado: se qualquer uma delas
  // falhar depois, o plano antigo precisa voltar a ser 'vigente' (e recuperar
  // seu `vigencia_fim` original, lido do snapshot pristino `ctx._planoVigente`
  // capturado em `buscarPlanoVigente`, ANTES de qualquer alteração) — nunca
  // pode sobrar um contrato sem NENHUM plano vigente por causa de um rollback
  // parcial.
  async rollbackSubstituirVersaoAnteriorPlano(ctx) {
    try {
      const anterior = ctx._planoVigente;
      if (!anterior) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('planos_assistenciais').update(anterior.id, {
        status:       'vigente',
        vigencia_fim: anterior.vigencia_fim || '',
      }, { $autoCancel: false });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback substituir versão anterior: ${e.message}`);
    }
  },


  async registrarAcertosFinanceirosObito(ctx) {
    // W1.2: acertos financeiros de óbito via FinancialEngine
    // BUGFIX-002 (P0-5): mesma correção de `calcularAcertosCancelamento`
    // acima — `fe.calcularAcertosCancelamento` agora existe de verdade e
    // retorna `{sucesso, valor, detalhes, erro}` (nunca `{ok, dados}`).
    // Etapa permanece best-effort (opcional na definição do workflow
    // OBITO_PACIENTE) — falha vira aviso, não bloqueia o óbito — mas agora
    // carrega o saldo REAL quando bem-sucedida, em vez de nunca calcular
    // nada.
    try {
      const { fe } = await import('@/lib/financialEngine');
      const res = await fe.calcularAcertosCancelamento({ contratoId: ctx.contratoId, pacienteId: ctx.pacienteId, motivo: 'obito' });
      if (res.sucesso) {
        return resultadoSucesso({ _acertosObito: res.detalhes });
      }
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `FinancialEngine não calculou acertos de óbito: ${res.erro}`);
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Acertos financeiros óbito: ${e.message}`);
    }
  },

  async consolidarFinanceiroAlta(ctx) {
    // W1.2: consolidação financeira de alta via FinancialEngine
    // BUGFIX-002 (P0-5): mesma correção acima.
    try {
      const { fe } = await import('@/lib/financialEngine');
      const res = await fe.calcularAcertosCancelamento({ contratoId: ctx.contratoId, pacienteId: ctx.pacienteId, motivo: 'alta' });
      if (res.sucesso) {
        return resultadoSucesso({ _consolidacaoAlta: res.detalhes });
      }
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `FinancialEngine não consolidou alta: ${res.erro}`);
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Consolidação financeira alta: ${e.message}`);
    }
  },

  async arquivarDocumentosCancelamento(ctx) {
    // W1.2: arquiva documentos gerados do paciente.
    // SDP CUTOVER FINAL · Etapa 3.3 — migrado para a camada independente de
    // Workflow Documental (não mais DocumentEngine.arquivar).
    try {
      const { arquivar } = await import('@/lib/document-workflow/index.js');
      const pb = await _pbClient(ctx);
      const docsPage = await pb.collection('documentos_gerados').getList(1, 50, {
        filter: `paciente_id="${ctx.pacienteId}" && status != "arquivado"`,
        fields: 'id,status', $autoCancel: false,
      });
      let arquivados = 0;
      // BUGFIX-002 (P0-8): `arquivar()` (document-workflow) grava através do
      // PRÓPRIO PocketBase interno do módulo — não passa por `_pbClient(ctx)`.
      // Guarda explícita para não arquivar de verdade em modo dry-run.
      if (!ctx.simulacao) {
        for (const doc of docsPage.items) {
          try {
            await arquivar(doc.id, { descricao: 'Arquivado automaticamente — cancelamento de contrato' });
            arquivados++;
          } catch { /* ignora erro por documento */ }
        }
      } else {
        arquivados = docsPage.items.length;
      }
      return resultadoSucesso({ arquivados });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Arquivar documentos: ${e.message}`);
    }
  },

  // ── W1.2: Publicadores de Domain Events ────────────────────────────────────

  async publicarEventosImplantacao(ctx) {
    try {
      const { eventBus } = await _eventos(ctx);
      const { pacienteCriado, escalaGerada: evEscala } = await _eventos(ctx).catch(() => ({}));
      if (pacienteCriado) eventBus.publish(pacienteCriado({ pacienteId: ctx.paciente?.id || ctx.pacienteId }));
      if (evEscala && ctx._gerados > 0) eventBus.publish(evEscala({ pacienteId: ctx.paciente?.id || ctx.pacienteId, gerados: ctx._gerados }));
      return resultadoSucesso({ _eventosPublicados: ['PacienteCriado', 'EscalaGerada'] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos implantação: ${e.message}`);
    }
  },

  async publicarEventosConversao(ctx) {
    try {
      const { eventBus } = await _eventos(ctx);
      eventBus.publish({ tipo: 'PropostaConvertida', payload: { propostaId: ctx.proposta?.id, pacienteId: ctx.pacienteId }, timestamp: new Date().toISOString() });
      return resultadoSucesso({ _eventosPublicados: ['PropostaConvertida'] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos conversão: ${e.message}`);
    }
  },

  async publicarEventosGeracao(ctx) {
    try {
      const { eventBus, escalaGerada, atendimentoCriado } = await _eventos(ctx);
      const publicados = [];
      if (ctx._gerados > 0) {
        eventBus.publish(escalaGerada({
          pacienteId: ctx.pacienteId,
          periodo: { inicio: ctx.startDate, fim: ctx.endDate },
          gerados:  ctx._gerados  || 0,
          pulados:  ctx._pulados  || 0,
          origem:   ctx.workflowId || 'WFE',
        }));
        publicados.push('EscalaGerada');
      }
      // ADR-LIFECYCLE-001 (ETAPA 6): 1 AtendimentoCriado por atendimento
      // individual — fábrica já existia (eventFactory.js), nunca publicada.
      // EscalaGerada acima permanece o evento agregado (não substituído).
      const novos = ctx._atendimentosGeradosNovos || [];
      if (novos.length > 0) {
        novos.forEach(a => {
          eventBus.publish(atendimentoCriado({
            atendimentoId: a.id,
            pacienteId:    a.paciente_id,
            data:          a.data,
          }));
        });
        publicados.push('AtendimentoCriado');
      }
      return resultadoSucesso({ _eventosPublicados: publicados });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos geração: ${e.message}`);
    }
  },

  async publicarResultadoCobertura(ctx) {
    try {
      const { eventBus } = await _eventos(ctx);
      // BUGFIX-003: tipo de evento agora reflete o resultado real da
      // persistência, não só a busca — antes deste fix não havia
      // persistência nenhuma para refletir.
      let tipo;
      if (ctx._atendimentoPersistido) {
        tipo = 'SubstituicaoPersistida';
      } else if (ctx._modoSubstituicao === 'assistido') {
        tipo = 'SubstituicaoAguardandoConfirmacao';
      } else if (ctx._rankingResult?.length > 0) {
        tipo = 'CoberturaEncontrada';
      } else {
        tipo = 'CoberturaNaoEncontrada';
      }
      eventBus.publish({
        tipo,
        payload: {
          pacienteId:    ctx.pacienteId,
          data:          ctx.data,
          turno:         ctx.turno,
          atendimentoId: ctx._atendimentoPersistido?.id || null,
          modo:          ctx._modoSubstituicao || null,
        },
        timestamp: new Date().toISOString(),
      });
      return resultadoSucesso({ _eventosPublicados: [tipo] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar resultado cobertura: ${e.message}`);
    }
  },

  // ADR-LIFECYCLE-001 (ETAPA 6): religa EscalaCancelada — a descrição desta
  // etapa em workflowDefinitions.js já prometia isso desde antes desta
  // sprint ("Publica PacienteEstadoAlterado(alta), EscalaCancelada"), mas
  // nunca era publicado de fato. `ctx.cancelados` vem do resultado real de
  // `cancelarAtendimentosFuturos` (mesclado no contexto pelo Workflow
  // Engine) — só publica se algo de fato foi cancelado.
  async publicarEventosAlta(ctx) {
    try {
      const { eventBus, pacienteEstadoAlterado, escalaCancelada } = await _eventos(ctx);
      // C24 (GAP-OSE-006) — duas correções no mesmo ponto:
      //
      // 1. `estadoAnterior` era o literal 'ativo', hardcoded. Era falso sempre
      //    que o paciente não estava ativo — e o evento é a única coisa que
      //    um consumidor futuro teria para reconstituir a transição.
      // 2. quando a transição foi IDEMPOTENTE (o paciente já estava no estado
      //    alvo, ou outra execução simultânea já a fez), não há transição
      //    nenhuma a anunciar. Publicar de novo é o evento duplicado que o
      //    GAP-OSE-006 descreve.
      if (ctx._estadoMudou === false) {
        return resultadoSucesso({ _eventosPublicados: [] });
      }
      const estadoAnterior = ctx._estadoAnteriorReal || 'ativo';
      const publicados = ['PacienteEstadoAlterado'];
      eventBus.publish(pacienteEstadoAlterado({ pacienteId: ctx.pacienteId, estadoAnterior, estadoNovo: 'alta', motivo: ctx.motivo }));
      if (ctx.cancelados > 0) {
        eventBus.publish(escalaCancelada({
          pacienteId: ctx.pacienteId,
          periodo:    { inicio: new Date().toISOString().slice(0, 10), fim: null },
          cancelados: ctx.cancelados,
          operadorId: ctx.operadorId || null,
        }));
        publicados.push('EscalaCancelada');
      }
      return resultadoSucesso({ _eventosPublicados: publicados });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos alta: ${e.message}`);
    }
  },

  async publicarEventosObito(ctx) {
    try {
      const { eventBus, pacienteEstadoAlterado, escalaCancelada } = await _eventos(ctx);
      // C24 (GAP-OSE-006) — duas correções no mesmo ponto:
      //
      // 1. `estadoAnterior` era o literal 'ativo', hardcoded. Era falso sempre
      //    que o paciente não estava ativo — e o evento é a única coisa que
      //    um consumidor futuro teria para reconstituir a transição.
      // 2. quando a transição foi IDEMPOTENTE (o paciente já estava no estado
      //    alvo, ou outra execução simultânea já a fez), não há transição
      //    nenhuma a anunciar. Publicar de novo é o evento duplicado que o
      //    GAP-OSE-006 descreve.
      if (ctx._estadoMudou === false) {
        return resultadoSucesso({ _eventosPublicados: [] });
      }
      const estadoAnterior = ctx._estadoAnteriorReal || 'ativo';
      const publicados = ['PacienteEstadoAlterado'];
      eventBus.publish(pacienteEstadoAlterado({ pacienteId: ctx.pacienteId, estadoAnterior, estadoNovo: 'obito', motivo: ctx.motivo }));
      if (ctx.cancelados > 0) {
        eventBus.publish(escalaCancelada({
          pacienteId: ctx.pacienteId,
          periodo:    { inicio: new Date().toISOString().slice(0, 10), fim: null },
          cancelados: ctx.cancelados,
          operadorId: ctx.operadorId || null,
        }));
        publicados.push('EscalaCancelada');
      }
      return resultadoSucesso({ _eventosPublicados: publicados });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos óbito: ${e.message}`);
    }
  },

  async publicarEventosSuspensao(ctx) {
    try {
      const { eventBus, pacienteEstadoAlterado } = await _eventos(ctx);
      // C24 (GAP-OSE-006) — duas correções no mesmo ponto:
      //
      // 1. `estadoAnterior` era o literal 'ativo', hardcoded. Era falso sempre
      //    que o paciente não estava ativo — e o evento é a única coisa que
      //    um consumidor futuro teria para reconstituir a transição.
      // 2. quando a transição foi IDEMPOTENTE (o paciente já estava no estado
      //    alvo, ou outra execução simultânea já a fez), não há transição
      //    nenhuma a anunciar. Publicar de novo é o evento duplicado que o
      //    GAP-OSE-006 descreve.
      if (ctx._estadoMudou === false) {
        return resultadoSucesso({ _eventosPublicados: [] });
      }
      const estadoAnterior = ctx._estadoAnteriorReal || 'ativo';
      eventBus.publish(pacienteEstadoAlterado({ pacienteId: ctx.pacienteId, estadoAnterior, estadoNovo: 'suspenso', motivo: ctx.motivo }));
      return resultadoSucesso({ _eventosPublicados: ['PacienteEstadoAlterado'] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos suspensão: ${e.message}`);
    }
  },

  async publicarEventosPagamento(ctx) {
    try {
      // BUGFIX-002 (P0-6/adjacente): `ctx.pagamento_id`/`ctx.valor_pagamento`
      // nunca existiram no contexto (o contrato do ctx é sempre camelCase:
      // `pagamentoId`/`valor` — ver workflowContext.js) — o evento
      // ReceitaPrevistaAtualizada era sempre publicado com `pagamento_id`/
      // `valor` undefined. Corrigido para os campos reais do contexto.
      //
      // BUGFIX-002 (P0-8): `fe.publicarReceitaAtualizada` não passa por
      // `_eventos(ctx)` (é uma chamada direta ao FinancialEngine, não ao
      // domainEvents) — guarda explícita de `ctx.simulacao` para não
      // publicar em modo dry-run.
      if (!ctx.simulacao) {
        const { fe } = await import('@/lib/financialEngine');
        fe.publicarReceitaAtualizada?.({
          tipo:         'PagamentoCriado',
          pagamento_id: ctx.pagamentoId,
          valor:        ctx.valor,
          mes:          ctx.mes,
        }).catch(() => {});
      }
      return resultadoSucesso({ _eventosPublicados: ['PagamentoCriado'] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos pagamento: ${e.message}`);
    }
  },

  // TASK-AUD-006: publicarEventosConsolidacao removido junto com o workflow
  // CONSOLIDACAO_RECEBIMENTOS (evento ConsolidacaoMensalAtualizada eliminado
  // — ver domainEvents/eventTypes.js e financialEngine/events.js).

  async publicarEventosReajuste(ctx) {
    try {
      const { eventBus } = await _eventos(ctx);
      eventBus.publish({ tipo: 'ReajusteContratual', payload: { pacienteId: ctx.pacienteId, valorAnterior: ctx.valorAnterior, valorNovo: ctx.novoValor }, timestamp: new Date().toISOString() });
      return resultadoSucesso({ _eventosPublicados: ['ReajusteContratual'] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos reajuste: ${e.message}`);
    }
  },

  // SDP CUTOVER FINAL (2026-07-22) — `publicarEventosDocumento` removido
  // junto com o workflow GERACAO_CONTRATO; `gerarDocumentoViaSdp()` já
  // publica `documentoGerado` internamente (mesmo evento, sem duplicar).

  async publicarEventosPlano(ctx) {
    try {
      const { eventBus } = await _eventos(ctx);
      // GO-LIVE-BLOCKER-CRM-001: inclui aditivoId quando a etapa anterior
      // criou um Aditivo automático (Contrato vigente) — não quebra nenhum
      // consumidor existente do evento (campo novo, opcional).
      eventBus.publish({
        tipo: 'PlanoAssistencialAtualizado',
        payload: {
          pacienteId: ctx.pacienteId,
          planoId:    ctx._novaVersao?.id,
          aditivoId:  ctx._aditivoAutomatico?.id || null,
        },
        timestamp: new Date().toISOString(),
      });
      return resultadoSucesso({ _eventosPublicados: ['PlanoAssistencialAtualizado'] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos plano: ${e.message}`);
    }
  },

  async publicarEventosCancelamento(ctx) {
    try {
      const { eventBus, pacienteEstadoAlterado, escalaCancelada } = await _eventos(ctx);
      // BUGFIX-002 (adjacente a P0-1/P0-3, mesma cadeia de CANCELAMENTO_CONTRATO):
      // lia `ctx.motivo`, mas o campo real exigido/enviado por este workflow
      // é `motivoCancelamento` (`ctx.motivo` é usado por outros workflows de
      // transição de estado, como ALTA/SUSPENSAO_PACIENTE) — o evento
      // publicava sempre `motivo: null` para cancelamento de contrato.
      // GAP-OSE-012 (C25) — REGISTRADO, NÃO CORRIGIDO: decisão de arquitetura.
      //
      // Este evento é factualmente falso em dois pontos, medidos no C25:
      //   • CANCELAMENTO_CONTRATO não tem NENHUMA etapa que escreva
      //     `pacientes.status` — o estado do paciente não muda aqui;
      //   • 'cancelado' não existe no vocabulário de `pacientes.status`
      //     (ativo, inativo, alta, obito, suspenso, internado).
      //
      // Ou seja: anuncia-se uma transição de estado de paciente que nunca
      // acontece, com um valor que o campo não aceita. `estadoAnterior: 'ativo'`
      // também é literal — o C24 corrigiu isso nos cinco publicadores do ciclo
      // de vida, mas aqui não há estado real a ler.
      //
      // Não corrigido de propósito: a correção seria ou apagar uma publicação
      // viva, ou criar um tipo de evento novo (`ContratoCancelado`). As duas
      // são decisão de arquitetura, não conserto mecânico — e o mandato proíbe
      // inventar substituição. O impacto hoje é nulo: o único subscriber de
      // `PacienteEstadoAlterado` é um log no-op (coverageEngine/index.js:304).
      const publicados = ['PacienteEstadoAlterado'];
      eventBus.publish(pacienteEstadoAlterado({ pacienteId: ctx.pacienteId, estadoAnterior: 'ativo', estadoNovo: 'cancelado', motivo: ctx.motivoCancelamento }));
      // ADR-LIFECYCLE-001 (ETAPA 6): religa EscalaCancelada — mesma correção
      // aplicada em publicarEventosAlta/Obito.
      if (ctx.cancelados > 0) {
        eventBus.publish(escalaCancelada({
          pacienteId: ctx.pacienteId,
          periodo:    { inicio: new Date().toISOString().slice(0, 10), fim: null },
          cancelados: ctx.cancelados,
          operadorId: ctx.operadorId || null,
        }));
        publicados.push('EscalaCancelada');
      }
      return resultadoSucesso({ _eventosPublicados: publicados });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos cancelamento: ${e.message}`);
    }
  },

  // ── A0.1: Handlers novos — INTERNACAO_PACIENTE ────────────────────────────

  async validarTransicaoInternacao(ctx) {
    if (!ctx.pacienteId)     return resultadoErro(WF_ERROR_CODES.WFE044, 'pacienteId obrigatório');
    if (!ctx.dataInternacao) return resultadoErro(WF_ERROR_CODES.WFE044, 'dataInternacao obrigatória');
    return resultadoSucesso({});
  },

  async atualizarEstadoInternacao(ctx) {
    try {
      const pb = await _pbClient(ctx);
      // C24 (GAP-OSE-006): ver a nota em `atualizarEstadoPacienteAlta`.
      // Campos de data/motivo inexistentes preservados — GAP-OSE-011.
      const r = await _transicaoEstadoPaciente(ctx, 'internado', {
        data_internacao:   ctx.dataInternacao,
        data_retorno:      ctx.dataRetorno || null,
        motivo_internacao: ctx.motivo || 'Internação hospitalar',
      });
      if (!r.ok) return resultadoErro(WF_ERROR_CODES.WFE044, r.erro);
      return resultadoSucesso({
        estadoAtualizado: 'internado',
        _estadoAnteriorReal: r.estadoAnterior,
        _estadoMudou: r.mudou,
      });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE044, `Falha ao registrar internação: ${e.message}`);
    }
  },

  async publicarEventosInternacao(ctx) {
    try {
      const { eventBus, pacienteEstadoAlterado } = await _eventos(ctx);
      // C24 (GAP-OSE-006) — duas correções no mesmo ponto:
      //
      // 1. `estadoAnterior` era o literal 'ativo', hardcoded. Era falso sempre
      //    que o paciente não estava ativo — e o evento é a única coisa que
      //    um consumidor futuro teria para reconstituir a transição.
      // 2. quando a transição foi IDEMPOTENTE (o paciente já estava no estado
      //    alvo, ou outra execução simultânea já a fez), não há transição
      //    nenhuma a anunciar. Publicar de novo é o evento duplicado que o
      //    GAP-OSE-006 descreve.
      if (ctx._estadoMudou === false) {
        return resultadoSucesso({ _eventosPublicados: [] });
      }
      const estadoAnterior = ctx._estadoAnteriorReal || 'ativo';
      eventBus.publish(pacienteEstadoAlterado({
        pacienteId:     ctx.pacienteId,
        estadoAnterior,
        estadoNovo:     'internado',
        motivo:         ctx.motivo || 'Internação hospitalar',
      }));
      return resultadoSucesso({ _eventosPublicados: ['PacienteEstadoAlterado'] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos internação: ${e.message}`);
    }
  },

  // ── A0.1: Handlers novos — REATIVACAO_PACIENTE ───────────────────────────

  async atualizarEstadoReativacao(ctx) {
    try {
      const pb = await _pbClient(ctx);
      // C24 (GAP-OSE-006): ver a nota em `atualizarEstadoPacienteAlta`.
      // Campos de limpeza inexistentes preservados — GAP-OSE-011.
      const r = await _transicaoEstadoPaciente(ctx, 'ativo', {
        data_retorno:     null,
        data_suspensao:   null,
        data_internacao:  null,
        motivo_suspensao: null,
      });
      if (!r.ok) return resultadoErro(WF_ERROR_CODES.WFE044, r.erro);
      return resultadoSucesso({
        estadoAtualizado: 'ativo',
        _estadoAnteriorReal: r.estadoAnterior,
        _estadoMudou: r.mudou,
      });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE044, `Falha ao reativar paciente: ${e.message}`);
    }
  },

  // ADR-LIFECYCLE-001: filtro `status="suspenso"||status="cancelado"` nunca
  // existia (campo inexistente, HTTP 400 sempre engolido). Corrigido para
  // `estado="cancelado"` (único estado reversível no vocabulário unificado —
  // "suspenso" foi eliminado, ver `suspenderAtendimentosPeriodo`). Destino da
  // reversão também unificado: "agendado" (vocabulário legado, eliminado) →
  // "previsto" (catálogo oficial estados_atendimento).
  async reativarAtendimentos(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const hoje = new Date().toISOString().slice(0, 10);
      const page = await pb.collection('atendimentos').getList(1, 2000, {
        filter: `paciente_id="${ctx.pacienteId}" && data>="${hoje}" && estado="cancelado"`,
        fields: 'id', $autoCancel: false,
      });
      await Promise.all(page.items.map(a =>
        pb.collection('atendimentos').update(a.id, { estado: 'previsto' }, { $autoCancel: false })
      ));
      return resultadoSucesso({ reativados: page.items.length });
    } catch (e) {
      return resultadoAviso({ reativados: 0 }, WF_WARNING_CODES.WFW002, `Reativar atendimentos: ${e.message}`);
    }
  },

  async publicarEventosReativacao(ctx) {
    try {
      const { eventBus, pacienteEstadoAlterado } = await _eventos(ctx);
      // C24 (GAP-OSE-006): `ctx.estadoAnterior` nunca era preenchido por
      // ninguém — o fallback 'suspenso' era um chute, e uma reativação vinda
      // de 'internado' anunciava origem errada. A porta única agora informa o
      // estado real, e a transição idempotente não republica.
      if (ctx._estadoMudou === false) {
        return resultadoSucesso({ _eventosPublicados: [] });
      }
      eventBus.publish(pacienteEstadoAlterado({
        pacienteId:     ctx.pacienteId,
        estadoAnterior: ctx._estadoAnteriorReal || ctx.estadoAnterior || 'suspenso',
        estadoNovo:     'ativo',
        motivo:         ctx.motivo || 'Reativação operacional',
      }));
      return resultadoSucesso({ _eventosPublicados: ['PacienteEstadoAlterado'] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos reativação: ${e.message}`);
    }
  },

  // ── A0.1: Handlers novos — RENOVACAO_CONTRATUAL ──────────────────────────

  async renovarContrato(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const cid = ctx.contratoId;
      if (!cid) return resultadoErro(WF_ERROR_CODES.WFE044, 'contratoId obrigatório para renovação');
      // BUGFIX-015: a migration 056 (`contrato_ciclo_vida_completo`) removeu
      // "ativo" do enum de `contratos.status` — substituído por "vigente"
      // (com backfill automático). Este handler nunca foi atualizado:
      // gravar `status: 'ativo'` tentaria escrever um valor que o próprio
      // PocketBase rejeita (fora do enum do campo `select`), quebrando
      // RENOVACAO_CONTRATUAL sempre que fosse chamado. Sem impacto
      // observado em produção hoje — nenhuma tela da UI aciona este
      // workflow ainda (achado registrado, não uma regressão desta
      // correção) — mas corrigido junto por ser a mesma causa raiz
      // (BUG-E2E-008) já corrigida em GerarDocumentoWizard.jsx/
      // GerarDocumentoModal.jsx/systemHealthService.js.
      await pb.collection('contratos').update(cid, {
        status:   'vigente',
        data_fim: ctx.novaDataFim || null,
        ...(ctx.observacoes ? { observacoes: ctx.observacoes } : {}),
      }, { $autoCancel: false });
      return resultadoSucesso({ contratoRenovado: cid, novaDataFim: ctx.novaDataFim });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE044, `Falha ao renovar contrato: ${e.message}`);
    }
  },

  async publicarEventosRenovacao(ctx) {
    try {
      const { eventBus } = await _eventos(ctx);
      eventBus.publish({
        tipo: 'ContratoRenovado',
        payload: {
          pacienteId:        ctx.pacienteId,
          contratoId:        ctx.contratoId,
          novaDataFim:       ctx.novaDataFim || null,
          percentualReajuste: ctx.percentual || null,
        },
        timestamp: new Date().toISOString(),
      });
      return resultadoSucesso({ _eventosPublicados: ['ContratoRenovado'] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos renovação: ${e.message}`);
    }
  },

  // ── EPIC-CRM-002: Handlers da Jornada Comercial ─────────────────────────────

  // WF-019: CONVERSAO_LEAD_EC
  async validarLeadParaConversao(ctx) {
    try {
      const { validarConversaoParaEstudo } = await import('@/lib/leadEngine');
      const lead = ctx.lead;
      if (!lead) return resultadoErro(WF_ERROR_CODES.WFE030, 'Lead ausente no contexto');
      const res = validarConversaoParaEstudo(lead);
      if (!res.ok) return resultadoErro(WF_ERROR_CODES.WFE030, res.erro?.mensagem || 'Lead não pode ser convertido');
      return resultadoSucesso({ _leadValidado: true });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE030, `Validação do Lead falhou: ${e.message}`);
    }
  },

  async criarEstudoComercialDeLeadWF(ctx) {
    try {
      const { montarEstudoDeLeadData } = await import('@/lib/estudoComercialEngine');
      const { estudoComercialService } = await import('@/services/estudoComercialService');
      const lead = ctx.lead;
      const operadorId = ctx.operadorId || 'sistema';
      const entrada = montarEstudoDeLeadData(lead, operadorId);
      entrada.lead_id = lead.id;
      console.log('[WF-CONVERSAO_LEAD_EC] Entrada para criarEstudo:', JSON.stringify(entrada, null, 2));
      const resultado = await estudoComercialService.criarEstudo(entrada);
      console.log('[WF-CONVERSAO_LEAD_EC] Resultado criarEstudo:', JSON.stringify(resultado, null, 2));
      if (!resultado.ok) return resultadoErro(WF_ERROR_CODES.WFE030, resultado.erro?.mensagem || 'Falha ao criar EC');
      return resultadoSucesso({ estudoComercial: resultado.dados, estudoComercialId: resultado.dados.id });
    } catch (e) {
      console.error('[WF-CONVERSAO_LEAD_EC] Exceção:', e);
      return resultadoErro(WF_ERROR_CODES.WFE030, `Criar EC falhou: ${e.message}`);
    }
  },

  async rollbackCriarEstudoComercial(ctx) {
    try {
      const id = ctx._rollbackDados?.estudoComercial?.id || ctx.estudoComercialId;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('estudos_comerciais').delete(id, { $autoCancel: false });
      return resultadoSucesso({ rollback: 'estudo_comercial_excluido', id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback EC falhou: ${e.message}`);
    }
  },

  async marcarLeadConvertidoWF(ctx) {
    try {
      const { leadService } = await import('@/services/leadService');
      // Passa numero_estudo (código legível, ex.: "EC-11072026-001") para a
      // Timeline gravar isso em vez do ID interno cru do PocketBase.
      const resultado = await leadService.marcarComoConvertido(
        ctx.leadId || ctx.lead?.id, ctx.estudoComercialId, ctx.operadorId || 'sistema',
        ctx.estudoComercial?.numero_estudo,
      );
      if (!resultado.ok) return resultadoErro(WF_ERROR_CODES.WFE030, resultado.erro?.mensagem || 'Falha ao marcar Lead');
      return resultadoSucesso({ leadAtualizado: resultado.dados });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE030, `Marcar Lead convertido falhou: ${e.message}`);
    }
  },

  async registrarTimelineConversaoLeadEC(ctx) {
    try {
      const { registrarEvento } = await import('@/services/timelineService');
      await registrarEvento({
        entity_type: 'lead',
        entity_id: ctx.leadId || ctx.lead?.id,
        event_type: 'lead_convertido',
        actor: ctx.operadorId || 'sistema',
        payload: { estudoComercialId: ctx.estudoComercialId },
      });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Timeline: ${e.message}`);
    }
  },

  // Funil progressivo (2026-07-16) — Gate 1 (Lead → Proposta). Ver comentário
  // na definição do workflow (workflowDefinitions.js, GERAR_PROPOSTA_RASCUNHO)
  // para o racional completo. Regra idêntica ao CL002 do clienteEngine
  // (ao menos telefone, whatsapp ou email) — só que checada aqui, na origem,
  // em vez de só na Ativação do Contrato (onde continua existindo como
  // proteção de integridade, não como o ponto principal de descoberta).
  async validarContatoLeadWF(ctx) {
    const lead = ctx.lead || {};
    const temTelefone = lead.telefone && String(lead.telefone).trim();
    const temWhatsapp = lead.whatsapp && String(lead.whatsapp).trim();
    const temEmail = lead.email && String(lead.email).trim();
    if (!temTelefone && !temWhatsapp && !temEmail) {
      return resultadoErro(
        WF_ERROR_CODES.WFE046,
        'Informe telefone, WhatsApp ou e-mail do contato antes de gerar a Proposta. Volte à etapa "Pessoas" do Lead e preencha ao menos um.',
      );
    }
    return resultadoSucesso({});
  },

  // TASK-HML-005: Steps automáticos — Simulação Inicial + Pricing + Proposta Rascunho

  async criarSimulacaoInicialWF(ctx) {
    try {
      const lead = ctx.lead || {};
      const ecId = ctx.estudoComercialId;
      if (!ecId) return resultadoErro(WF_ERROR_CODES.WFE030, 'EC não encontrado no contexto para criar simulação.');

      // CORREÇÃO 26 (2026-08-20) — IDEMPOTÊNCIA na PRIMEIRA etapa que grava.
      // Sem este guarda, clicar "Gerar Proposta Rascunho" duas vezes criava um
      // Cenário novo AQUI antes mesmo de a etapa de Proposta ser alcançada —
      // por isso o guarda não pode viver só em `criarPropostaRascunhoWF`
      // (violaria AC05: "não criar Cenários duplicados"). Quando o slot do
      // Estudo Comercial já está ocupado, nada é criado e as etapas seguintes
      // (`calcular_pricing`, `criar_proposta_rascunho`) se auto-neutralizam
      // via `ctx._simulacaoReutilizada` — nenhuma alteração foi necessária em
      // `workflowDefinitions.js` (as etapas continuam `opcional: false`,
      // `condicao: null`, apenas viram no-op idempotente).
      const propostaAtivaExistente = await _buscarPropostaAtivaDoEstudo(await _pbClient(ctx), ecId);
      if (propostaAtivaExistente) {
        ctx._propostaAtivaExistente = propostaAtivaExistente;
        ctx._propostaReutilizadaId = propostaAtivaExistente.id;
        ctx._simulacaoReutilizada = true;
        ctx._simulacaoId = propostaAtivaExistente.simulacao_id || null;
        console.log('[WF-GERAR_PROPOSTA_RASCUNHO] EC', ecId, 'já possui Proposta ativa', propostaAtivaExistente.id,
          `(status "${propostaAtivaExistente.status}") — nenhum Cenário e nenhuma Proposta nova foram criados (1 EC = 1 Proposta ativa = N Cenários).`);
        return resultadoSucesso({
          reutilizada: true,
          simulacaoId: ctx._simulacaoId,
          propostaId: propostaAtivaExistente.id,
          proposta: propostaAtivaExistente,
        });
      }

      // BUG-COM-009 (Fase Final de Homologação, 2026-07-21): `tipo_atendimento`
      // era gravado como '' sempre que `lead.tipo_atendimento` não estivesse
      // preenchido (comum — esse campo do Lead é independente do que o
      // operador registra na Avaliação Técnica, `avaliacao_tecnica_tipo_
      // atendimento`, nunca copiado de volta pro Lead). Como este create()
      // é uma gravação direta (bypassa `validarCriacaoSimulacao`), o Cenário
      // Base nascia "válido" com tipo_atendimento vazio — e só travava depois,
      // de forma silenciosa, na primeira tentativa de Duplicar/Nova Versão
      // (que passam pela validação real do domínio e exigem o campo — SM003).
      // BUG-COM-012 (mesma janela de trabalho, achado durante a revalidação
      // ao vivo do aceite): a primeira versão deste fix usava
      // TIPO_PRECIFICACAO_PROPOSTA[tipoPrecificacao] como fallback — um
      // rótulo do vocabulário de PRECIFICAÇÃO (ex.: "12 horas diário"). Esse
      // valor é espelhado 1:1 em `propostas.tipo_atendimento` no aceite
      // (buildScenarioProjection), campo de select fechado com o vocabulário
      // de ATENDIMENTO (ADR-D018) — PocketBase rejeitava com 400 assim que
      // este cenário virava vencedor. Corrigido usando um código REAL do
      // vocabulário de atendimento ('personalizado' — genérico, já que não
      // há mapeamento 1:1 de tipo_precificacao para um tipo_atendimento
      // específico).
      const tipoAtendimento = lead.tipo_atendimento || 'personalizado';
      // CORREÇÃO 26 (2026-08-20), Fase 7 — NOMENCLATURA NA PERSISTÊNCIA.
      // Este era o ÚNICO ponto do sistema que ainda GRAVAVA nomenclatura
      // legada: `"Cenário Inicial — <nome do paciente>"`. Pior: esse formato
      // ESCAPAVA do neutralizador de exibição `nomeExibidoCenario`
      // (`cenarioService`), cujos dois regex só reconhecem `"Cenário Base"` e
      // `"Alternativa-N"` — logo o texto legado aparecia LITERALMENTE na tela
      // em toda Proposta nascida de Lead, que é o caminho mais usado do
      // sistema (achado §10.1 do relatório de governança de 20/08/2026).
      //
      // Corrigido NA ORIGEM, não por filtro de exibição: o primeiro cenário
      // nasce com o mesmo rótulo que a UI mostra — "Cenário 1". O nome do
      // paciente não se perde: já está no Lead, no Estudo Comercial e no
      // `snapshot_comercial` da Proposta; repeti-lo no título do cenário só
      // poluía o card (o operador vê "Cenário 1", "Cenário 2"... — R7.1
      // "Alternativa-N" foi formalmente SUPERADA pela decisão do PO de
      // 2026-08-20, ver DECISOES_ARQUITETURAIS_CENARIOS.md).
      //
      // Não-destrutivo: registros ANTIGOS não são migrados nem renomeados —
      // mesma disciplina de `nomeExibidoCenario`/`proximoCodigoCenario`.
      const titulo = 'Cenário 1';

      // TASK-HML-006: valor_plantao e tipo_precificacao agora vêm do operador
      // (informados no diálogo "Gerar Proposta Rascunho", LeadViewModal) —
      // antes eram sempre 0/vazio porque este step rodava automático dentro
      // da conversão do Lead, sem nenhuma tela para o operador informar valor.
      const valorPlantao = Number(ctx.valorPlantao) || 0;
      const tipoPrecificacao = ctx.tipoPrecificacao || null;
      // BUG (TASK-CRM-005): estes 4 campos eram sempre gravados como `null`
      // aqui, mesmo quando o diálogo "Gerar Proposta Rascunho" do Lead já os
      // coletava — pricingEngine/validator.js exige período para
      // finais_de_semana/dias_personalizados (e dias_selecionados/
      // quantidade_personalizada pros outros dois), então Calcular Pricing
      // sempre falhava pra esses 3 tipos quando a Proposta nascia a partir
      // de um Lead (nunca acontecia pelo formulário completo de Proposta,
      // que já grava esses campos corretamente — só faltava aqui).
      const dataInicioPeriodo = ctx.dataInicio || null;
      const dataFimPeriodo = ctx.dataFim || null;
      const diasSelecionados = Array.isArray(ctx.diasSelecionados) && ctx.diasSelecionados.length ? ctx.diasSelecionados : null;
      const quantidadePersonalizada = ctx.quantidadePersonalizada != null ? Number(ctx.quantidadePersonalizada) : null;

      const pb = await _pbClient(ctx);
      const { statusInicial } = await import('@/lib/simulacaoEngine');
      // TASK-HML-005/006: `tipo_atendimento` (texto livre, vocabulário
      // OPERACIONAL do Lead/Escala — TASK-OPS-001A) e `tipo_precificacao`
      // (select fechado com os 7 códigos do pricingEngine — ADR-D002) são
      // vocabulários deliberadamente independentes (ADR-D018) — nunca copiar
      // um valor do primeiro para o segundo. `tipo_precificacao` vem
      // exclusivamente da escolha explícita do operador no diálogo de
      // geração de Proposta.
      const registro = await pb.collection('estudos_comerciais_simulacoes').create({
        estudo_comercial_id: ecId,
        indice: 0,
        titulo,
        tipo_atendimento: tipoAtendimento || '',
        tipo_precificacao: tipoPrecificacao,
        valor_plantao: valorPlantao,
        periodicidade: 'mensal',
        dias_selecionados: diasSelecionados,
        quantidade_personalizada: quantidadePersonalizada,
        data_inicio_periodo: dataInicioPeriodo,
        data_fim_periodo: dataFimPeriodo,
        resultado_pricing: null,
        memoria_calculo: null,
        status: statusInicial(),
        observacoes: `Criado a partir do Lead ${lead.codigo || lead.id || ''}`,
        criado_por: ctx.operadorId || 'sistema',
      }, { $autoCancel: false });

      // Sinalizar no contexto para o step de pricing
      ctx._simulacaoId = registro.id;
      ctx._temDadosSuficientesParaPricing = valorPlantao > 0;
      console.log('[WF-GERAR_PROPOSTA_RASCUNHO] Simulação criada:', registro.id, { valorPlantao, tipoPrecificacao });
      return resultadoSucesso({ simulacaoId: registro.id, simulacao: registro });
    } catch (e) {
      console.error('[WF-GERAR_PROPOSTA_RASCUNHO] Criar Simulação falhou:', e);
      return resultadoErro(WF_ERROR_CODES.WFE030, `Criar Simulação falhou: ${e.message}`);
    }
  },

  async rollbackCriarSimulacaoInicial(ctx) {
    try {
      const id = ctx._simulacaoId;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('estudos_comerciais_simulacoes').delete(id, { $autoCancel: false });
      return resultadoSucesso({ rollback: 'simulacao_excluida', id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback Simulação falhou: ${e.message}`);
    }
  },

  async calcularPricingSimulacaoWF(ctx) {
    // TASK-HML-006: step obrigatório dentro de GERAR_PROPOSTA_RASCUNHO (ação
    // manual — operador já informou valor_plantao/tipo_precificacao no step
    // anterior). Antes era condicional/opcional e engolia erros com
    // resultadoSucesso({pricingCalculado:false}); agora falha real interrompe
    // o workflow e aciona rollback (não esconder exceções).
    // CORREÇÃO 26 (2026-08-20) — no-op idempotente quando o Estudo Comercial
    // já tinha uma Proposta ativa (guarda em `criarSimulacaoInicialWF`).
    // Recalcular o pricing de um Cenário JÁ EXISTENTE seria uma escrita
    // indevida sobre dados que o operador pode ter editado — o segundo clique
    // em "Gerar Proposta" não pode alterar nada do que já existe.
    if (ctx._simulacaoReutilizada) {
      console.log('[WF-GERAR_PROPOSTA_RASCUNHO] Pricing não recalculado — Proposta ativa preexistente (nada foi alterado).');
      return resultadoSucesso({ pricingCalculado: false, reutilizada: true });
    }
    try {
      const { calcularPricing } = await import('@/services/simulacaoService');
      const resultado = await calcularPricing(ctx._simulacaoId);
      if (!resultado.ok) {
        console.error('[WF-GERAR_PROPOSTA_RASCUNHO] Pricing falhou:', resultado.erro);
        return resultadoErro(WF_ERROR_CODES.WFE030, resultado.erro?.mensagem || 'Falha ao calcular pricing da simulação.');
      }
      ctx._pricingCalculado = true;
      return resultadoSucesso({ pricingCalculado: true, simulacao: resultado.dados });
    } catch (e) {
      console.error('[WF-GERAR_PROPOSTA_RASCUNHO] Exceção ao calcular pricing:', e);
      return resultadoErro(WF_ERROR_CODES.WFE030, `Calcular pricing falhou: ${e.message}`);
    }
  },

  async criarPropostaRascunhoWF(ctx) {
    // Só executado se ctx._pricingCalculado === true (condição na definição)
    try {
      const pb = await _pbClient(ctx);
      const lead = ctx.lead || {};
      const ecId = ctx.estudoComercialId;
      const simulacaoId = ctx._simulacaoId;

      // CORREÇÃO 26 (2026-08-20) — guarda de cardinalidade, 2ª camada.
      // Redundante com o guarda de `criarSimulacaoInicialWF` no fluxo normal
      // (que já teria neutralizado esta etapa), e DE PROPÓSITO: este handler
      // também é alcançável por recuperação/reexecução de workflow e por
      // chamada direta em teste, e nunca pode ser o ponto que reintroduz a
      // arquitetura legada "1 alternativa = 1 Proposta". Releitura fresca do
      // banco — nunca confia em flag de contexto.
      const propostaAtivaExistente = await _buscarPropostaAtivaDoEstudo(pb, ecId);
      if (propostaAtivaExistente) {
        ctx._propostaReutilizadaId = propostaAtivaExistente.id;
        console.log('[WF-GERAR_PROPOSTA_RASCUNHO] Proposta ativa já existe para o EC', ecId, '—',
          propostaAtivaExistente.id, `(status "${propostaAtivaExistente.status}"). Nenhuma Proposta nova criada.`);
        return resultadoSucesso({
          reutilizada: true,
          propostaId: propostaAtivaExistente.id,
          proposta: propostaAtivaExistente,
        });
      }

      // Buscar simulação com pricing calculado
      const simulacao = await pb.collection('estudos_comerciais_simulacoes').getOne(simulacaoId, { $autoCancel: false });

      // BUG-012 (TASK-HML-006): `gerarNumeroProposta` importado de
      // estudoComercialService nunca existiu como export — esta etapa nunca
      // tinha rodado com sucesso antes (a cadeia parava antes de chegar
      // aqui). Gerador inline `PR-DDMMAAAA-NNN`, sequencial por dia — desde
      // a ADR-009 (2026-07-13, remoção do WF-020) esta é a ÚNICA origem de
      // Proposta a partir do funil comercial.
      const numeroProposta = await (async () => {
        const d = new Date();
        const prefixo = `PR-${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}-`;
        try {
          const { listaLimitada: ll } = await import('@/lib/pbClient');
          const existentes = await ll('propostas', 1, { filter: `numero_proposta ~ "${prefixo}"`, sort: '-numero_proposta', $autoCancel: false });
          if (existentes.length > 0) {
            const seq = parseInt(existentes[0].numero_proposta.split('-').pop(), 10) || 0;
            return `${prefixo}${String(seq + 1).padStart(3, '0')}`;
          }
        } catch { /* fallback abaixo */ }
        return `${prefixo}001`;
      })();

      // TASK-HML-006 (Etapa 5 — correção do Snapshot Comercial): a Proposta
      // nascia sem nenhum dado do Cliente/Responsável/Paciente/Endereço.
      // `propostas` nunca teve colunas para isso — decisão aprovada pelo
      // usuário (opção híbrida): campos operacionais continuam soltos em
      // `propostas` (status, valores, datas, IDs); um único JSON
      // `snapshot_comercial` guarda a fotografia completa, congelada no
      // momento da criação (a Proposta não deve mais depender de mudanças
      // futuras no Lead/EC — ver migration 051). Fonte dos dados: `ctx.lead`
      // (já carrega endereço/paciente/responsável separados, mais completo
      // que o resumo string guardado no EC) + a Simulação/Pricing calculado.
      const { calcularIdade } = await import('@/lib/dateUtils');
      const idadePaciente = calcularIdade(lead.paciente_data_nascimento);
      const pricing = simulacao.resultado_pricing || {};

      // Bloco E0 (C7 FECHADO) + F1 (Auditoria da Cadeia pré-Financeiro): a
      // PROJEÇÃO oficial é construída ANTES do snapshot — o payload da
      // proposta E a seção `comercial` do snapshot saem da MESMA fonte
      // (commercialProjectionEngine, compartilhada com o PropostaFormModal).
      // Nota: o legado `valor_mensal_estimado` (campo removido pela mig 031)
      // deixou de ser enviado.
      const { buildScenarioProjection } = await import('@/lib/commercialProjectionEngine');
      const projecao = buildScenarioProjection({
        ...simulacao,
        resultado_pricing: simulacao.resultado_pricing || pricing,
      });

      const snapshotComercial = {
        cliente: {
          nome: lead.responsavel_nome || lead.nome || '',
          cpf_cnpj: lead.responsavel_cpf || '',
          telefone: lead.responsavel_telefone || lead.telefone || '',
          whatsapp: lead.responsavel_whatsapp || lead.whatsapp || '',
          email: lead.responsavel_email || lead.email || '',
        },
        responsavel_financeiro: {
          nome: lead.responsavel_nome || '',
          cpf: lead.responsavel_cpf || '',
          telefone: lead.responsavel_telefone || '',
          email: lead.responsavel_email || '',
        },
        paciente: {
          nome: lead.paciente_nome || lead.nome || '',
          sexo: lead.paciente_sexo || '',
          data_nascimento: lead.paciente_data_nascimento || null,
          idade: idadePaciente,
          diagnostico: lead.diagnostico_principal || '',
          observacoes: lead.observacoes_clinicas || '',
        },
        endereco: {
          cep: lead.endereco_cep || '',
          logradouro: lead.endereco_logradouro || '',
          numero: lead.endereco_numero || '',
          complemento: lead.endereco_complemento || '',
          bairro: lead.bairro || '',
          cidade: lead.cidade || '',
          uf: lead.estado || '',
        },
        // F1 (Auditoria pré-Financeiro): esta seção era a ÚLTIMA cópia manual
        // de campos comerciais na cadeia ativa — agora deriva da mesma
        // projeção do payload (defaults de EXIBIÇÃO aplicados aqui; valores
        // sempre da projeção, nunca da simulacao direto).
        comercial: {
          tipo_atendimento: projecao.campos.tipo_atendimento || '',
          tipo_precificacao: projecao.campos.tipo_precificacao,
          forma_cobranca: projecao.campos.periodicidade || 'mensal',
          valor_plantao: projecao.campos.valor_plantao || 0,
          periodicidade: projecao.campos.periodicidade || 'mensal',
          data_inicio_periodo: projecao.campos.data_inicio_periodo || null,
          data_fim_periodo: projecao.campos.data_fim_periodo || null,
        },
        pricing: pricing,
        // TASK-HML-007: placeholders explícitos — nenhuma tela do fluxo
        // Lead/EC/Simulação captura estes valores ainda; ficam em 0/vazio até
        // existir tela de revisão da Proposta que permita editá-los (fora do
        // escopo desta correção). Mantidos aqui para a estrutura já nascer
        // completa, sem precisar de nova migration quando isso for implementado.
        equipamentos: { valor: 0, itens: [] },
        insumos: { valor: 0, itens: [] },
        implantacao: { valor: 0, observacoes: '' },
        observacoes: '',
        gerado_em: new Date().toISOString(),
      };

      const payload = {
        numero_proposta: numeroProposta,
        status: 'rascunho',
        cliente: snapshotComercial.cliente.nome,
        paciente: snapshotComercial.paciente.nome,
        responsavel_financeiro: snapshotComercial.responsavel_financeiro.nome,
        telefone_financeiro: snapshotComercial.responsavel_financeiro.telefone,
        email_financeiro: snapshotComercial.responsavel_financeiro.email,
        ...projecao.campos,
        valor_equipamentos: 0,
        valor_insumos: 0,
        valor_implantacao: 0,
        // TASK-HML-007: "Validade" retirado da nomenclatura da Proposta —
        // substituído por "Data Prevista de Início", preenchido automaticamente
        // a partir da previsão de início do Lead (aba "Necessidade").
        inicio_previsto_atendimento: lead.previsao_inicio || null,
        snapshot_comercial: snapshotComercial,
        estudo_comercial_id: ecId,
        lead_id: lead.id || '',
        // F2 (Auditoria pré-Financeiro): `simulacao_id` já vem em
        // `...projecao.campos` (mesmo valor) — reatribuição redundante removida.
        data_emissao: new Date().toISOString().slice(0, 10),
        // BUG-HML-Proposta-Vazia: `validade` nunca era preenchido por
        // nenhum dos 2 caminhos de criação de Proposta — placeholder
        // PROPOSTA.VALIDADE do template sempre saía vazio. Padrão: 15 dias
        // corridos a partir da emissão (mesmo prazo comercial já usado
        // informalmente pela equipe; ajustável depois numa tela de edição).
        validade: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        observacoes: `Proposta gerada a partir da Simulação ${simulacao.titulo || ''}`,
        criado_por: ctx.operadorId || 'sistema',
      };

      const registro = await pb.collection('propostas').create(payload, { $autoCancel: false });
      ctx._propostaId = registro.id;
      console.log('[WF-GERAR_PROPOSTA_RASCUNHO] Proposta Rascunho criada:', registro.id);

      // TASK-HML-006 (Etapa 5): primeiro item da proposta gerado automaticamente
      // a partir do Pricing calculado — reaproveita a collection `proposta_itens`
      // já existente (nunca usada neste fluxo até agora), sem criar nada novo.
      // Bug de Homologação (consistência itens x Pricing): a quantidade do(s)
      // item(ns) da proposta precisa representar EXATAMENTE a mesma quantidade
      // calculada pelo Pricing Engine (`pricing.quantidadePlantoes`) — nunca uma
      // conta separada. Para "24 horas" (vinte_quatro_horas), o Pricing computa
      // o total como 2 turnos de 12h (Diurno + Noturno, 31 plantões cada = 62),
      // então o item único também precisa ser 2 itens para não divergir da
      // operação real (2 cuidadoras/turno, não 1). Para os demais tipos,
      // 1 item cobre exatamente `pricing.quantidadePlantoes`.
      try {
        // Bloco E0: os itens do espelho também saem da PROJEÇÃO oficial
        // (que já usa `gerarItensPricing` internamente — mesma fonte única
        // do PropostaFormModal, agora por construção).
        const itensGerados = projecao.itens;
        // PERF-N+1: criação em paralelo (mesmo padrão de usePlanoAssistencial.js).
        await Promise.all(itensGerados.map(it => pb.collection('proposta_itens').create({
          proposta_id: registro.id,
          tipo_item: it.tipo_item,
          descricao: it.descricao,
          quantidade: it.quantidade,
          valor_unitario: it.valor_unitario,
          valor_total: it.quantidade * it.valor_unitario,
          observacoes: it.observacoes,
        }, { $autoCancel: false })));
        console.log('[WF-GERAR_PROPOSTA_RASCUNHO] Item(ns) da proposta criado(s) a partir do Pricing:', itensGerados.length);
      } catch (eItem) {
        // Não-fatal: a Proposta já foi criada; item pode ser adicionado manualmente.
        console.warn('[WF-GERAR_PROPOSTA_RASCUNHO] Falha ao criar item automático da proposta (não-fatal):', eItem.message);
      }

      return resultadoSucesso({ propostaId: registro.id, proposta: registro });
    } catch (e) {
      console.error('[WF-GERAR_PROPOSTA_RASCUNHO] Criar Proposta Rascunho falhou:', e);
      return resultadoErro(WF_ERROR_CODES.WFE030, `Criar Proposta Rascunho falhou: ${e.message}`);
    }
  },

  async rollbackCriarPropostaRascunho(ctx) {
    try {
      const id = ctx._propostaId;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('propostas').delete(id, { $autoCancel: false });
      return resultadoSucesso({ rollback: 'proposta_excluida', id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback Proposta falhou: ${e.message}`);
    }
  },

  // PROGRAMA DE IMPLEMENTAÇÃO ADR-CRM-004 (Fase 3, 2026-08-16):
  // `avancarLeadPropostaRascunhoWF` foi removido — gravava
  // `leads.status = 'proposta_rascunho'`, estado que pertence à Proposta,
  // não ao Lead (ver step 'avancar_lead_proposta', removido de
  // GERAR_PROPOSTA_RASCUNHO em workflowDefinitions.js, mesmo comentário).

  // ⚠️ WF-020 (APROVACAO_SIMULACAO) — DEPRECATED em 2026-07-13 (ADR-009,
  // Consolidação do Módulo Comercial). Workflow completo porém sem nenhum
  // gatilho (zero chamadores/eventos/testes — mapeamento na ADR); mantê-lo
  // ativo exigia manutenção dupla do payload de Proposta e já causou
  // divergência (BUG-HML-Proposta-Vazia). FORA DO FLUXO ATIVO: a entrada em
  // WORKFLOW_DEFINITIONS foi retirada — executar() devolve WFE001; estes
  // handlers permanecem apenas preservados até o pós-Go-Live. NÃO construir
  // nada novo sobre eles: caminho oficial único = GERAR_PROPOSTA_RASCUNHO.
  async aprovarSimulacaoWF(ctx) {
    try {
      const { aprovarCenario } = await import('@/services/simulacaoService');
      const resultado = await aprovarCenario(ctx.simulacaoId, ctx.operadorId || 'sistema');
      if (!resultado.ok) return resultadoErro(WF_ERROR_CODES.WFE030, resultado.erro?.mensagem || 'Falha ao aprovar simulação');
      return resultadoSucesso({ simulacaoAprovada: resultado.dados });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE030, `Aprovar simulação falhou: ${e.message}`);
    }
  },

  async criarPropostaDeSimulacaoWF(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const { estudoComercialService } = await import('@/services/estudoComercialService');
      const simulacao = ctx.simulacaoAprovada;
      const estudo = await estudoComercialService.buscarPorId(ctx.estudoId || simulacao?.estudo_comercial_id);

      // CORREÇÃO 26 (2026-08-20) — MESMA regra de cardinalidade do Caminho A.
      // Este é o SEGUNDO (e último) ponto do app que executa
      // `pb.collection('propostas').create()` — auditado e confirmado por
      // `grep` em todo o `apps/web/src`. Deixá-lo sem guarda manteria uma rota
      // legada capaz de recriar "1 alternativa = 1 Proposta" (AC14).
      // Observação: a criação da V2 pelo versionamento NÃO passa por aqui —
      // ela usa `propostaVersioningService`, que já é idempotente e travado
      // (DEC-005/ADR-D033) e é explicitamente reconhecida pelo guarda
      // server-side via `workflow_origem_id`.
      const propostaAtivaExistente = await _buscarPropostaAtivaDoEstudo(pb, estudo?.id);
      if (propostaAtivaExistente) {
        console.log('[WF] criarPropostaDeSimulacaoWF — EC', estudo?.id, 'já possui Proposta ativa',
          propostaAtivaExistente.id, `(status "${propostaAtivaExistente.status}"). Nenhuma Proposta nova criada.`);
        return resultadoSucesso({
          reutilizada: true,
          propostaId: propostaAtivaExistente.id,
          proposta: propostaAtivaExistente,
        });
      }

      const propostaPayload = {
        estudo_comercial_id: estudo.id,
        estudo_versao: estudo.versao,
        lead_id: estudo.lead_id || '',
        cliente_id: estudo.cliente_id || '',
        simulacao_id: ctx.simulacaoId,
        numero_proposta: await (async () => {
          const d = new Date();
          const prefixo = `PR-${String(d.getDate()).padStart(2,'0')}${String(d.getMonth()+1).padStart(2,'0')}${d.getFullYear()}-`;
          try {
            const { listaLimitada: ll } = await import('@/lib/pbClient');
            const existentes = await ll('propostas', 1, { filter: `numero_proposta ~ "${prefixo}"`, sort: '-numero_proposta', $autoCancel: false });
            if (existentes.length > 0) { const seq = parseInt(existentes[0].numero_proposta.split('-').pop(), 10) || 0; return `${prefixo}${String(seq+1).padStart(3,'0')}`; }
          } catch {}
          return `${prefixo}001`;
        })(),
        cliente: estudo.paciente_nome_referencia || estudo.paciente_nome || '',
        paciente: estudo.paciente_nome_referencia || estudo.paciente_nome || '',
        status: 'rascunho',
        data_emissao: new Date().toISOString().slice(0, 10),
        validade: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        origem: estudo.origem || 'manual',
        criado_por: ctx.operadorId || '',
        // TASK-HML-005 (correção): mesmo cuidado de criarSimulacaoInicialWF —
        // nunca usar `tipo_atendimento` (texto livre/operacional) como
        // fallback de `tipo_precificacao` (select fechado, ADR-D002/D018).
        tipo_precificacao: simulacao.tipo_precificacao || null,
        valor_plantao: simulacao.valor_plantao,
        periodicidade: simulacao.periodicidade,
        // BUG-HML-Proposta-Vazia (2026-07-11): `resultado_pricing` é o
        // retorno CRU do pricingEngine (camelCase — `valorMensal`,
        // `quantidadePlantoes`, `detalhamento.valorPorPeriodo/valorPorCiclo/
        // valorProposta`, `memoriaCalculo` — ver pricingEngine/index.js e
        // simulacaoService.js:179 `resultado_pricing: resultado.dados`), não
        // um objeto snake_case. Lendo `resultado_pricing?.valor_mensal` etc.
        // (chaves que não existem no objeto) sempre resolvia `undefined` →
        // `null`, e `valor_total` nem era enviado — Proposta nascida por
        // este caminho (Aprovação de Simulação) saía com Valor sempre vazio
        // no documento gerado. Corrigido para as chaves reais do pricingEngine.
        valor_mensal: simulacao.resultado_pricing?.valorMensal || null,
        quantidade_plantoes: simulacao.resultado_pricing?.quantidadePlantoes || null,
        valor_por_periodo: simulacao.resultado_pricing?.detalhamento?.valorPorPeriodo || null,
        valor_por_ciclo: simulacao.resultado_pricing?.detalhamento?.valorPorCiclo || null,
        valor_total: simulacao.resultado_pricing?.detalhamento?.valorProposta || simulacao.resultado_pricing?.valorMensal || null,
        memoria_calculo: simulacao.memoria_calculo || simulacao.resultado_pricing?.memoriaCalculo || null,
        observacoes_precificacao: Array.isArray(simulacao.resultado_pricing?.observacoes) ? simulacao.resultado_pricing.observacoes.join(' ') : (simulacao.resultado_pricing?.observacoes || null),
        // BUG-HML-Proposta-Vazia: este payload nunca preenchia os campos
        // abaixo (só `criarPropostaRascunhoWF`/Caminho A preenchia) — mesma
        // fonte de dados (`estudo`, já carregado acima) já tem tudo,
        // reaproveitada aqui em vez de deixar o template sem esses dados.
        responsavel_financeiro: estudo.responsavel_referencia?.nome || '',
        telefone_financeiro: estudo.responsavel_referencia?.telefone || estudo.responsavel_referencia?.whatsapp || '',
        email_financeiro: estudo.responsavel_referencia?.email || '',
        tipo_atendimento: estudo.tipo_atendimento || simulacao.tipo_atendimento || '',
        inicio_previsto_atendimento: estudo.data_prevista_inicio || null,
        observacoes: `Proposta gerada a partir da Simulação ${simulacao.titulo || ''}`,
      };

      const proposta = await pb.collection('propostas').create(propostaPayload, { $autoCancel: false });
      return resultadoSucesso({ proposta, propostaId: proposta.id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE030, `Criar Proposta falhou: ${e.message}`);
    }
  },

  async rollbackCriarProposta(ctx) {
    try {
      const id = ctx._rollbackDados?.proposta?.id || ctx.propostaId;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('propostas').delete(id, { $autoCancel: false });
      return resultadoSucesso({ rollback: 'proposta_excluida', id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback Proposta falhou: ${e.message}`);
    }
  },

  async atualizarECPublicadoWF(ctx) {
    try {
      const { estudoComercialService } = await import('@/services/estudoComercialService');
      const simulacao = ctx.simulacaoAprovada;
      await estudoComercialService.atualizarEstudo(ctx.estudoId || simulacao?.estudo_comercial_id, {
        status: 'publicado',
        cenario_escolhido_index: simulacao?.indice ?? 0,
        pricing_atual: simulacao?.resultado_pricing || {},
        memoria_calculo: simulacao?.memoria_calculo || {},
      }, ctx.operadorId || 'sistema');
      return resultadoSucesso({ ecPublicado: true });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Atualizar EC publicado: ${e.message}`);
    }
  },

  async avancarLeadPropostaEnviadaWF(ctx) {
    try {
      const { leadService } = await import('@/services/leadService');
      const leadId = ctx.leadId;
      if (!leadId) return resultadoSucesso({});
      await leadService.mudarStatus(leadId, 'proposta_enviada', ctx.operadorId || 'sistema');
      return resultadoSucesso({ leadAvancado: 'proposta_enviada' });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Avançar Lead: ${e.message}`);
    }
  },

  async registrarTimelineAprovacaoSimulacao(ctx) {
    try {
      const { registrarEvento } = await import('@/services/timelineService');
      await registrarEvento({
        entity_type: 'estudo_comercial',
        entity_id: ctx.estudoId || ctx.simulacaoAprovada?.estudo_comercial_id,
        event_type: 'proposta_gerada',
        actor: ctx.operadorId || 'sistema',
        payload: { propostaId: ctx.propostaId, simulacaoId: ctx.simulacaoId },
      });
      return resultadoSucesso({});
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Timeline: ${e.message}`);
    }
  },

  // WF-002 v3.0.0: CONVERSAO_PROPOSTA — Aceite → Contrato(Rascunho) (ADR-D032)
  async criarContratoRascunhoWF(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const proposta = ctx.proposta || {};
      const d = new Date();
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const aaaa = String(d.getFullYear());
      const prefixo = `CT-${dd}${mm}${aaaa}-`;

      // Gerar código sequencial (BUG-019: 4→3 dígitos)
      // BUG-022 (Automação de Contrato): este gerador gravava/lia o campo
      // `numero_contrato`, que nunca existiu na collection `contratos` (o
      // campo real, presentable na tela, é `numero`) — a criação do Contrato
      // Rascunho vinha falhando/perdendo dados silenciosamente. Corrigido
      // para usar `numero` em todo o handler. Ver migration 056.
      let numeroCT = `${prefixo}001`;
      try {
        const { listaLimitada } = await import('@/lib/pbClient');
        const existentes = await listaLimitada('contratos', 1, { filter: `numero ~ "${prefixo}"`, sort: '-numero', $autoCancel: false });
        if (existentes.length > 0) { const seq = parseInt(existentes[0].numero?.split('-').pop(), 10) || 0; numeroCT = `${prefixo}${String(seq+1).padStart(3,'0')}`; }
      } catch {}

      // Buscar EC para dados completos
      let estudo = null;
      if (proposta.estudo_comercial_id) {
        try { estudo = await pb.collection('estudos_comerciais').getOne(proposta.estudo_comercial_id, { $autoCancel: false }); } catch {}
      }

      // E2.4 (fase Contrato): os campos derivados do espelho comercial vêm
      // da PROJEÇÃO oficial (`espelharPropostaNoContrato` — 2ª função da
      // cadeia do CommercialProjectionEngine, absorvendo a montagem que
      // vivia aqui). O handler continua dono do que é do CONTRATO: número,
      // status, observações e fallback de lead via EC.
      const { espelharPropostaNoContrato } = await import('@/lib/commercialProjectionEngine');
      const espelhoContratual = espelharPropostaNoContrato(proposta);
      const leadIdResolvido = espelhoContratual.lead_id || estudo?.lead_id || '';

      // BUG-COM-018 (Campanha de Robustez v1.1, Fase 3, 2026-07-21): este
      // handler nunca gravava `cliente_pagador`/`vigencia_inicio` no Contrato
      // Rascunho — nem aqui, nem em `espelharPropostaNoContrato` (que é
      // escopo comercial/financeiro, não identificação/vigência), nem em
      // nenhum passo posterior do funil (Enviado→Assinado→Vigente/Ativação).
      // Resultado: 56 de 61 Contratos no banco (92%, todos nascidos por este
      // caminho) ficavam para sempre com esses campos vazios — sintoma
      // visível como "-" no detalhe do Contrato (achado já documentado,
      // antes classificado não-bloqueante) e causa raiz de parte dos erros
      // do BUG-COM-017 (placeholders obrigatórios do documento sem valor).
      //
      // A Proposta já CARREGA esses dois valores prontos desde que nasceu —
      // `proposta.cliente` ("Nome do cliente/pagador", rótulo literal do
      // formulário) e `proposta.inicio_previsto_atendimento` ("Data Prevista
      // de Início") são preenchidos automaticamente a partir do Lead em
      // ambos os pontos de criação de Proposta (`GERAR_PROPOSTA_RASCUNHO` e
      // a variante via Simulação — ver acima nesta mesma engine:
      // `cliente: snapshotComercial.cliente.nome` / `inicio_previsto_atendimento:
      // lead.previsao_inicio`). Usar esses campos aqui é só honrar o dado que
      // a própria Proposta já tinha — nenhuma fonte nova. Como rede de
      // segurança para Propostas antigas/atípicas que não tinham esses
      // campos preenchidos, cai para o Lead (mesma fonte, buscado de novo) e,
      // por fim, para hoje() — nunca grava vazio um campo que o cadastro
      // manual equivalente (ContratoFormModal.jsx) exige.
      // ACHADO (CERT-X02, GO-LIVE-READINESS-001, 08/08/2026 — mesma classe de
      // defeito do BUG-COM-018 acima): `cpf_responsavel_financeiro` é o
      // placeholder OBRIGATÓRIO do documento do Contrato via SDP
      // (`context-builder/index.js`: `cpf: contrato.cpf_responsavel_financeiro`)
      // — mas nenhum ponto do funil (Proposta, que não tem campo de CPF
      // nenhum, nem este handler) jamais o preenchia. Resultado confirmado ao
      // vivo: `gerar_documento_contrato` (etapa opcional/fail-open de
      // ATIVACAO_CONTRATO) falhava SEMPRE em silêncio
      // (`ERR_PLACEHOLDER_NAO_RESOLVIDO`) para todo Contrato nascido deste
      // funil — sem CPF preenchido manualmente depois, na tela do Contrato,
      // o documento nunca seria gerado automaticamente. Única fonte real de
      // CPF nesta cadeia é `leads.responsavel_cpf` (migration 047) — mesmo
      // princípio "sem redigitação" já aplicado a `cliente_pagador`/
      // `vigencia_inicio` alguns comentários acima.
      const precisaDeFallbackDoLead = !(proposta.cliente || proposta.responsavel_financeiro) || !proposta.inicio_previsto_atendimento;
      let lead = null;
      if ((precisaDeFallbackDoLead || !espelhoContratual.cpf_responsavel_financeiro) && leadIdResolvido) {
        try { lead = await pb.collection('leads').getOne(leadIdResolvido, { $autoCancel: false }); } catch {}
      }
      const hojeISO = () => new Date().toISOString().slice(0, 10);

      const contrato = await pb.collection('contratos').create({
        numero: numeroCT,
        paciente_id: null, // Paciente ainda não existe (nasce com o Cliente no Vigente)
        status: 'rascunho',
        cliente_pagador: proposta.cliente || proposta.responsavel_financeiro || lead?.responsavel_nome || lead?.nome || proposta.nome_paciente || '',
        vigencia_inicio: proposta.inicio_previsto_atendimento || lead?.previsao_inicio || hojeISO(),
        ...espelhoContratual,
        // Precisa vir DEPOIS do spread de `espelhoContratual` — senão um
        // `cpf_responsavel_financeiro` vazio ali sobrescreveria o fallback.
        cpf_responsavel_financeiro: espelhoContratual.cpf_responsavel_financeiro || lead?.responsavel_cpf || '',
        lead_id: leadIdResolvido,
        observacoes: estudo?.observacoes || proposta.observacoes || '',
      }, { $autoCancel: false });

      return resultadoSucesso({ contrato, contratoId: contrato.id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE033, `Criar Contrato Rascunho falhou: ${e.message}`);
    }
  },

  async rollbackCriarContratoRascunho(ctx) {
    try {
      const id = ctx._rollbackDados?.contrato?.id || ctx.contratoId;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('contratos').delete(id, { $autoCancel: false });
      return resultadoSucesso({ rollback: 'contrato_rascunho_excluido', id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback Contrato Rascunho falhou: ${e.message}`);
    }
  },

  // WF-002 v3.0.0: CONVERSAO_PROPOSTA — novos steps (EPIC-CRM-002)
  async criarClienteDeConversaoWF(ctx) {
    try {
      const { criarClienteDeConversao } = await import('@/services/clienteService');
      // Dados do Lead (via proposta.lead_id ou ctx.lead)
      const lead = ctx.lead || ctx.proposta || {};
      const resultado = await criarClienteDeConversao(lead, ctx.operadorId || ctx.usuario || 'sistema');
      if (!resultado.ok) return resultadoErro(WF_ERROR_CODES.WFE030, resultado.erro?.mensagem || 'Falha ao criar Cliente');
      return resultadoSucesso({ cliente: resultado.dados, _clienteId: resultado.dados.id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE030, `Criar Cliente falhou: ${e.message}`);
    }
  },

  async rollbackCriarCliente(ctx) {
    try {
      const id = ctx._rollbackDados?.cliente?.id || ctx._clienteId;
      if (!id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('clientes').delete(id, { $autoCancel: false });
      return resultadoSucesso({ rollback: 'cliente_excluido', id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback Cliente falhou: ${e.message}`);
    }
  },

  // DEC-006/ADR-D034: o Lead só congela ("ganho") quando o Contrato chega a
  // Vigente — nunca antes (não mais no aceite da Proposta/Contrato Rascunho).
  // Reutilizado pelo WF-021 (ATIVACAO_CONTRATO), por isso aceita tanto
  // `ctx.leadId` quanto `ctx.lead?.id` (já resolvido por ativarContratoWF).
  // BUG-COM-015 (Campanha de Robustez v1.1, Fase 1, 2026-07-21): reproduzido
  // em 50/50 execuções do stress test — o Lead NUNCA chegava a "ganho" na
  // Ativação, mesmo com Proposta aprovada e Contrato genuinamente Vigente.
  // Causa raiz: nenhum passo do pipeline (avançar Proposta enviada→
  // em_negociacao→aprovada, avançar Contrato enviado→assinado) atualiza
  // `leads.status` — só dois pontos tocam esse campo em todo o sistema:
  // `marcarLeadConvertidoWF` (→ 'estudo_comercial', na criação do EC) e o
  // passo opcional `avancarLeadPropostaRascunhoWF` (→ 'proposta_rascunho').
  // O Lead ficava congelado ali para sempre. `congelarLeadWF` então tentava
  // `mudarStatus(leadId, 'ganho')` a partir de 'proposta_rascunho' — uma
  // transição não permitida pela máquina de estados do leadEngine
  // (`TRANSICOES_PERMITIDAS['proposta_rascunho']` não inclui 'ganho') — a
  // chamada falhava, o catch deste handler converte em aviso não-fatal, e o
  // workflow de Ativação reportava sucesso mesmo assim: silencioso e 100%
  // reproduzível. Corrigido caminhando pela máquina de estados existente
  // (sem alterar nenhuma regra dela) até alcançar 'ganho' — pelo próprio fato
  // de estarmos na Ativação do Contrato, sabemos que o Contrato está
  // Vigente de verdade, então avançar o Lead pelos estados intermediários é
  // fiel à realidade, não um bypass da regra de negócio.
  //
  // PROGRAMA DE IMPLEMENTAÇÃO ADR-CRM-004 (Fase 3/5, 2026-08-16): o parágrafo
  // acima é histórico (BUG-COM-015, 2026-07-21) — na época, `TRANSICOES_
  // PERMITIDAS` ainda incluía `proposta_rascunho`/`contrato_rascunho`/
  // `contrato_vigente` (estados emprestados de Proposta/Contrato), então o
  // caminho calculado por `caminhoParaGanho` podia gravar esses valores em
  // `leads.status` como hops intermediários. Esses 3 estados foram removidos
  // de `leadEngine.STATUS_LEAD`/`TRANSICOES_PERMITIDAS` (ver leadEngine/
  // index.js) — `caminhoParaGanho` continua funcionando exatamente igual
  // (é derivado do mesmo grafo via BFS, nunca uma tabela paralela), mas
  // agora só consegue devolver hops que já são estados legítimos do Lead
  // (ex.: 'negociacao' → ['ganho'] direto). O Contrato chegar a Vigente
  // continua sendo a CONDIÇÃO que autoriza chamar este handler — mas deixa
  // de ser um ESTADO que o Lead assume (ver §15 do Programa de Implementação:
  // "Contrato = vigente" é condição operacional; "Lead = ganho" é o único
  // efeito no Pipeline Comercial).
  async congelarLeadWF(ctx) {
    try {
      const { leadService } = await import('@/services/leadService');
      const { STATUS_LEAD, caminhoParaGanho } = await import('@/lib/leadEngine');
      const leadId = ctx.leadId || ctx.lead?.id || ctx.proposta?.lead_id;
      if (!leadId) return resultadoSucesso({});
      const operadorId = ctx.operadorId || ctx.usuario || 'sistema';

      const leadAtual = await leadService.buscarPorId(leadId);
      const statusAtual = leadAtual?.status;

      // Caminho mínimo válido (calculado pela própria máquina de estados do
      // leadEngine — nunca uma tabela paralela) de statusAtual até 'ganho'.
      const caminho = caminhoParaGanho(statusAtual);
      if (caminho === null) {
        // Estado terminal (perdido/cancelado) ou desconhecido — não força.
        return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Congelar Lead: status "${statusAtual}" não tem caminho seguro até 'ganho' — não alterado.`);
      }
      if (caminho.length === 0) {
        return resultadoSucesso({ leadCongelado: leadId, jaCongelado: true });
      }
      for (const proximoStatus of caminho) {
        const passo = await leadService.mudarStatus(leadId, proximoStatus, operadorId);
        if (!passo.ok) {
          return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Congelar Lead: falhou avançando para "${proximoStatus}": ${passo.erro?.mensagem || 'erro desconhecido'}`);
        }
      }
      // Preencher cliente_id no Lead
      await leadService.atualizarLead(leadId, { cliente_id: ctx._clienteId }, operadorId).catch(() => {});
      return resultadoSucesso({ leadCongelado: leadId });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Congelar Lead: ${e.message}`);
    }
  },

  async atualizarClienteIdRetroativoWF(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const clienteId = ctx._clienteId;
      if (!clienteId) return resultadoSucesso({});
      // EC
      const ecId = ctx.proposta?.estudo_comercial_id;
      if (ecId) await pb.collection('estudos_comerciais').update(ecId, { cliente_id: clienteId }, { $autoCancel: false }).catch(() => {});
      // Proposta
      if (ctx.proposta?.id) await pb.collection('propostas').update(ctx.proposta.id, { cliente_id: clienteId }, { $autoCancel: false }).catch(() => {});
      // Contrato
      if (ctx.contratoId) await pb.collection('contratos').update(ctx.contratoId, { cliente_id: clienteId }, { $autoCancel: false }).catch(() => {});
      // Paciente
      if (ctx.pacienteId) await pb.collection('pacientes').update(ctx.pacienteId, { cliente_id: clienteId }, { $autoCancel: false }).catch(() => {});
      return resultadoSucesso({ clienteIdRetroativo: clienteId });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Atualizar cliente_id retroativo: ${e.message}`);
    }
  },

  async publicarEventosAtivacao_placeholder() { /* placeholder — será removido */ },

  // WF-021: ATIVACAO_CONTRATO — Contrato Vigente → Cliente + Paciente + Plano (ADR-D031)
  async ativarContratoWF(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const contratoId = ctx.contratoId;
      if (!contratoId) return resultadoErro(WF_ERROR_CODES.WFE030, 'contratoId ausente');
      // BUG-COM-013 (Fase Final de Homologação, 2026-07-21): esta etapa é a
      // PRIMEIRA do workflow e grava `status:'vigente'` direto no PocketBase,
      // mas era declarada com `rollback: null` em workflowDefinitions.js. Se
      // uma etapa não-opcional posterior falhasse (ex.: "Criar Cliente" com
      // dados de Responsável incompletos), `_executarRollbacks` desfazia
      // Cliente/Paciente/Plano corretamente, mas não tinha nada registrado
      // para esta etapa — o Contrato ficava travado em "Vigente" para
      // sempre, com "Cliente/Pagador: -" e "Paciente: Ainda não existe",
      // indistinguível na Kanban de uma ativação bem-sucedida. Corrigido
      // capturando o status anterior aqui (para o rollback restaurar) e
      // registrando o handler `rollbackAtivarContrato` na definição da etapa.
      const contratoAntes = await pb.collection('contratos').getOne(contratoId, { $autoCancel: false });
      const statusAnterior = contratoAntes.status;
      // Campanha de Robustez v1.1, Fase 2 (teste de concorrência, 2026-07-21):
      // reproduzido ao vivo com 2 abas clicando "Ativar" quase simultaneamente
      // no MESMO Contrato "Assinado". Sem este guard, as duas execuções liam
      // `status:'assinado'`, as duas prosseguiam para criar Cliente/Paciente,
      // e a 2ª só falhava mais adiante (colisão de código do Cliente — ver
      // clienteService.js), com uma mensagem de erro que não tinha nada a ver
      // com a causa real, e cujo rollback (abaixo) sobrescrevia o sucesso
      // legítimo da 1ª aba, deixando o Contrato preso em "assinado" para
      // sempre mesmo com Cliente/Paciente/PAD/Lead-ganho já criados. Este
      // guard fecha a janela de corrida no ponto mais cedo possível: só a
      // primeira execução a ler 'assinado' prossegue; qualquer outra (já
      // vigente, ou em qualquer status que não seja o esperado) recebe um
      // erro claro e correto aqui, sem tocar em nada e sem chegar perto da
      // criação de Cliente. Não é uma trava atômica de banco (PocketBase não
      // oferece compare-and-swap via este SDK) — é a mesma mitigação
      // pragmática já usada no projeto (ver DEC-005/Refinamento 5 em
      // cenarioService.js): reduz a janela de corrida de toda a cadeia
      // multi-etapa (vários round-trips) para um único read+write.
      if (statusAnterior !== 'assinado') {
        return resultadoErro(
          WF_ERROR_CODES.WFE030,
          statusAnterior === 'vigente'
            ? 'Este contrato já foi ativado (provavelmente por outra aba/operação em andamento ao mesmo tempo). Nada foi alterado.'
            : `Este contrato está com status "${statusAnterior}" e não pode ser ativado — só contratos "Assinado" podem virar "Vigente".`,
        );
      }
      // Migration 056: status vira 'vigente' (não mais 'ativo') — vocabulário
      // de 6 estados (rascunho/enviado/assinado/vigente/suspenso/encerrado).
      // EPIC-OPS-001: registra também a auditoria padrão do projeto (migration
      // 094 já tem os 4 campos em contratos) — quem/quando/via qual workflow
      // ativou este contrato.
      await pb.collection('contratos').update(contratoId, {
        status: 'vigente',
        workflow_id: ctx.workflowId || 'ATIVACAO_CONTRATO',
        origem_execucao: 'workflow',
        executado_por: ctx.operadorId || 'sistema',
        executado_em: new Date().toISOString(),
      }, { $autoCancel: false });
      const contrato = await pb.collection('contratos').getOne(contratoId, { $autoCancel: false });
      let estudo = null;
      if (contrato.estudo_comercial_id) {
        try { estudo = await pb.collection('estudos_comerciais').getOne(contrato.estudo_comercial_id, { $autoCancel: false }); } catch {}
      }
      let lead = null;
      if (estudo?.lead_id) {
        try { lead = await pb.collection('leads').getOne(estudo.lead_id, { $autoCancel: false }); } catch {}
      }
      // BUG-E2E-010 (CORREÇÃO 08, 2026-08-18): Contratos nascidos de uma
      // Proposta criada via "+ Nova Proposta" (fora do funil Lead → Estudo
      // Comercial — PropostaFormModal nunca coleta/grava lead_id) chegam
      // aqui com `estudo`/`lead` sempre nulos. Os handlers seguintes deste
      // workflow (`criarClienteDeAtivacaoWF`/`criarPacienteDeAtivacaoWF`) só
      // conheciam Lead/Estudo como fonte de dados — sem nenhum deles, a
      // Ativação travava permanentemente (ver causa raiz completa no
      // relatório da missão). A própria Proposta já carrega os dados que
      // faltam (cliente/responsavel_financeiro/telefone_financeiro/
      // email_financeiro/paciente/tipo_atendimento) — resolvida aqui, uma
      // única vez, via `contrato.proposta_id` (já gravado por
      // `criarContratoRascunhoWF`), e propagada pelo contexto para as
      // etapas seguintes, mesmo princípio "sem redigitação" já usado nesta
      // função para `estudo`/`lead`.
      let proposta = null;
      if (contrato.proposta_id) {
        try { proposta = await pb.collection('propostas').getOne(contrato.proposta_id, { $autoCancel: false }); } catch {}
      }
      return resultadoSucesso({ contrato, estudo, lead, proposta, contratoId, _statusContratoAnterior: statusAnterior });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE030, `Ativar contrato falhou: ${e.message}`);
    }
  },

  // BUG-COM-013: rollback da etapa `ativar_contrato` — restaura o status
  // anterior (ex.: 'assinado') e limpa os campos de auditoria de ativação,
  // caso uma etapa posterior (Criar Cliente/Paciente/Plano) falhe.
  async rollbackAtivarContrato(ctx) {
    try {
      const contratoId = ctx._rollbackDados?.contratoId || ctx.contratoId;
      const statusAnterior = ctx._rollbackDados?._statusContratoAnterior;
      if (!contratoId || !statusAnterior) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      // Campanha de Robustez v1.1, Fase 2: defesa extra contra o cenário de
      // concorrência descrito acima em `ativarContratoWF`. Mesmo com o guard
      // de status lá, ainda é teoricamente possível (janela estreitíssima
      // entre o read e o write) que esta execução tenha marcado 'vigente' e
      // uma etapa posterior tenha falhado por outro motivo qualquer, sem
      // relação com concorrência. Antes de reverter, confere que o status
      // ATUAL no banco ainda é o que ESTA execução gravou ('vigente') — se já
      // não for mais (outra execução mexeu depois), não reverte: reverter
      // cegamente aqui é exatamente o que causava o Contrato preso em
      // "assinado" com Cliente/Paciente/PAD/Lead-ganho já existentes.
      const atual = await pb.collection('contratos').getOne(contratoId, { $autoCancel: false }).catch(() => null);
      if (atual && atual.status !== 'vigente') {
        return resultadoSucesso({ rollback: 'ignorado_status_ja_alterado_por_outra_execucao', contratoId, statusAtual: atual.status });
      }
      await pb.collection('contratos').update(contratoId, {
        status: statusAnterior,
        workflow_id: null,
        origem_execucao: null,
        executado_por: null,
        executado_em: null,
      }, { $autoCancel: false });
      return resultadoSucesso({ rollback: 'contrato_status_restaurado', contratoId, statusAnterior });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback ativação do Contrato falhou: ${e.message}`);
    }
  },

  async criarClienteDeAtivacaoWF(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const { criarClienteDeConversao, criarCliente } = await import('@/services/clienteService');
      const lead = ctx.lead || {};
      const estudo = ctx.estudo || {};
      // E2E-001 FASE 2 (07/08/2026) — BUG-003 (auditoria 27/07/2026):
      // contratos sem Lead/Estudo Comercial por trás (ex.: criados
      // diretamente a partir de uma Proposta, sem passar pelo funil de CRM)
      // chegavam aqui com `lead`/`estudo` vazios e falhavam com "Nome do
      // cliente é obrigatório" mesmo já tendo um nome de cliente conhecido
      // gravado no próprio Contrato (`cliente_pagador`). Confirmado ao vivo
      // nesta sessão (WF-021 via `executarWorkflow` real, sem mock) antes
      // desta correção. `contrato.cliente_pagador` agora entra como último
      // fallback — só é usado quando Lead E Estudo não têm nome nenhum, não
      // muda o comportamento do caminho feliz (Lead/Estudo completos, já
      // validado no mesmo teste).
      const contrato = ctx.contrato || {};
      // BUG-E2E-010 (CORREÇÃO 08, 2026-08-18): BUG-003 (acima) resolveu só o
      // `nome` — telefone/whatsapp/email continuavam sem NENHUM fallback
      // fora de `lead.*`. Para um Contrato nascido de "+ Nova Proposta"
      // (sem Lead nem Estudo Comercial — ver `ativarContratoWF`, que agora
      // resolve `proposta` via `contrato.proposta_id` para uso aqui), isso
      // fazia a criação do Cliente falhar sempre em CL002 ("nenhum canal de
      // contato"), travando a Ativação permanentemente mesmo com o
      // Responsável Financeiro completo já digitado na própria Proposta
      // (`responsavel_financeiro`/`telefone_financeiro`/`email_financeiro`,
      // campos do formulário `PropostaFormModal`). Mesmo princípio "honrar o
      // dado que a própria Proposta já tinha" do parágrafo acima.
      const proposta = ctx.proposta || {};
      // Campanha de Robustez v1.1, Fase 2: segunda linha de defesa contra
      // duplicar Cliente sob concorrência (a primeira é o guard de status em
      // `ativarContratoWF`, acima). Se o Lead já tem `cliente_id` — porque
      // outra execução desta mesma Ativação já chegou até aqui e concluiu —
      // não cria um segundo Cliente para o mesmo Lead: falha com uma
      // mensagem que diz exatamente o que aconteceu, em vez de deixar o
      // PocketBase criar um Cliente duplicado silenciosamente.
      if (lead.id) {
        const leadAtual = await pb.collection('leads').getOne(lead.id, { $autoCancel: false }).catch(() => null);
        if (leadAtual?.cliente_id) {
          return resultadoErro(
            WF_ERROR_CODES.WFE030,
            `Este Lead já possui um Cliente vinculado (provavelmente ativado por outra aba/operação enquanto esta rodava). Nenhum Cliente novo foi criado.`,
          );
        }
      }
      const dadosLead = {
        id: lead.id || '',
        nome: lead.responsavel_nome || lead.nome || estudo.paciente_nome || contrato.cliente_pagador || proposta.responsavel_financeiro || proposta.cliente || '',
        telefone: lead.responsavel_telefone || lead.telefone || proposta.telefone_financeiro || '',
        whatsapp: lead.responsavel_whatsapp || lead.whatsapp || '',
        email: lead.responsavel_email || lead.email || proposta.email_financeiro || '',
        cidade: lead.cidade || estudo.paciente_cidade || '',
        estado: lead.estado || estudo.paciente_estado || '',
        bairro: lead.bairro || estudo.paciente_bairro || '',
      };
      // BUG-E2E-010 (CORREÇÃO 08, 2026-08-18): `criarClienteDeConversao`
      // sempre exige `lead_id` (CL007 — "rastreabilidade obrigatória do
      // Lead") — correto quando este Contrato de fato nasceu de um Lead
      // (`lead.id` presente), mas uma exigência estrutural impossível de
      // satisfazer para o funil "+ Nova Proposta" (nunca existiu um Lead
      // para referenciar) — travava a Ativação para sempre, não por dado
      // faltando por descuido, mas por o Lead genuinamente nunca ter
      // existido nesse caminho comercial legítimo. `criarCliente` (mesmo
      // clienteService, `exigirLeadId:false`) já existe exatamente para
      // "Cliente sem Lead" — nunca antes chamado por nenhum workflow.
      // Contratos com Lead real continuam 100% no caminho de sempre, sem
      // nenhuma mudança de comportamento (branch abaixo só é tomado quando
      // `lead.id` está ausente).
      const { id: _leadIdDescartado, ...dadosClienteSemLead } = dadosLead;
      const resultado = lead.id
        ? await criarClienteDeConversao(dadosLead, ctx.operadorId || 'sistema')
        : await criarCliente(dadosClienteSemLead, ctx.operadorId || 'sistema');
      if (!resultado.ok) {
        // Funil progressivo (2026-07-16) — Gate 3 (defesa de integridade,
        // não o ponto principal de descoberta): esta validação (CL002 e
        // demais regras de clienteEngine) já deveria ter sido pega lá atrás,
        // no Gate 1 (GERAR_PROPOSTA_RASCUNHO/validarContatoLeadWF). Chegar
        // até aqui significa que algum fluxo contornou os Gates anteriores
        // (ex.: Lead antigo, criado antes desta mudança) — por isso a
        // mensagem orienta a corrigir na origem (o Lead), não só relata o erro.
        return resultadoErro(
          WF_ERROR_CODES.WFE030,
          `Contrato não pode ser ativado — dado obrigatório do Cliente ausente: ${resultado.erro?.mensagem || 'falha ao criar Cliente'}. Verifique o Lead de origem (${lead.nome || lead.id || 'sem identificação'}) e complete o cadastro antes de tentar ativar novamente.`,
        );
      }
      // EPIC-OPS-001: auditoria padrão — `criarClienteDeConversao` é
      // reaproveitado por outros fluxos além da ativação (não é exclusivo
      // deste workflow), por isso os 4 campos são gravados aqui via update
      // pontual, sem alterar a assinatura/lógica do service compartilhado.
      try {
        await pb.collection('clientes').update(resultado.dados.id, {
          workflow_id: ctx.workflowId || 'ATIVACAO_CONTRATO',
          origem_execucao: 'workflow',
          executado_por: ctx.operadorId || 'sistema',
          executado_em: new Date().toISOString(),
        }, { $autoCancel: false });
      } catch {}
      return resultadoSucesso({ cliente: resultado.dados, _clienteId: resultado.dados.id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE030, `Criar Cliente falhou: ${e.message}`);
    }
  },

  async criarPacienteDeAtivacaoWF(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const estudo = ctx.estudo || {};
      const lead = ctx.lead || {};
      // BUG-E2E-010 (CORREÇÃO 08, 2026-08-18): mesma classe do achado acima
      // (BUG-HML-Ativacao-Paciente) — para um Contrato nascido de "+ Nova
      // Proposta" (sem Estudo Comercial nem Lead), a cadeia Estudo→Lead
      // ficava inteiramente vazia mesmo com o nome do paciente já digitado
      // na própria Proposta (`proposta.paciente`, campo do formulário
      // `PropostaFormModal`) — travando a Ativação com "nome do paciente
      // está vazio" apesar do dado existir. `proposta` resolvida uma vez em
      // `ativarContratoWF` via `contrato.proposta_id`.
      const proposta = ctx.proposta || {};
      // BUG-HML-Ativacao-Paciente (2026-07-11): `estudo.paciente_nome` NUNCA
      // existiu como campo real de `estudos_comerciais` (schema só tem
      // `paciente_nome_referencia`, migration 034) — esse operando sempre
      // era `undefined`. Quando o operador não preenchia o "nome de
      // referência" do Estudo (campo opcional, comum ficar vazio), o único
      // fallback real inexistia, e o payload mandava `nome: ''` para uma
      // collection onde `nome` é `required:true` (migration 001) — o
      // PocketBase rejeitava com erro de validação de campo obrigatório,
      // que o SDK reporta só como "Failed to create record." (mensagem
      // genérica de topo, sem o detalhe do campo). Corrigido: cadeia de
      // fallback completa (Estudo → Lead → Proposta) + validação prévia com
      // mensagem clara em vez de deixar o PocketBase rejeitar sem explicação.
      const nomePaciente = estudo.paciente_nome_referencia || estudo.paciente_nome || lead.paciente_nome || lead.nome || proposta.paciente || '';
      if (!nomePaciente) {
        return resultadoErro(WF_ERROR_CODES.WFE030, 'Não foi possível ativar o contrato: nome do paciente está vazio no Estudo Comercial, no Lead e na Proposta. Preencha o nome do paciente antes de ativar.');
      }
      const paciente = await pb.collection('pacientes').create({
        nome: nomePaciente,
        status: 'ativo',
        tipo_atendimento: estudo.tipo_atendimento || lead.tipo_atendimento || proposta.tipo_atendimento || '',
        cliente_id: ctx._clienteId || '',
        parentesco_cliente: estudo.responsavel_referencia?.parentesco || lead.responsavel_parentesco || '',
        // EPIC-OPS-001: auditoria padrão do projeto (migration 098).
        workflow_id: ctx.workflowId || 'ATIVACAO_CONTRATO',
        origem_execucao: 'workflow',
        executado_por: ctx.operadorId || 'sistema',
        executado_em: new Date().toISOString(),
      }, { $autoCancel: false });
      await pb.collection('contratos').update(ctx.contratoId, { paciente_id: paciente.id }, { $autoCancel: false });
      return resultadoSucesso({ paciente, pacienteId: paciente.id });
    } catch (e) {
      // BUG-HML-Ativacao-Paciente: além do fallback acima, expõe o motivo
      // real do PocketBase (campo/validação) quando disponível — nunca só
      // "Failed to create record." escondendo a causa.
      const detalhe = e?.response?.data ? Object.entries(e.response.data).map(([campo, info]) => `${campo}: ${info?.message || info}`).join(' | ') : null;
      return resultadoErro(WF_ERROR_CODES.WFE030, `Criar Paciente falhou: ${detalhe || e.message}`);
    }
  },

  // GO-LIVE-BLOCKER-FIN-001 (BUG-012): esta etapa deixou de ser opcional —
  // era `resultadoAviso` (nunca abortava o workflow, nunca chegava à UI —
  // `useContratos.ativarContrato` só lê `resultado.ok`/`resultado.dados`),
  // então uma ativação podia "concluir com sucesso" sem NUNCA criar
  // configuração de faturamento — Cliente/Paciente/Plano existiam, Contrato
  // virava Vigente, e o dashboard financeiro zerava silenciosamente para
  // aquele contrato. Agora: (1) idempotente — não duplica config ATIVA já
  // existente para o mesmo contrato (mesmo padrão já usado em
  // `criarCompetenciaInicialWF`, abaixo); (2) qualquer falha real vira
  // `resultadoErro` (WFE052) — etapa não-opcional em workflowDefinitions.js,
  // com rollback dedicado (`rollbackCriarConfigFaturamentoWF`) — a ativação
  // inteira é revertida (Cliente/Paciente/Plano/status do Contrato), nunca
  // "meio-sucesso" silencioso; (3) colisão do índice único parcial
  // `idx_cf_contrato_ativo_unique` (migration 181 — 2 ativações concorrentes
  // do MESMO contrato) é tratada como sucesso idempotente, não como erro.
  async criarConfigFaturamentoWF(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const contrato = ctx.contrato || {};

      // ONDA 2 (2026-08-25): requestKey:null, não $autoCancel:false —
      // getFirstListItem pré-define seu próprio requestKey no SDK do
      // PocketBase, tornando $autoCancel:false inoperante nesse método (ver
      // causa raiz completa em escalasService.js e docs/hardening/pocketbase/).
      const existente = await pb.collection('config_faturamento').getFirstListItem(
        `contrato_id = "${ctx.contratoId}" && ativo = true`,
        { requestKey: null }
      ).catch(() => null);
      if (existente) {
        return resultadoSucesso({
          configFaturamento: existente,
          _configFaturamentoCriadoAgora: false,
          ..._avisoVencimentoAusente(ctx, existente),
        });
      }

      // EPIC-OPS-001/BUG-HML-ConfigFaturamento-PacienteId: `config_faturamento`
      // (migration 006) nunca teve campo `paciente_id` — o payload antigo
      // mandava essa chave e o PocketBase descartava silenciosamente (sem
      // erro, sem persistir). O vínculo real com o paciente é indireto, via
      // `contrato_id` → `contratos.paciente_id`. Removido daqui em vez de
      // mascarar com uma migration adicionando um campo redundante.
      // E2.4-Financeiro: o núcleo comercial da config vem da PROJEÇÃO oficial
      // (espelharContratoNoFinanceiro — MESMA fonte de comercialEngine.
      // montarPayloadConfig; paridade por construção, teste permanente
      // espelhamento-financeiro). Mudanças de comportamento deliberadas da
      // unificação (regra oficial DEC-007 do comercialEngine prevalece):
      // valor_fixo null (nunca 0) quando base_calculo ≠ 'valor_fixo';
      // gatilho_data/regime/competencia_vencimento nascem com os defaults
      // oficiais (antes ficavam vazios só neste caminho — divergência viva).
      const { espelharContratoNoFinanceiro } = await import('@/lib/commercialProjectionEngine');
      const espelhoFinanceiro = espelharContratoNoFinanceiro(contrato);
      const config = await pb.collection('config_faturamento').create({
        contrato_id: ctx.contratoId,
        ...espelhoFinanceiro,
        // "Datas de faturamento ... tudo herdado do Contrato" — vigência
        // herdada diretamente, sem redigitação (orquestração deste handler).
        vigencia_inicio: contrato.vigencia_inicio || new Date().toISOString().slice(0, 10),
        vigencia_fim: contrato.vigencia_fim || '',
        centro_custo_id: contrato.centro_custo_id || '',
        ativo: true,
        origem: 'ativacao_contrato',
        criado_por: ctx.operadorId || 'sistema',
        // EPIC-OPS-001: auditoria padrão do projeto (migration 098).
        workflow_id: ctx.workflowId || 'ATIVACAO_CONTRATO',
        origem_execucao: 'workflow',
        executado_por: ctx.operadorId || 'sistema',
        executado_em: new Date().toISOString(),
      }, { $autoCancel: false });
      return resultadoSucesso({
        configFaturamento: config,
        _configFaturamentoCriadoAgora: true,
        ..._avisoVencimentoAusente(ctx, config),
      });
    } catch (e) {
      // Concorrência: outra execução para o MESMO contrato já criou a config
      // ativa entre a checagem de idempotência acima e este create — o
      // índice único parcial rejeita a 2ª no banco. Resultado ESPERADO sob
      // concorrência (mesma família de CONC-001/CONC-004/CRM-001), não um
      // erro técnico genérico.
      if (_isViolacaoIndiceUnico(e)) {
        return resultadoSucesso({ configFaturamento: null, _configFaturamentoCriadoAgora: false, _configFaturamentoConcorrencia: true });
      }
      return resultadoErro(WF_ERROR_CODES.WFE052, `Config faturamento: ${e.message}`);
    }
  },

  // Rollback de `criar_config_faturamento` — só apaga o registro se ESTA
  // execução o criou (idempotência: se já existia de uma execução anterior
  // legítima, não é desta ativação e nunca deve ser apagado por ela).
  async rollbackCriarConfigFaturamentoWF(ctx) {
    try {
      const dados = ctx._rollbackDados || {};
      if (!dados._configFaturamentoCriadoAgora || !dados.configFaturamento?.id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('config_faturamento').delete(dados.configFaturamento.id, { $autoCancel: false }).catch(() => {});
      return resultadoSucesso({ rollback: 'config_faturamento_removida', id: dados.configFaturamento.id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback config faturamento falhou: ${e.message}`);
    }
  },

  // GO-LIVE-BLOCKER-FIN-001 (BUG-012): mesma correção da etapa acima —
  // deixa de ser `resultadoAviso` silencioso, vira `resultadoErro` (WFE053)
  // em etapa não-opcional com rollback dedicado. Idempotência pré-existente
  // preservada integralmente (checagem por `label`+`origem` antes de criar).
  async criarCompetenciaInicialWF(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const contrato = ctx.contrato || {};
      const hoje = new Date();
      const dataInicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
      const dataFim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
      const toDateStr = (d) => d.toISOString().slice(0, 10);
      const label = `${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`;

      // Idempotente: não duplica se já existir competência de faturamento
      // aberta para este contrato no mês vigente (ex.: reativação).
      let existente = null;
      try {
        // ONDA 2 (2026-08-25): requestKey:null — ver nota acima em criarConfigFaturamentoWF().
        existente = await pb.collection('competencias').getFirstListItem(
          `tipo = "faturamento" && label = "${label}" && origem = "ativacao_contrato:${ctx.contratoId}"`,
          { requestKey: null }
        );
      } catch {}
      if (existente) return resultadoSucesso({ competencia: existente, _competenciaCriadaAgora: false });

      const competencia = await pb.collection('competencias').create({
        tipo: 'faturamento',
        label,
        data_inicio: toDateStr(dataInicio),
        data_fim: toDateStr(dataFim),
        status: 'aberta',
        centro_custo_id: contrato.centro_custo_id || '',
        // Chave de rastreio própria (competencias não tem os 4 campos de
        // auditoria padrão — não estava no escopo da migration 098) para a
        // checagem de idempotência acima conseguir achar este registro de
        // novo sem duplicar em reativações do mesmo contrato. Também é a
        // chave usada pelo índice único parcial `idx_comp_origem_ativacao_
        // unique` (migration 181).
        origem: `ativacao_contrato:${ctx.contratoId}`,
        criado_por: ctx.operadorId || 'sistema',
      }, { $autoCancel: false });
      return resultadoSucesso({ competencia, _competenciaCriadaAgora: true });
    } catch (e) {
      // Concorrência: outra execução para o MESMO contrato criou a
      // competência de ativação entre a checagem acima e este create —
      // índice único parcial rejeita no banco. Resultado esperado, não erro.
      if (_isViolacaoIndiceUnico(e)) {
        return resultadoSucesso({ competencia: null, _competenciaCriadaAgora: false, _competenciaConcorrencia: true });
      }
      return resultadoErro(WF_ERROR_CODES.WFE053, `Competência inicial: ${e.message}`);
    }
  },

  // Rollback de `criar_competencia_inicial` — mesma regra: só apaga se ESTA
  // execução criou (idempotência preserva competências de execuções
  // anteriores/legítimas).
  async rollbackCriarCompetenciaInicialWF(ctx) {
    try {
      const dados = ctx._rollbackDados || {};
      if (!dados._competenciaCriadaAgora || !dados.competencia?.id) return resultadoSucesso({});
      const pb = await _pbClient(ctx);
      await pb.collection('competencias').delete(dados.competencia.id, { $autoCancel: false }).catch(() => {});
      return resultadoSucesso({ rollback: 'competencia_inicial_removida', id: dados.competencia.id });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE013, `Rollback competência inicial falhou: ${e.message}`);
    }
  },

  async criarPlanoDeAtivacaoWF(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const estudo = ctx.estudo || {};
      // EPIC-OPS-001 — Configuração Assistencial: cópia 1:1 da Avaliação
      // Técnica (estudos_comerciais.avaliacao_tecnica_*, migration 091) para
      // o Plano Assistencial (planos_assistenciais, campos abertos na
      // migration 097) — sem redigitação, exatamente como a Avaliação
      // Técnica deixou preenchido. `grau_complexidade` já existia desde a
      // migration 008 e mapeia para avaliacao_tecnica_complexidade.
      const complexidadeValida = ['baixa', 'media', 'alta'].includes(estudo.avaliacao_tecnica_complexidade)
        ? estudo.avaliacao_tecnica_complexidade
        : undefined;

      const plano = await pb.collection('planos_assistenciais').create({
        contrato_id: ctx.contratoId,
        paciente_id: ctx.pacienteId,
        versao: 1,
        status: 'vigente',
        vigencia_inicio: new Date().toISOString().slice(0, 10),
        tipo_atendimento: estudo.avaliacao_tecnica_tipo_atendimento || estudo.tipo_atendimento || '',
        observacoes: estudo.preferencias_familiares || '',
        origem: 'ativacao_contrato',
        // ── Configuração Assistencial (fonte: Avaliação Técnica) ──
        ...(complexidadeValida ? { grau_complexidade: complexidadeValida } : {}),
        escala: estudo.avaliacao_tecnica_escala || '',
        carga_horaria: estudo.avaliacao_tecnica_carga_horaria || '',
        profissionais_necessarios: estudo.avaliacao_tecnica_profissionais_necessarios ?? null,
        equipamentos: estudo.avaliacao_tecnica_equipamentos || '',
        insumos: estudo.avaliacao_tecnica_insumos || '',
        observacoes_clinicas: estudo.avaliacao_tecnica_observacoes_clinicas || '',
        // EPIC-OPS-001: auditoria padrão do projeto (migration 098).
        workflow_id: ctx.workflowId || 'ATIVACAO_CONTRATO',
        origem_execucao: 'workflow',
        executado_por: ctx.operadorId || 'sistema',
        executado_em: new Date().toISOString(),
      }, { $autoCancel: false });

      // BUGFIX-001 (CLEAN-002, achado #3): o Plano Assistencial era criado
      // aqui sem nenhum plano_itens — `mapItemPropostaParaPlano` existia e
      // estava pronta para uso desde a W1.1 (ver hooks/useConverterProposta.js,
      // comentário "Exportado para uso no workflowExecutor.js — criarPlanoAssistencial
      // handler"), mas ficou órfã: o handler `criarPlanoAssistencial` (antigo,
      // ligado à etapa 'validar_dados_contratuais' do CONVERSAO_PROPOSTA) foi
      // superado por este handler quando ADR-D034/BUG-022 moveu a criação do
      // Plano para ATIVACAO_CONTRATO — mas a lógica de itens nunca foi
      // portada para cá, e o handler antigo (que importava de um caminho
      // errado, '@/lib/propostasShared' em vez de '@/hooks/useConverterProposta')
      // nunca chegou a ser referenciado por nenhuma definição de workflow.
      // A Proposta original (proposta_itens) é a única fonte de itens
      // disponível neste ponto — é o mesmo dado que a Proposta aprovada
      // continha, agora copiado 1:1 pro Plano no momento em que o Contrato
      // vira Vigente (mesmo princípio "sem redigitação" já aplicado acima
      // à Configuração Assistencial).
      let itensCriados = 0;
      let itensComFalha = 0;
      const propostaId = ctx.contrato?.proposta_id;
      if (propostaId) {
        try {
          const { mapItemPropostaParaPlano } = await import('@/hooks/useConverterProposta');
          const itensPage = await pb.collection('proposta_itens')
            .getList(1, 200, { filter: `proposta_id="${propostaId}"`, sort: 'created', $autoCancel: false })
            .catch(() => ({ items: [] }));
          const tipoAtendimento = estudo.avaliacao_tecnica_tipo_atendimento || estudo.tipo_atendimento || '';
          const resultados = await Promise.all((itensPage.items || []).map((it) =>
            pb.collection('plano_itens')
              .create(mapItemPropostaParaPlano(it, plano.id, tipoAtendimento), { $autoCancel: false })
              .then(() => true)
              .catch((err) => {
                console.warn('[criarPlanoDeAtivacaoWF] falha ao criar plano_itens a partir de proposta_itens:', it.id, err?.message ?? err);
                return false;
              })
          ));
          itensCriados = resultados.filter(Boolean).length;
          itensComFalha = resultados.length - itensCriados;
        } catch (e) {
          // Fail-open: item de plano é enriquecimento, não bloqueia a Ativação
          // do Contrato — mas o Plano fica sem itens, então registramos o motivo.
          console.warn('[criarPlanoDeAtivacaoWF] itens de plano não criados — proposta_itens indisponível:', e?.message ?? e);
        }
      }

      return resultadoSucesso({ planoAssistencial: plano, planoId: plano.id, itensCriados, itensComFalha });
    } catch (e) {
      return resultadoErro(WF_ERROR_CODES.WFE030, `Criar Plano falhou: ${e.message}`);
    }
  },

  async atualizarVinculosAtivacaoWF(ctx) {
    try {
      const pb = await _pbClient(ctx);
      const clienteId = ctx._clienteId;
      if (!clienteId) return resultadoSucesso({});
      if (ctx.contratoId) await pb.collection('contratos').update(ctx.contratoId, { cliente_id: clienteId }, { $autoCancel: false }).catch(() => {});
      if (ctx.estudo?.id) await pb.collection('estudos_comerciais').update(ctx.estudo.id, { cliente_id: clienteId }, { $autoCancel: false }).catch(() => {});
      if (ctx.contrato?.proposta_id) await pb.collection('propostas').update(ctx.contrato.proposta_id, { cliente_id: clienteId }, { $autoCancel: false }).catch(() => {});
      if (ctx.lead?.id) await pb.collection('leads').update(ctx.lead.id, { cliente_id: clienteId }, { $autoCancel: false }).catch(() => {});
      return resultadoSucesso({ vinculosAtualizados: true });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Atualizar vínculos: ${e.message}`);
    }
  },

  async publicarEventosAtivacao(ctx) {
    try {
      const { eventBus } = await _eventos(ctx);
      eventBus.publish({ tipo: 'ContratoAtivado', payload: { contratoId: ctx.contratoId, clienteId: ctx._clienteId, pacienteId: ctx.pacienteId }, timestamp: new Date().toISOString() });
      return resultadoSucesso({ _eventosPublicados: ['ContratoAtivado', 'ClienteCriado', 'PacienteCriado'] });
    } catch (e) {
      return resultadoAviso({}, WF_WARNING_CODES.WFW002, `Publicar eventos ativação: ${e.message}`);
    }
  },

};

export default _handlers;
