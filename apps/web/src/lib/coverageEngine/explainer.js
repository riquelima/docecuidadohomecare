/**
 * coverageEngine/explainer.js
 *
 * Explainability do CoverageEngine.
 *
 * Toda decisão de cobertura deve ser explicável.
 * CoverageEngine.explicar() retorna a rastreabilidade completa da decisão.
 *
 * Sprint F2 — Coverage Engine
 */

import { resultadoSucesso, resultadoErro } from './errorCodes.js';

// ── API pública ───────────────────────────────────────────────────────────────

/**
 * Explica uma decisão de cobertura.
 *
 * @param {object} params
 * @param {object}   params.paciente          — paciente que recebe cobertura
 * @param {string}   params.data              — 'YYYY-MM-DD'
 * @param {string}   params.turno             — 'diurno' | 'noturno'
 * @param {object}   params.profissional      — cuidadora selecionada
 * @param {number}   params.score             — score final do ranking
 * @param {object}   params.disponibilidade   — resultado de verificarDisponibilidade
 * @param {object}   params.compatibilidade   — resultado de avaliarCompatibilidade
 * @param {object}   params.ranking           — resultado de selecionarMelhor
 * @param {string}   [params.resultado]       — 'selecionada' | 'recusada' | 'sem_candidatas'
 * @returns {{ ok: true, dados: ExplicacaoResult }}
 *
 * @typedef {{
 *   resumo:        string,
 *   decisao:       string,
 *   cadeia:        string[],
 *   score:         number,
 *   avisos:        string[],
 * }} ExplicacaoResult
 */
export function explicarDecisao({
  paciente,
  data,
  turno,
  profissional,
  score,
  disponibilidade,
  compatibilidade,
  ranking,
  resultado = 'selecionada',
}) {
  if (!paciente?.id) return resultadoErro('CVE002', 'paciente.id ausente');

  const nomePac  = paciente.nome  || `ID:${paciente.id}`;
  const nomeProf = profissional?.nome || `ID:${profissional?.id}` || 'Nenhuma';
  const avisos   = [];

  // Cadeia de raciocínio passo a passo
  const cadeia = [
    `Paciente: ${nomePac}`,
    `Plantão: ${_formatarData(data)} — Turno ${turno}`,
  ];

  if (profissional) {
    cadeia.push(`Profissional avaliada: ${nomeProf}`);
  } else {
    cadeia.push('Nenhuma profissional selecionada');
  }

  // Disponibilidade
  if (disponibilidade?.ok) {
    const d = disponibilidade.dados;
    cadeia.push(`Disponibilidade: ✅ Disponível (disp=${d?.disp || '?'})`);
    if (disponibilidade.avisos?.length) {
      disponibilidade.avisos.forEach(a => { cadeia.push(`  ⚠️ Aviso: ${a}`); avisos.push(a); });
    }
  } else if (disponibilidade) {
    const e = disponibilidade.erro;
    cadeia.push(`Disponibilidade: ❌ ${e?.titulo || 'Indisponível'} — ${e?.detalhe || ''}`);
    avisos.push(e?.codigo || 'CVE010');
  }

  // Compatibilidade
  if (compatibilidade?.ok) {
    const c = compatibilidade.dados;
    cadeia.push(`Compatibilidade: score ${c?.score}/100 (${c?.nivel || '?'})`);
    (c?.fatores || []).forEach(f => cadeia.push(`  • ${f}`));
    (c?.penalidades || []).forEach(p => cadeia.push(`  ⚠️ ${p}`));
  }

  // Ranking
  if (ranking?.ok) {
    const r = ranking.dados;
    if (r) {
      cadeia.push(`Ranking: score ${r.score}/100 — ${r.nivel}`);
      (r.fatores || []).forEach(f => cadeia.push(`  • ${f}`));
    }
    (ranking.avisos || []).forEach(a => avisos.push(a));
  }

  cadeia.push(`Score final: ${score ?? '—'}/100`);
  cadeia.push(`Resultado: ${_traduzirResultado(resultado)}`);

  const resumo = resultado === 'selecionada'
    ? `${nomeProf} selecionada para ${nomePac} em ${_formatarData(data)} (${turno}) — score ${score}`
    : resultado === 'sem_candidatas'
    ? `Nenhuma cuidadora disponível para ${nomePac} em ${_formatarData(data)} (${turno})`
    : `${nomeProf} recusada para ${nomePac} em ${_formatarData(data)} (${turno})`;

  return resultadoSucesso({ resumo, decisao: resultado, cadeia, score: score ?? 0, avisos });
}

/**
 * Gera um relatório de cobertura explicado para um paciente no período.
 *
 * @param {object} params
 * @param {object} params.paciente
 * @param {object[]} params.coberturas — resultado de calcularCobertura
 * @param {string} params.startDate
 * @param {string} params.endDate
 * @returns {{ ok: true, dados: RelatorioCoberturaExplicado }}
 */
export function explicarCobertura({ paciente, coberturas, startDate, endDate }) {
  if (!paciente?.id) return resultadoErro('CVE002', 'paciente ausente');

  const entry = coberturas?.find(c => c.paciente?.id === paciente.id);
  if (!entry) return resultadoErro('CVE001', `Sem dados de cobertura para paciente ${paciente.id}`);

  const pct = entry.esperados > 0
    ? Math.round((entry.cobertos / entry.esperados) * 100)
    : 100;

  const linhas = [
    `Paciente: ${paciente.nome || paciente.id}`,
    `Período: ${startDate} a ${endDate}`,
    `Slots esperados: ${entry.esperados}`,
    `Slots cobertos: ${entry.cobertos}`,
    `Slots descobertos: ${entry.esperados - entry.cobertos}`,
    `Cobertura: ${pct}%`,
    `Status: ${_traduzirStatusCobertura(entry.status)}`,
  ];

  return resultadoSucesso({
    paciente,
    status:     entry.status,
    esperados:  entry.esperados,
    cobertos:   entry.cobertos,
    pct,
    linhas,
  });
}

// ── Funções privadas ──────────────────────────────────────────────────────────

function _formatarData(data) {
  if (!data) return '?';
  const [y, m, d] = data.split('-');
  return `${d}/${m}/${y}`;
}

function _traduzirResultado(resultado) {
  const MAP = {
    selecionada:    'Selecionada ✅',
    recusada:       'Recusada ❌',
    sem_candidatas: 'Sem candidatas disponíveis ⚠️',
  };
  return MAP[resultado] || resultado;
}

function _traduzirStatusCobertura(status) {
  const MAP = {
    coberto:       'Coberto ✅',
    parcial:       'Parcialmente coberto ⚠️',
    sem_cobertura: 'Sem cobertura ❌',
    sem_config:    'Sem configuração de grade',
  };
  return MAP[status] || status;
}
