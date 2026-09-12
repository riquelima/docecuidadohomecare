/**
 * Barrel do Wizard Design System (Fase 2). Reexporta tudo que um consumidor
 * pode precisar sem ter que conhecer a organização interna da pasta.
 * `components/WizardLayout.jsx` (caminho antigo, Fase 1) é apenas um shim
 * fino sobre este barrel — nenhum import existente quebra.
 */
export {
  default,
  readWizardDraft,
  saveWizardDraft,
  clearWizardDraft,
  useWizardAutosave,
  localStorageAdapter,
  sessionStorageAdapter,
  createMemoryStorageAdapter,
  SUBMISSION_MODES,
  WizardSidebar,
  WizardHeader,
  WizardProgress,
  WizardNavigation,
  WizardFooter,
  useWizardValidation,
} from './WizardLayout';
