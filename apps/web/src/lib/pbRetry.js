/**
 * pbRetry.js
 *
 * CORREÇÃO (2026-07-24 — "cor pisca ao dar F5 e o Smart Header 'ativa'
 * junto, só em Documentos Gerados", reportado com print do Console do
 * navegador): causa raiz confirmada — leituras de configuração/preferência
 * (`getOrganizationSettings`, `getAllSystemSettings`, `getUserPreferences`,
 * `getProfilePreferences`) ocasionalmente recebem `AbortError: signal is
 * aborted without reason` num carregamento pesado (Documentos Gerados tem,
 * de longe, mais requisições simultâneas ao montar — lista + contagem +
 * preview + vários widgets do Smart Header). Como cada uma dessas funções
 * já captura QUALQUER erro e devolve `{}`/`null` silenciosamente (proteção
 * antiga, mantida), um abort pontual em QUALQUER uma delas não derruba o
 * carregamento — mas faz `PreferencesContext.loadPreferences()` resolver o
 * tema E o Smart Header (ambos vêm do MESMO objeto `preferences`, resolvido
 * numa única chamada a `resolveChain()`) SEM aquela camada da cadeia de
 * herança, caindo num nível mais baixo — daí as duas coisas mudando
 * "juntas" quando o flash acontece, e voltando ao normal quando a busca
 * seguinte tem sucesso.
 *
 * `$autoCancel: false` (usado em todas essas chamadas) já impede que o
 * PocketBase SDK cancele estas requisições por auto-cancelamento de chave
 * duplicada — confirmado lendo o SDK instalado (`pocketbase@0.27.0`). A
 * causa exata do abort pontual não pôde ser isolada com certeza absoluta
 * sem reprodução ao vivo; esta correção não tenta "consertar" o disparo em
 * si — torna a LEITURA resiliente a ele.
 *
 * `retryOnAbort` tenta a função novamente UMA vez, e só quando o erro for
 * especificamente um abort — nunca para erros reais (403/404/etc.), para
 * não mascarar falhas genuínas nem entrar em loop. Compartilhado entre
 * `settingsService.js` e `preferencesService.js` (as quatro leituras que
 * compõem a `Promise.all` de `loadPreferences()`) para não duplicar a
 * mesma lógica nos dois arquivos.
 *
 * @param {() => Promise<any>} fn
 * @returns {Promise<any>}
 */
export async function retryOnAbort(fn) {
  try {
    return await fn();
  } catch (err) {
    const ehAbort = err?.name === 'AbortError' || err?.isAbort === true || /aborted/i.test(err?.message || '');
    if (!ehAbort) throw err;
    return await fn();
  }
}

export default retryOnAbort;
