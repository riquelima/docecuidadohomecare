/**
 * captchaService.js — Serviço de validação de CAPTCHA via Supabase Edge Function
 *
 * Fluxo:
 *   1. Frontend gera token via SecurityChallenge (Cloudflare Turnstile)
 *   2. POST ${VITE_SUPABASE_URL}/functions/v1/captcha-validate
 *   3. Postura fail-closed: recusa se o endpoint estiver inacessível ou sem chave
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const captchaService = {
  async validate(token) {
    if (!token) return { valid: false, token: null };
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      console.error('[captchaService] VITE_SUPABASE_URL/KEY ausentes — validação recusada (fail-closed).');
      return { valid: false, token: null };
    }

    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/captcha-validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        console.error('[captchaService] endpoint retornou status ' + res.status + ' — validação recusada (fail-closed).');
        return { valid: false, token: null };
      }
      const data = await res.json();
      return { valid: data.valid === true, token: data.valid === true ? token : null };
    } catch (err) {
      console.error('[captchaService] falha ao contatar /functions/v1/captcha-validate — validação recusada (fail-closed): ' + err.message);
      return { valid: false, token: null };
    }
  },

  getLoginPayload(token) {
    return { 'cf-turnstile-response': token };
  },
};
