/**
 * escalaEngine/resolver.js
 *
 * Camada de resolução de configurações do Motor de Escalas.
 *
 * Responsabilidades:
 *  1. Carrega os catálogos (turnos, tipos_atendimento, tipos_escala, regras_escala)
 *     do banco PocketBase e mantém cache em memória.
 *  2. Expõe métodos de lookup por codigo/id com fallback para o catálogo
 *     estático (catalogoEstatico.js) quando o banco não tem o registro.
 *  3. Loga via logger centralizado (M2) — sem console.* diretos.
 *
 * Fluxo de resolução (por código de tipo_atendimento):
 *   DB lookup → encontrou: retorna config do banco
 *              → não encontrou: catálogo estático resolverCatalogoEstatico(codigo) → loga WARNING
 *              → catálogo estático também não encontrou: retorna null
 *
 * Sprint M1 — Motor de Escalas Configurável
 */

import pb from '@/lib/pocketbaseClient';
import { resolverCatalogoEstatico, TURNOS_PADRAO, DIAS_POR_TIPO_ATENDIMENTO } from './catalogoEstatico';
// M2: usar logger centralizado — sem console.* diretos
import { logErro, logAviso } from './logger';

// ── Cache em memória ──────────────────────────────────────────────────────────
let _cache = null;
let _loading = null; // Promise em andamento (evita dupla chamada)

function _emptyCache() {
  return {
    turnos:            new Map(), // codigo → record
    tiposAtendimento:  new Map(), // codigo → record
    tiposEscala:       new Map(), // codigo → record
    regrasEscala:      [],        // array ordenado por prioridade ASC
    carregadoEm:       null,
  };
}

// ── Carregamento ─────────────────────────────────────────────────────────────

/**
 * Carrega todos os catálogos do banco e popula o cache.
 * Se já carregado, retorna o cache existente sem nova requisição.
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
    const [resT, resTA, resTE, resRE] = await Promise.all([
      pb.collection('turnos').getList(1, 200, {
        filter: 'ativo = true', sort: 'ordem', $autoCancel: false,
      }).catch(() => ({ items: [] })),

      pb.collection('tipos_atendimento').getList(1, 200, {
        sort: 'ordem', $autoCancel: false,
      }).catch(() => ({ items: [] })),

      pb.collection('tipos_escala').getList(1, 200, {
        filter: 'ativo = true', sort: 'ordem', $autoCancel: false,
      }).catch(() => ({ items: [] })),

      pb.collection('regras_escala').getList(1, 500, {
        filter: 'ativo = true', sort: 'prioridade', $autoCancel: false,
      }).catch(() => ({ items: [] })),
    ]);

    resT.items.forEach(r  => c.turnos.set(r.codigo, r));
    resTA.items.forEach(r => c.tiposAtendimento.set(r.codigo, r));
    resTE.items.forEach(r => c.tiposEscala.set(r.codigo, r));
    c.regrasEscala = resRE.items;
    c.carregadoEm  = Date.now();

  } catch (err) {
    logErro('ESC001', 'Falha ao carregar catálogos do banco. Catálogo estático será usado.', { erro: err?.message });
    // Retorna cache vazio — o catálogo estático assumirá
  }

  _cache = c;
  return _cache;
}

/**
 * Invalida o cache, forçando recarga na próxima chamada.
 * Chamar após salvar qualquer catálogo de Motor de Escalas.
 */
export function invalidarCache() {
  _cache = null;
  _loading = null;
}

// ── Lookups ───────────────────────────────────────────────────────────────────

/**
 * Resolve tipo_atendimento pelo código.
 * Retorna { dias, turnos, config, fonte } onde:
 *   - dias:   string[] — chaves de dias da semana cobertas (['seg','ter',...])
 *   - turnos: string[] — ['diurno'], ['noturno'] ou ['diurno','noturno']
 *   - config: record do banco | null
 *   - fonte:  'banco' | 'catalogo_estatico' | null
 *
 * @param {string} codigo
 * @returns {{ dias: string[], turnos: string[], config: object|null, fonte: string }}
 */
export async function resolverTipoAtendimento(codigo) {
  const c = await ensureLoaded();
  const rec = c.tiposAtendimento.get(codigo);

  if (rec) {
    const diasBanco = Array.isArray(rec.dias_semana) ? rec.dias_semana : (rec.dias_semana || []);
    // turnos_ids pode ser array de IDs → resolve para chaves de turno
    const turnosIds = Array.isArray(rec.turnos_ids) ? rec.turnos_ids : [];
    const turnos = turnosIds.map(id => {
      // Busca pelo id no mapa (o cache de turnos é por codigo — precisa busca inversa)
      for (const [, t] of c.turnos) { if (t.id === id) return _tipoDoTurno(t.tipo); }
      return null;
    }).filter(Boolean);

    // BUG-E2E-014: quando o registro de tipos_atendimento EXISTE no banco
    // (ex.: cadastrado/editado via Configurações → Motor de Escalas,
    // MotorEscalasAdmin.jsx) mas `dias_semana` foi salvo vazio — o campo
    // não é obrigatório nesse formulário (EMPTY_TA já nasce com
    // `dias_semana: []`, e `validarTipoAtendimento` só emite um AVISO
    // (AW004), nunca um erro bloqueante) — este resolver não tinha NENHUMA
    // rede de segurança para `dias`, ao contrário de `turnos_ids`, que já
    // cai em `_turnosFallbackPorTA()` acima. Resultado: qualquer registro
    // de tipos_atendimento salvo (ou deixado) sem dias configurados
    // silenciosamente zerava a geração de Escala em TODOS os dias da
    // semana para todo paciente daquela modalidade, sem erro nem aviso
    // (fonte permanecia 'banco', nunca acionava o log AW001 de fallback).
    // Corrigido com o mesmo padrão já usado para turnos: se o banco não
    // trouxe dias, cai para o catálogo estático oficial do mesmo código —
    // que é [] para 'avulsos'/'personalizado' (configuração é por
    // paciente, dias vazios ali são legítimos) e só preenche de fato os
    // códigos onde o catálogo tem uma resposta real.
    let dias = diasBanco;
    if (dias.length === 0 && (DIAS_POR_TIPO_ATENDIMENTO[codigo] || []).length > 0) {
      dias = DIAS_POR_TIPO_ATENDIMENTO[codigo];
      logAviso('AW004', `tipo_atendimento '${codigo}' está cadastrado no banco sem dias_semana configurados — usando catálogo estático de referência para os dias.`, {
        codigo,
        sugestao: 'Edite o tipo de atendimento em Configurações → Motor de Escalas e marque os dias da semana corretos.',
      });
    }

    return { dias, turnos: turnos.length ? turnos : _turnosFallbackPorTA(rec), config: rec, fonte: 'banco' };
  }

  // Fallback: catálogo estático (mesmos 12 códigos oficiais, sem tocar o banco)
  const estatico = resolverCatalogoEstatico(codigo);
  if (estatico) {
    logAviso('AW001', `tipo_atendimento '${codigo}' não encontrado no banco — usando catálogo estático de referência.`, {
      codigo,
      sugestao: 'Aplique a migration 024 ou cadastre via Configurações → Motor de Escalas.',
    });
    return { ...estatico, config: null, fonte: 'catalogo_estatico' };
  }

  return { dias: [], turnos: [], config: null, fonte: null };
}

/**
 * Resolve tipo_escala pelo código.
 * @param {string} codigo
 * @returns {object|null}
 */
export async function resolverTipoEscala(codigo) {
  const c = await ensureLoaded();
  return c.tiposEscala.get(codigo) ?? null;
}

/**
 * Resolve turno pelo codigo.
 * @param {string} codigo
 * @returns {object|null}
 */
export async function resolverTurno(codigo) {
  const c = await ensureLoaded();
  return c.turnos.get(codigo) ?? TURNOS_PADRAO[codigo] ?? null;
}

/**
 * Retorna as regras de escala associadas a um tipo_atendimento (por ID ou código).
 * @param {string} tipoAtendimentoIdOrCodigo
 * @returns {Promise<object[]>}
 */
export async function resolverRegras(tipoAtendimentoIdOrCodigo) {
  const c = await ensureLoaded();
  const rec = c.tiposAtendimento.get(tipoAtendimentoIdOrCodigo);
  const taId = rec?.id ?? tipoAtendimentoIdOrCodigo;
  return c.regrasEscala.filter(r => r.tipo_atendimento_id === taId);
}

/**
 * Retorna todos os tipos_atendimento carregados (ativos).
 * @returns {Promise<object[]>}
 */
export async function listarTiposAtendimento() {
  const c = await ensureLoaded();
  return Array.from(c.tiposAtendimento.values());
}

/**
 * Retorna todos os turnos carregados (ativos).
 * @returns {Promise<object[]>}
 */
export async function listarTurnos() {
  const c = await ensureLoaded();
  return Array.from(c.turnos.values());
}

/**
 * Retorna todos os tipos_escala carregados (ativos).
 * @returns {Promise<object[]>}
 */
export async function listarTiposEscala() {
  const c = await ensureLoaded();
  return Array.from(c.tiposEscala.values());
}

// ── Helpers internos ─────────────────────────────────────────────────────────

/**
 * Converte o tipo do turno (campo `tipo` no DB) para a chave usada nos atendimentos.
 * DB: 'diurno' | 'noturno' | 'integral' | 'personalizado'
 * Atendimentos: 'diurno' | 'noturno'
 */
function _tipoDoTurno(tipo) {
  if (tipo === 'diurno')   return 'diurno';
  if (tipo === 'noturno')  return 'noturno';
  if (tipo === 'integral') return 'diurno'; // 24h: slot diurno carrega o dia inteiro
  return null;
}

/**
 * Quando um tipo_atendimento existe no banco mas não tem turnos_ids configurados,
 * infere os turnos pelo nome/código do tipo — heurística segura.
 */
function _turnosFallbackPorTA(rec) {
  const cod = rec.codigo || '';
  if (cod.includes('noturno') || cod === 'noturno_todos_dias' || cod === '12x36_noturno') return ['noturno'];
  if (cod === '24_horas' || cod === 'fins_semana') return ['diurno','noturno'];
  return ['diurno'];
}
