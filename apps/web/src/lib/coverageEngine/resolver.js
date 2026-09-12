/**
 * coverageEngine/resolver.js
 *
 * Orquestrador principal do CoverageEngine.
 *
 * Combina availability + matcher + ranking + explainer para resolver:
 *   - buscarDisponiveis(): quem pode cobrir um slot
 *   - buscarCobertura(): melhor candidata rankeada para um slot
 *   - explicarDecisao(): rastreabilidade completa
 *
 * ZERO imports diretos de outros motores (EscalaEngine, OSE, BRE, FE).
 * Toda integração via APIs públicas injetadas no runtime (ETAPA 8).
 *
 * Sprint F2 — Coverage Engine
 */

import { resultadoSucesso, resultadoErro } from './errorCodes.js';
import { logOperacao, logErro, iniciarTimer } from './logger.js';
import {
  verificarDisponibilidade,
  construirMapaAlocadas,
  verificarConflitoMapa,
  calcularIndisponivelsPorEscalas,
} from './availability.js';
import { avaliarCompatibilidade } from './matcher.js';
import { rankearCandidatas, selecionarMelhor } from './ranking.js';
import { explicarDecisao, explicarCobertura } from './explainer.js';
import { classificarAtendimento, calcularCobertura, calcularMetricas, validarSobreposicaoHorarios } from './validator.js';
import { simularAusencia, simularInclusao, simularRedistribuicao, estimarEquipePorGrade } from './simulator.js';

// ── API pública do Resolver ───────────────────────────────────────────────────

/**
 * Busca cuidadoras disponíveis para um slot específico.
 *
 * @param {object} params
 * @param {object}   params.paciente           — paciente que precisa de cobertura
 * @param {string}   params.data               — 'YYYY-MM-DD'
 * @param {string}   params.turno              — 'diurno' | 'noturno'
 * @param {object[]} params.cuidadoras         — todas as cuidadoras ativas
 * @param {object[]} params.atendExistentes    — atendimentos do período
 * @param {object[]} [params.vinculos]         — profissional_clientes
 * @param {object[]} [params.escalasPadrao]    — para conflito de escala padrão
 * @param {Set<string>} [params.diasDoPaciente] — dias da semana do paciente
 * @param {Function} [params.getConfiguracaoModalidade]
 * @returns {{ ok: true, dados: object[] }} — cuidadoras disponíveis
 */
export async function buscarDisponiveis({
  paciente,
  data,
  turno,
  cuidadoras,
  atendExistentes = [],
  vinculos        = [],
  escalasPadrao   = [],
  diasDoPaciente  = new Set(),
  getConfiguracaoModalidade,
}) {
  const fim = iniciarTimer('buscarDisponiveis');

  if (!paciente?.id) return resultadoErro('CVE002', 'paciente.id ausente');
  if (!data || !turno) return resultadoErro('CVE001', 'data ou turno ausente');

  try {
    // Calcular indisponíveis por sobreposição de escala padrão
    const indisponiveis = (escalasPadrao.length > 0 && getConfiguracaoModalidade)
      ? calcularIndisponivelsPorEscalas({ paciente, escalasPadrao, diasDoPaciente, getConfiguracaoModalidade })
      : new Set();

    const disponíveis = [];

    for (const c of (cuidadoras || [])) {
      if (indisponiveis.has(c.id)) continue;

      const r = verificarDisponibilidade({ cuidadora: c, data, turno, atendExistentes });
      if (r.ok) disponíveis.push(c);
    }

    fim({ paciente: paciente.nome || paciente.id, turno, resultado: `${disponíveis.length} disponíveis` });
    return resultadoSucesso(disponíveis);
  } catch (err) {
    logErro('buscarDisponiveis', err);
    return resultadoErro('CVE099', err.message);
  }
}

/**
 * Busca e rankeia a melhor candidata para um slot.
 *
 * @param {object} params — igual a buscarDisponiveis + contextoCarga + contextoCusto
 * @returns {{ ok: true, dados: { melhor: object | null, ranking: object[], disponiveis: object[] } }}
 */
export async function buscarCobertura({
  paciente,
  data,
  turno,
  cuidadoras,
  atendExistentes = [],
  vinculos        = [],
  escalasPadrao   = [],
  diasDoPaciente  = new Set(),
  getConfiguracaoModalidade,
  contextoCarga   = {},
  contextoCusto   = {},
}) {
  const fim = iniciarTimer('buscarCobertura');

  // 1. Buscar disponíveis
  const dispRes = await buscarDisponiveis({
    paciente, data, turno, cuidadoras, atendExistentes,
    vinculos, escalasPadrao, diasDoPaciente, getConfiguracaoModalidade,
  });
  if (!dispRes.ok) return dispRes;

  const disponíveis = dispRes.dados;
  if (disponíveis.length === 0) {
    fim({ paciente: paciente.nome || paciente.id, turno, resultado: 'sem_candidatas' });

    // Publicar evento CoberturaNaoEncontrada (lazy, fire-and-forget)
    _publicarEvento('CoberturaNaoEncontrada', { pacienteId: paciente.id, data, turno }).catch(() => {});

    return resultadoSucesso({ melhor: null, ranking: [], disponiveis: [] });
  }

  // 2. Rankear
  const rankRes = rankearCandidatas({
    candidatas:      disponíveis,
    paciente,
    data,
    turno,
    contextoCarga,
    contextoCusto,
    vinculos,
    avaliarCompatib: avaliarCompatibilidade,
  });

  if (!rankRes.ok) return rankRes;

  const melhor = rankRes.dados[0] ?? null;

  if (melhor) {
    _publicarEvento('CoberturaEncontrada', { pacienteId: paciente.id, data, turno, cuidadoraId: melhor.cuidadora.id, score: melhor.score }).catch(() => {});
    _publicarEvento('ProfissionalSelecionado', { pacienteId: paciente.id, data, turno, cuidadoraId: melhor.cuidadora.id, score: melhor.score }).catch(() => {});
  }

  fim({ paciente: paciente.nome || paciente.id, turno, resultado: melhor ? `score=${melhor.score}` : 'sem_cobertura' });

  return resultadoSucesso({
    melhor:     melhor ?? null,
    ranking:    rankRes.dados,
    disponiveis: disponíveis,
  });
}

// ── Re-exports da API pública ─────────────────────────────────────────────────

export {
  // availability
  verificarDisponibilidade,
  construirMapaAlocadas,
  verificarConflitoMapa,
  calcularIndisponivelsPorEscalas,
  // matcher
  avaliarCompatibilidade,
  // ranking
  rankearCandidatas,
  selecionarMelhor,
  // validator
  classificarAtendimento,
  calcularCobertura,
  calcularMetricas,
  validarSobreposicaoHorarios,
  // explainer
  explicarDecisao,
  explicarCobertura,
  // simulator
  simularAusencia,
  simularInclusao,
  simularRedistribuicao,
  estimarEquipePorGrade,
};

// ── Funções privadas ──────────────────────────────────────────────────────────

async function _publicarEvento(tipo, dados) {
  try {
    const { eventBus } = await import('@/lib/domainEvents');
    // BUGFIX-001 (CLEAN-002, achado #2): `eventBus.publish(tipo, dados)` era
    // chamado com 2 argumentos, mas `DomainEventBus.publish(event)` (bus.js)
    // espera UM objeto de evento com `.tipo` string — `event.tipo` chegava
    // `undefined` (o 2º argumento, `dados`, era descartado), e o guard
    // `typeof event.tipo !== 'string'` derrubava a publicação silenciosamente
    // (fire-and-forget, sem exceção visível). Nenhum dos 3 eventos publicados
    // aqui (CoberturaEncontrada/CoberturaNaoEncontrada/ProfissionalSelecionado)
    // chegava de fato ao barramento, apesar de marcados `integrado: true` em
    // coverageEngine/registry.js. Corrigido para montar o evento no mesmo
    // formato `{tipo, payload, timestamp}` já usado por
    // workflowEngine/workflowEvents.js (mesma classe de bug, corrigida lá na
    // EVENT PLATFORM Fase 2) — `motor` passa a viver dentro de `payload`,
    // não mais como 3º campo solto.
    eventBus.publish({
      tipo,
      payload: { ...dados, motor: 'CoverageEngine' },
      timestamp: new Date().toISOString(),
    });
  } catch {
    // fire-and-forget — nunca bloqueia operação principal
  }
}
