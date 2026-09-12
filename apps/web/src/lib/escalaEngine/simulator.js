/**
 * escalaEngine/simulator.js
 *
 * Simulador do Motor de Escalas.
 *
 * Permite visualizar o impacto de uma mudança de configuração ANTES de aplicar
 * ao banco ou à escala real do paciente. Útil para:
 *   - Preview ao editar tipo_atendimento de um paciente
 *   - Comparação entre configuração atual vs. nova
 *   - Estimativa de profissionais necessários por período
 *
 * Sprint M1 — Implementação inicial (stub funcional, expandível).
 * Sprint M2 — Adicionar comparação delta, conflitos de cobertura, custo estimado.
 *
 * Sprint M1 — Motor de Escalas Configurável
 */

import { gerarGradeSemanal, gerarGradePeriodo } from './generator';
import { resolverTipoAtendimento } from './resolver';
import { sugerirEquipePorGrade } from './utils';

/**
 * Simula a grade semanal com um tipo_atendimento alternativo,
 * sem modificar o registro do paciente.
 *
 * @param {object} paciente      - Registro atual do paciente
 * @param {string} novoTaCodigo  - Código do novo tipo_atendimento a simular
 * @returns {Promise<SimulacaoResult>}
 *
 * @typedef {{
 *   gradeAtual:  { [dia: string]: string[] },
 *   gradeNova:   { [dia: string]: string[] },
 *   deltasDias:  string[],    // dias com mudança de cobertura
 *   fontesAtual: string,
 *   fontesNova:  string,
 *   equipeSugerida: { cuidadoras: number, detalhe: string },
 * }} SimulacaoResult
 */
export async function simularMudancaTipoAtendimento(paciente, novoTaCodigo) {
  // Grade atual
  const { grade: gradeAtual, fonte: fonteAtual } = await gerarGradeSemanal(paciente);

  // Grade com o novo tipo (sem modificar o paciente)
  const pacienteSimulado = { ...paciente, tipo_atendimento: novoTaCodigo, escala_personalizada: null };
  const { grade: gradeNova, fonte: fonteNova } = await gerarGradeSemanal(pacienteSimulado);

  // Delta: dias onde a cobertura mudou
  const deltasDias = Object.keys(gradeAtual).filter(dia => {
    const antes  = (gradeAtual[dia] || []).sort().join(',');
    const depois = (gradeNova[dia]  || []).sort().join(',');
    return antes !== depois;
  });

  const equipeSugerida = sugerirEquipePorGrade(gradeNova);

  return {
    gradeAtual,
    gradeNova,
    deltasDias,
    fonteAtual,
    fonteNova,
    equipeSugerida,
  };
}

/**
 * Simula a grade de um período usando um tipo_atendimento específico (ou o atual).
 * Retorna as datas e quais turnos seriam necessários em cada uma.
 *
 * @param {object} paciente
 * @param {string} startDate - 'YYYY-MM-DD'
 * @param {string} endDate   - 'YYYY-MM-DD'
 * @param {string} [overrideTaCodigo] - Se fornecido, simula com este tipo ao invés do atual
 * @returns {Promise<Map<string, string[]>>}
 */
export async function simularPeriodo(paciente, startDate, endDate, overrideTaCodigo = null) {
  const pac = overrideTaCodigo
    ? { ...paciente, tipo_atendimento: overrideTaCodigo, escala_personalizada: null }
    : paciente;
  return gerarGradePeriodo(pac, startDate, endDate);
}

/**
 * Estima quantas profissionais são necessárias para cobrir um paciente no período.
 *
 * @param {object} paciente
 * @param {string} startDate
 * @param {string} endDate
 * @returns {Promise<{ plantoesDiurno: number, plantoesNoturno: number, plantoes24h: number, total: number }>}
 */
export async function estimarPlantoesPeriodo(paciente, startDate, endDate) {
  const mapa = await gerarGradePeriodo(paciente, startDate, endDate);

  let plantoesDiurno  = 0;
  let plantoesNoturno = 0;
  let plantoes24h     = 0;

  for (const turnos of mapa.values()) {
    const tem24 = turnos.includes('diurno') && turnos.includes('noturno');
    if (tem24) { plantoes24h++; }
    else {
      if (turnos.includes('diurno'))  plantoesDiurno++;
      if (turnos.includes('noturno')) plantoesNoturno++;
    }
  }

  return {
    plantoesDiurno,
    plantoesNoturno,
    plantoes24h,
    total: plantoesDiurno + plantoesNoturno + plantoes24h * 2, // 24h conta como 2 slots
  };
}
