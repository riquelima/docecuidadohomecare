/**
 * financialEngine/resolver.js
 * Acesso a dados financeiros do PocketBase com cache TTL.
 * Lazy import de PocketBase para evitar dependências circulares.
 *
 * Imports: errorCodes, logger.
 */

import { toNum, criarObservacao, CODIGOS_FE } from './errorCodes.js';
import { logInfo, logErro, logAviso } from './logger.js';

// ─── Config ───────────────────────────────────────────────────────────────────

const CACHE_TTL_MS       = 5 * 60 * 1000; // 5 minutos
const LIMIT_ATENDIMENTOS = 5000;
const LIMIT_FINANCEIRO   = 1000;
const LIMIT_PACIENTES    = 1500;

// ─── Cache simples por chave ──────────────────────────────────────────────────

const _cache = new Map(); // key → { data, timestamp }

const _cacheGet = (key) => {
  const entry = _cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) { _cache.delete(key); return null; }
  return entry.data;
};

const _cacheSet = (key, data) => {
  _cache.set(key, { data, timestamp: Date.now() });
  return data;
};

export const invalidarCacheFE = (prefix = null) => {
  if (prefix) {
    for (const key of _cache.keys()) {
      if (key.startsWith(prefix)) _cache.delete(key);
    }
  } else {
    _cache.clear();
  }
  logInfo('Cache do FinancialEngine invalidado', { prefix: prefix || 'all' });
};

// ─── Lazy PocketBase ─────────────────────────────────────────────────────────

let _pb = null;
const getPb = async () => {
  if (!_pb) {
    try {
      const mod = await import('@/lib/pocketbaseClient');
      _pb = mod.default;
    } catch (err) {
      logErro('getPb', err);
      return null;
    }
  }
  return _pb;
};

// ─── Helpers de período ───────────────────────────────────────────────────────

/**
 * Gera filtro de data para um mês.
 * @param {string} mes — 'MM/YYYY' ou 'yyyy-MM'
 */
export const filtroMes = (mes) => {
  let yyyy, mm;
  if (/^\d{2}\/\d{4}$/.test(mes)) {
    [mm, yyyy] = mes.split('/');
  } else if (/^\d{4}-\d{2}$/.test(mes)) {
    [yyyy, mm] = mes.split('-');
  } else {
    throw new Error(`Formato de mês inválido: "${mes}"`);
  }
  const lastDay = new Date(parseInt(yyyy), parseInt(mm), 0).getDate();
  const start   = `${yyyy}-${mm}-01 00:00:00`;
  const end     = `${yyyy}-${mm}-${String(lastDay).padStart(2, '0')} 23:59:59`;
  return { start, end, yyyy, mm, lastDay };
};

// ─── Resolvers ───────────────────────────────────────────────────────────────

/**
 * Busca atendimentos de um mês com cache.
 * @param {string} mes — 'MM/YYYY' ou 'yyyy-MM'
 * @param {string[]} extraFields — campos adicionais
 */
export const resolverAtendimentosMes = async (mes, extraFields = []) => {
  const cacheKey = `atendimentos:${mes}:${extraFields.join(',')}`;
  const cached = _cacheGet(cacheKey);
  if (cached) { logInfo('Cache HIT', { key: cacheKey }); return cached; }

  const pb = await getPb();
  if (!pb) return [];

  try {
    const { start, end } = filtroMes(mes);
    const fields = ['id', 'data', 'faturamento', 'custo_total',
      'paciente_id', 'cuidadora_diurno_id', 'cuidadora_noturno_id',
      'valor_pago_diurno', 'valor_pago_noturno', ...extraFields].join(',');

    const page = await pb.collection('atendimentos').getList(1, LIMIT_ATENDIMENTOS, {
      filter: `data >= "${start}" && data <= "${end}"`,
      fields,
      $autoCancel: false,
    });

    logInfo('resolverAtendimentosMes', { mes, total: page.items.length });
    return _cacheSet(cacheKey, page.items);
  } catch (err) {
    logErro('resolverAtendimentosMes', err, { mes });
    return [];
  }
};

/**
 * Busca atendimentos de um mês com expand de paciente e cuidadoras.
 */
export const resolverAtendimentosMesExpandido = async (mes) => {
  const cacheKey = `atendimentos_exp:${mes}`;
  const cached = _cacheGet(cacheKey);
  if (cached) return cached;

  const pb = await getPb();
  if (!pb) return [];

  try {
    const { start, end } = filtroMes(mes);
    const page = await pb.collection('atendimentos').getList(1, LIMIT_ATENDIMENTOS, {
      filter: `data >= "${start}" && data <= "${end}"`,
      expand: 'paciente_id,cuidadora_diurno_id,cuidadora_noturno_id',
      $autoCancel: false,
    });
    return _cacheSet(cacheKey, page.items);
  } catch (err) {
    logErro('resolverAtendimentosMesExpandido', err, { mes });
    return [];
  }
};

/**
 * Busca recebimentos de um mês com cache.
 */
export const resolverRecebimentosMes = async (mes) => {
  const cacheKey = `recebimentos:${mes}`;
  const cached = _cacheGet(cacheKey);
  if (cached) return cached;

  const pb = await getPb();
  if (!pb) return [];

  try {
    const page = await pb.collection('recebimentos_clientes').getList(1, LIMIT_FINANCEIRO, {
      filter: `mes = "${mes}"`,
      expand: 'paciente_id',
      $autoCancel: false,
    });
    return _cacheSet(cacheKey, page.items);
  } catch (err) {
    logErro('resolverRecebimentosMes', err, { mes });
    return [];
  }
};

/**
 * Busca pagamentos de um mês com cache.
 */
export const resolverPagamentosMes = async (mes) => {
  const cacheKey = `pagamentos:${mes}`;
  const cached = _cacheGet(cacheKey);
  if (cached) return cached;

  const pb = await getPb();
  if (!pb) return [];

  try {
    const page = await pb.collection('pagamentos_cuidadoras').getList(1, LIMIT_FINANCEIRO, {
      filter: `mes = "${mes}"`,
      expand: 'cuidadora_id',
      $autoCancel: false,
    });
    return _cacheSet(cacheKey, page.items);
  } catch (err) {
    logErro('resolverPagamentosMes', err, { mes });
    return [];
  }
};

/**
 * Busca adiantamentos de um período.
 */
export const resolverAdiantamentosPeriodo = async (start, end) => {
  const cacheKey = `adiantamentos:${start}:${end}`;
  const cached = _cacheGet(cacheKey);
  if (cached) return cached;

  const pb = await getPb();
  if (!pb) return [];

  try {
    const page = await pb.collection('adiantamentos').getList(1, 500, {
      filter: `data >= "${start} 00:00:00" && data <= "${end} 23:59:59"`,
      $autoCancel: false,
    });
    return _cacheSet(cacheKey, page.items);
  } catch (err) {
    logErro('resolverAdiantamentosPeriodo', err);
    return [];
  }
};

/**
 * Busca despesas de um período.
 */
export const resolverDespesasPeriodo = async (start, end) => {
  const cacheKey = `despesas:${start}:${end}`;
  const cached = _cacheGet(cacheKey);
  if (cached) return cached;

  const pb = await getPb();
  if (!pb) return [];

  try {
    const page = await pb.collection('despesas').getList(1, 500, {
      filter: `data >= "${start} 00:00:00" && data <= "${end} 23:59:59"`,
      $autoCancel: false,
    });
    return _cacheSet(cacheKey, page.items);
  } catch (err) {
    logErro('resolverDespesasPeriodo', err);
    return [];
  }
};

/**
 * Saldos em aberto (sem cache — sempre fresh).
 */
export const resolverSaldosAberto = async () => {
  const pb = await getPb();
  if (!pb) return { recebimentosPendentes: [], pagamentosPendentes: [] };

  try {
    const [recPage, pagPage] = await Promise.all([
      pb.collection('recebimentos_clientes').getList(1, LIMIT_FINANCEIRO, {
        filter: 'status != "recebido"',
        fields: 'id,saldo_receber,paciente_id',
        $autoCancel: false,
      }),
      pb.collection('pagamentos_cuidadoras').getList(1, LIMIT_FINANCEIRO, {
        filter: 'status != "pago"',
        fields: 'id,saldo_pagar,cuidadora_id',
        $autoCancel: false,
      }),
    ]);
    return {
      recebimentosPendentes: recPage.items,
      pagamentosPendentes:   pagPage.items,
    };
  } catch (err) {
    logErro('resolverSaldosAberto', err);
    return { recebimentosPendentes: [], pagamentosPendentes: [] };
  }
};

/**
 * Lê alíquota de imposto das configurações (config_faturamento).
 * Retorna null se não configurada (calculator usa fallback 15%).
 */
export const resolverAliquotaImposto = async () => {
  const cacheKey = 'config:aliquota_imposto';
  const cached = _cacheGet(cacheKey);
  if (cached !== null && cached !== undefined) return cached;

  const pb = await getPb();
  if (!pb) return null;

  try {
    const configs = await pb.collection('config_faturamento').getList(1, 1, {
      filter: 'ativo = true',
      $autoCancel: false,
    });
    const aliquota = configs.items[0]?.aliquota_imposto ?? null;
    _cacheSet(cacheKey, aliquota);
    return aliquota;
  } catch (err) {
    logAviso('Não foi possível carregar alíquota de imposto — usando fallback');
    return null;
  }
};

/**
 * Status do resolver para diagnóstico.
 */
export const statusResolver = () => ({
  cacheEntries:    _cache.size,
  cacheTTL_ms:     CACHE_TTL_MS,
  pbConectado:     _pb != null,
});
