/**
 * workflowService.js — TASK-ARCH-002 (Service Boundary Enforcement)
 *
 * Fachada pública única do `workflowEngine` para consumo por UI
 * (Pages/Components), Hooks e bootstrap de `App.jsx`. Reexporta
 * integralmente a API do motor — nenhuma lógica nova, nenhum comportamento
 * alterado. Criado exclusivamente para eliminar os imports diretos
 * `@/lib/workflowEngine` (estáticos e via `await import(...)` dinâmico) que
 * existiam em `AssistenteImplantacaoPage.jsx`, `PacienteFormModal.jsx`,
 * `useAtendimentos.js`, `useContratoDocumentos.js`,
 * `useConverterProposta.js`, `useGerarEscala.js`, `usePagamentos.js`,
 * `usePlanoAssistencial.js`, `useReajustes.js` e no bootstrap de `App.jsx`
 * (violação de camada UI→Engine documentada em
 * `docs/architecture/MASTER_ARCHITECTURE.md` §6.2).
 *
 * Consumidores devem importar exclusivamente daqui — nunca de
 * `@/lib/workflowEngine` diretamente.
 */
export * from '@/lib/workflowEngine';
export { default } from '@/lib/workflowEngine';
