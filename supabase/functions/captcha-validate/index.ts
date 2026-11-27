// supabase/functions/captcha-validate/index.ts
// Substitui apps/pocketbase/pb_hooks/captcha-validate.pb.js (S-005).
// Fail-closed: recusa validacao se TURNSTILE_SECRET_KEY nao estiver configurada.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ valid: false, error: "method_not_allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (!token) {
      return new Response(JSON.stringify({ valid: false, error: "token ausente" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const secret = Deno.env.get("TURNSTILE_SECRET_KEY") ?? "";
    if (!secret) {
      console.error("[captcha-validate] TURNSTILE_SECRET_KEY nao configurada (fail-closed).");
      return new Response(JSON.stringify({ valid: false, error: "captcha_nao_configurado" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const form = new URLSearchParams({ secret, response: token });
    const cfRes = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    const cfJson = await cfRes.json().catch(() => ({}));
    const valid = cfRes.ok && cfJson?.success === true;

    return new Response(JSON.stringify({ valid }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[captcha-validate] erro interno:", err);
    return new Response(JSON.stringify({ valid: false, error: "erro_interno" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
