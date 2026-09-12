/**
 * escalaEngineService.js — TASK-ARCH-002 (Service Boundary Enforcement)
 *
 * Fachada pública única do `escalaEngine` (Motor de Escalas Configurável)
 * para consumo por UI (Pages/Components) e Hooks. Reexporta integralmente
 * a API do motor — nenhuma lógica nova, nenhum comportamento alterado.
 *
 * Nome deliberadamente distinto de `escalasService.js` (que é DAL puro da
 * collection `escalas_padrao`, sem relação com o Engine) — este arquivo é a
 * fachada do MOTOR, aquele é a fachada da COLLECTION. Criado exclusivamente
 * para eliminar os imports diretos `@/lib/escalaEngine` que existiam em
 * `EscalaPadraoModal.jsx`, `MotorEscalasAdmin.jsx`, `PacienteFormModal.jsx`,
 * `useEscalaCatalogos.js`, `useGerarEscala.js` (violação de camada UI→Engine
 * documentada em `docs/architecture/MASTER_ARCHITECTURE.md` §6.1).
 *
 * Consumidores devem importar exclusivamente daqui — nunca de
 * `@/lib/escalaEngine` diretamente.
 */
export * from '@/lib/escalaEngine';
