/**
 * financialService.js — TASK-ARCH-002 (Service Boundary Enforcement)
 *
 * Fachada pública única do `financialEngine` para consumo por UI
 * (Pages/Components) e Hooks. Reexporta integralmente a API do motor —
 * nenhuma lógica nova, nenhum comportamento/fórmula alterado. Criado
 * exclusivamente para eliminar os imports diretos `@/lib/financialEngine`
 * que existiam em `AssistenteImplantacaoPage.jsx`, `CalendarioPage.jsx`,
 * `FluxoCaixaPage.jsx`, `GestaoFinanceiraPage.jsx`, `useAdiantamentos.js`,
 * `useFinancialAnalysis.js`, `useFluxoCaixa.js`, `useGerarEscala.js`,
 * `usePagamentos.js`, `useRelatorios.js` e no bootstrap de `App.jsx`
 * (violação de camada UI→Engine documentada em
 * `docs/architecture/MASTER_ARCHITECTURE.md` §6.1).
 *
 * Consumidores devem importar exclusivamente daqui — nunca de
 * `@/lib/financialEngine` diretamente, seja via import estático ou
 * `await import(...)` dinâmico.
 */
export * from '@/lib/financialEngine';
export { default } from '@/lib/financialEngine';
