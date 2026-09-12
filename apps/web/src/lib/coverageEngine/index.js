/**
 * coverageEngine/index.js
 *
 * CoverageEngine — Motor de Cobertura Inteligente
 * Singleton + API pública completa.
 *
 * Princípios:
 *   - Fail-open: toda função pública retorna resultadoSucesso/Erro, nunca lança
 *   - Single source of truth: nenhuma decisão de cobertura fora deste motor
 *   - Explainability: toda decisão é rastreável via ce.explicar()
 *   - Zero acoplamento direto: integração com outros motores via lazy import
 *
 * API pública:
 *   ce.buscarDisponiveis()        — quem pode cobrir um slot
 *   ce.buscarCobertura()          — melhor candidata rankeada
 *   ce.validarDisponibilidade()   — verificar disponibilidade individual
 *   ce.validarCompatibilidade()   — score de compatibilidade profissional×paciente
 *   ce.validarCargaHoraria()      — stub (F3: quando carga_horaria_maxima vier do PB)
 *   ce.validarConflitos()         — detectar conflitos de alocação
 *   ce.calcularRanking()          — rankear lista de candidatas
 *   ce.simularCobertura()         — simulações sem gravar no banco
 *   ce.classificarAtendimento()   — classificar status de cobertura
 *   ce.calcularCobertura()        — cobertura por paciente no período
 *   ce.calcularMetricas()         — KPIs agregados
 *   ce.explicar()                 — rastreabilidade completa de uma decisão
 *   ce.status()                   — diagnóstico do motor
 *
 * Sprint F2 — Coverage Engine
 */

import {
  buscarDisponiveis,
  buscarCobertura,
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
  explicarCobertura as _explicarCobertura,
  // simulator
  simularAusencia,
  simularInclusao,
  simularRedistribuicao,
  estimarEquipePorGrade,
} from './resolver.js';

import { COVERAGE_REGISTRY, COVERAGE_EVENTS_REGISTRY } from './registry.js';
import { resultadoSucesso, resultadoErro } from './errorCodes.js';
import { logOperacao } from './logger.js';

// ── Classe ────────────────────────────────────────────────────────────────────

class CoverageEngine {
  constructor() {
    this._version   = '1.0.0';
    this._sprint    = 'F2';
    this._iniciado  = new Date().toISOString();
    this._chamadas  = 0;
    this._erros     = 0;

    // Consumidores de eventos registrados na ETAPA 8
    this._consumidoresRegistrados = false;
  }

  // ── buscarDisponiveis ───────────────────────────────────────────────────────

  /**
   * Busca cuidadoras disponíveis para um slot específico.
   * Combina disponibilidade estática (campo disp) + dinâmica (conflitos reais).
   *
   * @param {object} params — ver resolver.buscarDisponiveis
   * @returns {{ ok: true, dados: object[] }}
   */
  async buscarDisponiveis(params) {
    this._chamadas++;
    try {
      const res = await buscarDisponiveis(params);
      if (!res.ok) this._erros++;
      return res;
    } catch (err) {
      this._erros++;
      return resultadoErro('CVE099', err.message);
    }
  }

  // ── buscarCobertura ─────────────────────────────────────────────────────────

  /**
   * Busca e rankeia a melhor candidata para um slot.
   * Retorna melhor, ranking completo e lista de disponíveis.
   *
   * @param {object} params — ver resolver.buscarCobertura
   * @returns {{ ok: true, dados: { melhor, ranking, disponiveis } }}
   */
  async buscarCobertura(params) {
    this._chamadas++;
    try {
      const res = await buscarCobertura(params);
      if (!res.ok) this._erros++;
      return res;
    } catch (err) {
      this._erros++;
      return resultadoErro('CVE099', err.message);
    }
  }

  // ── validarDisponibilidade ──────────────────────────────────────────────────

  /**
   * Verifica disponibilidade individual de uma cuidadora para um slot.
   *
   * @param {{ cuidadora, data, turno, atendExistentes }} params
   */
  validarDisponibilidade(params) {
    this._chamadas++;
    return verificarDisponibilidade(params);
  }

  // ── validarCompatibilidade ──────────────────────────────────────────────────

  /**
   * Calcula score de compatibilidade profissional × paciente.
   * Weights: vinculo_ativo(40), tipo_compativel(20), sexo(15), especialidade(15), sem_restricoes(10)
   *
   * @param {{ cuidadora, paciente, turno, vinculos }} params
   */
  validarCompatibilidade(params) {
    this._chamadas++;
    return avaliarCompatibilidade(params);
  }

  // ── validarCargaHoraria ─────────────────────────────────────────────────────

  /**
   * Stub F2 — verificação de carga horária.
   * F3: implementar quando campo carga_horaria_maxima existir em profissionais.
   * Retorna CVW006 (advertência) se carga_horaria_maxima não configurada.
   *
   * @param {{ cuidadora, plantoesPeriodo }} params
   */
  validarCargaHoraria({ cuidadora, plantoesPeriodo = 0 }) {
    this._chamadas++;
    const max = cuidadora?.carga_horaria_maxima ?? null;
    if (max === null) {
      return resultadoSucesso(
        { limitado: false, plantoesPeriodo, cargaMaxima: null },
        ['CVW006: carga_horaria_maxima não configurada — sem limite aplicado'],
      );
    }
    if (plantoesPeriodo >= max) {
      return resultadoErro('CVE013', `${plantoesPeriodo} plantões ≥ máximo ${max}`);
    }
    return resultadoSucesso({ limitado: false, plantoesPeriodo, cargaMaxima: max });
  }

  // ── validarConflitos ────────────────────────────────────────────────────────

  /**
   * Detecta conflitos de alocação para uma cuidadora numa data/turno.
   *
   * @param {{ cuidadoraId, data, turno, mapaAlocadas, cuidadoraParceira? }} params
   */
  validarConflitos({ cuidadoraId, data, turno, mapaAlocadas, cuidadoraParceira }) {
    this._chamadas++;
    const res = verificarConflitoMapa(cuidadoraId, data, turno, mapaAlocadas, cuidadoraParceira);
    // BUGFIX-002 (P1-9): `verificarConflitoMapa` SEMPRE retorna um objeto
    // `{temConflito, mensagem}` (truthy em ambos os casos) — nunca `null`/
    // `false` quando não há conflito. A checagem antiga (`res ? erro :
    // sucesso`) tratava esse objeto truthy como "sempre há conflito",
    // então `validarConflitos()` retornava erro (CVE012) para TODA
    // chamada, mesmo quando `temConflito` era `false`. Corrigido para
    // checar o campo real.
    return res.temConflito
      ? resultadoErro('CVE012', res.mensagem || `Conflito detectado para ${cuidadoraId} em ${data} (${turno})`)
      : resultadoSucesso({ conflito: false });
  }

  // ── calcularRanking ─────────────────────────────────────────────────────────

  /**
   * Rankeia lista de candidatas para um slot.
   * Weights: disponibilidade(30), compatibilidade(30), carga_horaria(15), plantoes(15), custo(10)
   *
   * @param {{ candidatas, paciente, data, turno, contextoCarga, contextoCusto, vinculos }} params
   */
  calcularRanking(params) {
    this._chamadas++;
    return rankearCandidatas({ ...params, avaliarCompatib: avaliarCompatibilidade });
  }

  // ── simularCobertura ────────────────────────────────────────────────────────

  /**
   * Ponto de entrada unificado para simulações.
   * @param {'ausencia'|'inclusao'|'redistribuicao'|'equipe'} tipo
   * @param {object} params
   */
  simularCobertura(tipo, params) {
    this._chamadas++;
    switch (tipo) {
      case 'ausencia':       return simularAusencia(params);
      case 'inclusao':       return simularInclusao(params);
      case 'redistribuicao': return simularRedistribuicao(params);
      case 'equipe':         return estimarEquipePorGrade(params?.grade ?? params);
      default:
        return resultadoErro('CVE001', `tipo de simulação inválido: ${tipo}`);
    }
  }

  // ── classificarAtendimento ──────────────────────────────────────────────────

  /** COV-001: classifica status de cobertura de um atendimento. */
  classificarAtendimento(params) {
    this._chamadas++;
    return classificarAtendimento(params);
  }

  // ── calcularCobertura ───────────────────────────────────────────────────────

  /** COV-002: cobertura por paciente num período. */
  calcularCobertura(params) {
    this._chamadas++;
    return calcularCobertura(params);
  }

  // ── calcularMetricas ────────────────────────────────────────────────────────

  /** COV-009: KPIs agregados de cobertura. */
  calcularMetricas(coberturas) {
    this._chamadas++;
    return calcularMetricas(coberturas);
  }

  // ── explicar ────────────────────────────────────────────────────────────────

  /**
   * Rastreabilidade completa de uma decisão de cobertura.
   * Aceita o contexto de uma chamada buscarCobertura + params adicionais.
   *
   * @param {object} params — ver explainer.explicarDecisao
   */
  explicar(params) {
    this._chamadas++;
    return explicarDecisao(params);
  }

  /**
   * Relatório de cobertura explicado para um paciente.
   * @param {{ paciente, coberturas, startDate, endDate }} params
   */
  explicarCobertura(params) {
    this._chamadas++;
    return _explicarCobertura(params);
  }

  // ── Utilitários ─────────────────────────────────────────────────────────────

  /** Constrói mapa de alocações para conflito check. */
  construirMapaAlocadas(atendimentos) {
    return construirMapaAlocadas(atendimentos);
  }

  /** Cuidadoras indisponíveis por sobreposição de grade padrão. */
  calcularIndisponivelsPorEscalas(params) {
    return calcularIndisponivelsPorEscalas(params);
  }

  /** Validação de sobreposição de horários diurno/noturno. */
  validarSobreposicaoHorarios(params) {
    return validarSobreposicaoHorarios(params);
  }

  // ── registrarConsumidores ───────────────────────────────────────────────────

  /**
   * Registra consumidores de Domain Events no DomainEventBus.
   * Chamado uma vez na inicialização da aplicação (ETAPA 8).
   * Lazy import para evitar circularidade.
   */
  async registrarConsumidores() {
    if (this._consumidoresRegistrados) return;
    try {
      const { eventBus } = await import('@/lib/domainEvents');

      // EscalaGerada → invalida referência de conflitos
      eventBus.subscribe('EscalaGerada', (payload) => {
        logOperacao('consumir:EscalaGerada', { escalaId: payload?.escalaId });
        // F3: invalidar cache de conflitos quando implementado
      });

      // PacienteEstadoAlterado → atualizar disponibilidade dinâmica
      eventBus.subscribe('PacienteEstadoAlterado', (payload) => {
        logOperacao('consumir:PacienteEstadoAlterado', { pacienteId: payload?.pacienteId });
        // F3: recalcular disponibilidade quando estado operacional mudar
      });

      this._consumidoresRegistrados = true;
      logOperacao('registrarConsumidores', { resultado: 'consumidores registrados' });
    } catch (err) {
      // Fail-open: se DomainEventBus não disponível, log e continua
      logOperacao('registrarConsumidores', { resultado: `falha — ${err.message}` });
    }
  }

  // ── status ──────────────────────────────────────────────────────────────────

  /**
   * Diagnóstico do motor.
   * @returns {{ ok: true, dados: StatusEngine }}
   */
  status() {
    const regras   = Object.keys(COVERAGE_REGISTRY).length;
    const eventos  = Object.keys(COVERAGE_EVENTS_REGISTRY).length;
    const publicados = Object.values(COVERAGE_EVENTS_REGISTRY).filter(e => e.tipo === 'publicado').length;
    const consumidos = Object.values(COVERAGE_EVENTS_REGISTRY).filter(e => e.tipo === 'consumido').length;

    return resultadoSucesso({
      motor:    'CoverageEngine',
      versao:   this._version,
      sprint:   this._sprint,
      iniciado: this._iniciado,
      chamadas: this._chamadas,
      erros:    this._erros,
      taxaErro: this._chamadas > 0 ? `${((this._erros / this._chamadas) * 100).toFixed(1)}%` : '0%',
      regras,
      eventos:  { total: eventos, publicados, consumidos },
      consumidoresRegistrados: this._consumidoresRegistrados,
      modulos: ['errorCodes','logger','availability','matcher','ranking','validator','resolver','simulator','explainer','registry'],
    });
  }
}

// ── Singleton ─────────────────────────────────────────────────────────────────

/** @type {CoverageEngine} */
const ce = new CoverageEngine();

export default ce;
export { ce };

// ── Named exports (sem instância) ─────────────────────────────────────────────

export {
  // Public API functions (stateless, sem singleton)
  buscarDisponiveis,
  buscarCobertura,
  verificarDisponibilidade,
  avaliarCompatibilidade,
  rankearCandidatas,
  selecionarMelhor,
  classificarAtendimento,
  calcularCobertura,
  calcularMetricas,
  validarSobreposicaoHorarios,
  explicarDecisao,
  simularAusencia,
  simularInclusao,
  simularRedistribuicao,
  estimarEquipePorGrade,
  construirMapaAlocadas,
  verificarConflitoMapa,
  calcularIndisponivelsPorEscalas,
  // Registry / constants
  COVERAGE_REGISTRY,
  COVERAGE_EVENTS_REGISTRY,
};
