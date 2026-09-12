/**
 * escalaEngine/utils.js
 *
 * Utilitários compartilhados entre os módulos do EscalaEngine.
 * Não importa nenhum outro módulo do engine — zero risco de circular dependency.
 *
 * Sprint M1 — Motor de Escalas Configurável
 */

const WEEKDAY_KEYS = ['dom','seg','ter','qua','qui','sex','sab'];

/**
 * A partir de uma grade semanal ({ seg: ['diurno'], ... }), estima
 * quantas cuidadoras são necessárias e gera um detalhe textual.
 *
 * Regra base (12x36):
 *  - Um turno (diurno OU noturno): 2 cuidadoras
 *  - Dois turnos (diurno E noturno = 24h): 4 cuidadoras
 *
 * @param {{ [dia: string]: string[] }} grade
 * @returns {{ cuidadoras: number, detalhe: string }}
 */
export function sugerirEquipePorGrade(grade) {
  if (!grade) return { cuidadoras: 0, detalhe: 'Grade não definida.' };

  const diasComDiurno  = WEEKDAY_KEYS.filter(d => (grade[d] || []).includes('diurno'));
  const diasComNoturno = WEEKDAY_KEYS.filter(d => (grade[d] || []).includes('noturno'));
  const cobre24h = diasComDiurno.some(d => diasComNoturno.includes(d));

  if (diasComDiurno.length === 0 && diasComNoturno.length === 0) {
    return { cuidadoras: 0, detalhe: 'Nenhum dia com atendimento configurado.' };
  }

  if (cobre24h) {
    return { cuidadoras: 4, detalhe: '2 cuidadoras em escala 12x36 para o diurno + 2 para o noturno' };
  }

  if (diasComDiurno.length > 0 || diasComNoturno.length > 0) {
    return { cuidadoras: 2, detalhe: '2 cuidadoras em escala 12x36' };
  }

  return { cuidadoras: 0, detalhe: 'Defina a modalidade de atendimento para ver a sugestão.' };
}

/**
 * Converte uma grade semanal para um resumo texto legível.
 * Ex: "Diurno: Seg, Ter, Qua / Noturno: Qui, Sex"
 *
 * @param {{ [dia: string]: string[] }} grade
 * @returns {string}
 */
export function resumirGrade(grade) {
  if (!grade) return 'Sem grade configurada';

  const LABELS = { seg:'Seg', ter:'Ter', qua:'Qua', qui:'Qui', sex:'Sex', sab:'Sáb', dom:'Dom' };
  const porTurno = { diurno: [], noturno: [] };

  WEEKDAY_KEYS.forEach(dia => {
    const turnos = grade[dia] || [];
    if (turnos.includes('diurno'))  porTurno.diurno.push(LABELS[dia] || dia);
    if (turnos.includes('noturno')) porTurno.noturno.push(LABELS[dia] || dia);
  });

  const partes = [];
  if (porTurno.diurno.length)  partes.push(`Diurno: ${porTurno.diurno.join(', ')}`);
  if (porTurno.noturno.length) partes.push(`Noturno: ${porTurno.noturno.join(', ')}`);
  return partes.join(' / ') || 'Sem atendimentos';
}

/**
 * Verifica se dois arrays de turnos são equivalentes (ordem não importa).
 *
 * @param {string[]} a
 * @param {string[]} b
 * @returns {boolean}
 */
export function turnosIguais(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  return a.length === b.length && [...a].sort().join(',') === [...b].sort().join(',');
}

/**
 * Conta plantões em uma grade no período fornecido.
 *
 * @param {{ [dia: string]: string[] }} grade
 * @param {string} startDate - 'YYYY-MM-DD'
 * @param {string} endDate   - 'YYYY-MM-DD'
 * @returns {{ diurno: number, noturno: number, total: number }}
 */
export function contarPlantoesPorGrade(grade, startDate, endDate) {
  let diurno = 0, noturno = 0;

  let d   = new Date(`${startDate}T12:00:00Z`);
  const f = new Date(`${endDate}T12:00:00Z`);

  while (d <= f) {
    const weekday = WEEKDAY_KEYS[d.getUTCDay()];
    const turnos  = grade?.[weekday] ?? [];
    if (turnos.includes('diurno'))  diurno++;
    if (turnos.includes('noturno')) noturno++;
    d = new Date(d.getTime() + 86_400_000);
  }

  return { diurno, noturno, total: diurno + noturno };
}
