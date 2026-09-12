/**
 * businessRulesEngine/index.js
 *
 * Ponto de entrada e singleton do Business Rules Engine (BRE).
 *
 * EXPORTA:
 *   - `bre` — singleton da instância do BRE (uso principal)
 *   - Módulos individuais para acesso direto quando necessário
 *
 * USO NOS MOTORES:
 *   import { bre } from '@/lib/businessRulesEngine';
 *
 *   const resultado = bre.avaliar('BR-011', { excecao_ativa: true, excecao_tipo: 'hospitalizacao' });
 *   if (!resultado.permitido) return resultado; // repassa para quem chamou
 *
 * API DO SINGLETON:
 *   bre.avaliar(codigo, contexto)         → BREResult (síncrono, usa cache local)
 *   bre.avaliarLista(codigos, contexto)   → BREResult (síncrono)
 *   bre.avaliarCategoria(cat, contexto)   → BREResult (síncrono)
 *   bre.simular(codigo, contexto)         → BREResult (síncrono, sem logging operacional)
 *   bre.explicar(codigo, contexto)        → BREExplanation (síncrono)
 *   bre.listar()                          → regra[] (síncrono)
 *   bre.inicializar()                     → Promise<void> (async, carrega banco)
 *   bre.status()                          → StatusResolver
 *   bre.invalidarCache()                  → void
 *
 * Sprint M5 — Business Rules Engine
 */

import {
  avaliarRegra,
  avaliarLista,
  avaliarCategoria,
  simularRegra,
  explicarRegra,
} from './evaluator';

import {
  inicializarBRE,
  resolverTodasRegras,
  statusResolver,
  invalidarCacheBRE,
} from './resolver';

import { logInfo } from './logger';

// ── Classe BRE (singleton) ────────────────────────────────────────────────────

class BusinessRulesEngine {
  constructor() {
    this._inicializado = false;
    logInfo('BusinessRulesEngine instanciado.');
  }

  // ── Inicialização (async) ─────────────────────────────────────────────────

  /**
   * Carrega (ou renova) o cache de regras do PocketBase.
   * Chamar no bootstrap da aplicação ou quando o banco estiver disponível.
   * NÃO é obrigatório — o BRE opera com fallback local sem inicialização prévia.
   *
   * @returns {Promise<void>}
   */
  async inicializar() {
    await inicializarBRE();
    this._inicializado = true;
  }

  // ── Avaliação ─────────────────────────────────────────────────────────────

  /**
   * Avalia uma regra específica.
   *
   * @param {string} codigo   — ex: 'BR-011'
   * @param {object} contexto — campos necessários para a regra
   * @param {string} [motor]  — nome do motor chamador (para logging)
   * @returns {Readonly<BREResult>}
   */
  avaliar(codigo, contexto, motor = '?') {
    return avaliarRegra(codigo, contexto, motor);
  }

  /**
   * Avalia uma lista de regras em sequência.
   * A primeira bloqueante encerra a avaliação.
   *
   * @param {string[]} codigos
   * @param {object}   contexto
   * @param {string}   [motor]
   * @returns {Readonly<BREResult>}
   */
  avaliarLista(codigos, contexto, motor = '?') {
    return avaliarLista(codigos, contexto, motor);
  }

  /**
   * Avalia todas as regras de uma categoria.
   *
   * @param {string} categoria — ex: 'escala.turno'
   * @param {object} contexto
   * @param {string} [motor]
   * @returns {Readonly<BREResult>}
   */
  avaliarCategoria(categoria, contexto, motor = '?') {
    return avaliarCategoria(categoria, contexto, motor);
  }

  // ── Simulação ─────────────────────────────────────────────────────────────

  /**
   * Simula uma avaliação sem logging operacional.
   * Ideal para pré-validações na UI.
   *
   * @param {string} codigo
   * @param {object} contexto
   * @returns {Readonly<BREResult>}
   */
  simular(codigo, contexto) {
    return simularRegra(codigo, contexto);
  }

  // ── Explainability ────────────────────────────────────────────────────────

  /**
   * Retorna a explicação completa de uma decisão de regra.
   * Responde: "por que o BRE bloqueou/permitiu?"
   *
   * @param {string} codigo
   * @param {object} contexto
   * @returns {BREExplanation}
   */
  explicar(codigo, contexto) {
    return explicarRegra(codigo, contexto);
  }

  // ── Listagem ──────────────────────────────────────────────────────────────

  /**
   * Lista todas as regras ativas (banco + local, ordenadas por prioridade).
   *
   * @returns {object[]}
   */
  listar() {
    return resolverTodasRegras();
  }

  // ── Cache e status ────────────────────────────────────────────────────────

  /**
   * Invalida o cache — força reload do banco na próxima avaliação.
   */
  invalidarCache() {
    invalidarCacheBRE();
  }

  /**
   * Retorna o estado atual do cache e conectividade PocketBase.
   *
   * @returns {{ cacheValido: boolean, totalRegras: number, origemAtual: string, pbDisponivel: boolean|null }}
   */
  status() {
    return statusResolver();
  }
}

// ── Singleton ─────────────────────────────────────────────────────────────────

/**
 * Instância única do Business Rules Engine.
 * Importar e usar diretamente nos motores.
 *
 * @type {BusinessRulesEngine}
 */
export const bre = new BusinessRulesEngine();

// ── Re-exports de módulos individuais ────────────────────────────────────────

// Leaf nodes
export { CODIGOS_BRE, resultadoPermitido, resultadoBloqueado, criarObservacao } from './errorCodes';
export { logAvaliacao, logExplicacao, logSimulacao, logCache, logErro, logAviso, logInfo } from './logger';
export { REGRAS_LOCAIS, listarRegrasAtivas, listarRegrasPorCategoria, buscarRegra, resumoRegistry } from './registry';

// Resolver
export { inicializarBRE, resolverRegra, resolverTodasRegras, statusResolver, invalidarCacheBRE } from './resolver';

// Evaluator
export { avaliarRegra, avaliarLista, avaliarCategoria, simularRegra, explicarRegra } from './evaluator';

// Classe (para extensão futura)
export { BusinessRulesEngine };

export default bre;
