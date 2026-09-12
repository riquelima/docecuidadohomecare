/**
 * coverageEngine/matcher.js
 *
 * Motor de compatibilidade profissional × paciente.
 *
 * Avalia se uma cuidadora é compatível com um paciente e retorna uma
 * pontuação de compatibilidade estruturada.
 *
 * Critérios avaliados:
 *   - Vínculo ativo (profissional_clientes)
 *   - Tipo de atendimento compatível com o vínculo
 *   - Preferência de sexo do paciente
 *   - Especialidade requerida vs. especialidade da cuidadora
 *   - Observações operacionais (texto livre — marcador de restrição)
 *
 * Antes: COV-006 (acharVinculo), COV-020 (sem vínculo)
 *
 * Sprint F2 — Coverage Engine
 */

import { resultadoSucesso, resultadoErro } from './errorCodes.js';
import { logDebug } from './logger.js';

// ── Pesos de pontuação ────────────────────────────────────────────────────────

const PESOS = {
  vinculo_ativo:     40, // vínculo profissional_clientes existe e está ativo
  tipo_compativel:   20, // tipo_atendimento do vínculo == solicitado
  sexo_compativel:   15, // sexo preferencial do paciente atendido
  especialidade:     15, // especialidade da cuidadora atende ao requisito
  sem_restricoes:    10, // sem observações de restrição operacional
};

// Score máximo: 100

// ── API pública ───────────────────────────────────────────────────────────────

/**
 * Avalia a compatibilidade entre uma cuidadora e um paciente.
 *
 * @param {object} params
 * @param {object}   params.cuidadora   — registro da cuidadora
 * @param {object}   params.paciente    — registro do paciente
 * @param {string}   [params.turno]     — 'diurno' | 'noturno'
 * @param {object[]} [params.vinculos]  — array de profissional_clientes
 * @returns {{ ok: true, dados: CompatibilidadeResult } | { ok: false, erro: object }}
 *
 * @typedef {{
 *   score: number,
 *   nivel: 'alta' | 'media' | 'baixa' | 'incompativel',
 *   fatores: string[],
 *   penalidades: string[],
 *   vinculoId: string | null,
 * }} CompatibilidadeResult
 */
export function avaliarCompatibilidade({ cuidadora, paciente, turno, vinculos = [] }) {
  if (!cuidadora?.id) return resultadoErro('CVE003', 'cuidadora.id ausente');
  if (!paciente?.id)  return resultadoErro('CVE002', 'paciente.id ausente');

  let score = 0;
  const fatores    = [];
  const penalidades = [];

  // ── Critério 1: vínculo ativo (±40 pts) ──────────────────────────────────
  const vinculo = _acharVinculo(vinculos, cuidadora.id, paciente.id);
  if (vinculo) {
    score += PESOS.vinculo_ativo;
    fatores.push(`Vínculo ativo: +${PESOS.vinculo_ativo}pts`);
  } else {
    // Sem vínculo: não é bloqueador, mas reduz score — CVW002
    penalidades.push('Sem vínculo profissional_clientes (CVW002)');
  }

  // ── Critério 2: tipo de atendimento compatível (±20 pts) ─────────────────
  if (vinculo?.tipo_atendimento && paciente.tipo_atendimento) {
    if (vinculo.tipo_atendimento === paciente.tipo_atendimento) {
      score += PESOS.tipo_compativel;
      fatores.push(`Tipo compatível (${vinculo.tipo_atendimento}): +${PESOS.tipo_compativel}pts`);
    } else {
      penalidades.push(`Tipo do vínculo (${vinculo.tipo_atendimento}) difere do paciente (${paciente.tipo_atendimento})`);
    }
  } else {
    // Sem dados suficientes — pontuação neutra
    score += Math.round(PESOS.tipo_compativel * 0.5);
    fatores.push(`Tipo de atendimento não verificado: +${Math.round(PESOS.tipo_compativel * 0.5)}pts`);
  }

  // ── Critério 3: sexo preferencial (±15 pts) ───────────────────────────────
  const sexoPref = paciente.sexo_cuidadora_preferencial || paciente.sexo_preferencial;
  if (sexoPref && sexoPref !== 'indiferente' && sexoPref !== '') {
    if (cuidadora.sexo === sexoPref) {
      score += PESOS.sexo_compativel;
      fatores.push(`Sexo preferencial atendido: +${PESOS.sexo_compativel}pts`);
    } else {
      penalidades.push(`Sexo da cuidadora (${cuidadora.sexo || '?'}) não corresponde à preferência do paciente (${sexoPref})`);
    }
  } else {
    score += PESOS.sexo_compativel;
    fatores.push(`Sem preferência de sexo: +${PESOS.sexo_compativel}pts`);
  }

  // ── Critério 4: especialidade (±15 pts) ───────────────────────────────────
  const espReq = paciente.especialidade_requerida || paciente.perfil_profissional;
  if (espReq && cuidadora.especialidade) {
    const match = cuidadora.especialidade.toLowerCase().includes(espReq.toLowerCase())
                  || espReq.toLowerCase().includes(cuidadora.especialidade.toLowerCase());
    if (match) {
      score += PESOS.especialidade;
      fatores.push(`Especialidade compatível (${cuidadora.especialidade}): +${PESOS.especialidade}pts`);
    } else {
      penalidades.push(`Especialidade insuficiente — requerida: ${espReq}, tem: ${cuidadora.especialidade}`);
    }
  } else {
    score += PESOS.especialidade;
    fatores.push(`Especialidade não restrita: +${PESOS.especialidade}pts`);
  }

  // ── Critério 5: sem restrições operacionais (±10 pts) ────────────────────
  const obsRestritivas = _temObservacaoRestritiva(paciente.observacoes, cuidadora.id);
  if (!obsRestritivas) {
    score += PESOS.sem_restricoes;
    fatores.push(`Sem restrições operacionais: +${PESOS.sem_restricoes}pts`);
  } else {
    penalidades.push('Observação operacional indica possível restrição');
  }

  // ── Score final ───────────────────────────────────────────────────────────
  score = Math.min(100, Math.max(0, score));
  const nivel = score >= 80 ? 'alta' : score >= 60 ? 'media' : score >= 40 ? 'baixa' : 'incompativel';

  logDebug('avaliarCompatibilidade', {
    profissional: cuidadora.nome || cuidadora.id,
    paciente:     paciente.nome  || paciente.id,
    score,
    resultado: nivel,
  });

  return resultadoSucesso({
    score,
    nivel,
    fatores,
    penalidades,
    vinculoId: vinculo?.id || null,
  });
}

/**
 * Verifica rapidamente se existe vínculo ativo entre profissional e paciente.
 * @param {object[]} vinculos
 * @param {string} profissionalId
 * @param {string} pacienteId
 * @returns {boolean}
 */
export function temVinculoAtivo(vinculos, profissionalId, pacienteId) {
  return !!_acharVinculo(vinculos, profissionalId, pacienteId);
}

// ── Funções privadas ──────────────────────────────────────────────────────────

function _acharVinculo(vinculos, profissionalId, pacienteId) {
  if (!Array.isArray(vinculos) || !profissionalId || !pacienteId) return null;
  return vinculos.find(
    v => v.profissional_id === profissionalId && v.paciente_id === pacienteId
  ) || null;
}

function _temObservacaoRestritiva(observacoes, cuidadoraId) {
  // Sprint F2: observações são texto livre — heurística simples.
  // Futuro: campo estruturado de restrições por profissional.
  if (!observacoes || !cuidadoraId) return false;
  const obs = observacoes.toLowerCase();
  return obs.includes('não') && (obs.includes('cuidadora') || obs.includes('profissional'));
}
