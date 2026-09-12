/**
 * lib/smartHeader/persistenceSchema.js
 *
 * Fase 5.1, Etapa 9 ("Persistência mais organizada"). Módulo PURO (zero
 * IO, zero React) — única fonte de verdade da conversão entre os dois
 * formatos de `user_preferences.smart_header`:
 *
 *   FORMATO ACHATADO (usado em TODA a aplicação em memória — engine,
 *   `resolveChain`, `PREFERENCE_DEFAULTS.smartHeader`, componentes, todos
 *   os testes já existentes das Fases 1–5):
 *     { enabled, widgets, hideEmpty, mode, animation, speed,
 *       alertasInterrompemRotacao, theme, background, textColor, border, shadow }
 *
 *   FORMATO PERSISTIDO (o que passa a ser gravado no PocketBase a partir
 *   da Fase 5.1, campo `smart_header`, pedido explícito da Etapa 9 —
 *   agrupado por assunto):
 *     { enabled,
 *       behavior:   { mode, speed, hideEmpty, animation, alertasInterrompemRotacao },
 *       appearance: { theme, background, textColor, border, shadow },
 *       widgets }
 *
 * POR QUE dois formatos em vez de propagar o agrupado por todo o app:
 * `SmartHeaderEngine.montarSmartHeader()`, `configurationEngine.resolveChain()`/
 * `deepMerge()` e ~30 testes já congelados (Fases 1–5) recebem e devolvem
 * o formato achatado — é o contrato interno da aplicação. Migrar ESSE
 * contrato também exigiria reescrever o motor puro e toda a cadeia de
 * herança, risco desnecessário logo depois de corrigir o bug raiz da Fase
 * 5.1 (ver `preferencesService.js`). A Etapa 9 pediu para reestruturar
 * `user_preferences.smart_header` — o CAMPO do PocketBase — não o
 * contrato interno do motor. Este módulo é a fronteira de tradução entre
 * os dois, usada nos dois únicos pontos que tocam o campo bruto:
 * `smartHeaderService.js` (leitura/escrita) e `preferencesService.js`
 * (leitura, via o mesmo campo `smart_header` do mesmo registro).
 *
 * MIGRAÇÃO AUTOMÁTICA: registros já existentes (gravados pela Fase 5, no
 * formato achatado) continuam sendo lidos normalmente —
 * `paraFormatoAchatado()` detecta o formato pela AUSÊNCIA das chaves
 * `behavior`/`appearance` e trata o registro inteiro como já achatado
 * (comportamento idêntico ao que já existia). Nenhuma migração em lote é
 * necessária: cada leitura já normaliza o que encontrar, e cada escrita
 * subsequente grava no formato novo — a migração acontece organicamente,
 * um usuário de cada vez, no primeiro save após a Fase 5.1.
 *
 * FASE 5.2 (2026-07-20): campos novos —
 *   `iconColorMode/iconColorHex/separatorColorMode/separatorColorHex`
 *   (Etapa 4 — cores independentes de ícones/separadores) entraram em
 *   CHAVES_APPEARANCE; `customMessages` (Etapa 3 — array, não pertence a
 *   nenhum dos 2 grupos) continua sendo preservado na RAIZ do formato
 *   agrupado via `resto`. `paraFormatoAchatado()` foi ajustada para
 *   devolver esses campos de raiz de volta (antes só devolvia as 4 chaves
 *   conhecidas — `customMessages` seria perdido na leitura; nenhum campo
 *   desse tipo existia antes desta fase, então não é regressão de nenhum
 *   dado já salvo, só uma lacuna nunca exercitada até agora).
 */

const CHAVES_BEHAVIOR   = ['mode', 'speed', 'hideEmpty', 'animation', 'alertasInterrompemRotacao'];
const CHAVES_APPEARANCE = [
  'theme', 'background', 'textColor', 'border', 'shadow',
  // Fase 5.2, Etapa 4 — cores independentes de ícones/separadores
  'iconColorMode', 'iconColorHex', 'separatorColorMode', 'separatorColorHex',
];

/** true se `valor` for um objeto simples (não array, não null) — mesma
 *  checagem usada por `configurationEngine.deepMerge`. */
function ehObjeto(valor) {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}

/**
 * Detecta se um registro bruto (lido direto do PocketBase) já está no
 * formato agrupado da Fase 5.1. Um registro agrupado sempre tem `behavior`
 * e/ou `appearance` como objeto; um registro legado (Fase 5 e anteriores)
 * nunca tinha essas chaves — tinha `mode`/`theme`/etc. soltos na raiz.
 */
export function ehFormatoAgrupado(bruto) {
  if (!ehObjeto(bruto)) return false;
  return ehObjeto(bruto.behavior) || ehObjeto(bruto.appearance);
}

/**
 * Converte QUALQUER formato bruto (agrupado novo OU achatado legado, ou
 * `null`/`undefined`/parcial) para o formato achatado que todo o resto da
 * aplicação consome. Idempotente: chamar duas vezes devolve o mesmo
 * resultado.
 *
 * @param {object|null|undefined} bruto
 * @returns {object|null} `null` só quando `bruto` for `null`/`undefined`
 *   (preserva a semântica "usuário sem personalização" que o resto da
 *   cadeia de herança já espera — nunca inventa um objeto vazio no lugar).
 */
export function paraFormatoAchatado(bruto) {
  if (bruto == null) return null;
  if (!ehFormatoAgrupado(bruto)) return bruto; // já achatado (legado) — nada a fazer

  const { behavior, appearance, widgets, enabled, ...resto } = bruto;
  return {
    ...(enabled !== undefined ? { enabled } : {}),
    ...(widgets !== undefined ? { widgets } : {}),
    ...(ehObjeto(behavior) ? behavior : {}),
    ...(ehObjeto(appearance) ? appearance : {}),
    ...resto, // Fase 5.2 — campos de raiz fora dos 2 grupos (ex.: customMessages)
  };
}

/**
 * Converte o formato achatado (o que a UI do modal produz — ver
 * `SmartHeaderSettingsModal.jsx`) para o formato agrupado, para gravação.
 * Campos desconhecidos (não listados em nenhum grupo) são preservados na
 * raiz por segurança — nunca descartados silenciosamente.
 *
 * @param {object|null} achatado
 * @returns {object|null}
 */
export function paraFormatoAgrupado(achatado) {
  if (achatado == null) return null;

  const behavior = {};
  const appearance = {};
  const resto = {};

  Object.entries(achatado).forEach(([chave, valor]) => {
    if (chave === 'enabled' || chave === 'widgets') return; // tratados à parte, abaixo
    if (CHAVES_BEHAVIOR.includes(chave)) behavior[chave] = valor;
    else if (CHAVES_APPEARANCE.includes(chave)) appearance[chave] = valor;
    else resto[chave] = valor;
  });

  return {
    ...(achatado.enabled !== undefined ? { enabled: achatado.enabled } : {}),
    behavior,
    appearance,
    ...(achatado.widgets !== undefined ? { widgets: achatado.widgets } : {}),
    ...resto,
  };
}
