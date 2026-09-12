/**
 * hooks/useSmartHeaderData.js
 *
 * Único hook que conhece Providers + SmartHeaderEngine (Fase 3). A partir
 * da Fase 4, também é o único ponto React que observa mudanças — mas SEM
 * saber como cada Provider decide que precisa mudar. O hook só conhece
 * `providerObservables.<nome>.{subscribe,refresh,invalidate,getSnapshot}`
 * (barrel `@/lib/smartHeader/providers`) — nunca importa `eventBus` nem
 * `@/lib/domainEvents`. Se um Provider está ligado a um evento de domínio
 * (hoje: só CoverageProvider — ver seu cabeçalho) ou não está ligado a
 * nenhum (FinanceiroProvider/AlertProvider/QuoteProvider, ver os
 * cabeçalhos deles), este hook se comporta exatamente igual: "quando essa
 * fatia notificar, atualizo só essa fatia".
 *
 * Atualização por fatia (não por busca completa): cada Provider notifica
 * a MUDANÇA DELE, e só a fatia correspondente de `dadosBrutos` é
 * substituída — os outros 3 Providers não são tocados. É o que faz "evento
 * financeiro → só os widgets financeiros mudam" ser verdade na prática, e
 * não só uma intenção da arquitetura.
 */
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { providerObservables } from '@/lib/smartHeader/providers';
import { montarSmartHeader } from '@/lib/smartHeader/SmartHeaderEngine';

const VIEWMODEL_VAZIO = Object.freeze({
  widgets: [], temAlertaCritico: false, mode: 'rotacao', speedMs: 8000, animation: 'fade', enabled: true,
  fixedMessages: [], // Fase 5.2, Etapa 3
});

// Fase 5, Etapa 2/9 — viewmodel usado quando o Smart Header está desligado
// globalmente. `widgets: []` é o que faz `SmartHeader.jsx` não renderizar
// nada (mesma condição RB-005 já usada para "sem widget"), preservando o
// placeholder vazio do layout (Fase 2 — grid `1fr auto 1fr`).
const VIEWMODEL_DESLIGADO = Object.freeze({
  widgets: [], temAlertaCritico: false, mode: 'rotacao', speedMs: 8000, animation: 'fade', enabled: false,
  fixedMessages: [], // Fase 5.2, Etapa 3
});

// Nome da fatia (chave em `dadosBrutos`) que cada Provider observável
// alimenta — só usado dentro deste hook, não é um conceito que vaza para
// fora (SmartHeaderEngine continua recebendo o mesmo shape de sempre).
function aplicarFatia(prev, chave, valor) {
  const base = prev ?? {};
  switch (chave) {
    case 'coverage':
      return { ...base, coverageMetrics: valor };
    case 'financeiro':
      // SMART HEADER — CORREÇÃO DE ATUALIZAÇÃO FINANCEIRA (2026-08-29):
      // `aReceber`/`aPagar` (novos widgets de saldo pendente) chegam na
      // MESMA fatia `financeiro` — mesmo Provider, mesma notificação —
      // então não precisam de uma chave própria em `chaves`/`providerObservables`.
      return {
        ...base,
        recebimentosHoje: valor?.recebimentosHoje,
        pagamentosHoje: valor?.pagamentosHoje,
        aReceber: valor?.aReceber,
        aPagar: valor?.aPagar,
      };
    case 'alertas':
      return { ...base, alertasCriticos: valor };
    case 'quotes':
      return { ...base, frasesInstitucionais: valor };
    case 'aniversarios':
      return { ...base, aniversariantesHoje: valor };
    default:
      return base;
  }
}

export function useSmartHeaderData() {
  const { role } = useAuth();
  const { preferences } = usePreferences();
  // Fase 5, Etapa 2 — ON/OFF global. `!== false` preserva o comportamento
  // atual (ligado) para quem ainda não tem essa chave persistida.
  const enabled = preferences.smartHeader?.enabled !== false;
  const [dadosBrutos, setDadosBrutos] = useState(null);
  const [loading, setLoading] = useState(true);
  const fraseIndiceRef = useRef(0);
  const [fraseIndice, setFraseIndice] = useState(0);
  const montadoRef = useRef(true);

  useEffect(() => () => { montadoRef.current = false; }, []);

  useEffect(() => {
    montadoRef.current = true;

    // ── Fase 5, Etapa 9 — desligado: não observa nenhum Provider ──────────
    // Nem `subscribe()` nem `refresh()` são chamados — zero IO, zero timer,
    // zero recálculo enquanto o Smart Header estiver desligado. Isso é
    // reforçado (não substituído) pelo curto-circuito equivalente dentro de
    // `SmartHeaderEngine.montarSmartHeader()`, que também nunca resolve
    // widgets quando `enabled:false` — defesa em duas camadas.
    if (!enabled) {
      setLoading(false);
      return undefined;
    }

    setLoading(true);

    const chaves = ['coverage', 'financeiro', 'alertas', 'quotes', 'aniversarios'];
    let pendentes = chaves.length;
    const marcarPronto = () => {
      pendentes -= 1;
      if (pendentes <= 0 && montadoRef.current) setLoading(false);
    };

    // Assina ANTES de buscar — nenhuma notificação (inclusive a da busca
    // inicial) pode ser perdida por uma corrida entre subscribe/refresh.
    const unsubs = chaves.map(chave =>
      providerObservables[chave].subscribe(valor => {
        if (!montadoRef.current) return;
        setDadosBrutos(prev => aplicarFatia(prev, chave, valor));
      })
    );

    Promise.all(
      chaves.map(chave => providerObservables[chave].refresh().finally(marcarPronto))
    );

    return () => unsubs.forEach(fn => fn?.());
  }, [enabled]);

  // Refresh manual de todas as fatias — exposto para um botão "atualizar
  // agora" futuro; não é usado para atualização automática (essa vem só
  // das notificações de subscribe() acima).
  const refresh = useCallback(() => {
    return Promise.all([
      providerObservables.coverage.refresh(),
      providerObservables.financeiro.refresh(),
      providerObservables.alertas.refresh(),
      providerObservables.quotes.refresh(),
      providerObservables.aniversarios.refresh(),
    ]);
  }, []);

  const avancarFrase = useCallback(() => {
    fraseIndiceRef.current += 1;
    setFraseIndice(fraseIndiceRef.current);
  }, []);

  const resultado = useMemo(() => {
    // Etapa 9 — desligado: nem chama o motor (nada para recalcular).
    if (!enabled) return VIEWMODEL_DESLIGADO;
    if (!dadosBrutos) return null;
    const r = montarSmartHeader({
      dadosBrutos: { ...dadosBrutos, fraseIndice },
      preferencias: preferences.smartHeader,
      role,
    });
    return r.ok ? r.dados : null;
  }, [enabled, dadosBrutos, fraseIndice, preferences.smartHeader, role]);

  return { ...(resultado ?? VIEWMODEL_VAZIO), loading: enabled ? loading : false, refresh, avancarFrase };
}

export default useSmartHeaderData;
