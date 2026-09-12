/**
 * storageAdapters.js — Fase 2 do Wizard Design System (evolução do ADR-011).
 *
 * O autosave de rascunho (`useWizardAutosave`, ver `useWizardAutosave.js`)
 * gravava direto em `window.localStorage`. Isso funciona para o Lead, mas
 * amarra qualquer Wizard futuro a essa estratégia específica — sem opção de
 * trocar por `sessionStorage` (rascunho só dura a aba), armazenamento em
 * memória (testes, SSR, ambientes sem `localStorage`) ou, futuramente, um
 * rascunho no servidor (multi-dispositivo).
 *
 * `StorageAdapter` é a interface mínima que qualquer estratégia precisa
 * implementar — 3 métodos, todos síncronos (mesmo que a implementação seja
 * assíncrona por baixo, como um adapter de servidor futuro, ela deve
 * resolver localmente o suficiente para o uso atual sem forçar toda a
 * cadeia do WizardLayout a virar async só por causa do rascunho).
 *
 * @typedef {Object} StorageAdapter
 * @property {(key: string) => any} read
 * @property {(key: string, value: any) => void} write
 * @property {(key: string) => void} remove
 */

/** Adapter padrão — `window.localStorage`, mesmo comportamento de antes. */
export const localStorageAdapter = {
  read(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // localStorage indisponível (modo privado/quota) — vira no-op, nunca
      // deve quebrar o fluxo de preenchimento do Wizard.
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // no-op
    }
  },
};

/**
 * Fábrica de adapter em memória — útil em testes (unit tests dos engines
 * puros, sem precisar mockar `window.localStorage`) e como fallback seguro
 * em ambientes sem `window` (SSR). Cada chamada cria uma store isolada.
 */
export const createMemoryStorageAdapter = () => {
  const store = new Map();
  return {
    read: (key) => (store.has(key) ? store.get(key) : null),
    write: (key, value) => { store.set(key, value); },
    remove: (key) => { store.delete(key); },
  };
};

/** Adapter em `sessionStorage` — rascunho só sobrevive à aba/sessão atual. */
export const sessionStorageAdapter = {
  read(key) {
    try {
      const raw = window.sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  write(key, value) {
    try {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // no-op
    }
  },
  remove(key) {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // no-op
    }
  },
};
