/**
 * providers/AlertProvider.js
 *
 * Busca os alertas críticos consolidados (widget `alertas`). Fonte: AlertEngine
 * (`lib/alertEngine/AlertEngine.js`) — motor puro que consolida/prioriza o
 * que cada motor de origem já decidiu ser um alerta (ver cabeçalho daquele
 * arquivo). Este Provider é o único responsável por reunir o `porFonte` que
 * o AlertEngine espera e por chamar `filtrarCriticos`.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * GATE FINAL GL-002-R1 (21/08/2026) — fonte 'alertas' ligada
 *
 * Arquitetura-alvo confirmada nesta rodada: PocketBase → coleção `alertas`
 * → fonte canônica → Central de Alertas / Badge do Header / Smart Header.
 * Até aqui só a Central de Alertas (`AlertasPage.jsx`) e o badge crítico do
 * header (`useHeaderStatusCounts`/`alertasService.contarAtivosPorTipo`)
 * liam a coleção `alertas` — o Smart Header (este Provider) nunca lia nada,
 * `porFonte` era sempre `{}` e `buscarAlertasCriticos()` sempre devolvia
 * `[]`, independente do estado real de `alertas`. Isso NÃO era um bug
 * introduzido agora — era uma fronteira de implementação incompleta,
 * documentada desde a Fase 2 (ver histórico de comentários abaixo) — mas
 * deixava de existir a convergência que a Central/Badge já tinham.
 *
 * Corrigido da forma mais mínima possível: `buscarAlertasCriticos()` agora
 * consulta `alertasService.listarAtivos()` (mesma função já usada pela
 * Central de Alertas) e classifica cada registro via
 * `lib/alertEngine/tiposAlerta.js` (extraído do `typeConfig` que já existia
 * em `AlertasPage.jsx` — mesmos `label`/`tone`, fonte única, nenhuma regra
 * de severidade nova inventada). O resultado alimenta a fonte 'alertas' do
 * AlertEngine (`AlertEngine.js`, `FONTES_SUPORTADAS`) — o AlertEngine
 * continua sendo só o consolidador/priorizador puro, sem 2ª fonte de estado
 * concorrente: a única leitura de estado bruto é esta, direto da coleção.
 *
 * As demais fontes (coverage/escala/financeiro/documento) permanecem NÃO
 * POPULADAS — nenhuma delas tem hoje uma decisão de negócio confirmada
 * sobre o que conta como severidade "crítica" para aquele motor (inventar
 * esse limiar aqui violaria a Decisão Arquitetural do AlertEngine, que
 * proíbe recalcular regra de negócio fora do motor de origem). Isso segue
 * seguro e não bloqueia o Smart Header: cada fonte ausente é tratada como
 * `[]` (RB-008), e a fonte 'alertas' agora populada já é suficiente para o
 * AlertWidget refletir a MESMA realidade que a Central/Badge mostram hoje.
 *
 *   coverage    — NÃO POPULADO. "Pacientes sem cobertura hoje" já tem
 *                 widget dedicado (CoberturaProvider/CoberturaWidget, DA-001);
 *                 usar o mesmo dado aqui como "alerta crítico" duplicaria a
 *                 exibição sem uma regra clara de "quando isso vira crítico"
 *                 — decisão em aberto, não assumida.
 *   escala      — NÃO POPULADO. Ver nota em AlertEngine.js: hoje se
 *                 sobreporia ao que 'coverage' já representa. (A parte
 *                 operacional deste conceito — `escala_sem_cobertura` — já
 *                 está coberta indiretamente via a fonte 'alertas' acima,
 *                 que lê o alerta real gravado pelo hook.)
 *   financeiro  — NÃO POPULADO. financialEngine não expõe hoje uma
 *                 classificação de severidade para alertas — mas
 *                 `pagamento_cuidadora`/`recebimento_cliente`/`adiantamento`/
 *                 `margem_baixa`, quando materializados como alertas reais
 *                 na coleção, já chegam ao Smart Header via a fonte 'alertas'.
 *   documento   — NÃO POPULADO. documentEngine não foi localizado/confirmado
 *                 no repositório nesta fase. Mesma observação: `documento_
 *                 cuidadora`, quando materializado, chega via 'alertas'.
 *   contrato, pad — reservados (sem engine dedicado), ver AlertEngine.js.
 *
 * Contrato:
 *   async buscarAlertasCriticos(): Promise<Alerta[]>
 *   (array — mesmo shape que `AlertEngine.filtrarCriticos()` devolve;
 *   SmartHeaderEngine espera este array em `dadosBrutos.alertasCriticos`)
 *
 * ───────────────────────────────────────────────────────────────────────
 * FASE 4 — Atualização em Tempo Real (aditivo, `buscarAlertasCriticos`
 * acima permanece 100% inalterada nesta rodada — só o CONTEÚDO da função
 * mudou, a interface observável abaixo não).
 *
 * `invalidate()/refresh()/getSnapshot()/subscribe()` — ver
 * `createObservableCache.js`.
 *
 * ATUALIZAÇÃO — FASE 5B — SMART HEADER (Night Shift, 27/08/2026): a nota
 * acima ("NÃO conectado a nenhum evento") descrevia a Fase 4. A partir desta
 * rodada, este Provider é o consumidor escolhido para a menor fatia
 * vertical do Smart Header — diretiva do usuário priorizou Alertas em 1º
 * lugar ("1. Alertas; 2. Cobertura; 3. Financeiro..."), e este era o único
 * dos 3 Providers "prontos mas desconectados" sem NENHUMA reatividade
 * (Coverage/FinanceiroProvider já reagem a eventos de domínio in-process
 * desde a Fase 3 do Cache Foundation — ver os respectivos arquivos).
 *
 * Verificação de não-duplicação (diretiva "não duplicar subscriptions"):
 * `AlertasPage.jsx` (Central de Alertas, CHECKPOINT-08) já assina
 * `alertas`/`'*'` via `useRealtimeSubscription` — mas essa assinatura é
 * ESCOPADA AO MOUNT DA PÁGINA (existe só enquanto o usuário está na tela de
 * Alertas). O Smart Header é montado uma única vez, no shell do app
 * (`Header.jsx` → `HeaderCenterRegion.jsx` → `SmartHeader.jsx`), e fica
 * visível em toda navegação — não existia, antes desta integração, NENHUMA
 * assinatura de `alertas` viva fora da própria Central. Portanto esta não é
 * uma segunda assinatura duplicada sobre o mesmo consumidor: é a única
 * assinatura de `alertas` com escopo de aplicação inteira.
 *
 * `useRealtimeSubscription` (hook React) não se aplica aqui — este arquivo
 * é módulo puro (sem componente/lifecycle React), mesmo formato de
 * `CoverageProvider.js`/`FinanceiroProvider.js`: assina uma vez no escopo do
 * módulo, com o mesmo tratamento de HMR (`import.meta.hot.dispose`) que
 * aqueles dois já usam para eventBus. Diferença deliberada: os dois usam
 * `eventBus` (Fase 3, in-process, mesma aba) sem debounce, porque disparo é
 * sempre 1 ação humana por vez; aqui a fonte é `realtimeFoundation`
 * (PocketBase Realtime de verdade, cross-tab/cross-cliente/server-side via
 * `pb_hooks/alerta-*.pb.js` — auditado em CHECKPOINT-08 §1, múltiplos
 * alertas podem materializar em rajada) — debounce de 400ms, mesmo valor de
 * toda integração Realtime desta missão, protege contra rajada virar N
 * refetches. `invalidate()` roda síncrono a cada evento (barato,
 * idempotente — mesmo raciocínio de `invalidarCacheDashboard()` em
 * CHECKPOINT-09 §7: garante que o cache nunca fica invalidado-mas-ainda-não
 * se outro chamador — ex.: o `refresh()` manual que `useSmartHeaderData`
 * expõe — disparar durante a janela de debounce); só o `refresh()` real
 * (que de fato consulta `alertasService.listarAtivos()`) é debounced.
 *
 * Segurança: nenhuma verificação nova necessária aqui — a barreira real
 * continua sendo a RBAC de servidor da coleção `alertas` (`OP_READ`, 7
 * roles, já auditada e testada em CHECKPOINT-08); a Realtime Foundation já
 * rejeita `subscribe()` para usuário não autorizado (ver
 * `RealtimeFoundation.authorization.alertas.test.js`, reaproveitado sem
 * alteração — ver decisão de não duplicar em CHECKPOINT-10 §8). O gate
 * client-side adicional (RB-007, `WIDGET_REGISTRY.alertas.requiredModule =
 * MODULES.OPERACIONAL`, em `SmartHeaderEngine.js`) já existia e não muda.
 */

import { consolidarAlertas, filtrarCriticos } from '@/lib/alertEngine/AlertEngine';
import { severidadeParaTipoAlerta, labelParaTipoAlerta } from '@/lib/alertEngine/tiposAlerta';
import { createObservableCache } from './createObservableCache';
import * as alertasService from '@/services/alertasService';
import { realtimeFoundation } from '@/lib/realtimeFoundation';
import pb from '@/lib/pocketbaseClient';

/**
 * @returns {Promise<Array>} lista de alertas críticos consolidados — lê a
 *          coleção `alertas` (via `alertasService.listarAtivos()`, mesma
 *          fonte da Central de Alertas/badge) e filtra apenas os de
 *          severidade "critica" (ver `tiposAlerta.js`). Nunca lança —
 *          qualquer falha (rede, PocketBase indisponível) resolve para
 *          `[]`, mesma garantia de sempre.
 */
export async function buscarAlertasCriticos() {
  try {
    const ativos = await alertasService.listarAtivos();

    const alertasDaColecao = (ativos || []).map((registro) => ({
      id: registro.id,
      severidade: severidadeParaTipoAlerta(registro.tipo),
      titulo: labelParaTipoAlerta(registro.tipo),
      descricao: registro.descricao ?? null,
      rota: '/alertas',
      rotaLabel: 'Ver na Central de Alertas',
    }));

    const porFonte = {
      alertas: alertasDaColecao,
      // coverage: await ...   — aguardando decisão de negócio (ver cabeçalho)
      // escala: await ...     — aguardando decisão de negócio (ver cabeçalho)
      // financeiro: await ... — aguardando decisão de negócio (ver cabeçalho)
      // documento: await ...  — aguardando decisão de negócio (ver cabeçalho)
    };

    const consolidados = consolidarAlertas(porFonte);
    return filtrarCriticos(consolidados);
  } catch (e) {
    console.warn('[AlertProvider] falha ao consolidar alertas:', e?.message ?? e);
    return [];
  }
}

// ── Fase 4 — cache observável ────────────────────────────────────────────

const cache = createObservableCache(buscarAlertasCriticos);

export const invalidate = cache.invalidate;
export const refresh = cache.refresh;
export const getSnapshot = cache.getSnapshot;
export const subscribe = cache.subscribe;

// ── FASE 5B — SMART HEADER — Realtime Foundation (ver nota acima) ─────────
const DEBOUNCE_REFETCH_MS = 400;
let _refetchTimeoutAlertProvider = null;

function _handlerRealtimeAlertProvider() {
  cache.invalidate();
  if (_refetchTimeoutAlertProvider) clearTimeout(_refetchTimeoutAlertProvider);
  _refetchTimeoutAlertProvider = setTimeout(() => {
    _refetchTimeoutAlertProvider = null;
    cache.refresh();
  }, DEBOUNCE_REFETCH_MS);
}

let _unsubRealtimeAlertProvider = realtimeFoundation.subscribe('alertas', '*', _handlerRealtimeAlertProvider);

// ACHADO REAL (Night Shift, 27/08/2026, encontrado por auditoria antes de
// executar — não por teste falhando em produção): `AuthContext.logout()`
// chama `realtimeFoundation.cleanupForLogout()` (Fase 4), que remove esta
// assinatura do registro interno da Realtime Foundation — "nunca deixa
// subscrição de um usuário anterior ativa" (RealtimeFoundation.js, por
// design, RBAC). Para os consumidores React já existentes nesta missão
// (AlertasPage/CoberturaView/RecebimentosPage/PagamentosPage/DashboardPage),
// isso nunca foi um problema: a troca de tela autenticada→login (e
// login→autenticada) desmonta/remonta o componente, e o `useEffect` de
// mount reassina naturalmente. `AlertProvider.js` é o PRIMEIRO consumidor
// desta missão que é um MÓDULO SINGLETON (sem componente/lifecycle React,
// ver nota acima) — sem esta correção, após qualquer logout, esta
// assinatura ficaria morta pelo resto da aba do navegador, mesmo que outro
// usuário fizesse login em seguida (login() em AuthContext.jsx é uma
// transição de SPA — `setCurrentUser(...)`, sem reload de página — o corpo
// do módulo, incluindo o subscribe() acima, só roda 1x por carregamento de
// página). Corrigido reassinando a cada mudança de `pb.authStore` (mesmo
// authStore que `AuthContext.jsx`/`RealtimeFoundation.js` já usam — nenhuma
// fonte de verdade nova): `subscribe()` com o MESMO handler é idempotente
// (RealtimeFoundation.js, "Idempotência") — reassinar quando a assinatura
// anterior AINDA está viva (ex.: authStore dispara por outro motivo que não
// logout, como refresh de token) é um no-op seguro, não uma duplicata.
const _unsubAuthChangeAlertProvider = pb.authStore.onChange(() => {
  _unsubRealtimeAlertProvider = realtimeFoundation.subscribe('alertas', '*', _handlerRealtimeAlertProvider);
});

// Mesmo mecanismo de segurança contra reassinatura duplicada em HMR já
// usado em CoverageProvider.js/FinanceiroProvider.js — ver aquele
// comentário para o porquê (dispose roda antes da reexecução do módulo).
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    _unsubRealtimeAlertProvider();
    _unsubAuthChangeAlertProvider();
    if (_refetchTimeoutAlertProvider) clearTimeout(_refetchTimeoutAlertProvider);
  });
}
