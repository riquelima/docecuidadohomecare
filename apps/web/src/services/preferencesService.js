/**
 * preferencesService.js
 *
 * Acesso às preferências de usuários e perfis.
 *
 * Coleções gerenciadas:
 *   user_preferences    — preferências individuais (migrations 064+065, substitui users.preferences)
 *   profile_preferences — preferências e defaults por role (migration 062)
 *
 * Campos de user_preferences (migration 065 + 150):
 *   id, user_id, version, schema_version, migrated_from,
 *   theme, sidebar, menu, modules, dashboard, notifications, smart_header
 *
 * FASE 5.1 (correção de causa raiz, 2026-07-20): `getUserPreferences()`
 * abaixo NÃO devolvia o campo `smart_header` (migration 150) — a whitelist
 * de campos foi escrita antes daquela migration e nunca foi atualizada.
 * Resultado: `PreferencesContext.loadPreferences()` sempre chamava
 * `resolveChain(..., userPrefs)` com um `userPrefs` SEM a chave
 * `smartHeader`, então a cadeia de herança nunca via a preferência salva
 * pelo usuário — `preferences.smartHeader` ficava sempre travado no default
 * de empresa/sistema, não importa o que fosse salvo via
 * `smartHeaderService.setSmartHeaderPreferences()` (que grava corretamente
 * no mesmo registro `user_preferences.smart_header`, migration 150 — só a
 * LEITURA de volta que faltava). Esse único ponto (campo ausente aqui)
 * explicava, sozinho, todos os sintomas reportados na Fase 5.1: ON/OFF sem
 * efeito, personalização sem persistir, nada refletindo após salvar/reload,
 * modo Estático "continuando a rotacionar" (o valor salvo nunca chegava ao
 * SmartHeader — o que renderizava era sempre o default). `setUserPreferences()`
 * abaixo continua propositalmente SEM tocar `smart_header` — grava-lo aqui
 * derrubaria (`?? null`) a preferência do Smart Header de quem salvar
 * tema/sidebar/etc. sem enviar smart_header junto (mesmo motivo já
 * documentado no cabeçalho de `smartHeaderService.js`, que segue sendo o
 * único escritor desse campo).
 *
 * REGRA: este service NÃO contém:
 *   • PREFERENCE_DEFAULTS, deepMerge, resolveChain → configurationEngine.js
 *   • getSystemSetting / setSystemSetting          → settingsService.js
 *   • logAudit / getAuditLog                       → auditService.js
 *
 * NOTA (Fase 1.6): featureFlagsService.js foi removido por não ter nenhum
 * consumidor em produção — não confundir "feature flags" com preferências
 * geridas aqui. O campo profile_preferences.feature_flags (migration 065)
 * segue existindo na coleção mas não é mais lido/gravado por este service
 * nem por resolveChain() (já era descartado por _stripMeta()).
 *
 * Responsabilidades exclusivas: CRUD de user_preferences e profile_preferences,
 * mais exportação/importação de arquivo JSON.
 */

import pb from '@/lib/pocketbaseClient';
import { SCHEMA_VERSION } from '@/lib/configurationEngine';
import { ROLES } from '@/lib/roles';
import { paraFormatoAchatado } from '@/lib/smartHeader/persistenceSchema';
// CORREÇÃO (2026-07-24 — "cor pisca ao dar F5 e o Smart Header 'ativa'
// junto, só em Documentos Gerados"): ver comentário completo (causa raiz e
// solução) em `lib/pbRetry.js` — `getUserPreferences`/`getProfilePreferences`
// abaixo são as outras 2 das 4 leituras que compõem a `Promise.all` de
// `PreferencesContext.loadPreferences()` (as outras 2 ficam em
// `settingsService.js`). `smartHeader` vem do MESMO `userPrefs` que `theme`
// — por isso um abort aqui derruba os dois juntos (o sintoma "o Smart
// Header ativa junto" relatado).
import { retryOnAbort } from '@/lib/pbRetry';

// ─── user_preferences ────────────────────────────────────────────────────────
// Uma linha por usuário na coleção user_preferences (migration 064).
// Índice UNIQUE em user_id garante integridade.

/**
 * Retorna as preferências salvas de um usuário.
 * Retorna {} se o usuário ainda não tiver registro (primeira vez).
 */
export async function getUserPreferences(userId) {
  try {
    // ONDA 2 (2026-08-25): requestKey:null, não $autoCancel:false —
    // getFirstListItem pré-define seu próprio requestKey no SDK do
    // PocketBase, tornando $autoCancel:false inoperante nesse método (ver
    // causa raiz completa em escalasService.js e docs/hardening/pocketbase/).
    const rec = await retryOnAbort(() => pb.collection('user_preferences')
      .getFirstListItem(`user_id="${userId}"`, { requestKey: null }));
    // Retorna campos de preferência com metadados para o engine
    return {
      version:        rec.version        ?? 1,
      schema_version: rec.schema_version ?? SCHEMA_VERSION,
      migrated_from:  rec.migrated_from  ?? undefined,
      theme:          rec.theme          ?? undefined,
      sidebar:        rec.sidebar        ?? undefined,
      menu:           rec.menu           ?? undefined,
      modules:        rec.modules        ?? undefined,
      dashboard:      rec.dashboard      ?? undefined,
      notifications:  rec.notifications  ?? undefined,
      // Fase 5.1 — campo que faltava (ver comentário do cabeçalho do
      // arquivo). Nome mapeado de snake_case (PocketBase) para camelCase
      // (a chave que PREFERENCE_DEFAULTS/resolveChain/deepMerge esperam —
      // mesma convenção de smartHeaderService.js e de todo lib/smartHeader/*).
      // Etapa 9: `rec.smart_header` pode estar gravado no formato agrupado
      // novo OU no achatado legado — `paraFormatoAchatado()` normaliza os
      // dois para o único shape que resolveChain/deepMerge entendem
      // (migração automática na leitura, sem lote/downtime).
      smartHeader:    paraFormatoAchatado(rec.smart_header) ?? undefined,
    };
  } catch {
    return {}; // usuário sem registro ainda
  }
}

/**
 * Persiste as preferências de um usuário. Faz upsert.
 * Incrementa `version` a cada save para controle de concorrência futuro.
 *
 * @param {string} userId
 * @param {object} prefs — objeto com theme, sidebar, menu, modules (parcial aceito)
 */
export async function setUserPreferences(userId, prefs) {
  // Separa os campos aceitos pela coleção (migrations 064 + 065)
  const payload = {
    user_id:        userId,
    schema_version: SCHEMA_VERSION,
    migrated_from:  prefs.migrated_from ?? null,
    theme:          prefs.theme         ?? null,
    sidebar:        prefs.sidebar       ?? null,
    menu:           prefs.menu          ?? null,
    modules:        prefs.modules       ?? null,
    dashboard:      prefs.dashboard     ?? null,
    notifications:  prefs.notifications ?? null,
  };

  try {
    // Tenta atualizar registro existente
    // ONDA 2 (2026-08-25): requestKey:null — ver nota em getUserPreferences() acima.
    const existing = await pb.collection('user_preferences')
      .getFirstListItem(`user_id="${userId}"`, { requestKey: null });

    payload.version = (existing.version ?? 0) + 1;

    return await pb.collection('user_preferences')
      .update(existing.id, payload, { $autoCancel: false });
  } catch {
    // Não existe ainda — cria
    payload.version = 1;
    return await pb.collection('user_preferences')
      .create(payload, { $autoCancel: false });
  }
}

// ─── profile_preferences ─────────────────────────────────────────────────────

/** Retorna as preferências de perfil de um role. Retorna {} se não existir. */
export async function getProfilePreferences(role) {
  try {
    // ONDA 2 (2026-08-25): requestKey:null — ver nota em getUserPreferences() acima.
    const rec = await retryOnAbort(() => pb.collection('profile_preferences')
      .getFirstListItem(`role="${role}"`, { requestKey: null }));
    return rec?.preferences ?? {};
  } catch {
    return {};
  }
}

/**
 * Persiste preferências para um perfil. Faz upsert — se o registro do role
 * ainda não existir em profile_preferences (dado ausente, drift local,
 * migration 062 não aplicada, etc.), cria em vez de falhar. Antes desta
 * correção, a ausência do registro derrubava "Salvar tema do perfil" com
 * "The requested resource wasn't found." (erro 404 do PocketBase
 * propagado cru para o toast). Mesmo padrão de resiliência que
 * setUserPreferences() já usa acima, agora aplicado aqui por consistência.
 */
export async function setProfilePreferences(role, preferences) {
  try {
    // ONDA 2 (2026-08-25): requestKey:null — ver nota em getUserPreferences() acima.
    const rec = await pb.collection('profile_preferences')
      .getFirstListItem(`role="${role}"`, { requestKey: null });
    return await pb.collection('profile_preferences')
      .update(rec.id, { preferences }, { $autoCancel: false });
  } catch {
    // Registro não existe ainda — cria (upsert). label usa o nome legível
    // conhecido do role (lib/roles.js), igual ao que a migration 062 grava.
    return await pb.collection('profile_preferences')
      .create({ role, label: ROLES[role] ?? role, preferences }, { $autoCancel: false });
  }
}

/** Retorna todas as preferências de perfil como { role: preferences }. */
export async function getAllProfilePreferences() {
  try {
    const recs = await pb.collection('profile_preferences')
      .getFullList({ $autoCancel: false });
    return Object.fromEntries(recs.map(r => [r.role, r.preferences ?? {}]));
  } catch {
    return {};
  }
}

// ─── Export / Import JSON ─────────────────────────────────────────────────────

/**
 * Gera um arquivo JSON com as preferências atuais e aciona download no navegador.
 *
 * @param {object} preferences — objeto de preferências resolvido
 * @param {string} userName    — nome do usuário para o nome do arquivo
 */
export function exportPreferencesAsJSON(preferences, userName = 'usuario') {
  const payload = {
    _meta: {
      exportedAt:    new Date().toISOString(),
      exportedBy:    userName,
      schemaVersion: SCHEMA_VERSION,
      system:        'SalutisCarOS',
    },
    preferences,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `preferencias_${userName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Lê um arquivo JSON de preferências e retorna o objeto validado.
 * Rejeita arquivos incompatíveis com o schema do Salutis Care OS.
 *
 * @param   {File} file
 * @returns {Promise<object>} objeto `preferences`
 */
export function importPreferencesFromFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || file.type !== 'application/json') {
      reject(new Error('Selecione um arquivo .json válido.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed._meta?.system !== 'SalutisCarOS') {
          reject(new Error('Arquivo incompatível — não é um export do Salutis Care OS.'));
          return;
        }
        if (!parsed.preferences || typeof parsed.preferences !== 'object') {
          reject(new Error('Arquivo inválido — campo "preferences" ausente ou corrompido.'));
          return;
        }
        resolve(parsed.preferences);
      } catch {
        reject(new Error('Arquivo JSON inválido ou corrompido.'));
      }
    };
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
    reader.readAsText(file);
  });
}
