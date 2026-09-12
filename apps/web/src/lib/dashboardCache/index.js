/**
 * dashboardCache/index.js — TASK-DASH-002
 * Ponto de entrada público do módulo de cache do Dashboard.
 * Reexporta exclusivamente o provider ATIVO definido em `provider.js`.
 * Nenhum consumidor deve importar `memoryProvider.js` diretamente — sempre
 * a partir deste barrel (ou diretamente de `./provider.js`).
 */
export { provider } from './provider.js';
