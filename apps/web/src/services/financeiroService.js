/**
 * financeiroService.js — A0.3 Data Access Layer
 * Responsabilidade: coleções financeiras.
 *   - pagamentos_cuidadoras
 *   - recebimentos_clientes
 *   - adiantamentos
 *   - despesas
 *   - historico_pagamentos
 *   - historico_recebimentos (SMART HEADER — CORREÇÃO DE ATUALIZAÇÃO
 *     FINANCEIRA, 2026-08-29)
 *   - config_faturamento
 *   - centros_custo
 *   - competencias
 *   - competencia_snapshots (TASK-FIN-023)
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada, primeiro, contar } from '@/lib/pbClient';

// ── Pagamentos Cuidadoras ─────────────────────────────────────────────────────

const COL_PAG = 'pagamentos_cuidadoras';

export const pagamentos = {
  listarPaginado: (page = 1, perPage = 15, opcoes = {}) =>
    paginado(COL_PAG, page, perPage, { expand: 'cuidadora_id', $autoCancel: false, ...opcoes }),

  listar: (limite = 1000, opcoes = {}) =>
    listaLimitada(COL_PAG, limite, { $autoCancel: false, ...opcoes }),

  buscarPorId: (id) =>
    pb.collection(COL_PAG).getOne(id, { $autoCancel: false }),

  contarPendentes: () =>
    contar(COL_PAG, { filter: 'status = "pendente"', $autoCancel: false }),

  buscarPorCuidadoraEMes: (cuidadoraId, mes) =>
    primeiro(COL_PAG, {
      filter: 'cuidadora_id = {:cuidadoraId} && mes = {:mes}',
      params: { cuidadoraId, mes },
      $autoCancel: false,
    }),

  criar: (payload) =>
    pb.collection(COL_PAG).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_PAG).update(id, payload, { $autoCancel: false }),

  // TASK-FIN-025: checagem de idempotência — usado por
  // competenciaGeracaoFinanceiraService para decidir se uma versão de
  // Snapshot já gerou Pagamentos para esta Competência (nunca duplicar).
  contarPorCompetenciaVersao: (competenciaId, versao) =>
    contar(COL_PAG, {
      filter: 'competencia_id = {:competenciaId} && snapshot_versao = {:versao}',
      params: { competenciaId, versao },
      $autoCancel: false,
    }),

  // 2026-07-20 (regra de exclusão física da Competência): checagem de
  // vínculo — TODAS as versões, ao contrário de `contarPorCompetenciaVersao`
  // acima (que só olha a versão do Snapshot mais recente).
  contarPorCompetencia: (competenciaId) =>
    contar(COL_PAG, {
      filter: 'competencia_id = {:competenciaId}',
      params: { competenciaId },
      $autoCancel: false,
    }),

  // GL-003 Onda 8 (correção da reabertura de Competência): lista os
  // registros ainda `vigente:true` de uma versão de Snapshot ANTERIOR à
  // informada, para a mesma Competência — usado por
  // competenciaGeracaoFinanceiraService para decidir se a versão anterior
  // precisa ser superseded (marcada vigente:false) antes de gerar a nova.
  listarVigentesVersaoAnterior: (competenciaId, versaoAtual) =>
    listaLimitada(COL_PAG, 500, {
      filter: 'competencia_id = {:competenciaId} && snapshot_versao < {:versaoAtual} && vigente = true',
      params: { competenciaId, versaoAtual },
      $autoCancel: false,
    }),
};

// ── Histórico Pagamentos ──────────────────────────────────────────────────────

const COL_HIST = 'historico_pagamentos';

export const historicoPagamentos = {
  listar: (limite = 200, opcoes = {}) =>
    listaLimitada(COL_HIST, limite, { $autoCancel: false, ...opcoes }),

  // BUG-009: chamada direta ao SDK (não passa por pbClient.js) — o binding do
  // filtro parametrizado precisa ser feito aqui mesmo via `pb.filter()`.
  listarPorPagamento: (pagamentoId) =>
    pb.collection(COL_HIST).getFullList({
      filter: pb.filter('pagamento_id = {:pagamentoId}', { pagamentoId }),
      $autoCancel: false,
    }),

  criar: (payload) =>
    pb.collection(COL_HIST).create(payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_HIST).delete(id, { $autoCancel: false }),
};

// ── Recebimentos Clientes ─────────────────────────────────────────────────────

const COL_REC = 'recebimentos_clientes';

export const recebimentos = {
  listar: (limite = 500, opcoes = {}) =>
    listaLimitada(COL_REC, limite, { $autoCancel: false, ...opcoes }),

  buscarPorId: (id) =>
    pb.collection(COL_REC).getOne(id, { $autoCancel: false }),

  buscarPorMesEPaciente: (pacienteId, mes) =>
    primeiro(COL_REC, {
      filter: 'paciente_id = {:pacienteId} && mes = {:mes}',
      params: { pacienteId, mes },
      $autoCancel: false,
    }),

  criar: (payload) =>
    pb.collection(COL_REC).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_REC).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_REC).delete(id, { $autoCancel: false }),

  // TASK-FIN-025: checagem de idempotência — usado por
  // competenciaGeracaoFinanceiraService para decidir se uma versão de
  // Snapshot já gerou Recebimentos para esta Competência (nunca duplicar).
  contarPorCompetenciaVersao: (competenciaId, versao) =>
    contar(COL_REC, {
      filter: 'competencia_id = {:competenciaId} && snapshot_versao = {:versao}',
      params: { competenciaId, versao },
      $autoCancel: false,
    }),

  // 2026-07-20 (regra de exclusão física da Competência): checagem de
  // vínculo — TODAS as versões, ao contrário de `contarPorCompetenciaVersao`
  // acima (que só olha a versão do Snapshot mais recente).
  contarPorCompetencia: (competenciaId) =>
    contar(COL_REC, {
      filter: 'competencia_id = {:competenciaId}',
      params: { competenciaId },
      $autoCancel: false,
    }),

  // GL-003 Onda 8 (correção da reabertura de Competência): lista os
  // registros ainda `vigente:true` de uma versão de Snapshot ANTERIOR à
  // informada, para a mesma Competência — usado por
  // competenciaGeracaoFinanceiraService para decidir se a versão anterior
  // precisa ser superseded (marcada vigente:false) antes de gerar a nova.
  listarVigentesVersaoAnterior: (competenciaId, versaoAtual) =>
    listaLimitada(COL_REC, 500, {
      filter: 'competencia_id = {:competenciaId} && snapshot_versao < {:versaoAtual} && vigente = true',
      params: { competenciaId, versaoAtual },
      $autoCancel: false,
    }),
};

// ── Histórico Recebimentos ────────────────────────────────────────────────
// SMART HEADER — CORREÇÃO DE ATUALIZAÇÃO FINANCEIRA (2026-08-29): ledger
// por lançamento, espelhando `historicoPagamentos` acima — sem ele,
// "Recebido Hoje" não tinha como distinguir um recebimento de HOJE contra
// um registro agregado criado em outro dia (causa raiz documentada em
// `FinanceiroProvider.js`).

const COL_HIST_REC = 'historico_recebimentos';

export const historicoRecebimentos = {
  listar: (limite = 200, opcoes = {}) =>
    listaLimitada(COL_HIST_REC, limite, { $autoCancel: false, ...opcoes }),

  listarPorRecebimento: (recebimentoId) =>
    pb.collection(COL_HIST_REC).getFullList({
      filter: pb.filter('recebimento_id = {:recebimentoId}', { recebimentoId }),
      $autoCancel: false,
    }),

  criar: (payload) =>
    pb.collection(COL_HIST_REC).create(payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_HIST_REC).delete(id, { $autoCancel: false }),
};

// ── Adiantamentos ─────────────────────────────────────────────────────────────

const COL_ADIANT = 'adiantamentos';

export const adiantamentos = {
  listarPaginado: (page = 1, perPage = 20, opcoes = {}) =>
    paginado(COL_ADIANT, page, perPage, { expand: 'cuidadora_id', $autoCancel: false, ...opcoes }),

  listar: (limite = 500, opcoes = {}) =>
    listaLimitada(COL_ADIANT, limite, { $autoCancel: false, ...opcoes }),

  contarNoMes: (cuidadoraId, startStr, endStr) =>
    contar(COL_ADIANT, {
      filter: 'cuidadora_id = {:cuidadoraId} && data >= {:inicio} && data <= {:fim}',
      params: { cuidadoraId, inicio: startStr + ' 00:00:00', fim: endStr + ' 23:59:59' },
      $autoCancel: false,
    }),

  /** Conta adiantamentos em um período (sem filtro de cuidadora). */
  contarNoPeriodo: (startStr, endStr) =>
    contar(COL_ADIANT, {
      filter: 'data >= {:inicio} && data <= {:fim}',
      params: { inicio: startStr + ' 00:00:00', fim: endStr + ' 23:59:59' },
      $autoCancel: false,
    }),

  buscarDuplicado: (cuidadoraId, startStr, endStr) =>
    primeiro(COL_ADIANT, {
      filter: 'cuidadora_id = {:cuidadoraId} && data >= {:inicio} && data <= {:fim}',
      params: { cuidadoraId, inicio: startStr + ' 00:00:00', fim: endStr + ' 23:59:59' },
      $autoCancel: false,
    }),

  criar: (payload) =>
    pb.collection(COL_ADIANT).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_ADIANT).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_ADIANT).delete(id, { $autoCancel: false }),
};

// ── Despesas ──────────────────────────────────────────────────────────────────

const COL_DESP = 'despesas';

export const despesas = {
  listarPaginado: (page = 1, perPage = 20, opcoes = {}) =>
    paginado(COL_DESP, page, perPage, { $autoCancel: false, ...opcoes }),

  listarPorPeriodo: (startDate, endDate) =>
    listaLimitada(COL_DESP, 2000, {
      filter: 'data >= {:inicio} && data <= {:fim}',
      params: { inicio: startDate + ' 00:00:00', fim: endDate + ' 23:59:59' },
      sort: 'data',
      $autoCancel: false,
    }),

  criar: (payload) =>
    pb.collection(COL_DESP).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_DESP).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_DESP).delete(id, { $autoCancel: false }),
};

// ── Config Faturamento ────────────────────────────────────────────────────────

const COL_CFG_FAT = 'config_faturamento';

export const configFaturamento = {
  buscar: () =>
    primeiro(COL_CFG_FAT, { $autoCancel: false }),

  listar: (opcoes = {}) =>
    listaLimitada(COL_CFG_FAT, 10, { $autoCancel: false, ...opcoes }),

  /** Busca configs de faturamento de múltiplos contratos em 1 req. */
  listarPorContratos: (filterStr) =>
    listaLimitada(COL_CFG_FAT, 100, { filter: filterStr, sort: '-created', $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_CFG_FAT).update(id, payload, { $autoCancel: false }),

  criar: (payload) =>
    pb.collection(COL_CFG_FAT).create(payload, { $autoCancel: false }),
};

// ── Centros de Custo ──────────────────────────────────────────────────────────

const COL_CC = 'centros_custo';

export const centrosCusto = {
  listar: (opcoes = {}) =>
    listaLimitada(COL_CC, 200, { sort: 'nome', $autoCancel: false, ...opcoes }),

  criar: (payload) =>
    pb.collection(COL_CC).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_CC).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_CC).delete(id, { $autoCancel: false }),
};

// ── Competências ──────────────────────────────────────────────────────────────

const COL_COMP = 'competencias';

export const competencias = {
  // EPIC-FIN-003: corrigido de 'sort: -mes' — competencias nunca teve campo
  // `mes` (a entidade usa data_inicio/data_fim); o sort antigo não tinha
  // efeito algum (PocketBase ignora chave de sort inexistente). Nenhum
  // consumidor dependia da ordem anterior (ausência de ordenação real).
  listar: (opcoes = {}) =>
    listaLimitada(COL_COMP, 100, { sort: '-data_inicio', $autoCancel: false, ...opcoes }),

  // EPIC-FIN-003: usado por competenciaService.buscar()
  buscarPorId: (id) =>
    pb.collection(COL_COMP).getOne(id, { $autoCancel: false }),

  criar: (payload) =>
    pb.collection(COL_COMP).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_COMP).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_COMP).delete(id, { $autoCancel: false }),
};

// ── Snapshots de Competência (TASK-FIN-023) ──────────────────────────────────

const COL_CS = 'competencia_snapshots';

// TASK-FIN-023: propositalmente SEM `atualizar()` — o Snapshot é imutável por
// desenho (reforçado também por `updateRule: null` na collection). A única
// forma de "corrigir" um snapshot é gerar uma nova versão via
// competenciaSnapshotService.gerarSnapshotCompetencia(); nunca editar uma já
// existente.
export const competenciaSnapshots = {
  listar: (opcoes = {}) =>
    listaLimitada(COL_CS, 200, { sort: '-versao', $autoCancel: false, ...opcoes }),

  buscarPorId: (id) =>
    pb.collection(COL_CS).getOne(id, { $autoCancel: false }),

  criar: (payload) =>
    pb.collection(COL_CS).create(payload, { $autoCancel: false }),

  // TASK-FIN-023: usado por competenciaSnapshotService para decidir o
  // próximo número de versão (última + 1) — nunca reaproveita nem sobrescreve.
  buscarUltimaVersao: (competenciaId) =>
    primeiro(COL_CS, {
      filter: 'competencia_id = {:competenciaId}',
      params: { competenciaId },
      sort: '-versao',
      $autoCancel: false,
    }),

  // 2026-07-20 (regra de exclusão física da Competência): existência de
  // Snapshot também conta como vínculo — um Snapshot já gerado é, por
  // definição, um artefato oficial da apuração (mesmo que a Geração
  // Financeira ainda não tenha rodado), e sua imutabilidade (ver nota acima)
  // ficaria quebrada se a Competência-mãe pudesse ser apagada por baixo dele.
  contarPorCompetencia: (competenciaId) =>
    contar(COL_CS, {
      filter: 'competencia_id = {:competenciaId}',
      params: { competenciaId },
      $autoCancel: false,
    }),
};
