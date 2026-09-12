import { useEffect } from 'react';
import { localStorageAdapter } from './storageAdapters';

/**
 * useWizardAutosave.js — WizardAutosave (Fase 2, ver ADR-011 §Fase 2).
 *
 * Antes (Fase 1): gravava direto em `window.localStorage`, prefixo fixo
 * `wizard-draft:`. Agora recebe um `StorageAdapter` injetável (default
 * `localStorageAdapter`, preservando 100% do comportamento anterior) —
 * qualquer Wizard pode trocar a estratégia (memória em testes, sessão,
 * futuramente servidor) sem tocar em `WizardLayout`.
 */
const DRAFT_PREFIX = 'wizard-draft:';

export function readWizardDraft(key, adapter = localStorageAdapter) {
  if (!key) return null;
  return adapter.read(DRAFT_PREFIX + key);
}

export function saveWizardDraft(key, data, adapter = localStorageAdapter) {
  if (!key) return;
  adapter.write(DRAFT_PREFIX + key, data);
}

export function clearWizardDraft(key, adapter = localStorageAdapter) {
  if (!key) return;
  adapter.remove(DRAFT_PREFIX + key);
}

/**
 * useWizardAutosave — grava `data` em debounce (default 600ms) sob
 * `wizard-draft:<key>`, só enquanto `enabled` (tipicamente `isOpen`).
 *
 * @param {string|null} key
 * @param {any} data
 * @param {boolean} [enabled=true]
 * @param {number} [delay=600]
 * @param {import('./storageAdapters').StorageAdapter} [adapter=localStorageAdapter]
 */
export function useWizardAutosave(key, data, enabled = true, delay = 600, adapter = localStorageAdapter) {
  useEffect(() => {
    if (!enabled || !key) return undefined;
    const timer = setTimeout(() => saveWizardDraft(key, data, adapter), delay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, data, enabled, delay, adapter]);
}
