/**
 * providers/CoverageProvider.js
 *
 * Fase 2 do Smart Header Center — item 4 do checklist ("Congelamento antes
 * da Fase 2"): Provider = camada de IO + composição que isola
 * SmartHeaderEngine/widgets de conhecer engines ou PocketBase diretamente
 * (DA-002, DA-003, DA-004). Único ponto do Smart Header autorizado a
 * importar `@/services/*`.
 *
 * Contrato:
 *   async buscarCoverageMetrics(dataRef?: Date): Promise<CoverageMetrics|null>
 *
 * `CoverageMetrics` é EXATAMENTE o shape que `coverageEngine.calcularMetricas()`
 * devolve — nenhuma transformação aqui, para respeitar DA-001 ("coverageEngine
 * é a única fonte de verdade... nenhum outro componente poderá recalcular
 * esses indicadores"). Este Provider só busca os dados brutos do dia
 * (pacientes ativos + atendimentos do dia) e repassa ao coverageEngine.
 *
 * Fonte da query (verificada em código real — não inventada): mesma
 * combinação de services já usada em produção por `CoberturaView.jsx` e
 * `EscalaPage.jsx` (`pacientesService.listarAtivos` + `atendimentosService.
 * listar` filtrado por data + `escalaShared.getGradeDoPaciente`), só que
 * com o período restrito a UM dia (hoje) em vez do mês — é o mesmo dado,
 * a mesma função de cálculo, outra janela de tempo.
 *
 * ───────────────────────────────────────────────────────────────────────
 * FASE 4 — Atualização em Tempo Real (aditivo, `buscarCoverageMetrics`
 * acima permanece 100% inalterada — "Não alterar Providers públicos").
 *
 * `invalidate()/refresh()/getSnapshot()/subscribe()` — ver
 * `createObservableCache.js`. `useSmartHeaderData` (hook) só conhece essas
 * 4 funções via `providerObservables.coverage` (barrel `index.js`); nunca
 * importa `eventBus`/Realtime Foundation nem sabe que evento/coleção existe.
 *
 * ───────────────────────────────────────────────────────────────────────
 * SYNC HARDENING (Night Shift, 27/08/2026) — migração de DomainEventBus
 * para Realtime Foundation real.
 *
 * ACHADO ARQUITETURAL da missão anterior (AUDITORIA_FINAL_SINCRONIZACAO_
 * E_FINAL_GATE_2026-08-27.md, §2): este Provider era conectado ao
 * DomainEventBus in-process (`eventBus.subscribe('EscalaGerada'|
 * 'PacienteEstadoAlterado', ...)`) — reage SÓ a mutações feitas pela
 * PRÓPRIA aba, nesta sessão. Se outro usuário/sessão alterasse uma escala
 * ou o estado de um paciente, este widget NÃO atualizava em tempo real —
 * só a página `CoberturaView.jsx` (que já usa Realtime Foundation real
 * desde CHECKPOINT-05) convergia. Classificado ARQUITETURAL, não FUNCIONAL
 * (nenhum dado incorreto era exibido — só uma garantia de convergência mais
 * fraca para este widget especificamente).
 *
 * CORRIGIDO nesta missão: `eventBus.subscribe(...)` removido por completo
 * (substituição total, não dual-wielding — ver SYNC-HARDENING-01 §5, "risco
 * de duplicação avaliado": manter os dois mecanismos exigiria coalescing
 * extra sem nenhum ganho, já que toda mutação da própria sessão também
 * passa pelo PocketBase e é capturada pela Realtime Foundation). Este
 * Provider agora assina `realtimeFoundation.subscribe(...)` diretamente,
 * mesmo padrão já 6x provado nesta missão (Escalas/Financeiro×2/Alertas/
 * Dashboard/AlertProvider), reaproveitando 100% a infraestrutura da Fase 4
 * — nenhuma Foundation nova, nenhum cache paralelo.
 *
 * DUAS coleções assinadas, independentes entre si (mesmo handler,
 * debounce compartilhado — uma rajada em qualquer uma das duas gera no
 * máximo 1 refetch, nunca 2):
 *
 *   `atendimentos` — mesma coleção que `CoberturaView.jsx` já assina
 *                     (CHECKPOINT-05). Escala nova/alterada muda
 *                     diretamente a cobertura do dia.
 *   `pacientes`     — achado NOVO desta missão (SYNC-HARDENING-01 §2/§3):
 *                     nem este Provider nem `CoberturaView.jsx` assinavam
 *                     esta coleção antes, apesar de
 *                     `pacientesService.listarAtivos()` (a base do cálculo
 *                     de cobertura) depender diretamente dela — confirmado
 *                     em código: `operationalStateEngine/validator.js`
 *                     grava em `pb.collection('pacientes').update(...)`
 *                     para alta/óbito/suspensão/cancelamento. Sem esta
 *                     assinatura, uma mudança de estado operacional do
 *                     paciente não convergia nem entre sessões nem na
 *                     própria sessão. Ver também o mesmo fix aplicado a
 *                     `CoberturaView.jsx` no mesmo commit desta missão.
 *
 * MÓDULO SINGLETON — mesma correção de ciclo de vida de `AlertProvider.js`
 * (CHECKPOINT-10): este Provider não tem componente/ciclo de vida React —
 * o corpo do módulo roda 1x por carregamento de página. Sem correção, a
 * assinatura morreria após qualquer `logout()` (que chama
 * `realtimeFoundation.cleanupForLogout()`) e nunca mais reassinaria, mesmo
 * que outro usuário fizesse login em seguida (SPA, sem reload). Corrigido
 * reassinando a cada `pb.authStore.onChange(...)` — mesmo mecanismo,
 * mesma justificativa de idempotência documentada em `AlertProvider.js`.
 */

import { format } from 'date-fns';
import * as pacientesSvc from '@/services/pacientesService';
import * as atendSvc from '@/services/atendimentosService';
import { getGradeDoPaciente } from '@/lib/escalaShared';
import { calcularCobertura, calcularMetricas } from '@/lib/coverageEngine';
import { realtimeFoundation } from '@/lib/realtimeFoundation';
import pb from '@/lib/pocketbaseClient';
import { createObservableCache } from './createObservableCache';

/**
 * Busca as métricas de cobertura DE HOJE (ou da data informada).
 * Fonte única: coverageEngine.calcularCobertura() → calcularMetricas().
 *
 * @param {Date} [dataRef] — padrão: hoje
 * @returns {Promise<import('../widgets/CoberturaWidget').CoverageMetrics|null>}
 *          null em caso de falha de IO (RB-008 — Provider nunca lança;
 *          widgets tratam null como "sem conteúdo")
 */
export async function buscarCoverageMetrics(dataRef = new Date()) {
  try {
    const dataStr = format(dataRef, 'yyyy-MM-dd');

    const [pacientes, atendimentos] = await Promise.all([
      pacientesSvc.listarAtivos({ $autoCancel: false }),
      atendSvc.listar(2000, {
        filter: `data >= "${dataStr} 00:00:00" && data <= "${dataStr} 23:59:59"`,
        fields: 'paciente_id,data,cuidadora_diurno_id,cuidadora_noturno_id',
        $autoCancel: false,
      }),
    ]);

    const cobertura = calcularCobertura({
      pacientes,
      atendimentosLeves: atendimentos,
      startDate: dataStr,
      endDate: dataStr,
      getGrade: getGradeDoPaciente,
    });
    if (!cobertura.ok) {
      console.warn('[CoverageProvider] calcularCobertura falhou:', cobertura.erro);
      return null;
    }

    const metricas = calcularMetricas(cobertura.dados);
    if (!metricas.ok) {
      console.warn('[CoverageProvider] calcularMetricas falhou:', metricas.erro);
      return null;
    }

    return metricas.dados;
  } catch (e) {
    console.warn('[CoverageProvider] falha de IO ao buscar cobertura do dia:', e?.message ?? e);
    return null; // RB-008 — nunca derruba o Smart Header
  }
}

// ── Fase 4 / SYNC HARDENING — cache observável + Realtime Foundation ───────

const cache = createObservableCache(buscarCoverageMetrics);

export const invalidate = cache.invalidate;
export const refresh = cache.refresh;
export const getSnapshot = cache.getSnapshot;
export const subscribe = cache.subscribe;

const DEBOUNCE_REFETCH_MS = 400;
let _refetchTimeoutCoverageProvider = null;

function _handlerRealtimeCoverageProvider() {
  cache.invalidate();
  if (_refetchTimeoutCoverageProvider) clearTimeout(_refetchTimeoutCoverageProvider);
  _refetchTimeoutCoverageProvider = setTimeout(() => {
    _refetchTimeoutCoverageProvider = null;
    cache.refresh();
  }, DEBOUNCE_REFETCH_MS);
}

const _COVERAGE_COLLECTIONS = ['atendimentos', 'pacientes'];
let _unsubsCoverageProvider = _COVERAGE_COLLECTIONS.map((colecao) =>
  realtimeFoundation.subscribe(colecao, '*', _handlerRealtimeCoverageProvider)
);

// ACHADO REAL — ver nota "MÓDULO SINGLETON" no topo do arquivo. Mesma
// correção de ciclo de vida de `AlertProvider.js` (CHECKPOINT-10):
// reassina as duas coleções a cada mudança de `pb.authStore` (idempotente
// por handler/collection, `RealtimeFoundation.subscribe()`).
const _unsubAuthChangeCoverageProvider = pb.authStore.onChange(() => {
  _unsubsCoverageProvider = _COVERAGE_COLLECTIONS.map((colecao) =>
    realtimeFoundation.subscribe(colecao, '*', _handlerRealtimeCoverageProvider)
  );
});

// FASE 2 (Event Contract Foundation, 26/08/2026), mantido nesta migração:
// dispose() roda exatamente antes da reexecução do módulo sob Vite HMR —
// cancela as assinaturas anteriores antes de reassinar. Fora do Vite dev
// (produção, testes com vitest/Node) `import.meta.hot` é `undefined`, este
// bloco vira no-op seguro.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    for (const unsub of _unsubsCoverageProvider) unsub();
    _unsubAuthChangeCoverageProvider();
    if (_refetchTimeoutCoverageProvider) clearTimeout(_refetchTimeoutCoverageProvider);
  });
}
