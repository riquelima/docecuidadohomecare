/**
 * coverageEngine/simulator.js
 *
 * Simulações de cobertura sem gravação no banco.
 *
 * Permite:
 *   - Ausência de profissional (férias, afastamento, falta)
 *   - Inclusão de novo profissional
 *   - Troca de escala
 *   - Redistribuição automática
 *   - Estimativa de impacto de cobertura
 *
 * Todos os resultados são apenas em memória.
 * (COV-007: sugerirEquipePorGrade; COV-008: simularMudancaTipoAtendimento)
 *
 * Sprint F2 — Coverage Engine
 */

import { resultadoSucesso, resultadoErro } from './errorCodes.js';
import { logOperacao, iniciarTimer } from './logger.js';

// ── API pública ───────────────────────────────────────────────────────────────

/**
 * Simula a remoção de uma profissional da cobertura de um período.
 * Retorna quais slots ficam descobertos e o impacto em cada paciente.
 *
 * @param {object} params
 * @param {string}   params.cuidadoraId       — profissional a remover
 * @param {string}   params.startDate         — 'YYYY-MM-DD'
 * @param {string}   params.endDate           — 'YYYY-MM-DD'
 * @param {object[]} params.atendimentos      — atendimentos do período
 * @param {string}   [params.motivo]          — 'ferias' | 'afastamento' | 'falta' | 'saida'
 * @returns {{ ok: true, dados: SimulacaoAusenciaResult }}
 *
 * @typedef {{
 *   cuidadoraId:      string,
 *   motivo:           string,
 *   slotsAfetados:    number,
 *   pacientesAfetados: string[],
 *   detalhes:         object[],
 * }} SimulacaoAusenciaResult
 */
export function simularAusencia({ cuidadoraId, startDate, endDate, atendimentos, motivo = 'ausencia' }) {
  const fim = iniciarTimer('simularAusencia');

  if (!cuidadoraId) return resultadoErro('CVE003', 'cuidadoraId ausente');
  if (!startDate || !endDate) return resultadoErro('CVE004', 'período ausente');

  const afetados = (atendimentos || []).filter(a => {
    const dStr = a.data?.substring(0, 10);
    if (!dStr || dStr < startDate || dStr > endDate) return false;
    return a.cuidadora_diurno_id === cuidadoraId || a.cuidadora_noturno_id === cuidadoraId;
  });

  const detalhes = afetados.map(a => ({
    atendimentoId: a.id,
    data:          a.data?.substring(0, 10),
    pacienteId:    a.paciente_id,
    turnoAfetado:  a.cuidadora_diurno_id === cuidadoraId ? 'diurno'
                 : a.cuidadora_noturno_id === cuidadoraId ? 'noturno'
                 : 'ambos',
  }));

  const pacientesAfetados = [...new Set(afetados.map(a => a.paciente_id))];
  const slotsAfetados     = detalhes.reduce((s, d) => s + (d.turnoAfetado === 'ambos' ? 2 : 1), 0);

  fim({ profissional: cuidadoraId, resultado: `${slotsAfetados} slots afetados` });

  return resultadoSucesso({
    cuidadoraId,
    motivo,
    startDate,
    endDate,
    slotsAfetados,
    pacientesAfetados,
    detalhes,
    aviso: slotsAfetados > 0
      ? `${slotsAfetados} slot(s) ficarão descobertos em ${pacientesAfetados.length} paciente(s)`
      : 'Nenhum impacto operacional',
  });
}

/**
 * Simula a inclusão de uma nova profissional, estimando quais slots ela poderia cobrir.
 *
 * @param {object} params
 * @param {object} params.novaCuidadora   — registro da nova cuidadora
 * @param {object[]} params.slotsAbertos  — slots descobertos [ { pacienteId, data, turno } ]
 * @param {object[]} params.vinculos      — profissional_clientes existentes
 * @returns {{ ok: true, dados: SimulacaoInclusaoResult }}
 */
export function simularInclusao({ novaCuidadora, slotsAbertos, vinculos = [] }) {
  const fim = iniciarTimer('simularInclusao');

  if (!novaCuidadora?.id) return resultadoErro('CVE003', 'novaCuidadora inválida');

  const temVinculo = (pacienteId) =>
    vinculos.some(v => v.profissional_id === novaCuidadora.id && v.paciente_id === pacienteId);

  const slotsCoberíveis = (slotsAbertos || []).filter(s => temVinculo(s.pacienteId));
  const slotsSemVinculo  = (slotsAbertos || []).filter(s => !temVinculo(s.pacienteId));

  fim({ profissional: novaCuidadora.nome || novaCuidadora.id });

  return resultadoSucesso({
    cuidadoraId:      novaCuidadora.id,
    nome:             novaCuidadora.nome || novaCuidadora.id,
    slotsCoberíveis:  slotsCoberíveis.length,
    slotsSemVinculo:  slotsSemVinculo.length,
    detalhe: `Pode cobrir ${slotsCoberíveis.length}/${(slotsAbertos || []).length} slots — ${slotsSemVinculo.length} sem vínculo`,
    slots:    slotsCoberíveis,
  });
}

/**
 * Estima o tamanho de equipe necessária para uma grade semanal.
 * (COV-007 — migrado de escalaEngine/utils.sugerirEquipePorGrade)
 *
 * @param {{ [dia: string]: string[] }} grade
 * @returns {{ ok: true, dados: { cuidadoras: number, detalhe: string } }}
 */
export function estimarEquipePorGrade(grade) {
  if (!grade) return resultadoErro('CVE001', 'grade ausente');

  const DIAS = ['dom','seg','ter','qua','qui','sex','sab'];
  const diasDiurno  = DIAS.filter(d => (grade[d] || []).some(t => t.toLowerCase() === 'diurno'));
  const diasNoturno = DIAS.filter(d => (grade[d] || []).some(t => t.toLowerCase() === 'noturno'));

  if (diasDiurno.length === 0 && diasNoturno.length === 0) {
    return resultadoSucesso({ cuidadoras: 0, detalhe: 'Nenhum dia com atendimento configurado.' });
  }

  const cobre24h = diasDiurno.some(d => diasNoturno.includes(d));
  if (cobre24h) {
    return resultadoSucesso({ cuidadoras: 4, detalhe: '2 cuidadoras diurno + 2 cuidadoras noturno (12x36)' });
  }

  return resultadoSucesso({ cuidadoras: 2, detalhe: '2 cuidadoras em escala 12x36' });
}

/**
 * Simula redistribuição automática de slots descobertos entre candidatas disponíveis.
 *
 * @param {object} params
 * @param {object[]} params.slotsAbertos    — [ { pacienteId, data, turno } ]
 * @param {object[][]} params.rankeadas     — [ candidatas rankeadas por slot ]
 * @returns {{ ok: true, dados: RedistribuicaoResult }}
 *
 * @typedef {{
 *   alocacoes:       { slot: object, cuidadora: object, score: number }[],
 *   slotsNaoCobertos: object[],
 * }} RedistribuicaoResult
 */
export function simularRedistribuicao({ slotsAbertos, rankeadas }) {
  const fim = iniciarTimer('simularRedistribuicao');

  const alocacoes       = [];
  const slotsNaoCobertos = [];

  (slotsAbertos || []).forEach((slot, idx) => {
    const candidatas = rankeadas?.[idx] || [];
    const melhor = candidatas[0];
    if (melhor) {
      alocacoes.push({ slot, cuidadora: melhor.cuidadora, score: melhor.score });
    } else {
      slotsNaoCobertos.push(slot);
    }
  });

  fim({ resultado: `${alocacoes.length} alocações / ${slotsNaoCobertos.length} sem cobertura` });

  return resultadoSucesso({
    alocacoes,
    slotsNaoCobertos,
    resumo: `${alocacoes.length} slot(s) redistribuídos; ${slotsNaoCobertos.length} sem cobertura disponível`,
  });
}
