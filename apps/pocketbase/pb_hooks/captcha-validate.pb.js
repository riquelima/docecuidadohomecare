/// <reference path="../pb_data/types.d.ts" />
//
// captcha-validate.pb.js — S-005 (Backlog Oficial Consolidado, Classe S)
// GO-LIVE-READINESS-001, Etapa 1 (Sprint Classe S)
// ============================================================================
// VULNERABILIDADE ORIGINAL
// ------------------------
// `apps/web/src/services/security/captchaService.js#validate()` sempre
// retornava `{ valid: true, simulated: true }` — nenhuma verificação real
// contra o provedor de CAPTCHA (Cloudflare Turnstile) jamais existiu. O
// próprio arquivo já documentava a causa: implementar o endpoint exigiria
// alterar `apps/pocketbase`, fora do escopo daquela sprint (CLEAN-002).
// Esta sprint (GO-LIVE-READINESS-001) autoriza explicitamente tocar
// `apps/pocketbase` para fechar a Classe S — o endpoint passa a existir.
//
// COMO FUNCIONA
// -------------
// POST /api/captcha/validate  { token: string }
//   → valida `token` contra a API oficial do Cloudflare Turnstile
//     (https://challenges.cloudflare.com/turnstile/v0/siteverify)
//   → responde { valid: boolean }
//
// CONFIGURAÇÃO NECESSÁRIA EM PRODUÇÃO (ação operacional, fora do código)
// -----------------------------------------------------------------------
// Variável de ambiente `TURNSTILE_SECRET_KEY` deve ser definida com a
// secret key real do Cloudflare Turnstile do projeto. Sem ela, este hook
// FALHA FECHADO — recusa toda validação (`valid: false`) — nunca finge
// sucesso. Um CAPTCHA que "funciona" sem estar configurado não protege
// nada; é preferível travar o login e tornar o problema de configuração
// visível (erro claro no log) a validar silenciosamente qualquer token.
//
// POSTURA EM CASO DE ERRO DE REDE/PROVEDOR: FAIL-CLOSED
// -------------------------------------------------------
// Se a chamada ao Cloudflare falhar (timeout, provedor fora do ar), a
// validação é recusada — mesmo princípio já usado em
// `seguranca-role-guard.pb.js` (SEC-01): um guarda que falha aberto não é
// um guarda.
// ============================================================================

routerAdd("POST", "/api/captcha/validate", (e) => {
  try {
    const data = new DynamicModel({ token: "" });
    e.bindBody(data);

    if (!data.token) {
      return e.json(400, { valid: false, error: "token ausente" });
    }

    const secret = $os.getenv("TURNSTILE_SECRET_KEY");
    if (!secret) {
      console.error(
        "[captcha-validate] TURNSTILE_SECRET_KEY não configurada — " +
        "recusando validação (fail-closed). Ação operacional pendente: " +
        "definir a secret key real do Cloudflare Turnstile no ambiente."
      );
      return e.json(200, { valid: false, error: "captcha_nao_configurado" });
    }

    let response;
    try {
      response = $http.send({
        url: "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "secret=" + encodeURIComponent(secret) + "&response=" + encodeURIComponent(data.token),
        timeout: 10,
      });
    } catch (httpErr) {
      console.error("[captcha-validate] falha ao contatar Cloudflare Turnstile: " + httpErr.message);
      return e.json(200, { valid: false, error: "provedor_indisponivel" });
    }

    const body = response.json || {};
    if (response.statusCode !== 200 || body.success !== true) {
      console.error(
        "[captcha-validate] token recusado pelo Cloudflare — status=" + response.statusCode +
        " errors=" + JSON.stringify(body["error-codes"] || [])
      );
      return e.json(200, { valid: false });
    }

    return e.json(200, { valid: true });
  } catch (err) {
    console.error("[captcha-validate] erro não tratado: " + (err && err.message ? err.message : String(err)));
    return e.json(200, { valid: false, error: "erro_interno" });
  }
});

console.log("[captcha-validate] hook registrado — /api/captcha/validate (S-005)");
