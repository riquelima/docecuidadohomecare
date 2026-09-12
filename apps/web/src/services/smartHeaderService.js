/**
 * smartHeaderService.js
 *
 * Fase 2 do Smart Header Center — item 1 do checklist ("Congelamento antes
 * da Fase 2", decisão do usuário). Responsabilidade EXCLUSIVA:
 *   • carregar preferências do usuário (smart_header em user_preferences)
 *   • salvar preferências do usuário
 *   • restaurar padrão (limpa a preferência do usuário — a cadeia do
 *     configurationEngine volta a resolver via organization/system/defaults)
 *
 * Nenhuma regra de negócio aqui — nenhuma prioridade, rotação, RBAC ou
 * cálculo de widget. Isso pertence a `lib/smartHeader/*` (motor puro) e aos
 * Providers (`lib/smartHeader/providers/*`). Este service NUNCA importa
 * engines nem providers — apenas lê/escreve o campo `smart_header` de
 * `user_preferences` (migration 150) via PocketBase, exatamente como
 * `preferencesService.js` faz para os demais namespaces (theme, sidebar...).
 *
 * IMPORTANTE — escopo do update: ao contrário de `preferencesService.
 * setUserPreferences()` (que reescreve o registro inteiro de uma vez, com
 * `?? null` para os campos ausentes), este service atualiza SOMENTE o campo
 * `smart_header`. Reaproveitar `setUserPreferences()` aqui derrubaria
 * (setaria como null) theme/sidebar/menu/modules/dashboard/notifications de
 * quem ainda não os enviou na mesma chamada — por isso a leitura/escrita é
 * feita diretamente aqui, isolada dos demais namespaces.
 *
 * FASE 5.1, ETAPA 9 (persistência reestruturada): o campo `smart_header`
 * gravado no PocketBase agora usa o formato AGRUPADO
 * (`{enabled, behavior:{...}, appearance:{...}, widgets}` — ver
 * `lib/smartHeader/persistenceSchema.js`, única fonte da conversão).
 * Este service continua recebendo/devolvendo o formato ACHATADO nos seus
 * parâmetros públicos (`prefs`/valor de retorno) — o mesmo contrato de
 * sempre, usado por `useSmartHeaderPreferences.js` e por todos os testes
 * já existentes — só a REPRESENTAÇÃO GRAVADA no banco mudou. Registros
 * legados (achatados, gravados até a Fase 5) continuam sendo lidos
 * normalmente — `paraFormatoAchatado()` detecta e migra na hora, sem
 * exigir migração em lote.
 */

import pb from '@/lib/pocketbaseClient';
import { paraFormatoAchatado, paraFormatoAgrupado } from '@/lib/smartHeader/persistenceSchema';

const COL = 'user_preferences';

/**
 * Retorna a preferência de Smart Header salva do usuário, já no formato
 * ACHATADO (mesmo contrato de sempre — a conversão do formato agrupado
 * persistido é transparente para quem chama esta função).
 * Retorna `null` se o usuário ainda não tiver personalizado nada — nesse
 * caso o configurationEngine resolve a cadeia (org → system → defaults).
 *
 * @param {string} userId
 * @returns {Promise<object|null>}
 */
export async function getSmartHeaderPreferences(userId) {
  try {
    // ONDA 2 (2026-08-25): requestKey:null, não $autoCancel:false —
    // getFirstListItem pré-define seu próprio requestKey no SDK do
    // PocketBase, tornando $autoCancel:false inoperante nesse método (ver
    // causa raiz completa em escalasService.js e docs/hardening/pocketbase/).
    const rec = await pb.collection(COL)
      .getFirstListItem(`user_id="${userId}"`, { requestKey: null });
    return paraFormatoAchatado(rec?.smart_header ?? null);
  } catch {
    return null; // usuário sem registro em user_preferences ainda
  }
}

/**
 * Persiste a preferência de Smart Header do usuário. Faz upsert do
 * registro em `user_preferences`, mas toca SOMENTE o campo `smart_header`
 * — os demais namespaces do registro (se existirem) permanecem intactos.
 * `prefs` chega ACHATADO (mesmo shape de sempre, o que
 * `SmartHeaderSettingsModal.jsx` monta) — é convertido para o formato
 * agrupado só na hora de gravar (Etapa 9).
 *
 * @param {{widgets?:Object<string,boolean>, mode?:string, speed?:string}} prefs
 */
export async function setSmartHeaderPreferences(userId, prefs) {
  const payload = { smart_header: paraFormatoAgrupado(prefs ?? null) };

  try {
    // ONDA 2 (2026-08-25): requestKey:null — ver nota em getSmartHeaderPreferences() acima.
    const existing = await pb.collection(COL)
      .getFirstListItem(`user_id="${userId}"`, { requestKey: null });
    return await pb.collection(COL)
      .update(existing.id, payload, { $autoCancel: false });
  } catch {
    // Não existe registro ainda — cria um novo contendo só smart_header.
    // Os demais namespaces ficam ausentes (undefined), não `null` — quando
    // o usuário salvar tema/sidebar depois, preferencesService cria/atualiza
    // esse mesmo registro normalmente (mesma linha, união dos campos).
    return await pb.collection(COL)
      .create({ user_id: userId, ...payload }, { $autoCancel: false });
  }
}

/**
 * Restaura o padrão: remove a personalização do usuário (seta `smart_header`
 * como null). A cadeia do configurationEngine volta a resolver a partir de
 * `organization_settings.smart_header_defaults` → `PREFERENCE_DEFAULTS.smartHeader`.
 *
 * @param {string} userId
 */
export async function restaurarPadraoSmartHeader(userId) {
  return setSmartHeaderPreferences(userId, null);
}
