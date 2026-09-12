/**
 * widgets/QuoteWidget.js — Prioridade 4 (Mensagem institucional).
 *
 * Módulo PURO. Nunca aparece se houver qualquer alerta crítico ativo —
 * essa supressão é responsabilidade do PriorityEngine, não deste widget
 * (este arquivo só decide "há frase para mostrar?", nunca "posso mostrar
 * agora?").
 *
 * Lista embutida serve de fallback caso a Fase 2 ainda não tenha uma lista
 * configurável (system_settings/organization_settings). Puro por design:
 * a escolha de qual frase mostrar é decidida pelo chamador via `indice`
 * (ex.: dia do ano, ou índice de rotação), nunca por Math.random() aqui.
 *
 * @param {string[]|null|undefined} frases — lista custom (opcional)
 * @param {number} indice — índice determinístico escolhido pelo chamador
 * @returns {{priorityGroup:4, texto:string} | null}
 */
const FRASES_PADRAO = Object.freeze([
  'Cuidar é transformar vidas.',
  'Cada plantão é um gesto de cuidado.',
  'Excelência no cuidado começa na atenção aos detalhes.',
]);

export function resolverQuoteWidget(frases, indice = 0) {
  const lista = Array.isArray(frases) && frases.length > 0 ? frases : FRASES_PADRAO;
  if (lista.length === 0) return null; // RB-005

  const i = ((Number(indice) || 0) % lista.length + lista.length) % lista.length;
  return { priorityGroup: 4, texto: lista[i] };
}

export { FRASES_PADRAO };
