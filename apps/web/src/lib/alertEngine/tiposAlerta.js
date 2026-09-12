/**
 * tiposAlerta.js — Classificação canônica dos tipos de `alertas.tipo`
 * (coleção PocketBase, escrita pelos hooks `alerta-*.pb.js`).
 *
 * GATE FINAL GL-002-R1 (21/08/2026): extraído de `AlertasPage.jsx`
 * (Central de Alertas), onde esta mesma tabela `label`/`tone` já existia
 * como `typeConfig` local — nenhum valor foi alterado, apenas relocado para
 * ser a FONTE ÚNICA compartilhada entre a Central de Alertas e o Smart
 * Header (`AlertProvider.js`). Antes desta extração, o Smart Header (ticker
 * via `AlertProvider`/`AlertEngine`) não lia a coleção `alertas` de forma
 * alguma — só a Central de Alertas e o badge do header (`useHeaderStatusCounts`
 * /`alertasService.contarAtivosPorTipo`) liam, criando uma segunda fonte de
 * estado (sempre vazia) para o mesmo conceito. Ver arquitetura-alvo
 * registrada no GATE FINAL: PocketBase → `alertas` → fonte canônica →
 * Central de Alertas / Badge / Smart Header.
 *
 * `tone` reaproveita o vocabulário FECHADO de tom do Design System
 * (`design-system/primitives/Badge/badgeVocabulary.js`, Tom =
 * 'positive'|'attention'|'critical'|'info'|'neutral') — não uma taxonomia
 * nova inventada para este arquivo.
 */

export const TIPOS_ALERTA = Object.freeze({
  pagamento_cuidadora: Object.freeze({ label: 'Pagamento Profissional', tone: 'critical' }),
  recebimento_cliente: Object.freeze({ label: 'Recebimento Cliente', tone: 'attention' }),
  adiantamento: Object.freeze({ label: 'Adiantamento', tone: 'attention' }),
  margem_baixa: Object.freeze({ label: 'Margem Baixa', tone: 'info' }),
  documento_cuidadora: Object.freeze({ label: 'Documento Profissional', tone: 'info' }),
  // BUG-006c: tipos gerados por `pb_hooks/alerta-escala.pb.js`. Existem no
  // enum de `alertas.tipo` desde a migration 007.
  escala_sem_cobertura: Object.freeze({ label: 'Escala Sem Cobertura', tone: 'critical' }),
  escala_conflito_cuidadora: Object.freeze({ label: 'Conflito de Profissional', tone: 'attention' }),
  // GL-003 (2026-08-24) — estes 3 tipos já existiam no enum de `alertas.tipo`
  // e em `hooks/useAlertas.js` (`getAlertasCount`/`contarAtivosPorTipo`), mas
  // nunca tinham label/tone aqui — caíam no fallback "Desconhecido"/neutral
  // em qualquer tela que lesse `TIPOS_ALERTA` (ex. `AlertasPage.jsx`). Tons
  // escolhidos pelo mesmo padrão já usado acima: vencido = crítico (mesmo
  // peso de `pagamento_cuidadora`), a_vencer = atenção (mesmo peso de
  // `recebimento_cliente`/`adiantamento`), recorrente = informativo (mesmo
  // peso de `margem_baixa`/`documento_cuidadora`). Nenhuma entrada existente
  // foi alterada.
  documento_vencido: Object.freeze({ label: 'Documento Vencido', tone: 'critical' }),
  documento_a_vencer: Object.freeze({ label: 'Documento a Vencer', tone: 'attention' }),
  despesa_recorrente: Object.freeze({ label: 'Despesa Recorrente', tone: 'info' }),
});

/**
 * Tom (Design System) → severidade (AlertEngine, `SEVERIDADE_ORDEM`).
 * 'positive' não é usado em `TIPOS_ALERTA` hoje (nenhum alerta é um estado
 * positivo por definição), mapeado por completude/segurança de futuro.
 */
const TOM_PARA_SEVERIDADE = Object.freeze({
  critical: 'critica',
  attention: 'alta',
  info: 'media',
  neutral: 'baixa',
  positive: 'baixa',
});

/** @param {string} tipo — valor de `alertas.tipo` @returns {string} severidade do AlertEngine, 'media' se tipo desconhecido (mesmo fallback de `normalizarAlerta`) */
export function severidadeParaTipoAlerta(tipo) {
  const tone = TIPOS_ALERTA[tipo]?.tone;
  return TOM_PARA_SEVERIDADE[tone] || 'media';
}

/** @param {string} tipo — valor de `alertas.tipo` @returns {string} rótulo legível — 'Alerta' se tipo desconhecido (nunca quebra o consolidado, RB-008) */
export function labelParaTipoAlerta(tipo) {
  return TIPOS_ALERTA[tipo]?.label || 'Alerta';
}
