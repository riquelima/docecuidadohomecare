/**
 * providers/FinanceiroProvider.js
 *
 * Busca "Recebido hoje" / "Pago hoje" (widgets `recebimentos`/`pagamentos`)
 * e "A Receber" / "A Pagar" (widgets `aReceber`/`aPagar`).
 *
 * IMPORTANTE — por que importar `dashboardEngine/indicators.js` direto (e
 * não `gerarDashboardExecutivo` do `dashboardEngine/index.js`): aquela
 * função monta o Dashboard Executivo INTEIRO (KPIs + gráficos + alertas +
 * resumo) e exige propostas/contratos/competências/despesas/adiantamentos
 * — dados que este widget não usa. `indicadoresReceita`/`indicadoresPagamento`
 * são funções puras e independentes dentro do mesmo módulo; importar
 * diretamente reaproveita a fórmula oficial já existente sem duplicá-la e
 * sem buscar dado que não será usado. Se o time preferir expor essas
 * funções pelo barrel (`index.js`) no futuro, é só trocar o caminho do
 * import — nenhuma lógica muda.
 *
 * Contrato:
 *   async buscarFinanceiroHoje(dataRef?: Date): Promise<{recebimentosHoje:number, pagamentosHoje:number, aReceber:number, aPagar:number}|null>
 *
 * ───────────────────────────────────────────────────────────────────────
 * SMART HEADER — CORREÇÃO DE ATUALIZAÇÃO FINANCEIRA (2026-08-29)
 *
 * CAUSA RAIZ investigada e confirmada (não presumida): a reatividade em si
 * JÁ FUNCIONAVA (ver bloco "SYNC HARDENING" abaixo, migração feita em
 * 27/08/2026) — o problema relatado pelo usuário ("registro um pagamento e
 * o Smart Header não atualiza") não era de infraestrutura de eventos, e
 * sim de SEMÂNTICA DE DADOS: "Recebido hoje"/"Pago hoje" somavam o campo
 * CUMULATIVO (`total_recebido`/`total_pago`) dos registros agregados
 * `recebimentos_clientes`/`pagamentos_cuidadoras` filtrados por
 * `data_criacao` = hoje — ou seja, a data de CRIAÇÃO da cobrança/folha da
 * competência, não a data em que o dinheiro de fato entrou/saiu do caixa.
 * Um pagamento avulso feito HOJE contra um registro criado em outro dia
 * (o caso mais comum na operação real) nunca incrementava "Pago hoje",
 * porque o registro inteiro ficava fora do filtro de `data_criacao`.
 *
 * CORREÇÃO: "Recebido hoje"/"Pago hoje" agora somam o LANÇAMENTO
 * individual (`historico_recebimentos.valor_recebimento`/
 * `historico_pagamentos.valor_pagamento`), filtrado pela data REAL do
 * lançamento (`data_recebimento`/`data_pagamento`) — nunca mais por
 * `data_criacao` do registro agregado. `historico_pagamentos` já existia
 * (usado por `usePagamentos.registrarPagamentoAvulso`); `historico_
 * recebimentos` é novo nesta missão (migration
 * `1787700700_241_created_historico_recebimentos.js`), porque
 * `useRecebimentos.registrarRecebimento` não gravava nenhum lançamento
 * individual — só atualizava o agregado. Ambos os hooks agora gravam um
 * registro por lançamento com a data real (ver `usePagamentos.js`/
 * `useRecebimentos.js`).
 *
 * NOVO — "A Receber"/"A Pagar" (mission, itens 2-3): soma dos SALDOS
 * pendentes (`saldo_receber`/`saldo_pagar`), SEM filtro de data — reaproveita
 * `indicadoresReceita(...).pendente`/`indicadoresPagamento(...).valorPendente`
 * (mesma fórmula oficial já usada no Dashboard Executivo, nunca reimplementada
 * aqui). Como esses saldos vivem nas MESMAS duas coleções já assinadas pela
 * Realtime Foundation abaixo (`recebimentos_clientes`/`pagamentos_cuidadoras`),
 * nenhuma assinatura nova é necessária — a mesma notificação que já dispara
 * o recálculo de "hoje" também recalcula "A Receber"/"A Pagar".
 *
 * TIMEZONE-SAFE "HOJE" (mission, item de reatividade/integridade): a
 * implementação anterior comparava um limite de dia calculado em horário
 * LOCAL (`format(dataRef,'yyyy-MM-dd')`) contra um campo armazenado em UTC
 * (`new Date().toISOString()`), tratando o literal do filtro como se já
 * fosse UTC — um lançamento feito entre ~21h e 23h59 (horário de Brasília)
 * cai no dia UTC SEGUINTE e seria incorretamente excluído de "hoje" (e o
 * inverso nas primeiras horas da madrugada). `limitesDoDiaLocalEmUTC` abaixo
 * corrige isso construindo os limites 00:00:00.000/23:59:59.999 do dia
 * calendário LOCAL como objetos `Date` (cujos componentes de hora são lidos
 * em horário local pelo motor JS) e só então convertendo para o instante UTC
 * real via `toISOString()` — o mesmo formato em que `data_pagamento`/
 * `data_recebimento` já são persistidos, então a comparação de string feita
 * pelo PocketBase compara o MESMO instante em ambos os lados.
 *
 * HISTÓRICO (Fase 2 → Fase 3, preservado para contexto — ver bloco SYNC
 * HARDENING abaixo para o estado ATUAL):
 *
 * ───────────────────────────────────────────────────────────────────────
 * FASE 4 — Atualização em Tempo Real (aditivo, `buscarFinanceiroHoje`
 * acima permanece 100% inalterada).
 *
 * `invalidate()/refresh()/getSnapshot()/subscribe()` — ver
 * `createObservableCache.js` — expostos aqui pela mesma razão que nos
 * outros Providers (interface uniforme que `useSmartHeaderData` consome
 * via `providerObservables.financeiro`, sem saber que evento/coleção
 * dispara a atualização).
 *
 * HISTÓRICO (Fase 2 → Fase 3, preservado para contexto — ver bloco SYNC
 * HARDENING abaixo para o estado ATUAL):
 *
 *   `domainEvents/registry.js` lista `RecebimentoEfetuado`, `PagamentoCriado`,
 *   `PagamentoEfetuado`, `RecebimentoCriado`, `FluxoCaixaAtualizado` etc.
 *   Verificando os PONTOS DE CHAMADA reais (não só o registry, que tem
 *   entradas desatualizadas): inicialmente (Fase 2) nenhum evento
 *   financeiro disparava de verdade — Provider ficou com a interface
 *   pronta mas sem conexão. Na Fase 3 (Cache Foundation), confirmado que
 *   `usePagamentos.js`/`useRecebimentos.js` chamam
 *   `fe.publicarFluxoAtualizado({ tipo: 'PagamentoEfetuado'|
 *   'RecebimentoEfetuado', ... })` de verdade em produção — o Provider foi
 *   então conectado ao DomainEventBus nesses 2 tipos.
 *
 * ───────────────────────────────────────────────────────────────────────
 * SYNC HARDENING (Night Shift, 27/08/2026) — migração de DomainEventBus
 * para Realtime Foundation real.
 *
 * ACHADO ARQUITETURAL da missão anterior (AUDITORIA_FINAL_SINCRONIZACAO_
 * E_FINAL_GATE_2026-08-27.md, §2): a conexão via DomainEventBus (acima)
 * só reage a mutações feitas PELA PRÓPRIA aba, nesta sessão — se outro
 * usuário registrasse um pagamento/recebimento, este widget não atualizava
 * em tempo real, enquanto `RecebimentosPage.jsx`/`PagamentosPage.jsx` (que
 * já usam Realtime Foundation real desde CHECKPOINT-06/07) convergiam
 * normalmente. Classificado ARQUITETURAL, não FUNCIONAL.
 *
 * CORRIGIDO nesta missão: `eventBus.subscribe(...)` removido por completo
 * (substituição total — ver SYNC-HARDENING-01 §5, mesma justificativa do
 * `CoverageProvider.js`: toda mutação da própria sessão também passa pelo
 * PocketBase e é capturada pela Realtime Foundation, então manter os dois
 * mecanismos só adicionaria complexidade de coalescing sem ganho real).
 * Este Provider agora assina `realtimeFoundation.subscribe(...)`
 * diretamente em DUAS coleções independentes (mesmo handler, debounce
 * compartilhado):
 *
 *   `recebimentos_clientes` — mesma coleção já assinada por
 *                              `RecebimentosPage.jsx` (CHECKPOINT-06) e
 *                              `DashboardPage.jsx` (CHECKPOINT-09).
 *   `pagamentos_cuidadoras` — mesma coleção já assinada por
 *                              `PagamentosPage.jsx` (CHECKPOINT-07).
 *
 * Nenhuma coleção nova, nenhuma regra de negócio financeira nova — só a
 * origem do sinal de "algo mudou" trocou de local (eventBus) para real
 * (PocketBase via Realtime Foundation).
 *
 * MÓDULO SINGLETON — mesma correção de ciclo de vida de `AlertProvider.js`
 * (CHECKPOINT-10) e `CoverageProvider.js` (esta mesma missão): sem
 * componente/ciclo de vida React, reassina a cada `pb.authStore.onChange`
 * para sobreviver a logout/login sem reload de página.
 */

import {
  recebimentos as recebimentosSvc,
  pagamentos as pagamentosSvc,
  historicoPagamentos as historicoPagamentosSvc,
  historicoRecebimentos as historicoRecebimentosSvc,
} from '@/services/financeiroService';
import { indicadoresReceita, indicadoresPagamento } from '@/lib/dashboardEngine/indicators';
import { realtimeFoundation } from '@/lib/realtimeFoundation';
import pb from '@/lib/pocketbaseClient';
import { createObservableCache } from './createObservableCache';

/**
 * Limites 00:00:00.000/23:59:59.999 do dia calendário LOCAL de `dataRef`,
 * como instantes UTC reais (ver nota "TIMEZONE-SAFE 'HOJE'" no topo do
 * arquivo). `new Date(ano, mes, dia, h, m, s, ms)` lê/constrói os
 * componentes em horário LOCAL — só `.toISOString()`, no final, converte
 * para o instante UTC absoluto, no mesmo formato em que `data_pagamento`/
 * `data_recebimento` já são persistidos.
 */
function limitesDoDiaLocalEmUTC(dataRef) {
  const ano = dataRef.getFullYear();
  const mes = dataRef.getMonth();
  const dia = dataRef.getDate();
  const inicio = new Date(ano, mes, dia, 0, 0, 0, 0);
  const fim = new Date(ano, mes, dia, 23, 59, 59, 999);
  return { inicioISO: inicio.toISOString(), fimISO: fim.toISOString() };
}

/** Soma um campo numérico de uma lista de registros — 0 para lista vazia/campo ausente. */
function somarCampo(registros, campo) {
  return (registros || []).reduce((soma, r) => soma + (Number(r?.[campo]) || 0), 0);
}

/**
 * @param {Date} [dataRef] — padrão: hoje
 * @returns {Promise<{recebimentosHoje:number, pagamentosHoje:number, aReceber:number, aPagar:number}|null>}
 *          null em caso de falha de IO (RB-008)
 */
export async function buscarFinanceiroHoje(dataRef = new Date()) {
  try {
    const { inicioISO, fimISO } = limitesDoDiaLocalEmUTC(dataRef);
    const filtroHoje = (campo) => `${campo} >= "${inicioISO}" && ${campo} <= "${fimISO}"`;

    const [
      lancamentosPagamentoHoje,
      lancamentosRecebimentoHoje,
      todosPagamentos,
      todosRecebimentos,
    ] = await Promise.all([
      // "Pago hoje" — lançamento individual (não o agregado), filtrado pela
      // data REAL do pagamento. Coleção já existia antes desta missão.
      historicoPagamentosSvc.listar(2000, { filter: filtroHoje('data_pagamento'), $autoCancel: false }),
      // "Recebido hoje" — mesma ideia, via `historico_recebimentos` (novo
      // nesta missão — ver migration 1787700700_241).
      historicoRecebimentosSvc.listar(2000, { filter: filtroHoje('data_recebimento'), $autoCancel: false }),
      // "A Pagar" / "A Receber" — saldo pendente TOTAL, sem filtro de data
      // (mesmas duas coleções já assinadas via Realtime abaixo).
      pagamentosSvc.listar(2000, { $autoCancel: false }),
      recebimentosSvc.listar(2000, { $autoCancel: false }),
    ]);

    const pagamentosHoje = somarCampo(lancamentosPagamentoHoje, 'valor_pagamento');
    const recebimentosHoje = somarCampo(lancamentosRecebimentoHoje, 'valor_recebimento');

    // Fórmula oficial já existente (Dashboard Executivo) — nunca
    // reimplementada aqui (mission: "não criar segunda fonte de verdade").
    const { pendente: aReceber } = indicadoresReceita(todosRecebimentos);
    const { valorPendente: aPagar } = indicadoresPagamento(todosPagamentos, [], []);

    return { recebimentosHoje, pagamentosHoje, aReceber, aPagar };
  } catch (e) {
    console.warn('[FinanceiroProvider] falha de IO ao buscar financeiro do dia:', e?.message ?? e);
    return null;
  }
}

// ── Fase 4 / SYNC HARDENING — cache observável + Realtime Foundation ───────

const cache = createObservableCache(buscarFinanceiroHoje);

export const invalidate = cache.invalidate;
export const refresh = cache.refresh;
export const getSnapshot = cache.getSnapshot;
export const subscribe = cache.subscribe;

const DEBOUNCE_REFETCH_MS = 400;
let _refetchTimeoutFinanceiroProvider = null;

function _handlerRealtimeFinanceiroProvider() {
  cache.invalidate();
  if (_refetchTimeoutFinanceiroProvider) clearTimeout(_refetchTimeoutFinanceiroProvider);
  _refetchTimeoutFinanceiroProvider = setTimeout(() => {
    _refetchTimeoutFinanceiroProvider = null;
    cache.refresh();
  }, DEBOUNCE_REFETCH_MS);
}

const _FINANCEIRO_COLLECTIONS = ['recebimentos_clientes', 'pagamentos_cuidadoras'];
let _unsubsFinanceiroProvider = _FINANCEIRO_COLLECTIONS.map((colecao) =>
  realtimeFoundation.subscribe(colecao, '*', _handlerRealtimeFinanceiroProvider)
);

// ACHADO REAL — ver nota "MÓDULO SINGLETON" no topo do arquivo.
const _unsubAuthChangeFinanceiroProvider = pb.authStore.onChange(() => {
  _unsubsFinanceiroProvider = _FINANCEIRO_COLLECTIONS.map((colecao) =>
    realtimeFoundation.subscribe(colecao, '*', _handlerRealtimeFinanceiroProvider)
  );
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    for (const unsub of _unsubsFinanceiroProvider) unsub();
    _unsubAuthChangeFinanceiroProvider();
    if (_refetchTimeoutFinanceiroProvider) clearTimeout(_refetchTimeoutFinanceiroProvider);
  });
}
