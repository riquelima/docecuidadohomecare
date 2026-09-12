/**
 * PreferencesContext.jsx
 *
 * Context central de preferências do Salutis Care OS.
 * Arquitetura: Option D — Configuration Engine (migration 064).
 *
 * Fluxo de dados:
 *   React → PreferencesContext → configurationEngine → services → PocketBase
 *
 * REGRA: este arquivo NÃO importa PocketBase diretamente.
 * Todo acesso a dados passa pelos services. Toda lógica de merge e cache
 * passa pelo configurationEngine.
 *
 * Fornece via usePreferences():
 *   preferences          — objeto mesclado e resolvido (user ← profile ← company ← system ← defaults)
 *   loading              — true enquanto carrega
 *   updatePreference()   — atualiza uma preferência (dot-notation path)
 *   refreshPreferences() — força reload completo do servidor
 *   defaults             — PREFERENCE_DEFAULTS para referência
 */

import React, { createContext, useContext, useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';

// ── Configuration Engine (lógica pura, sem PocketBase) ─────────────────────
import {
  PREFERENCE_DEFAULTS,
  resolveChain,
  applyThemeToDom,
  setPath,
  deepMerge,
  getCached,
  setCached,
  clearCache,
  isMigrated,
  markMigrated,
  migrateFromLocalStorage,
} from '@/lib/configurationEngine';

// ── Services (acesso aos dados) ─────────────────────────────────────────────
import { getAllSystemSettings, getOrganizationSettings, getCompanyIdentity } from '@/services/settingsService';
import { getUserPreferences, setUserPreferences, getProfilePreferences } from '@/services/preferencesService';

const PreferencesContext = createContext(null);

// ─── Bootstrap da UI (síncrono, local, sem PocketBase) ─────────────────────
// FOUC-001 (2026-07-13): lê o cache já existente (getCached/CacheManager) e
// aplica o tema imediatamente — nenhuma chamada assíncrona, nenhum acesso a
// PocketBase/services. Só decide entre "aplicar o que já está em cache" e
// "não fazer nada" (cache vazio → primeiro paint segue com PREFERENCE_DEFAULTS,
// como sempre foi).
//
// Chamado exclusivamente pelo useLayoutEffect abaixo, que garante que isso
// rode ANTES do browser pintar o primeiro frame do app autenticado — ver
// comentário do useLayoutEffect para o raciocínio de timing.
//
// Deliberadamente separado de loadPreferences() (mais abaixo): este é o
// Bootstrap da UI (rápido, síncrono, só cache local); loadPreferences() é a
// Sincronização com servidor (migração, PocketBase, resolveChain) — os dois
// fluxos não se misturam, e loadPreferences() continua podendo sobrescrever
// o que bootstrapTheme() aplicou, se o servidor tiver algo diferente.
function bootstrapTheme(userId, { setPreferences, setLoading }) {
  if (!userId) return false;
  const cached = getCached(userId);
  if (!cached) return false;
  setPreferences(cached);
  applyThemeToDom(cached.theme);
  setLoading(false);
  return true;
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export const PreferencesProvider = ({ children }) => {
  const { currentUser, role } = useAuth();
  const [preferences, setPreferences] = useState(PREFERENCE_DEFAULTS);
  const [loading, setLoading]         = useState(true);
  // Etapa 4 (Refatoração da Personalização, 2026-07-24) — identidade da
  // empresa (Nome Fantasia, Razão Social, Subtítulo, Logos, Favicon), fora
  // da cadeia de herança de `theme` (não é branding de cores/tipografia,
  // é dado institucional). companySettings (organization_settings) já era
  // buscado em loadPreferences() abaixo só para alimentar resolveChain — a
  // diferença aqui é EXPOR o resultado bruto para consumidores como
  // Sidebar.jsx (cabeçalho institucional) via este novo valor de contexto,
  // sem passar por resolveChain/PREFERENCE_DEFAULTS.
  const [companyIdentity, setCompanyIdentity] = useState({});
  const loadingRef   = useRef(false);
  const syncTimerRef = useRef(null);
  // BUG-041 (2026-07-13): fila de gravação serializada para updatePreference.
  // Ver comentário detalhado dentro de updatePreference() abaixo.
  const writeQueueRef = useRef(Promise.resolve());

  // FOUC-001 (2026-07-13): dispara o Bootstrap da UI (bootstrapTheme, acima)
  // de forma síncrona, antes do primeiro paint do browser — elimina o flash
  // do tema padrão do sistema ao dar F5 (voltando ao tema personalizado logo
  // em seguida).
  //
  // Por que useLayoutEffect e não useEffect: useLayoutEffect roda de forma
  // síncrona, logo após o DOM ser atualizado, mas ANTES do browser pintar a
  // tela. `loadPreferences()` (useEffect logo abaixo — Sincronização com
  // servidor) só roda DEPOIS do primeiro frame já ter sido pintado — era
  // essa janela entre o paint com PREFERENCE_DEFAULTS e a correção que
  // aparecia como "flash".
  //
  // currentUser.id já está disponível aqui de forma síncrona: AuthProvider
  // (contexts/AuthContext.jsx) só renderiza seus children — logo, só monta
  // PreferencesProvider — depois que o usuário já foi resolvido (ver o
  // spinner de `initialLoading` em AuthContext). Nenhuma mudança foi feita
  // em AuthContext.jsx.
  //
  // Deps vazias de propósito: só precisa rodar uma vez, no primeiro paint.
  // Troca de usuário em uma mesma sessão (login/logout sem F5) continua
  // sendo tratada exclusivamente por loadPreferences(), sem alteração.
  useLayoutEffect(() => {
    bootstrapTheme(currentUser?.id, { setPreferences, setLoading });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Carregamento e resolução ──────────────────────────────────────────────
  const loadPreferences = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;

    if (!currentUser?.id) {
      setPreferences(PREFERENCE_DEFAULTS);
      setLoading(false);
      loadingRef.current = false;
      return;
    }

    // 1. Cache local — aplica imediatamente para evitar flash visual
    const cached = getCached(currentUser.id);
    if (cached) {
      setPreferences(cached);
      applyThemeToDom(cached.theme);
      setLoading(false);
    }

    try {
      // 2. Migração única: localStorage (dc_*) → user_preferences no PocketBase
      //    Executada apenas uma vez por browser, flag dc_pref_migrated_v2
      if (!isMigrated()) {
        const legado = migrateFromLocalStorage();
        if (legado && Object.keys(legado).length > 0) {
          const existente = await getUserPreferences(currentUser.id);
          const temDados  = existente && (existente.theme || existente.sidebar || existente.menu || existente.modules);
          if (!temDados) {
            await setUserPreferences(currentUser.id, legado);
          }
        }
        markMigrated();
      }

      // 3. Busca todos os dados em paralelo via services
      const [systemSettings, companySettings, profilePrefs, userPrefs, identity] = await Promise.all([
        getAllSystemSettings(),
        getOrganizationSettings(),
        getProfilePreferences(role),
        getUserPreferences(currentUser.id),
        getCompanyIdentity(),
      ]);

      // 4. Engine resolve a cadeia de herança — sem tocar no PocketBase
      const resolved = resolveChain(systemSettings, companySettings, profilePrefs, userPrefs);

      // 5. Persiste cache, aplica tema no DOM, atualiza state
      setCached(currentUser.id, resolved);
      applyThemeToDom(resolved.theme);
      setPreferences(resolved);
      // Etapa 4 — identidade da empresa exposta crua (fora de resolveChain).
      setCompanyIdentity({
        name:        companySettings?.name || '',
        tradeName:   companySettings?.trade_name || '',
        logo:        companySettings?.logo || '',
        subtitle:    identity?.subtitle || '',
        logoCompact: identity?.logoCompact || '',
        logoSidebar: identity?.logoSidebar || '',
        favicon:     identity?.favicon || '',
      });

    } catch (e) {
      console.warn('[PreferencesContext] Falha ao carregar preferências — usando cache/defaults:', e?.message);
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [currentUser?.id, role]);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  // ── Backward compat: sync com eventos do ConfiguracoesPage ───────────────
  // ConfiguracoesPage ainda dispara eventos customizados (dc_sidebar_changed,
  // dc_header_changed, etc.) e escreve no localStorage.
  // Aqui sincronizamos essas mudanças com o PocketBase em background,
  // com debounce para agrupar mudanças rápidas (ex.: slider de cor arrastado).
  useEffect(() => {
    if (!currentUser?.id) return;

    const syncFromLocalStorage = () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        // BUG-041 (2026-07-13): este caminho gravava direto no PocketBase,
        // em paralelo com updatePreference() — as duas gravações liam o
        // "existente" concorrentemente e uma sobrescrevia a outra (ver
        // comentário em updatePreference). Encadeado na MESMA fila para
        // nunca correr ao mesmo tempo que uma gravação de preferência de
        // tabela (ou qualquer outro updatePreference).
        writeQueueRef.current = writeQueueRef.current
          .catch(() => {})
          .then(async () => {
            const legado   = migrateFromLocalStorage();
            const existente = await getUserPreferences(currentUser.id);
            // CORREÇÃO (2026-07-24 — "Resetar tudo"/prévia ao vivo apagando
            // configurações salvas): antes, `{ ...existente, ...legado }`
            // fazia um merge RASO — quando `legado.theme` existia (ex.: só
            // `dc_sidebar_color` presente no localStorage no momento, um
            // snapshot parcial), ele SUBSTITUÍA `existente.theme` por
            // inteiro, apagando primary/radius/background/font/etc. que não
            // tinham chave `dc_*` correspondente setada nesse momento.
            // `deepMerge` (mesma função que resolveChain usa) mescla campo a
            // campo — só sobrescreve o que `legado` realmente contém.
            const merged = deepMerge(existente ?? {}, legado);
            await setUserPreferences(currentUser.id, merged);

            // Recarrega e resolve para atualizar o state
            const [sys, company, profile] = await Promise.all([
              getAllSystemSettings(),
              getOrganizationSettings(),
              getProfilePreferences(role),
            ]);
            const resolved = resolveChain(sys, company, profile, merged);
            setCached(currentUser.id, resolved);
            setPreferences(resolved);
          })
          .catch((e) => {
            console.warn('[PreferencesContext] Erro ao sincronizar evento de tema:', e?.message);
          });
      }, 1200);
    };

    const eventos = [
      'dc_sidebar_changed',
      'dc_header_changed',
      'dc_help_icon_changed',
      'dc_menu_changed',
      'dc_theme_changed',
    ];
    eventos.forEach(ev => window.addEventListener(ev, syncFromLocalStorage));

    return () => {
      eventos.forEach(ev => window.removeEventListener(ev, syncFromLocalStorage));
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [currentUser?.id, role]);

  // ── updatePreference — atualiza por notação de ponto ─────────────────────
  // O engine (setPath) cria a nova cópia imutavelmente.
  // UI atualiza otimisticamente; PocketBase persiste em background.
  //
  // Exemplos:
  //   updatePreference('theme.primary', '#0F766E')
  //   updatePreference('sidebar.groups', { grupo1: true })
  //   updatePreference('modules.cuidadoras.columns', [...])
  const updatePreference = useCallback((path, value) => {
    if (!currentUser?.id) return Promise.resolve();

    // TEMPORÁRIO — INVESTIGAÇÃO (2026-07-13): rastreio de gravações de
    // preferências de tabela (relacionado ao desaparecimento intermitente
    // de templates na aba Modelos). Ativar com
    // localStorage.setItem('debug_tabelas','1'). FIM TEMPORÁRIO.
    if (typeof window !== 'undefined' && window.localStorage?.getItem('debug_tabelas') === '1' && path.includes('.tabela')) {
      console.log(`[DEBUG_TABELAS] PreferencesContext.updatePreference("${path}")`, value);
    }

    // Atualização otimista — reflete na UI imediatamente
    setPreferences(prev => {
      const next = setPath(prev, path, value);
      setCached(currentUser.id, next);
      return next;
    });

    // BUG-041 (2026-07-13): as gravações em background eram disparadas em
    // paralelo — cada chamada lia `existente` do PocketBase, aplicava
    // `setPath` e gravava de volta. Com duas chamadas concorrentes (ex.:
    // trocar o tema enquanto uma tabela persiste sortField/perPage), ambas
    // liam o mesmo estado "antes" e a gravação que terminasse por último
    // sobrescrevia o resultado da outra (lost update) — a mudança perdida
    // parecia "não persistir". Isso sempre foi possível, mas virou um
    // problema real quando `useDataTableController` passou a gravar
    // preferências a cada sort/página/perPage/busca em várias tabelas
    // simultâneas (Sprint "Infraestrutura Única de Tabelas").
    //
    // Correção: serializar as gravações numa fila (`writeQueueRef`) — cada
    // chamada só lê `existente` depois que a gravação anterior já
    // terminou, eliminando a janela de leitura-escrita concorrente sem
    // criar nenhuma infraestrutura nova.
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {}) // uma falha anterior não deve travar a fila
      .then(async () => {
        const existente = await getUserPreferences(currentUser.id);
        const atualizado = setPath(existente ?? {}, path, value);
        await setUserPreferences(currentUser.id, atualizado);
      })
      .catch((e) => {
        console.warn('[PreferencesContext] Erro ao persistir preferência:', path, e?.message);
      });

    return writeQueueRef.current;
  }, [currentUser?.id]);

  // ── refreshPreferences — recarrega do servidor ────────────────────────────
  const refreshPreferences = useCallback(async () => {
    if (!currentUser?.id) return;
    clearCache(currentUser.id);
    loadingRef.current = false; // permite nova execução
    await loadPreferences();
  }, [currentUser?.id, loadPreferences]);

  return (
    <PreferencesContext.Provider value={{
      preferences,
      loading,
      updatePreference,
      refreshPreferences,
      defaults: PREFERENCE_DEFAULTS,
      companyIdentity,
    }}>
      {children}
    </PreferencesContext.Provider>
  );
};

export const usePreferences = () => {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
};

export default PreferencesContext;
