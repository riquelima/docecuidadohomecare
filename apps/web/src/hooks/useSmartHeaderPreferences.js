/**
 * hooks/useSmartHeaderPreferences.js
 *
 * Fase 3 — hook exclusivo do `SmartHeaderSettingsModal`. Responsabilidade:
 * ler/salvar/restaurar as preferências do Smart Header, delegando 100% ao
 * `smartHeaderService` (Fase 2 — frozen, nenhuma regra de negócio aqui).
 *
 * ETAPA 4 (carregamento): NÃO faz nenhuma leitura própria de
 * `user_preferences`/`organization_settings` — `preferences.smartHeader`
 * (de `usePreferences()`) já É o resultado completo da cadeia de herança
 * (user_preferences.smart_header → organization_settings.smart_header_defaults
 * → PREFERENCE_DEFAULTS.smartHeader), resolvida por
 * `configurationEngine.resolveChain()` (Fase 2). Reaproveitar essa cadeia
 * já resolvida é o que garante "nunca usar valores hardcoded" sem duplicar
 * a lógica de fallback aqui.
 *
 * ETAPA 5 (salvamento): `smartHeaderService.setSmartHeaderPreferences()` →
 * `refreshPreferences()` (já existe em PreferencesContext) — recarrega a
 * cadeia inteira do servidor e atualiza o state do React. Como
 * `useSmartHeaderData` deriva o ViewModel de `preferences.smartHeader` via
 * `useMemo`, a atualização se propaga automaticamente para o Smart Header
 * do Header, sem reload de página e sem remontar nada manualmente.
 */
import { useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import {
  setSmartHeaderPreferences,
  restaurarPadraoSmartHeader,
} from '@/services/smartHeaderService';

export function useSmartHeaderPreferences() {
  const { currentUser } = useAuth();
  const { preferences, refreshPreferences } = usePreferences();
  const { run, loading: salvando } = useAsyncAction();

  // ETAPA 4 — nunca hardcoded: valor já resolvido pela cadeia de herança.
  const valorAtual = preferences.smartHeader;

  const salvar = useCallback((novasPrefs) => {
    if (!currentUser?.id) return Promise.resolve({ ok: false });
    return run(
      async () => {
        await setSmartHeaderPreferences(currentUser.id, novasPrefs);
        await refreshPreferences();
      },
      {
        successMessage: 'Preferências do Smart Header salvas.',
        errorMessage: 'Erro ao salvar as preferências do Smart Header.',
      },
    );
  }, [currentUser?.id, run, refreshPreferences]);

  const restaurarPadrao = useCallback(() => {
    if (!currentUser?.id) return Promise.resolve({ ok: false });
    return run(
      async () => {
        await restaurarPadraoSmartHeader(currentUser.id);
        await refreshPreferences();
      },
      {
        successMessage: 'Smart Header restaurado ao padrão da empresa.',
        errorMessage: 'Erro ao restaurar o padrão do Smart Header.',
      },
    );
  }, [currentUser?.id, run, refreshPreferences]);

  return { valorAtual, salvar, restaurarPadrao, salvando };
}

export default useSmartHeaderPreferences;
