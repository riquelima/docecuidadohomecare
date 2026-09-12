/**
 * realtimeFoundation/RealtimeFoundation.js
 *
 * FASE 4 — REALTIME FOUNDATION (Night Shift, 26/08/2026).
 *
 * Fundação reutilizável e previsível sobre o SDK Realtime do PocketBase
 * (`pocketbase@0.27.0`, comportamento verificado diretamente em
 * `node_modules/pocketbase/dist/pocketbase.es.mjs` — não por suposição).
 * Fluxo alvo (diretiva #1):
 *
 *   PocketBase → Realtime → Realtime Foundation → Evento de Domínio/Invalidação
 *   → Cache → Refetch/Recompute → UI
 *
 * NÃO TRATAR REALTIME COMO FONTE DE VERDADE (diretiva #2): esta classe
 * despacha o payload bruto do PocketBase para os handlers registrados,
 * mas não interpreta, cacheia nem projeta esse payload como "estado
 * atual" — decidir o que fazer com o evento (tipicamente: invalidar +
 * refazer a busca) é responsabilidade do CONSUMIDOR (ver `sequenceGuard.js`
 * para o utilitário que protege esse refetch contra respostas fora de
 * ordem — política validada na POC4).
 *
 * NÃO CRIAR UMA SEGUNDA INFRAESTRUTURA CONCORRENTE (diretiva #4): esta é
 * a ÚNICA camada no repositório com acesso a `pocketbaseClient.js` para
 * fins de subscribe/unsubscribe Realtime — auditoria da Fase 4 confirmou
 * zero uso de `pb.collection().subscribe()`/`pb.realtime.*` em produção
 * antes deste módulo (greenfield). O `DomainEventBus`
 * (`@/lib/domainEvents`) continua sendo o barramento de eventos internos
 * da aplicação — esta classe não o substitui nem compete com ele; ela é
 * a fonte de sinais EXTERNOS (PocketBase) que, a partir da Fase 5, algum
 * consumidor poderá opcionalmente traduzir em eventos de domínio.
 *
 * NÃO CONECTAR DOMÍNIOS AINDA (diretiva #16): esta fase entrega só a
 * infraestrutura. Nenhum motor (Financeiro/Escalas/Alertas/Dashboard/
 * Smart Header) é assinado por este arquivo — isso é Fase 5.
 *
 * GARANTIAS DESTA CLASSE:
 *   - Idempotência: `subscribe()` com o MESMO handler para o MESMO
 *     tópico não duplica listener (mesma técnica de `Set` do
 *     `DomainEventBus` — Fase 2).
 *   - Isolamento de erro: um handler que lança exceção NUNCA impede os
 *     demais handlers do mesmo tópico, nem quebra a Foundation.
 *   - Limpeza total em `cleanupForLogout()` — nunca deixa subscrição de
 *     um usuário anterior ativa (diretiva #6/#10).
 *   - Observabilidade sem dados sensíveis — ver `logger.js`.
 *   - `autoCancellation` do SDK NUNCA é tocada globalmente por esta
 *     classe (diretiva #3 — risco elevado pela POC3); quando uma opção
 *     precisar desabilitar auto-cancel, use `$autoCancel:false` por
 *     requisição (mesmo padrão já usado em `AuthContext.jsx`), nunca
 *     `pb.autoCancellation(false)` global.
 */

import { ESTADOS_CONEXAO } from './connectionState';
import {
  logConectado,
  logDesconectado,
  logReconectando,
  logSubscribe,
  logUnsubscribe,
  logEventoRecebido,
  logEventoRejeitado,
  logErroHandler,
  logCleanup,
  logAviso,
} from './logger';
import pocketbaseClientPadrao from '@/lib/pocketbaseClient';

// Tópico especial do protocolo SSE do PocketBase — o servidor emite este
// evento em toda conexão E reconexão bem-sucedida (o SDK usa isso
// internamente para capturar `clientId`). Subscrever a ele publicamente é
// o único hook equivalente a um "onConnect" disponível na SDK 0.27 — o
// `RealtimeService.onDisconnect` cobre a metade "desconectou" do ciclo,
// `PB_CONNECT` cobre a metade "conectou/reconectou".
const TOPICO_CONEXAO = 'PB_CONNECT';

class RealtimeFoundation {
  /**
   * @param {import('pocketbase').default} [pbClient] — por padrão, o
   *   singleton `pocketbaseClient.js` já usado pelo resto da aplicação
   *   (`AuthContext`, services). Parâmetro existe só para testes.
   */
  constructor(pbClient = pocketbaseClientPadrao) {
    this._pb = pbClient;

    /**
     * chave (`${collectionName}::${topic}`) → {
     *   handlers: Set<Function>,
     *   sdkUnsubscribe: (() => Promise<void>) | null,
     *   pendente: Promise|null,
     *   collectionName, topic,
     * }
     * @type {Map<string, object>}
     */
    this._registro = new Map();

    this._estadoConexao = ESTADOS_CONEXAO.DESCONECTADO;
    this._listenersConexao = new Set();
    this._jaConectouAlgumaVez = false;

    this._sdkConexaoUnsubscribe = null;
    this._sdkDisconnectHookAnterior = null;
    this._cleanupCount = 0;
  }

  // ── Estado de conexão ──────────────────────────────────────────────────

  /** @returns {string} — um de ESTADOS_CONEXAO */
  getConnectionState() {
    return this._estadoConexao;
  }

  /**
   * @param {(novoEstado: string, estadoAnterior: string) => void} handler
   * @returns {() => void} — cleanup
   */
  onConnectionChange(handler) {
    if (typeof handler !== 'function') return () => {};
    this._listenersConexao.add(handler);
    return () => this._listenersConexao.delete(handler);
  }

  _mudarEstado(novoEstado) {
    if (novoEstado === this._estadoConexao) return;
    const anterior = this._estadoConexao;
    this._estadoConexao = novoEstado;

    if (novoEstado === ESTADOS_CONEXAO.CONECTADO) logConectado();
    else if (novoEstado === ESTADOS_CONEXAO.DESCONECTADO) logDesconectado();
    else if (novoEstado === ESTADOS_CONEXAO.RECONECTANDO) logReconectando();

    for (const listener of this._listenersConexao) {
      try {
        listener(novoEstado, anterior);
      } catch (err) {
        logAviso('Erro em listener de onConnectionChange', { erro: err?.message });
      }
    }
  }

  /**
   * Registra (uma única vez por instância) o monitor de conexão:
   *   - `pb.realtime.onDisconnect` → RECONECTANDO (se ainda há
   *     subscrições ativas — reconexão automática do SDK em andamento)
   *     ou DESCONECTADO (se não sobrou nenhuma — cleanup limpo).
   *   - subscrição ao tópico `PB_CONNECT` → CONECTADO.
   * Encadeia (nunca substitui) um `onDisconnect` pré-existente, caso
   * algum outro código já o tenha configurado.
   */
  _garantirMonitorConexao() {
    if (this._sdkConexaoUnsubscribe || this._monitorPendente) return;

    const hookAnterior = this._pb.realtime.onDisconnect;
    this._sdkDisconnectHookAnterior = typeof hookAnterior === 'function' ? hookAnterior : null;

    this._pb.realtime.onDisconnect = (subscricoesAtivas) => {
      try {
        this._sdkDisconnectHookAnterior?.(subscricoesAtivas);
      } catch (_) {
        /* hook de terceiros — não deixamos ele derrubar o nosso */
      }
      const aindaHaSubscricoes = Array.isArray(subscricoesAtivas) && subscricoesAtivas.length > 0;
      this._mudarEstado(aindaHaSubscricoes ? ESTADOS_CONEXAO.RECONECTANDO : ESTADOS_CONEXAO.DESCONECTADO);
    };

    this._monitorPendente = true;
    this._pb.realtime
      .subscribe(TOPICO_CONEXAO, () => {
        this._jaConectouAlgumaVez = true;
        this._mudarEstado(ESTADOS_CONEXAO.CONECTADO);
      })
      .then((unsub) => {
        this._sdkConexaoUnsubscribe = unsub;
        this._monitorPendente = false;
      })
      .catch((err) => {
        this._monitorPendente = false;
        logAviso('Falha ao registrar monitor de conexão (PB_CONNECT)', { erro: err?.message });
      });
  }

  // ── Subscribe / Unsubscribe ─────────────────────────────────────────────

  /**
   * Assina um tópico de uma collection do PocketBase.
   *
   * @param {string}   collectionName — ex.: 'pagamentos'
   * @param {string}   topic          — ex.: '*' (toda a collection) ou um
   *                                    ID de registro específico. Prefira
   *                                    o mais específico possível
   *                                    (diretiva #11) — subscrever `'*'`
   *                                    sem necessidade não é proibido pela
   *                                    Foundation, mas deve ser evitado
   *                                    pelo consumidor quando o SDK/regras
   *                                    da collection permitirem filtro.
   * @param {(payload: {action:string, record:object}) => void} handler
   * @param {import('pocketbase').SendOptions} [options] — repassado
   *   integralmente ao SDK (ex.: `{ query: { filter: '...' } }` para
   *   subscrição filtrada, quando suportado pela collection).
   * @returns {() => void} — função de cleanup (chame no unmount/logout)
   */
  subscribe(collectionName, topic, handler, options) {
    if (typeof handler !== 'function') {
      logAviso('subscribe() chamado sem handler válido', { collectionName, topic });
      return () => {};
    }
    if (!collectionName || !topic) {
      logAviso('subscribe() requer collectionName e topic', { collectionName, topic });
      return () => {};
    }

    this._garantirMonitorConexao();

    const chave = `${collectionName}::${topic}`;
    let entrada = this._registro.get(chave);

    if (!entrada) {
      entrada = { handlers: new Set(), sdkUnsubscribe: null, pendente: null, collectionName, topic };
      this._registro.set(chave, entrada);
    }

    if (entrada.handlers.has(handler)) {
      // Idempotência (diretiva #14): subscribe(); subscribe(); com o MESMO
      // handler não deve produzir listener duplicado — mesma técnica de
      // Set já validada no DomainEventBus (Fase 2).
      logAviso('subscribe() ignorado — handler já registrado para este tópico', { collectionName, topic });
      return () => this._removerHandler(chave, handler);
    }

    entrada.handlers.add(handler);
    logSubscribe(collectionName, topic, entrada.handlers.size);

    if (this._estadoConexao === ESTADOS_CONEXAO.DESCONECTADO) {
      this._mudarEstado(this._jaConectouAlgumaVez ? ESTADOS_CONEXAO.RECONECTANDO : ESTADOS_CONEXAO.CONECTANDO);
    }

    if (!entrada.sdkUnsubscribe && !entrada.pendente) {
      // Primeiro handler para esta chave: registra de verdade no SDK.
      // Handlers seguintes para a MESMA chave reaproveitam esta única
      // subscrição SDK (o SDK real também aceita múltiplos listeners
      // para o mesmo tópico sem round-trip adicional ao servidor).
      const dispatcher = (payload) => this._despachar(chave, payload);
      entrada.pendente = this._pb
        .collection(collectionName)
        .subscribe(topic, dispatcher, options)
        .then((sdkUnsub) => {
          entrada.sdkUnsubscribe = sdkUnsub;
          entrada.pendente = null;
        })
        .catch((err) => {
          entrada.pendente = null;
          logAviso('Falha ao subscrever no SDK do PocketBase', { collectionName, topic, erro: err?.message });
        });
    }

    return () => this._removerHandler(chave, handler);
  }

  async _removerHandler(chave, handler) {
    const entrada = this._registro.get(chave);
    if (!entrada) return;

    const existia = entrada.handlers.delete(handler);
    if (!existia) return;
    logUnsubscribe(entrada.collectionName, entrada.topic, entrada.handlers.size);

    if (entrada.handlers.size === 0) {
      // Espera um subscribe() ainda em voo terminar antes de desfazer —
      // evita a corrida "unsubscribe vence a resolução do subscribe" e
      // deixar um listener órfão registrado no SDK.
      if (entrada.pendente) {
        try {
          await entrada.pendente;
        } catch (_) {
          /* já logado no catch original */
        }
      }
      // Só remove do registro DEPOIS do await acima — se um novo
      // subscribe() chegou nesse meio tempo, ele já reaproveitou a
      // entrada existente (handlers.size voltou a ser > 0) e não deve
      // ser removida por baixo dele.
      if (entrada.handlers.size > 0) return;
      this._registro.delete(chave);
      try {
        if (entrada.sdkUnsubscribe) await entrada.sdkUnsubscribe();
        else await this._pb.collection(entrada.collectionName).unsubscribe(entrada.topic);
      } catch (err) {
        logAviso('Falha ao desfazer subscrição no SDK', {
          collectionName: entrada.collectionName,
          topic: entrada.topic,
          erro: err?.message,
        });
      }
    }
  }

  _despachar(chave, payload) {
    const entrada = this._registro.get(chave);
    if (!entrada || entrada.handlers.size === 0) {
      logEventoRejeitado(chave);
      return;
    }

    const acao = payload?.action;
    const registroId = payload?.record?.id;
    logEventoRecebido(entrada.collectionName, entrada.topic, acao, registroId);

    // Isolamento de erro (diretiva #13): um handler quebrado nunca derruba
    // a Foundation nem impede os demais handlers do mesmo tópico.
    for (const handler of entrada.handlers) {
      try {
        handler(payload);
      } catch (err) {
        logErroHandler(entrada.collectionName, entrada.topic, err);
      }
    }
  }

  // ── Limpeza total (logout / troca de usuário) ───────────────────────────

  /**
   * Desfaz TODAS as subscrições ativas e reseta o estado de conexão.
   * Chamada obrigatória em: logout explícito, sessão inválida detectada,
   * troca de usuário (cleanup + próximo `subscribe()` inicia um contexto
   * novo do zero — nunca herda subscrição do usuário anterior).
   * Idempotente: chamar mais de uma vez seguida é seguro (vira no-op).
   */
  async cleanupForLogout() {
    this._cleanupCount += 1;

    const chaves = Array.from(this._registro.keys());
    for (const chave of chaves) {
      const entrada = this._registro.get(chave);
      if (!entrada) continue;
      if (entrada.pendente) {
        try {
          await entrada.pendente;
        } catch (_) {
          /* já logado */
        }
      }
      this._registro.delete(chave);
      try {
        if (entrada.sdkUnsubscribe) await entrada.sdkUnsubscribe();
        else await this._pb.collection(entrada.collectionName).unsubscribe(entrada.topic);
      } catch (_) {
        /* melhor esforço — não bloquear logout por falha de rede na limpeza */
      }
    }

    if (this._sdkConexaoUnsubscribe) {
      try {
        await this._sdkConexaoUnsubscribe();
      } catch (_) {
        /* idem */
      }
      this._sdkConexaoUnsubscribe = null;
    }

    // Restaura o onDisconnect anterior (se havia) — nunca deixa um hook
    // nosso "pendurado" apontando pra um registro já esvaziado.
    this._pb.realtime.onDisconnect = this._sdkDisconnectHookAnterior || undefined;
    this._sdkDisconnectHookAnterior = null;
    this._monitorPendente = false;
    this._jaConectouAlgumaVez = false;

    this._mudarEstado(ESTADOS_CONEXAO.DESCONECTADO);
    logCleanup(this._cleanupCount);
  }

  // ── Diagnóstico ──────────────────────────────────────────────────────────

  /**
   * @returns {{estadoConexao:string, totalTopicos:number, totalHandlers:number, cleanups:number, topicos:Object<string,number>}}
   */
  getStats() {
    const stats = {
      estadoConexao: this._estadoConexao,
      totalTopicos: 0,
      totalHandlers: 0,
      cleanups: this._cleanupCount,
      topicos: {},
    };
    for (const [chave, entrada] of this._registro) {
      stats.totalTopicos += 1;
      stats.totalHandlers += entrada.handlers.size;
      stats.topicos[chave] = entrada.handlers.size;
    }
    return stats;
  }
}

export default RealtimeFoundation;
export { ESTADOS_CONEXAO } from './connectionState';
