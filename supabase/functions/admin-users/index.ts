// supabase/functions/admin-users/index.ts
// Gerenciamento administrativo de usuarios (auth.users + public.users)
// para substituir a criacao/edicao/exclusao direta da collection `users` do PocketBase.

import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { message: "Method not allowed" });

  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();

    if (!jwt) return json(401, { message: "Autenticação obrigatória." });

    const adminClient = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userRes, error: authErr } = await adminClient.auth.getUser(jwt);
    if (authErr || !userRes?.user) return json(401, { message: "Sessão inválida." });

    const { data: callerRow } = await adminClient
      .from("users")
      .select("id, role")
      .eq("auth_uid", userRes.user.id)
      .maybeSingle();

    const body = await req.json();
    const action = body?.action;
    const isAdmin = callerRow?.role === "admin";

    if (action === "create") {
      if (!isAdmin) return json(403, { message: "Apenas administradores podem criar usuários." });
      const { email, password, name, role = "visualizacao", verified = true, emailVisibility = true, cpf = "", cargo = "", celular = "" } = body.payload || {};
      if (!email || !password) return json(400, { message: "E-mail e senha são obrigatórios." });

      const { data: createdAuth, error: cErr } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: verified !== false,
        user_metadata: { name: name || "", role },
      });
      if (cErr || !createdAuth?.user) return json(400, { message: cErr?.message || "Erro ao criar usuário." });

      const { data: rec, error: pErr } = await adminClient
        .from("users")
        .insert({
          id: body.payload?.id || undefined,
          auth_uid: createdAuth.user.id,
          email,
          name: name || "",
          role,
          cpf: cpf || "",
          cargo: cargo || "",
          celular: celular || "",
          verified: verified !== false,
          emailVisibility: emailVisibility !== false,
        })
        .select("*")
        .single();

      if (pErr) {
        await adminClient.auth.admin.deleteUser(createdAuth.user.id);
        return json(400, { message: pErr.message });
      }
      return json(200, rec);
    }

    if (action === "update") {
      const targetId = body.id;
      const payload = { ...(body.payload || {}) };
      if (!targetId) return json(400, { message: "ID obrigatório." });
      if (!isAdmin && callerRow?.id !== targetId) {
        return json(403, { message: "Sem permissão para editar este usuário." });
      }
      if (!isAdmin && "role" in payload) {
        delete payload.role;
      }

      const { data: existing } = await adminClient.from("users").select("*").eq("id", targetId).maybeSingle();
      if (!existing) return json(404, { message: "Usuário não encontrado." });

      const authPatch: Record<string, unknown> = {};
      if (payload.email && payload.email !== existing.email) authPatch.email = payload.email;
      if (payload.password) authPatch.password = payload.password;
      if (Object.keys(authPatch).length && existing.auth_uid) {
        const { error: uAuthErr } = await adminClient.auth.admin.updateUserById(existing.auth_uid, authPatch);
        if (uAuthErr) return json(400, { message: uAuthErr.message });
      }

      delete payload.password;
      delete payload.passwordConfirm;
      delete payload.oldPassword;
      delete payload.auth_uid;

      const { data: updated, error: uErr } = await adminClient
        .from("users")
        .update(payload)
        .eq("id", targetId)
        .select("*")
        .single();
      if (uErr) return json(400, { message: uErr.message });
      return json(200, updated);
    }

    if (action === "delete") {
      if (!isAdmin) return json(403, { message: "Apenas administradores podem excluir usuários." });
      const targetId = body.id;
      const { data: existing } = await adminClient.from("users").select("id, auth_uid").eq("id", targetId).maybeSingle();
      if (!existing) return json(404, { message: "Usuário não encontrado." });
      if (existing.auth_uid) {
        await adminClient.auth.admin.deleteUser(existing.auth_uid);
      }
      await adminClient.from("users").delete().eq("id", targetId);
      return json(204, null);
    }

    return json(400, { message: "Ação inválida." });
  } catch (err) {
    return json(500, { message: err instanceof Error ? err.message : String(err) });
  }
});
