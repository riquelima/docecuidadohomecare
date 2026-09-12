import { format, startOfMonth, endOfMonth, subDays } from 'date-fns';

/**
 * usePeriodoFiltro.js — filtro de período com presets, 2026-08-23.
 *
 * Pedido do usuário: trocar os filtros de calendário avulsos (um único
 * DatePicker de limite superior, ex. "Início Previsto Até" em Propostas,
 * "Vigência Até" em Contratos — e nenhum em Leads) por um seletor de
 * PERÍODO com presets, pra responder "quantos leads foram criados em
 * determinado período", "quantas propostas foram ganhas/perdidas em cada
 * período", "e assim em contratos também".
 *
 * Mesma convenção de datas já usada em `EscalaPage.jsx` (`aplicarPeriodo`,
 * `PERIODOS_LISTA`) — reaproveitada aqui em vez de reinventada, só que
 * extraída pra um hook compartilhável (EscalaPage mantém sua cópia inline,
 * não foi tocada: os dois lugares fazem a mesma conta, migrar o código
 * antigo não fazia parte deste pedido). Datas em string `yyyy-MM-dd`; janela
 * de "N dias" é inclusiva dos dois lados (`subDays(hoje, N-1)` até hoje).
 *
 * Decisão do usuário (AskUserQuestion, 2026-08-23): já que Propostas/
 * Contratos não têm um campo de data dedicado para "quando virou Ganha/
 * Perdida" ou "quando foi assinado/ativado", o período filtra por `updated`
 * (aproximação aceita explicitamente pelo usuário — mais rápido, sem
 * migration nova; pode incluir edições que não mudaram o status). Leads
 * filtra por `created` (pedido explícito: "quantos leads foram CRIADOS").
 */
export const PRESETS_PERIODO = Object.freeze([
  { id: 'todos', label: 'Todos os períodos' },
  { id: 'hoje', label: 'Hoje' },
  { id: '7dias', label: 'Últimos 7 dias' },
  { id: '30dias', label: 'Últimos 30 dias' },
  { id: 'mes', label: 'Este mês' },
  { id: 'personalizado', label: 'Personalizado' },
]);

const f = (d) => format(d, 'yyyy-MM-dd');

/**
 * Resolve um preset (+ datas manuais, só usadas quando `preset==='personalizado'`)
 * pro intervalo `{ inicio, fim }` (strings `yyyy-MM-dd`, ambas `null` quando
 * `preset==='todos'` — "sem filtro de período", igual ao padrão `'todos'` já
 * usado pelos outros Selects deste sistema).
 */
export function resolverPeriodo(preset, inicioManual, fimManual) {
  const hoje = new Date();
  switch (preset) {
    case 'hoje':
      return { inicio: f(hoje), fim: f(hoje) };
    case '7dias':
      return { inicio: f(subDays(hoje, 6)), fim: f(hoje) };
    case '30dias':
      return { inicio: f(subDays(hoje, 29)), fim: f(hoje) };
    case 'mes':
      return { inicio: f(startOfMonth(hoje)), fim: f(endOfMonth(hoje)) };
    case 'personalizado':
      return { inicio: inicioManual || null, fim: fimManual || null };
    case 'todos':
    default:
      return { inicio: null, fim: null };
  }
}
