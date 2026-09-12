/**
 * coverageEngine/ranking.js
 *
 * Algoritmo de ranking de profissionais para cobertura.
 *
 * Combina critérios de disponibilidade, compatibilidade, carga horária,
 * quantidade de plantões no período, custo financeiro e prioridade operacional
 * em um score composto (0–100).
 *
 * Retorna a lista rankeada com score, justificativa e fatores utilizados.
 *
 * Sprint F2 — Coverage Engine
 */

import { resultadoSucesso, resultadoErro, COVERAGE_WARNINGS } from './errorCodes.js';
import { logOperacao, logAviso, iniciarTimer } from './logger.js';

// ── Pesos do score composto ───────────────────────────────────────────────────

const PESOS = {
  disponibilidade:  30, // disponível e sem conflito: 30pts
  compatibilidade:  30, // score de compatibilidade (0–100) → normalizado
  carga_horaria:    15, // quanto menor a carga atual, maior a pontuação
  plantoes_periodo: 15, // quanto menos plantões no período, maior a pontuação
  custo:            10, // quanto menor o custo, maior a pontuação (dentro da política)
};

// Score máximo: 100
const SCORE_MINIMO_RECOMENDADO = 60;

// ── API pública ───────────────────────────────────────────────────────────────

/**
 * Rankeia uma lista de candidatas para um plantão.
 *
 * @param {object} params
 * @param {object[]} params.candidatas        — cuidadoras disponíveis e compatíveis
 * @param {object} params.paciente            — paciente que precisa de cobertura
 * @param {string} params.data                — 'YYYY-MM-DD'
 * @param {string} params.turno               — 'diurno' | 'noturno'
 * @param {object} params.contextoCarga       — { [cuidadoraId]: { plantoes: number, horasMes: number } }
 * @param {object} params.contextoCusto       — { [cuidadoraId]: number } — custo por plantão
 * @param {object[]} [params.vinculos]        — profissional_clientes para compatibilidade
 * @param {Function} [params.avaliarCompatib] — função do matcher (injetada para evitar import circular)
 * @returns {{ ok: true, dados: RankingResult[] } | { ok: false, erro: object }}
 *
 * @typedef {{
 *   cuidadora:     object,
 *   score:         number,
 *   nivel:         string,
 *   justificativa: string,
 *   fatores:       string[],
 * }} RankingResult
 */
export function rankearCandidatas({
  candidatas,
  paciente,
  data,
  turno,
  contextoCarga   = {},
  contextoCusto   = {},
  vinculos        = [],
  avaliarCompatib = null,
}) {
  const fim = iniciarTimer('rankearCandidatas');

  if (!Array.isArray(candidatas) || candidatas.length === 0) {
    logAviso('rankearCandidatas', { resultado: 'lista vazia', detalhe: COVERAGE_WARNINGS.CVW003.codigo });
    return resultadoSucesso([], [COVERAGE_WARNINGS.CVW003.codigo]);
  }

  if (!paciente?.id) return resultadoErro('CVE002', 'paciente.id ausente');

  const ranked = candidatas.map(cuidadora => {
    const fatores = [];
    let score = 0;

    // ── 1. Disponibilidade (30pts) — assumida como pré-verificada ────────────
    score += PESOS.disponibilidade;
    fatores.push(`Disponível: +${PESOS.disponibilidade}pts`);

    // ── 2. Compatibilidade (30pts, normalizada) ───────────────────────────────
    let scoreCompatib = 70; // default neutro se não houver avaliador
    if (typeof avaliarCompatib === 'function') {
      const r = avaliarCompatib({ cuidadora, paciente, turno, vinculos });
      scoreCompatib = r.ok ? (r.dados?.score ?? 70) : 0;
    }
    const ptCompatib = Math.round((scoreCompatib / 100) * PESOS.compatibilidade);
    score += ptCompatib;
    fatores.push(`Compatibilidade (${scoreCompatib}/100): +${ptCompatib}pts`);

    // ── 3. Carga horária (15pts) ──────────────────────────────────────────────
    const carga = contextoCarga[cuidadora.id] || { plantoes: 0, horasMes: 0 };
    const limiteHoras = 220; // carga máxima mensal referência (home care 12x36)
    const pctCarga = Math.min(1, carga.horasMes / limiteHoras);
    const ptCarga = Math.round((1 - pctCarga) * PESOS.carga_horaria);
    score += ptCarga;
    fatores.push(`Carga horária (${carga.horasMes}h): +${ptCarga}pts`);

    // ── 4. Plantões no período (15pts) ────────────────────────────────────────
    const limitePlantoes = 30; // referência máxima no mês
    const pctPlantoes = Math.min(1, carga.plantoes / limitePlantoes);
    const ptPlantoes = Math.round((1 - pctPlantoes) * PESOS.plantoes_periodo);
    score += ptPlantoes;
    fatores.push(`Plantões no período (${carga.plantoes}): +${ptPlantoes}pts`);

    // ── 5. Custo (10pts — menor custo ganha mais pontos) ─────────────────────
    const custo = contextoCusto[cuidadora.id] ?? 0;
    const custoMax = Math.max(...Object.values(contextoCusto).filter(Boolean), 1);
    const ptCusto = custo === 0
      ? PESOS.custo
      : Math.round((1 - custo / custoMax) * PESOS.custo);
    score += ptCusto;
    fatores.push(`Custo estimado R$${custo.toFixed(2)}: +${ptCusto}pts`);

    // ── Score final ───────────────────────────────────────────────────────────
    score = Math.min(100, Math.max(0, score));
    const nivel = score >= 80 ? 'alta' : score >= 60 ? 'media' : score >= 40 ? 'baixa' : 'insuficiente';
    const justificativa = _gerarJustificativa(cuidadora, score, nivel, carga, custo);

    return {
      cuidadora,
      score,
      nivel,
      justificativa,
      fatores,
      cargaAtual:   carga,
      custoEstimado: custo,
    };
  });

  // Ordena por score decrescente; empate → menor custo
  ranked.sort((a, b) => b.score - a.score || a.custoEstimado - b.custoEstimado);

  const avisos = [];
  if (ranked.length > 0 && ranked[0].score < SCORE_MINIMO_RECOMENDADO) {
    avisos.push(COVERAGE_WARNINGS.CVW006.codigo);
    logAviso('rankearCandidatas', { score: ranked[0].score, detalhe: 'melhor candidata abaixo do limiar recomendado' });
  }

  fim({ paciente: paciente.nome || paciente.id, turno, resultado: `${ranked.length} candidata(s)` });

  return resultadoSucesso(ranked, avisos);
}

/**
 * Retorna apenas a melhor candidata (posição 0 do ranking).
 *
 * @param {Parameters<typeof rankearCandidatas>[0]} params
 * @returns {{ ok: true, dados: RankingResult | null } | { ok: false, erro: object }}
 */
export function selecionarMelhor(params) {
  const r = rankearCandidatas(params);
  if (!r.ok) return r;
  return resultadoSucesso(r.dados[0] ?? null, r.avisos);
}

// ── Funções privadas ──────────────────────────────────────────────────────────

function _gerarJustificativa(cuidadora, score, nivel, carga, custo) {
  const nome = cuidadora.nome || `ID:${cuidadora.id}`;
  const partes = [
    `${nome} — score ${score}/100 (${nivel})`,
    `${carga.plantoes} plantões no período`,
    `${carga.horasMes}h trabalhadas`,
    custo > 0 ? `custo R$${custo.toFixed(2)}/plantão` : 'custo não disponível',
  ];
  return partes.join(' | ');
}
