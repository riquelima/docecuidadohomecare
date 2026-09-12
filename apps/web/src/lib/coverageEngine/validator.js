/**
 * coverageEngine/validator.js
 *
 * Validações de cobertura centralizadas.
 *
 * Centraliza:
 *   - COV-001: classificarAtendimento (status de cobertura por turno)
 *   - COV-002: calcularCobertura (por paciente no período)
 *   - COV-009: calcularMetricas (KPIs agregados)
 *   - COV-014: validarSobreposicaoHorarios
 *   - COV-016/017: tratamento de Folga como ausência esperada
 *
 * Sprint F2 — Coverage Engine
 */

import { resultadoSucesso, resultadoErro } from './errorCodes.js';
import { logDebug } from './logger.js';

// ── Constantes ────────────────────────────────────────────────────────────────

const WEEKDAY_KEYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];

export const STATUS_COBERTURA = Object.freeze({
  COMPLETA:      'completa',
  PARCIAL:       'parcial',
  SEM_COBERTURA: 'sem_cobertura',
  SEM_CONFIG:    'sem_config',
});

// ── API pública ───────────────────────────────────────────────────────────────

/**
 * Classifica um único atendimento quanto à cobertura.
 * (COV-001 — migrado de escalaShared.classificarAtendimento)
 *
 * Mantém prioridade PA-3.1.1: flags explícitas no atendimento > grade do paciente.
 *
 * @param {object} params
 * @param {object} params.atendimento  — registro de atendimento
 * @param {object} [params.paciente]   — registro do paciente (para grade semanal)
 * @param {Function} [params.getGrade] — getGradeDoPaciente(paciente) → grade semanal
 * @returns {{ ok: true, dados: ClassificacaoResult }}
 *
 * @typedef {{
 *   cobertura:       'completa' | 'parcial' | 'sem_cobertura',
 *   status:          string,
 *   diurnoEsperado:  boolean,
 *   noturnoEsperado: boolean,
 *   diurnoCoberto:   boolean,
 *   noturnoCoberto:  boolean,
 * }} ClassificacaoResult
 */
export function classificarAtendimento({ atendimento, paciente, getGrade }) {
  if (!atendimento) return resultadoErro('CVE001', 'atendimento ausente');

  // PA-3.1.1: prioridade para flags explícitas gravadas no atendimento
  const temExpectativa = !!(atendimento.espera_diurno || atendimento.espera_noturno || atendimento.espera_parcial);
  let diurnoEsperado, noturnoEsperado;

  if (temExpectativa) {
    diurnoEsperado  = !!atendimento.espera_diurno || !!atendimento.espera_parcial;
    noturnoEsperado = !!atendimento.espera_noturno;
  } else if (paciente && typeof getGrade === 'function') {
    const grade  = getGrade(paciente);
    const data   = atendimento.data?.substring(0, 10);
    const weekday = data
      ? WEEKDAY_KEYS[new Date(`${data}T12:00:00`).getDay()]
      : null;
    const turnos  = (weekday && grade?.[weekday]) || [];
    // COV-016/017: 'Folga' / vazio = nenhum turno esperado
    diurnoEsperado  = turnos.some(t => t.toLowerCase() === 'diurno');
    noturnoEsperado = turnos.some(t => t.toLowerCase() === 'noturno');
  } else {
    diurnoEsperado  = false;
    noturnoEsperado = false;
  }

  const diurnoCoberto  = !!atendimento.cuidadora_diurno_id;
  const noturnoCoberto = !!atendimento.cuidadora_noturno_id;

  const esperados = (diurnoEsperado ? 1 : 0) + (noturnoEsperado ? 1 : 0);
  const cobertos  = (diurnoEsperado && diurnoCoberto  ? 1 : 0)
                  + (noturnoEsperado && noturnoCoberto ? 1 : 0);

  let cobertura;
  if (esperados === 0)              cobertura = STATUS_COBERTURA.COMPLETA;
  else if (cobertos === esperados)  cobertura = STATUS_COBERTURA.COMPLETA;
  else if (cobertos === 0)          cobertura = STATUS_COBERTURA.SEM_COBERTURA;
  else                              cobertura = STATUS_COBERTURA.PARCIAL;

  let status;
  if (cobertura !== STATUS_COBERTURA.COMPLETA) {
    const faltando = [];
    if (diurnoEsperado  && !diurnoCoberto)  faltando.push('diurna');
    if (noturnoEsperado && !noturnoCoberto) faltando.push('noturna');
    status = `Sem cobertura ${faltando.join(' e ')}`;
  } else {
    const algumaSub = (diurnoEsperado  && atendimento.tipo_diurno  === 'substituicao')
                   || (noturnoEsperado && atendimento.tipo_noturno === 'substituicao');
    status = algumaSub ? 'Substituição' : 'Titular';
  }

  return resultadoSucesso({ cobertura, status, diurnoEsperado, noturnoEsperado, diurnoCoberto, noturnoCoberto });
}

/**
 * Calcula cobertura por paciente num período.
 * (COV-002 — migrado de escalaShared.calcularCobertura)
 *
 * @param {object} params
 * @param {object[]} params.pacientes
 * @param {object[]} params.atendimentosLeves — { paciente_id, data, cuidadora_diurno_id, cuidadora_noturno_id }
 * @param {string}   params.startDate         — 'YYYY-MM-DD'
 * @param {string}   params.endDate           — 'YYYY-MM-DD'
 * @param {Function} params.getGrade          — getGradeDoPaciente(paciente)
 * @returns {{ ok: true, dados: CoberturaPaciente[] }}
 *
 * @typedef {{
 *   paciente:  object,
 *   esperados: number,
 *   cobertos:  number,
 *   status:    'coberto' | 'parcial' | 'sem_cobertura' | 'sem_config',
 * }} CoberturaPaciente
 */
export function calcularCobertura({ pacientes, atendimentosLeves, startDate, endDate, getGrade }) {
  if (!pacientes || !atendimentosLeves) return resultadoErro('CVE001', 'pacientes ou atendimentos ausentes');
  if (!startDate || !endDate)           return resultadoErro('CVE004', 'período ausente');
  if (typeof getGrade !== 'function')   return resultadoErro('CVE001', 'getGrade ausente');

  const porPaciente = {};
  atendimentosLeves.forEach(a => {
    if (!a.paciente_id) return;
    const dStr = a.data?.substring(0, 10);
    if (!dStr || dStr < startDate || dStr > endDate) return;
    if (!porPaciente[a.paciente_id]) porPaciente[a.paciente_id] = {};
    porPaciente[a.paciente_id][dStr] = a;
  });

  const dias = _gerarDias(startDate, endDate);

  const resultado = pacientes.map(p => {
    const grade    = getGrade(p);
    const temGrade = Object.values(grade).some(turnos => turnos.length > 0);
    const atendsDoPaciente = porPaciente[p.id] || {};

    let esperados = 0;
    let cobertos  = 0;

    dias.forEach(({ dStr, weekday }) => {
      const turnos = (grade[weekday] || []).filter(t => t.toLowerCase() !== 'folga');
      if (turnos.length === 0) return;
      const atend = atendsDoPaciente[dStr];
      turnos.forEach(turno => {
        esperados++;
        const coberto = turno === 'diurno'
          ? !!atend?.cuidadora_diurno_id
          : !!atend?.cuidadora_noturno_id;
        if (coberto) cobertos++;
      });
    });

    let status;
    if (!temGrade || esperados === 0) status = STATUS_COBERTURA.SEM_CONFIG;
    else if (cobertos === esperados)  status = 'coberto';
    else if (cobertos === 0)          status = STATUS_COBERTURA.SEM_COBERTURA;
    else                              status = STATUS_COBERTURA.PARCIAL;

    return { paciente: p, esperados, cobertos, status };
  });

  logDebug('calcularCobertura', { startDate, endDate, resultado: `${resultado.length} pacientes` });
  return resultadoSucesso(resultado);
}

/**
 * Calcula KPIs agregados de cobertura.
 * (COV-009 — antes inline em EscalaPage.jsx)
 *
 * `pacientesParcial` adicionado (Decisão Arquitetural Smart Header Fase 2):
 * contagem de pacientes com status "parcial" (ver calcularCobertura acima)
 * — necessária para o widget "Escalas Incompletas" do Smart Header, que por
 * decisão do usuário NÃO pode ter um segundo cálculo próprio e deve ler
 * exclusivamente este método. Campo aditivo — nenhum campo existente mudou
 * de nome, tipo ou significado; levantamento em 2026-07-19 não encontrou
 * nenhum caller de calcularMetricas fora do próprio coverageEngine.
 *
 * @param {object[]} coberturas — resultado de calcularCobertura
 * @returns {{ ok: true, dados: MetricasCobertura }}
 *
 * @typedef {{
 *   pacientesCobertos:     number,
 *   pacientesParcial:      number,
 *   pacientesSemCobertura: number,
 *   slotsLancados:         number,
 *   slotsCobertos:         number,
 *   slotsDescobertos:      number,
 *   coberturaPct:          number,
 * }} MetricasCobertura
 */
export function calcularMetricas(coberturas) {
  if (!Array.isArray(coberturas)) return resultadoErro('CVE001', 'coberturas inválidas');

  let slotsLancados = 0, slotsCobertos = 0;
  let pacientesCobertos = 0, pacientesParcial = 0, pacientesSemCobertura = 0;

  coberturas.forEach(c => {
    slotsLancados += c.esperados;
    slotsCobertos += c.cobertos;
    if (c.status === 'coberto')                     pacientesCobertos++;
    if (c.status === STATUS_COBERTURA.PARCIAL)       pacientesParcial++;
    if (c.status === STATUS_COBERTURA.SEM_COBERTURA) pacientesSemCobertura++;
  });

  const slotsDescobertos = slotsLancados - slotsCobertos;
  const coberturaPct = slotsLancados > 0
    ? Math.round((slotsCobertos / slotsLancados) * 1000) / 10
    : 0;

  return resultadoSucesso({
    pacientesCobertos,
    pacientesParcial,
    pacientesSemCobertura,
    slotsLancados,
    slotsCobertos,
    slotsDescobertos,
    coberturaPct,
  });
}

/**
 * Valida sobreposição de horários entre turno diurno e noturno.
 * (COV-014 — antes em escalaEngine/validator.js)
 *
 * @param {object} params
 * @param {string} [params.horarioInicioDiurno]  — 'HH:MM'
 * @param {string} [params.horarioFimDiurno]     — 'HH:MM'
 * @param {string} [params.horarioInicioNoturno] — 'HH:MM'
 * @param {string} [params.horarioFimNoturno]    — 'HH:MM'
 * @returns {{ ok: boolean, erro?: object }}
 */
export function validarSobreposicaoHorarios({ horarioInicioDiurno, horarioFimDiurno, horarioInicioNoturno, horarioFimNoturno }) {
  if (!horarioInicioDiurno || !horarioFimDiurno || !horarioInicioNoturno || !horarioFimNoturno) {
    return resultadoSucesso(null); // sem dados = sem conflito verificável
  }

  const [dInicioH, dInicioM] = horarioInicioDiurno.split(':').map(Number);
  const [dFimH,    dFimM]    = horarioFimDiurno.split(':').map(Number);
  const [nInicioH, nInicioM] = horarioInicioNoturno.split(':').map(Number);
  const [nFimH,    nFimM]    = horarioFimNoturno.split(':').map(Number);

  const dInicio = dInicioH * 60 + dInicioM;
  const dFim    = dFimH    * 60 + dFimM;
  const nInicio = nInicioH * 60 + nInicioM;
  const nFim    = nFimH    * 60 + nFimM;

  const sobreposicao = dInicio < nFim && nInicio < dFim;

  if (sobreposicao) {
    return resultadoErro('CVE014', `diurno ${horarioInicioDiurno}–${horarioFimDiurno} sobrepõe noturno ${horarioInicioNoturno}–${horarioFimNoturno}`);
  }

  return resultadoSucesso(null);
}

// ── Funções privadas ──────────────────────────────────────────────────────────

function _gerarDias(startDate, endDate) {
  const dias = [];
  let d   = new Date(`${startDate}T12:00:00`);
  const f = new Date(`${endDate}T12:00:00`);
  while (d <= f) {
    dias.push({
      dStr:    d.toISOString().substring(0, 10),
      weekday: WEEKDAY_KEYS[d.getDay()],
    });
    d = new Date(d.getTime() + 86_400_000);
  }
  return dias;
}
