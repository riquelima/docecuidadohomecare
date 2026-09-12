/**
 * providers/QuoteProvider.js
 *
 * Busca a lista de frases institucionais customizadas pela empresa (widget
 * `frases`). Fonte: `organization_settings.smart_header_defaults.frasesInstitucionais`
 * (migration 150, mesmo campo "Company Settings" usado pelo default de
 * widgets/mode/speed — ver configurationEngine.js).
 *
 * Se a empresa não configurou nenhuma frase própria, retorna `null` — por
 * design, `resolverQuoteWidget()` (widgets/QuoteWidget.js) já cai para
 * `FRASES_PADRAO` embutidas nesse caso; este Provider não duplica essa
 * lista aqui.
 *
 * Contrato:
 *   async buscarFrasesInstitucionais(): Promise<string[]|null>
 *
 * ───────────────────────────────────────────────────────────────────────
 * FASE 4 — Atualização em Tempo Real (aditivo, `buscarFrasesInstitucionais`
 * acima permanece 100% inalterada).
 *
 * `invalidate()/refresh()/getSnapshot()/subscribe()` — ver
 * `createObservableCache.js`.
 *
 * NÃO conectado a nenhum evento de domínio nesta fase: não existe, no
 * catálogo `domainEvents/eventTypes.js`, nenhum tipo de evento para
 * "configuração da empresa alterada" (`organization_settings` não publica
 * eventos de domínio hoje). Quando o admin altera as frases institucionais
 * (`SmartHeaderSettingsModal` → "Restaurar padrão" ou a futura tela de
 * configurações da empresa), a atualização já acontece pelo caminho normal
 * de preferências (`refreshPreferences()`, Fase 2/3) — não é um caso de
 * "evento externo empurrando dado novo" como cobertura/financeiro/alertas.
 * Interface pronta mesmo assim, por uniformidade com os outros 3 Providers.
 */

import { getSmartHeaderDefaults } from '@/services/settingsService';
import { createObservableCache } from './createObservableCache';

/**
 * @returns {Promise<string[]|null>}
 */
export async function buscarFrasesInstitucionais() {
  try {
    const defaults = await getSmartHeaderDefaults();
    const frases = defaults?.frasesInstitucionais;
    return Array.isArray(frases) && frases.length > 0 ? frases : null;
  } catch (e) {
    console.warn('[QuoteProvider] falha ao buscar frases institucionais:', e?.message ?? e);
    return null; // QuoteWidget cai para FRASES_PADRAO
  }
}

// ── Fase 4 — cache observável (sem conexão a evento — ver nota acima) ──────

const cache = createObservableCache(buscarFrasesInstitucionais);

export const invalidate = cache.invalidate;
export const refresh = cache.refresh;
export const getSnapshot = cache.getSnapshot;
export const subscribe = cache.subscribe;
