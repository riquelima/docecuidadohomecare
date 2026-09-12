/**
 * operationalStateEngine/resolver.js
 *
 * Camada de resolução de catálogos de estado do Motor de Estado Operacional.
 *
 * Responsabilidades:
 *  1. Carrega os catálogos de estado do banco PocketBase e mantém cache em memória.
 *  2. Expõe lookups por código com fallback parametrizado (ESTADO_PADRAO de rules.js).
 *  3. Loga via logger centralizado — sem console.* diretos.
 *
 * Padrão idêntico ao escalaEngine/resolver.js:
 *   - ensureLoaded() thread-safe (evita dupla chamada simultânea)
 *   - invalidarCache() para forçar reload após edições no catálogo
 *
 * Sprint M3 — Motor de Estado Operacional
 */

import pb from '@/lib/pocketbaseClient';
import { ESTADO_PADRAO, ESTADO_PADRAO_CONTRATO, ESTADO_PADRAO_PLANO, ESTADO_PADRAO_ATENDIMENTO } from './rules';
import { logErro, logAviso, logInfo } from './logger';

// ── Cache em memória ──────────────────────────────────────────────────────────

let _cache = null;
let _loading = null; // Promise em andamento (evita dupla chamada)

function _emptyCache() {
  return {
    paciente:    new Map(), // codigo → record de estados_paciente
    contrato:    new Map(), // codigo → record de estados_contrato
    plano:       new Map(), // codigo → record de estados_plano_assistencial
    escala:      new Map(), // codigo → record de estados_escala
    atendimento: new Map(), // codigo → record de estados_atendimento
    carregadoEm: null,
  };
}

// ── Carregamento ─────────────────────────────────────────────────────────────

/**
 * Garante que os catálogos estão carregados.
 * Thread-safe: se já existe uma Promise em andamento, aguarda ela.
 */
export async function ensureLoaded() {
  if (_cache) return _cache;
  if (_loading) return _loading;
  _loading = _doLoad().finally(() => { _loading = null; });
  return _loading;
}

async function _doLoad() {
  const c = _emptyCache();

  try {
    const opts = { $autoCancel: false };
    const [resPac, resCon, resPla, resEsc, resAte] = await Promise.all([
      pb.collection('estados_paciente').getList(1, 50, opts).catch(() => ({ items: [] })),
      pb.collection('estados_contrato').getList(1, 50, opts).catch(() => ({ items: [] })),
      pb.collection('estados_plano_assistencial').getList(1, 50, opts).catch(() => ({ items: [] })),
      pb.collection('estados_escala').getList(1, 50, opts).catch(() => ({ items: [] })),
      pb.collection('estados_atendimento').getList(1, 50, opts).catch(() => ({ items: [] })),
    ]);

    resPac.items.forEach(r => c.paciente.set(r.codigo, r));
    resCon.items.forEach(r => c.contrato.set(r.codigo, r));
    resPla.items.forEach(r => c.plano.set(r.codigo, r));
    resEsc.items.forEach(r => c.escala.set(r.codigo, r));
    resAte.items.forEach(r => c.atendimento.set(r.codigo, r));
    c.carregadoEm = Date.now();

    logInfo('Catálogos de estado operacional carregados.', {
      paciente:    c.paciente.size,
      contrato:    c.contrato.size,
      plano:       c.plano.size,
      escala:      c.escala.size,
      atendimento: c.atendimento.size,
    });
  } catch (err) {
    logErro('OSE009', 'Falha ao carregar catálogos de estado operacional. Fallback padrão (ativo) será aplicado.', {
      erro: err?.message,
    });
    // Cache vazio — os fallbacks de rules.js assumirão
  }

  _cache = c;
  return _cache;
}

/**
 * Invalida o cache, forçando recarga na próxima chamada.
 * Chamar após salvar qualquer catálogo de Estado Operacional.
 */
export function invalidarCacheOSE() {
  _cache = null;
  _loading = null;
}

// ── Lookups ───────────────────────────────────────────────────────────────────

/**
 * Resolve o registro de estado de paciente pelo código.
 * Fallback: ESTADO_PADRAO ('ativo') se não encontrado.
 *
 * @param {string|null} codigo — valor do campo estado_operacional do paciente
 * @returns {Promise<object>}
 */
export async function resolverEstadoPaciente(codigo) {
  if (!codigo || codigo === 'ativo') {
    // 'ativo' é o estado padrão — verifica no cache mas fallback garantido
    const c = await ensureLoaded();
    return c.paciente.get('ativo') ?? ESTADO_PADRAO;
  }

  const c = await ensureLoaded();
  const rec = c.paciente.get(codigo);

  if (!rec) {
    logAviso('OSE009', `Estado de paciente '${codigo}' não encontrado no catálogo. Aplicando fallback: ativo.`, { codigo });
    // C23 (GAP-OSE-004) — o fallback passa a SE DECLARAR fallback.
    //
    // `alterarEstadoPaciente` (validator.js:258) decide bloquear lendo
    // `estadoRecord._naoEncontrado`. Essa propriedade NUNCA era atribuída por
    // arquivo nenhum do repositório, então o guard de "estado existe no
    // catálogo" era código morto: `alterarEstadoPaciente(id, 'codigo_inexistente')`
    // gravaria o código inválido sem recusa.
    //
    // A cópia é deliberada: `c.paciente.get('ativo')` devolve o registro
    // COMPARTILHADO do cache; marcar o objeto original envenenaria toda
    // resolução posterior de 'ativo'. O spread isola a marcação nesta resposta.
    return { ...(c.paciente.get('ativo') ?? ESTADO_PADRAO), _naoEncontrado: true };
  }

  return rec;
}

/**
 * Resolve o registro de estado de contrato pelo código.
 * Fallback: ESTADO_PADRAO_CONTRATO se não encontrado.
 *
 * @param {string|null} codigo — valor do campo status do contrato
 * @returns {Promise<object>}
 */
export async function resolverEstadoContrato(codigo) {
  if (!codigo || codigo === 'ativo') {
    const c = await ensureLoaded();
    return c.contrato.get('ativo') ?? ESTADO_PADRAO_CONTRATO;
  }

  const c = await ensureLoaded();
  const rec = c.contrato.get(codigo);

  if (!rec) {
    logAviso('OSE009', `Estado de contrato '${codigo}' não encontrado. Aplicando fallback: ativo.`, { codigo });
    return ESTADO_PADRAO_CONTRATO;
  }

  return rec;
}

/**
 * Resolve o registro de estado de Plano Assistencial pelo código.
 * Fallback: ESTADO_PADRAO_PLANO ('vigente') se não encontrado.
 *
 * @param {string|null} codigo — valor do campo estado_plano do plano
 * @returns {Promise<object>}
 */
export async function resolverEstadoPlano(codigo) {
  if (!codigo || codigo === 'vigente') {
    const c = await ensureLoaded();
    return c.plano.get('vigente') ?? ESTADO_PADRAO_PLANO;
  }

  const c = await ensureLoaded();
  const rec = c.plano.get(codigo);

  if (!rec) {
    logAviso('OSE009', `Estado de plano '${codigo}' não encontrado. Aplicando fallback: vigente.`, { codigo });
    return ESTADO_PADRAO_PLANO;
  }

  return rec;
}

/**
 * Resolve o registro de estado de escala pelo código.
 * @param {string|null} codigo
 * @returns {Promise<object|null>}
 */
export async function resolverEstadoEscala(codigo) {
  if (!codigo) return null;
  const c = await ensureLoaded();
  return c.escala.get(codigo) ?? null;
}

/**
 * Resolve o registro de estado de atendimento pelo código.
 * ADR-LIFECYCLE-001: campo vazio/ausente é interpretado como "previsto" —
 * mesmo padrão de fallback de resolverEstadoPaciente/Contrato/Plano acima
 * (antes desta correção, `resolverEstadoAtendimento` retornava `null` para
 * qualquer atendimento sem o campo preenchido, o que era 100% deles).
 * @param {string|null} codigo
 * @returns {Promise<object>}
 */
export async function resolverEstadoAtendimento(codigo) {
  if (!codigo || codigo === 'previsto') {
    const c = await ensureLoaded();
    return c.atendimento.get('previsto') ?? ESTADO_PADRAO_ATENDIMENTO;
  }
  const c = await ensureLoaded();
  const rec = c.atendimento.get(codigo);
  if (!rec) {
    logAviso('OSE009', `Estado de atendimento '${codigo}' não encontrado no catálogo. Aplicando fallback: previsto.`, { codigo });
    return c.atendimento.get('previsto') ?? ESTADO_PADRAO_ATENDIMENTO;
  }
  return rec;
}

// ── Listagens ─────────────────────────────────────────────────────────────────

export async function listarEstadosPaciente() {
  const c = await ensureLoaded();
  return Array.from(c.paciente.values());
}

export async function listarEstadosContrato() {
  const c = await ensureLoaded();
  return Array.from(c.contrato.values());
}

export async function listarEstadosPlano() {
  const c = await ensureLoaded();
  return Array.from(c.plano.values());
}

export async function listarEstadosEscala() {
  const c = await ensureLoaded();
  return Array.from(c.escala.values());
}

export async function listarEstadosAtendimento() {
  const c = await ensureLoaded();
  return Array.from(c.atendimento.values());
}
