// Fonte única de enums para as coleções config_faturamento e config_pagamento.
// Qualquer Select de base_calculo/ciclo na UI deve importar daqui — nunca
// hardcodar valores inline — para manter UI e PocketBase sempre sincronizados.

// ─── config_faturamento ───────────────────────────────────────────────────────

/** base_calculo — espelha exatamente os values do select no PocketBase */
export const BASE_CALCULO_FAT = [
  { value: 'valor_fixo',        label: 'Valor fixo' },
  { value: 'por_plantao',       label: 'Por plantão' },
  { value: 'por_hora',          label: 'Por hora' },
  { value: 'por_diaria',        label: 'Por diária' },
  { value: 'por_pacote_fechado', label: 'Pacote fechado' },
];

/** ciclo — espelha exatamente os values do select no PocketBase */
export const CICLO_FAT = [
  { value: 'mensal',       label: 'Mensal' },
  { value: 'quinzenal',    label: 'Quinzenal' },
  { value: 'semanal',      label: 'Semanal' },
  { value: 'por_plantao',  label: 'Por plantão' },
  { value: 'personalizado', label: 'Personalizado' },
  { value: 'anual',        label: 'Anual' },
];

// ─── config_pagamento ─────────────────────────────────────────────────────────
// Difere de FAT: sem 'por_pacote_fechado' em base_calculo e sem 'anual' em ciclo.

/** base_calculo para pagamento de profissional */
export const BASE_CALCULO_PAG = [
  { value: 'valor_fixo',  label: 'Valor fixo' },
  { value: 'por_plantao', label: 'Por plantão' },
  { value: 'por_hora',    label: 'Por hora' },
  { value: 'por_diaria',  label: 'Por diária' },
];

/** ciclo para pagamento de profissional */
export const CICLO_PAG = [
  { value: 'mensal',       label: 'Mensal' },
  { value: 'quinzenal',    label: 'Quinzenal' },
  { value: 'semanal',      label: 'Semanal' },
  { value: 'por_plantao',  label: 'Por plantão' },
  { value: 'personalizado', label: 'Personalizado' },
];

// ─── Helpers compartilhados ───────────────────────────────────────────────────

/** Retorna o label de um valor de base_calculo (faturamento) */
export const labelBaseCalcFat = (value) =>
  BASE_CALCULO_FAT.find(o => o.value === value)?.label ?? value ?? '—';

/** Retorna o label de um valor de ciclo (faturamento) */
export const labelCicloFat = (value) =>
  CICLO_FAT.find(o => o.value === value)?.label ?? value ?? '—';

/** Retorna o label de um valor de base_calculo (pagamento) */
export const labelBaseCalcPag = (value) =>
  BASE_CALCULO_PAG.find(o => o.value === value)?.label ?? value ?? '—';

/** Retorna o label de um valor de ciclo (pagamento) */
export const labelCicloPag = (value) =>
  CICLO_PAG.find(o => o.value === value)?.label ?? value ?? '—';
