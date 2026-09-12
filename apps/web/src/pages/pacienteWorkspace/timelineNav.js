/**
 * timelineNav.js — mapeamento best-effort de `event_type` (timeline_events)
 * para uma rota do sistema, usado por TimelineTab e WorkspaceSidebar para
 * tornar os itens da timeline clicáveis ("também como mecanismo de
 * navegação para os módulos relacionados" — diretriz da Fase B).
 *
 * IMPORTANTE (transparência): hoje nenhum ponto do sistema registra
 * `timeline_events` com `entity_type = 'paciente'` — o mecanismo existe
 * (ENTITY_TYPES.PACIENTE já é válido em lib/timelineEngine), mas está sem
 * eventos reais ainda. Esta função cobre os padrões de `event_type` já
 * usados pelo motor comercial (lead/proposta/contrato) para o dia em que a
 * timeline do paciente também passar a ser alimentada — não inventa uma
 * navegação para dados que não existem, apenas prepara o terreno.
 */
const MAPA_PREFIXO_ROTA = [
  { prefixo: 'contrato', rota: '/contratos' },
  { prefixo: 'proposta', rota: '/propostas' },
  { prefixo: 'lead', rota: '/leads' },
  { prefixo: 'plano', rota: '/plano-assistencial' },
  { prefixo: 'escala', rota: '/escala' },
  { prefixo: 'atendimento', rota: '/eventos-assistenciais' },
  // Consolidação Documentos/Anexos — correção de escopo (2026-07-23): rota
  // repontada de '/documentos' (RH/cuidadoras, removida) para o módulo
  // Documentos (Anexos), onde toda a gestão documental agora vive.
  { prefixo: 'documento', rota: '/documentos-central/anexos' },
];

/** Retorna a rota associada a um evento, ou null se não houver mapeamento. */
export function rotaDoEvento(evento) {
  if (!evento?.event_type) return null;
  const tipo = String(evento.event_type).toLowerCase();
  const encontrado = MAPA_PREFIXO_ROTA.find((m) => tipo.includes(m.prefixo));
  return encontrado?.rota || null;
}
