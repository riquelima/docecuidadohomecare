/**
 * dashboardLayouts/index.js — TASK-DASH-002
 * Registro oficial dos layouts do Dashboard. Todos consomem exatamente o
 * mesmo resultado produzido por `dashboardEngine` (via `dashboardService`)
 * — este módulo apenas SELECIONA e ORDENA configurações de apresentação,
 * nunca calcula nada.
 */
import { executivo } from './executivo.js';
import { operacional } from './operacional.js';
import { empresaHoje } from './empresaHoje.js';

export const DASHBOARD_LAYOUTS = Object.freeze({ executivo, operacional, empresaHoje });

/**
 * Lista os layouts disponíveis para um role, ordenados por `ordem`.
 * Admin sempre vê todos (mesma convenção de `podeAcessar` em roles.js).
 * @param {string} role
 * @returns {Array<object>}
 */
export function listarLayoutsDisponiveis(role) {
  return Object.values(DASHBOARD_LAYOUTS)
    .filter((layout) => role === 'admin' || layout.permissoes.includes(role))
    .sort((a, b) => a.ordem - b.ordem);
}

/** Busca um layout pelo id. Retorna null se não existir. */
export function buscarLayout(id) {
  return DASHBOARD_LAYOUTS[id] || null;
}

export { executivo, operacional, empresaHoje };
