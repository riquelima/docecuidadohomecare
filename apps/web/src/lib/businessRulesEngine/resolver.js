/**
 * businessRulesEngine/resolver.js
 *
 * Resolver de regras de negócio com cache e fallback.
 *
 * RESPONSABILIDADES:
 *   1. Tentar carregar regras do PocketBase (coleção `regras_negocio`)
 *   2. Mesclar metadados do banco com funções avaliadoras do registry local
 *   3. Manter cache em memória com TTL configurável
 *   4. Fallback transparente para registry local quando banco indisponível
 *
 * DESIGN:
 *   - Nunca bloqueia operação por falha de cache/banco.
 *   - Sempre retorna algo avaliável (regra local ou mesclada do banco).
 *   - O banco pode sobrescrever: nome, descricao, prioridade, ativo.
 *   - O banco NÃO pode sobrescrever: a função avaliar() — esta fica sempre no código.
 *
 * Sprint M5 — Business Rules Engine
 */

import { buscarRegra, listarRegrasAtivas } from './registry';
import { logCache, logErro, logAviso } from './logger';

// ── Configuração de cache ─────────────────────────────────────────────────────

const CACHE_TTL_MS    = 5 * 60 * 1000; // 5 minutos
const COLECAO_PB      = 'regras_negocio';

let _cache            = null;   // Map<codigo, regra_mesclada> | null
let _cacheTimestamp   = 0;
let _pbDisponivel     = null;   // null = não testado; true/false = testado

// ── Lazy import do PocketBase (evita circular dep) ───────────────────────────

async function _getPb() {
  try {
    const mod = await import('@/lib/pocketbaseClient');
    return mod.default;
  } catch {
    return null;
  }
}

// ── Cache ─────────────────────────────────────────────────────────────────────

function _cacheValido() {
  return _cache !== null && (Date.now() - _cacheTimestamp) < CACHE_TTL_MS;
}

/**
 * Invalida o cache de regras.
 * Chamar quando uma regra for alterada no banco.
 */
export function invalidarCacheBRE() {
  _cache = null;
  _cacheTimestamp = 0;
  _pbDisponivel = null;
  logCache('INVALIDATE', 'Cache do BRE invalidado manualmente.');
}

// ── Carregamento do banco ─────────────────────────────────────────────────────

async function _carregarDoBanco() {
  const pb = await _getPb();
  if (!pb) {
    logAviso('PocketBase client não disponível para BRE.', {});
    _pbDisponivel = false;
    return null;
  }

  try {
    // A0.1 P-001: getList com limite explícito — business_rules é bounded por design (≤200 regras)
    const { items: registros } = await pb.collection(COLECAO_PB).getList(1, 500, {
      sort: 'prioridade',
    });

    _pbDisponivel = true;

    // Mescla: metadados do banco + função avaliar() do registry local
    const mesclado = new Map();
    for (const reg of registros) {
      const local = buscarRegra(reg.codigo);
      if (!local) {
        logAviso(`Regra '${reg.codigo}' existe no banco mas não tem avaliador local.`, { reg });
        continue;
      }
      mesclado.set(reg.codigo, {
        ...local,                    // base: código + função avaliar()
        nome:      reg.nome      || local.nome,
        descricao: reg.descricao || local.descricao,
        prioridade: reg.prioridade  != null ? reg.prioridade : local.prioridade,
        ativo:     reg.ativo     != null ? reg.ativo     : local.ativo,
        versao:    reg.versao    != null ? reg.versao    : local.versao,
        _origem:   'banco',
      });
    }

    return mesclado;

  } catch (err) {
    _pbDisponivel = false;
    if (err?.status === 404 || err?.status === 400) {
      logAviso('Tabela regras_negocio indisponível no banco; mantendo fallback local.', { status: err?.status });
    } else {
      logErro('_carregarDoBanco', err, { colecao: COLECAO_PB });
    }
    return null;
  }
}

// ── Resolver principal ────────────────────────────────────────────────────────

/**
 * Inicializa (ou renova) o cache de regras.
 * Chamado automaticamente na primeira avaliação ou quando o cache expira.
 *
 * @returns {Promise<void>}
 */
export async function inicializarBRE() {
  if (_cacheValido()) {
    logCache('HIT', `Cache válido — ${_cache.size} regras em memória.`);
    return;
  }

  logCache('MISS', 'Recarregando regras do banco...');
  const banco = await _carregarDoBanco();

  if (banco && banco.size > 0) {
    _cache = banco;
    _cacheTimestamp = Date.now();
    logCache('RELOAD', `${banco.size} regras carregadas do banco.`);
  } else {
    // Fallback: popula cache com registry local
    _cache = new Map();
    for (const regra of listarRegrasAtivas()) {
      _cache.set(regra.codigo, { ...regra, _origem: 'local' });
    }
    _cacheTimestamp = Date.now();
    logCache('RELOAD', `Banco indisponível — usando ${_cache.size} regras locais como fallback.`);
  }
}

/**
 * Retorna a regra resolvida (banco + local) para um código.
 * Se o cache estiver frio, usa o registry local diretamente (síncrono).
 *
 * @param {string} codigo — ex: 'BR-006'
 * @returns {object|null}
 */
export function resolverRegra(codigo) {
  if (_cacheValido() && _cache.has(codigo)) {
    return _cache.get(codigo);
  }
  // Fallback síncrono: registry local
  const local = buscarRegra(codigo);
  if (local) return { ...local, _origem: 'local_sync' };
  return null;
}

/**
 * Retorna todas as regras resolvidas, ordenadas por prioridade.
 *
 * @returns {object[]}
 */
export function resolverTodasRegras() {
  if (_cacheValido()) {
    return [..._cache.values()].sort((a, b) => (a.prioridade ?? 99) - (b.prioridade ?? 99));
  }
  return listarRegrasAtivas();
}

// ── Status do resolver ────────────────────────────────────────────────────────

/**
 * Retorna o estado atual do cache e conectividade com o banco.
 *
 * @returns {{ cacheValido: boolean, totalRegras: number, origemAtual: string, pbDisponivel: boolean|null, idadeCache: number }}
 */
export function statusResolver() {
  const idadeMs = _cache ? Date.now() - _cacheTimestamp : null;
  const total   = _cache ? _cache.size : 0;
  const origens = _cache
    ? [...new Set([..._cache.values()].map(r => r._origem))].join('+')
    : 'sem_cache';

  return {
    cacheValido:  _cacheValido(),
    totalRegras:  total,
    origemAtual:  origens,
    pbDisponivel: _pbDisponivel,
    idadeCache:   idadeMs,
  };
}
