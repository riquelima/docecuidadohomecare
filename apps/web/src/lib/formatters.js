/**
 * formatters.js — Formatadores utilitários centralizados
 * Sprint P1 — Performance Foundation (P4: eliminar 29 implementações duplicadas)
 *
 * REGRA: Nenhum componente ou hook deve definir inline Intl.NumberFormat('pt-BR', BRL).
 *   Importe sempre daqui.
 *
 * DISPONÍVEL:
 *   formatCurrency(value, opts?)     → "R$ 1.234,56"
 *   formatCurrencyCompact(value)     → "R$ 1.234" (sem centavos — para gráficos)
 *   formatDate(dateStr)              → "01/06/2025"
 *   formatDateTime(dateStr)          → "01/06/2025 às 14:30"
 *   formatDateExtended(dateStr)      → "terça-feira, 1 de junho de 2025"
 *   formatMonth(dateStr)             → "junho de 2025"
 *   formatPercent(value, decimals?)  → "12,5%"
 *
 * CPF/telefone/CEP: use `@/lib/inputFormatters` (formatCPF/formatTelefone/
 * formatCEP) — é a fonte realmente usada em toda a plataforma para máscara
 * de campo (PLATFORM-CONSOLIDATION-001 removeu as 3 implementações
 * paralelas e nunca-importadas que existiam aqui).
 */

// ── Moeda ─────────────────────────────────────────────────────────────────────

/** Formata valor numérico como Real Brasileiro.
 *  @param {number|string|null|undefined} value
 *  @param {Intl.NumberFormatOptions} [opts]  — sobrepõe defaults
 *  @returns {string}
 */
export const formatCurrency = (value, opts = {}) => {
  const num = Number(value);
  if (isNaN(num)) return 'R$ —';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    ...opts,
  }).format(num);
};

/** Versão compacta para eixos de gráfico — sem centavos, sem símbolo completo.
 *  @param {number} value
 *  @returns {string}  ex.: "R$ 1.234"
 */
export const formatCurrencyCompact = (value) =>
  formatCurrency(value, { maximumFractionDigits: 0 });

// ── Data ──────────────────────────────────────────────────────────────────────

/** Formata string de data ISO → "dd/MM/yyyy".
 *  Usa fuso UTC para evitar off-by-one em datas sem hora.
 *  @param {string|Date|null|undefined} dateStr
 *  @returns {string}
 */
export const formatDate = (dateStr) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch {
    return String(dateStr);
  }
};

/** Formata string de data ISO com hora → "dd/MM/yyyy às HH:mm".
 *  Usa fuso local (data+hora já carrega tz offset).
 *  @param {string|Date|null|undefined} dateStr
 *  @returns {string}
 */
export const formatDateTime = (dateStr) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    const datePart = d.toLocaleDateString('pt-BR');
    const timePart = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `${datePart} às ${timePart}`;
  } catch {
    return String(dateStr);
  }
};

/** Formata data por extenso → "terça-feira, 1 de junho de 2025".
 *  @param {string|Date|null|undefined} dateStr
 *  @returns {string}
 */
export const formatDateExtended = (dateStr) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('pt-BR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
    });
  } catch {
    return String(dateStr);
  }
};

/** Formata data como mês e ano → "junho de 2025".
 *  Aceita string ISO, objeto Date, ou "YYYY-MM" (ano-mês sem dia).
 *  @param {string|Date|null|undefined} dateStr
 *  @returns {string}
 */
export const formatMonth = (dateStr) => {
  if (!dateStr) return '';
  try {
    // Normaliza "2025-06" → "2025-06-01" para evitar invalid date em alguns runtimes
    const normalized = typeof dateStr === 'string' && /^\d{4}-\d{2}$/.test(dateStr)
      ? `${dateStr}-01`
      : dateStr;
    const d = new Date(normalized);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  } catch {
    return String(dateStr);
  }
};

// ── Percentual ────────────────────────────────────────────────────────────────

/** Formata número como percentual → "12,5%".
 *  @param {number|string|null|undefined} value   — número entre 0 e 100 (não 0–1)
 *  @param {number} [decimals=1]
 *  @returns {string}
 */
export const formatPercent = (value, decimals = 1) => {
  const num = Number(value);
  if (isNaN(num)) return '—%';
  return `${num.toFixed(decimals).replace('.', ',')}%`;
};

// ── Tamanho de arquivo ───────────────────────────────────────────────────────

/**
 * Formata um tamanho em bytes como string legível ("KB"/"MB") — REDESIGN
 * Central de Documentos (2026-07-24), coluna "Tamanho" da listagem (pedido
 * explícito do usuário). `documentos_gerados` não tem uma coluna própria de
 * tamanho (nunca existiu, nenhuma migration necessária) — o tamanho exibido
 * é medido diretamente do HTML já carregado (`new Blob([conteudo_gerado]).size`,
 * ver `DocumentCenterList.jsx`), nunca simulado.
 * @param {number|null|undefined} bytes
 * @returns {string}
 */
export const formatFileSize = (bytes) => {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num < 0) return '—';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(num / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
};
