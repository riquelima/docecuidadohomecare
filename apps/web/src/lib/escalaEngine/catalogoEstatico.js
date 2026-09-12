/**
 * escalaEngine/catalogoEstatico.js
 *
 * Espelho estático do catálogo OFICIAL de tipos_atendimento/turnos, semeado no
 * banco pela migration 024. Usado EXCLUSIVAMENTE pelo Resolver como rede de
 * segurança quando o banco está indisponível (falha de conexão) ou quando um
 * código oficial específico ainda não foi encontrado no banco.
 *
 * Não contém nenhum identificador legado — apenas os 12 códigos oficiais de
 * tipo_atendimento (vocabulário único, TASK-OPS-001A). Não confundir com
 * "fallback legado": este módulo nunca resolve códigos antigos/descontinuados,
 * apenas replica os mesmos valores oficiais já existentes no banco.
 *
 * NÃO importe este arquivo diretamente fora do escalaEngine.
 * Use `import { escalaEngine } from '@/lib/escalaEngine'` e chame
 * os métodos do engine.
 *
 * TASK-OPS-001A — Consolidação do Motor de Escalas (substitui legadoFallback.js)
 */

// ── Dias que cada tipo_atendimento oficial cobre ──────────────────────────────
export const DIAS_POR_TIPO_ATENDIMENTO = {
  diurno_todos_dias:  ['seg','ter','qua','qui','sex','sab','dom'],
  noturno_todos_dias: ['seg','ter','qua','qui','sex','sab','dom'],
  '24_horas':         ['seg','ter','qua','qui','sex','sab','dom'],
  seg_sex:            ['seg','ter','qua','qui','sex'],
  fins_semana:        ['sab','dom'],
  '12x36_diurno':     ['seg','ter','qua','qui','sex','sab','dom'],
  '12x36_noturno':    ['seg','ter','qua','qui','sex','sab','dom'],
  '3_dias':           ['seg','qua','sex'],
  '4_dias':           ['seg','ter','qui','sex'],
  '5_dias':           ['seg','ter','qua','qui','sex'],
  avulsos:            [],
  personalizado:      [],
};

// ── Turnos que cada tipo_atendimento oficial usa ──────────────────────────────
export const TURNOS_POR_TIPO_ATENDIMENTO = {
  diurno_todos_dias:  ['diurno'],
  noturno_todos_dias: ['noturno'],
  '24_horas':         ['diurno','noturno'],
  seg_sex:            ['diurno'],
  fins_semana:        ['diurno','noturno'],
  '12x36_diurno':     ['diurno'],
  '12x36_noturno':    ['noturno'],
  '3_dias':           ['diurno'],
  '4_dias':           ['diurno'],
  '5_dias':           ['diurno'],
  avulsos:            ['diurno'],
  personalizado:      ['diurno','noturno'],
};

// ── Turnos base (espelha os seeds da migration 024) ───────────────────────────
export const TURNOS_PADRAO = {
  diurno_12h:    { nome:'Diurno 12h',   tipo:'diurno',       hora_inicio:'07:00', hora_fim:'19:00', duracao_horas:12 },
  noturno_12h:   { nome:'Noturno 12h',  tipo:'noturno',      hora_inicio:'19:00', hora_fim:'07:00', duracao_horas:12 },
  integral_24h:  { nome:'Integral 24h', tipo:'integral',     hora_inicio:'07:00', hora_fim:'07:00', duracao_horas:24 },
  manha_6h:      { nome:'Manhã 6h',     tipo:'diurno',       hora_inicio:'06:00', hora_fim:'12:00', duracao_horas:6  },
  tarde_6h:      { nome:'Tarde 6h',     tipo:'diurno',       hora_inicio:'12:00', hora_fim:'18:00', duracao_horas:6  },
  noite_6h:      { nome:'Noite 6h',     tipo:'noturno',      hora_inicio:'00:00', hora_fim:'06:00', duracao_horas:6  },
  personalizado: { nome:'Personalizado',tipo:'personalizado', hora_inicio:'',      hora_fim:'',      duracao_horas:0  },
};

/**
 * Resolve dias e turnos a partir do código oficial de tipo_atendimento,
 * usando o espelho estático (sem tocar o banco).
 * Retorna null se o código não for um dos 12 oficiais.
 *
 * @param {string} codigo
 * @returns {{ dias: string[], turnos: string[] } | null}
 */
export function resolverCatalogoEstatico(codigo) {
  if (!codigo) return null;
  const dias   = DIAS_POR_TIPO_ATENDIMENTO[codigo];
  const turnos = TURNOS_POR_TIPO_ATENDIMENTO[codigo];
  if (!dias || !turnos) return null;
  return { dias, turnos };
}
