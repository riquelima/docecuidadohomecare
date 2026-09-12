/**
 * dashboardEngine/validator.js
 * EPIC-DASH-001 — validação de filtros do Dashboard Executivo.
 *
 * Módulo PURO — zero IO. Única implementação oficial desta validação; nunca
 * duplicar em telas/componentes.
 */

import { DE_ERROR_CODES, DE_MESSAGES } from './errorCodes.js';

/**
 * Valida os filtros recebidos. Nunca lança — sempre retorna
 * `{ valido, problemas }`, podendo reportar mais de um problema.
 *
 * @param {object} filtros
 * @returns {{ valido:boolean, problemas: {codigo:string, mensagem:string}[] }}
 */
export function validarFiltros(filtros = {}) {
  const problemas = [];
  const { dataInicio, dataFim } = filtros;

  if (dataInicio && dataFim) {
    const ini = new Date(`${String(dataInicio).slice(0, 10)}T12:00:00`);
    const fim = new Date(`${String(dataFim).slice(0, 10)}T12:00:00`);
    if (isNaN(ini.getTime()) || isNaN(fim.getTime())) {
      problemas.push({ codigo: DE_ERROR_CODES.DE001, mensagem: 'dataInicio/dataFim inválidas.' });
    } else if (fim < ini) {
      problemas.push({ codigo: DE_ERROR_CODES.DE001, mensagem: DE_MESSAGES[DE_ERROR_CODES.DE001] });
    }
  }

  return { valido: problemas.length === 0, problemas };
}
