/**
 * coverageService.js — TASK-ARCH-002 (Service Boundary Enforcement)
 *
 * Fachada pública única do `coverageEngine` (Motor de Cobertura Inteligente)
 * para consumo por UI (Pages/Components), Hooks e bootstrap de `App.jsx`.
 * Reexporta integralmente a API do motor — nenhuma lógica nova, nenhum
 * comportamento alterado. Criado exclusivamente para eliminar os imports
 * diretos `@/lib/coverageEngine` que existiam em
 * `AssistenteImplantacaoPage.jsx`, `EscalaPadraoModal.jsx`,
 * `useGerarEscala.js` e no bootstrap de `App.jsx` (violação de camada
 * UI→Engine documentada em `docs/architecture/MASTER_ARCHITECTURE.md` §6.1).
 *
 * Consumidores devem importar exclusivamente daqui — nunca de
 * `@/lib/coverageEngine` diretamente, seja via import estático ou
 * `await import(...)` dinâmico.
 */
export * from '@/lib/coverageEngine';
export { default } from '@/lib/coverageEngine';
