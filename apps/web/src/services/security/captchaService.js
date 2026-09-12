/**
 * captchaService.js — Serviço de validação de CAPTCHA
 *
 * Responsável por abstrair a validação do token gerado pelo provedor de CAPTCHA.
 *
 * ─── Fluxo atual (S-005, GO-LIVE-READINESS-001) ───────────────────────────────
 *   1. Frontend gera token via SecurityChallenge
 *   2. POST /api/captcha/validate (hook `pb_hooks/captcha-validate.pb.js`) →
 *      PocketBase valida o token contra o Cloudflare Turnstile usando a
 *      secret key do ambiente (`TURNSTILE_SECRET_KEY`)
 *   3. Apenas logins com `valid: true` prosseguem
 *
 * ─── Histórico (BUGFIX-001/CLEAN-002, achado #5) ──────────────────────────────
 * Auditoria constatou dois problemas: (a) este serviço nunca era chamado por
 * nenhuma tela — `validate()`/`getLoginPayload()` eram código morto; (b)
 * `validate()` sempre retornava `valid: true` sem qualquer verificação real.
 * Na época, criar o endpoint PocketBase estava fora de escopo (alterar
 * `apps/pocketbase` era vedado naquela sprint). GO-LIVE-READINESS-001
 * (S-005, Classe S) autoriza e implementa o endpoint real — este serviço
 * passa a chamá-lo de fato, sem simulação.
 *
 * ─── Postura de falha: FAIL-CLOSED ────────────────────────────────────────────
 * Se o backend estiver inacessível (rede, PocketBase fora do ar) ou a
 * resposta não puder ser interpretada, `validate()` retorna `valid: false`
 * — nunca assume sucesso na dúvida. Um CAPTCHA que autoriza no erro não
 * protege nada.
 */

const POCKETBASE_URL = import.meta.env.VITE_POCKETBASE_URL;

export const captchaService = {
  /**
   * Valida o token no backend (S-005) — chamada real ao endpoint
   * `/api/captcha/validate`, sem simulação.
   *
   * @param {string} token - Token retornado pelo provedor de CAPTCHA
   * @returns {Promise<{ valid: boolean, token: string | null }>}
   */
  async validate(token) {
    if (!token) return { valid: false, token: null };

    try {
      const res = await fetch(`${POCKETBASE_URL}/api/captcha/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        console.error('[captchaService] endpoint retornou status ' + res.status + ' — validação recusada (fail-closed).');
        return { valid: false, token: null };
      }
      const data = await res.json();
      return { valid: data.valid === true, token: data.valid === true ? token : null };
    } catch (err) {
      console.error('[captchaService] falha ao contatar /api/captcha/validate — validação recusada (fail-closed): ' + err.message);
      return { valid: false, token: null };
    }
  },

  /**
   * Retorna o campo adicional para incluir no payload de login.
   * O backend deverá validar o token recebido com a secret key do Cloudflare.
   *
   * @param {string} token
   * @returns {Record<string, string>}
   */
  getLoginPayload(token) {
    return { 'cf-turnstile-response': token };
  },
};
