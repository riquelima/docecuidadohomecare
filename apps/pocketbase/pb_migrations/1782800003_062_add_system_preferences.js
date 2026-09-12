/// <reference path="../pb_data/types.d.ts" />
//
// Migration 062 — Arquitetura de Configurações Definitiva (Fase 1/4)
//
// Elimina a dependência de localStorage como fonte de verdade para
// preferências do sistema. Toda configuração passa a viver no PocketBase,
// sincronizada automaticamente entre dispositivos e usuários.
//
// Hierarquia de 4 níveis implementada:
//   user.preferences (individual)
//     ↓
//   profile_preferences (por role de acesso)
//     ↓
//   system_settings (configurações globais da empresa)
//     ↓
//   Defaults hardcoded no frontend (PREFERENCE_DEFAULTS em preferencesService.js)
//
// Coleções criadas:
//   1. system_settings      — chave/valor global (ex.: tema padrão, dados da empresa)
//   2. profile_preferences  — preferências padrão por perfil de acesso (8 roles)
//
// Campo adicionado:
//   users.preferences (JSON, 128 KB) — preferências individuais que sobrescrevem
//   as do perfil. Campo não obrigatório — usuários legados não são afetados.
//
// Dados iniciais:
//   system_settings: default_theme, company
//   profile_preferences: admin, financeiro, coordenacao, enfermagem,
//                        comercial, rh, cuidador, visualizacao
//
// Compatibilidade: zero impacto em coleções existentes (users recebe campo
// aditivo não obrigatório). Totalmente reversível via down().
//

migrate((app) => {
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.id != '' && @request.auth.role = 'admin'";

  // ─────────────────────────────────────────────────────────────────────────
  // 1. system_settings — configurações globais (somente admin escreve)
  // ─────────────────────────────────────────────────────────────────────────
  const colSettings = new Collection({
    "id":         "pbc_system_settings",
    "name":       "system_settings",
    "type":       "base",
    "system":     false,
    "listRule":   AUTH,
    "viewRule":   AUTH,
    "createRule": ADMIN,
    "updateRule": ADMIN,
    "deleteRule": ADMIN,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ss_key` ON `system_settings` (`key`)"
    ],
    "fields": [
      {
        "id": "text_ss_id", "name": "id", "type": "text",
        "primaryKey": true, "required": true, "system": true,
        "autogeneratePattern": "[a-z0-9]{15}",
        "min": 15, "max": 15, "pattern": "^[a-z0-9]+$",
        "hidden": false, "presentable": false
      },
      {
        "id": "text_ss_key", "name": "key", "type": "text",
        "required": true, "presentable": true, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 1, "max": 100, "pattern": ""
      },
      {
        "id": "json_ss_value", "name": "value", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 65536
      },
      {
        "id": "text_ss_desc", "name": "description", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 500, "pattern": ""
      }
    ]
  });
  app.save(colSettings);

  // ─────────────────────────────────────────────────────────────────────────
  // 2. profile_preferences — preferências padrão por role (somente admin escreve)
  // ─────────────────────────────────────────────────────────────────────────
  const colProfile = new Collection({
    "id":         "pbc_profile_prefs",
    "name":       "profile_preferences",
    "type":       "base",
    "system":     false,
    "listRule":   AUTH,
    "viewRule":   AUTH,
    "createRule": ADMIN,
    "updateRule": ADMIN,
    "deleteRule": ADMIN,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_pp_role` ON `profile_preferences` (`role`)"
    ],
    "fields": [
      {
        "id": "text_pp_id", "name": "id", "type": "text",
        "primaryKey": true, "required": true, "system": true,
        "autogeneratePattern": "[a-z0-9]{15}",
        "min": 15, "max": 15, "pattern": "^[a-z0-9]+$",
        "hidden": false, "presentable": false
      },
      {
        "id": "text_pp_role", "name": "role", "type": "text",
        "required": true, "presentable": true, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 1, "max": 50, "pattern": ""
      },
      {
        "id": "text_pp_label", "name": "label", "type": "text",
        "required": false, "presentable": true, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 100, "pattern": ""
      },
      {
        "id": "json_pp_prefs", "name": "preferences", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 65536
      }
    ]
  });
  app.save(colProfile);

  // ─────────────────────────────────────────────────────────────────────────
  // 3. users.preferences — campo JSON para preferências individuais
  //    Tamanho: 128 KB — comporta todos os módulos atuais e futuros
  // ─────────────────────────────────────────────────────────────────────────
  const colUsers = app.findCollectionByNameOrId("users");
  if (!colUsers.fields.getByName("preferences")) {
    colUsers.fields.add(new Field({
      "id":          "json_usr_preferences",
      "name":        "preferences",
      "type":        "json",
      "required":    false,
      "presentable": false,
      "system":      false,
      "hidden":      false,
      "maxSize":     131072
    }));
    app.save(colUsers);
    console.log("[062] users.preferences adicionado.");
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 4. Dados iniciais — system_settings
  // ─────────────────────────────────────────────────────────────────────────
  const settingsCol = app.findCollectionByNameOrId("system_settings");

  const recTheme = new Record(settingsCol);
  recTheme.set("key", "default_theme");
  recTheme.set("value", {
    primary:      "175 78% 26%",
    radius:       "0.375rem",
    background:   "210 17% 98%",
    font:         "inter",
    fontSize:     "md",
    btnStyle:     "solid",
    cardShadow:   "subtle",
    sidebarStyle: "white",
    sidebarColor: "#0F766E",
    headerColor:  "",
    textColor:    "#0F172A",
    mutedColor:   "#64748B",
    helpIconBg:   "",
    helpIconFg:   ""
  });
  recTheme.set("description", "Tema visual padrão do sistema (cores, fontes, bordas, sidebar)");
  app.save(recTheme);

  const recCompany = new Record(settingsCol);
  recCompany.set("key", "company");
  recCompany.set("value", { name: "Salutis Care OS", logo: "" });
  recCompany.set("description", "Dados da empresa exibidos no sistema");
  app.save(recCompany);

  // ─────────────────────────────────────────────────────────────────────────
  // 5. Dados iniciais — profile_preferences (um registro por role)
  //    Cada perfil define a página inicial e comportamento padrão da sidebar.
  //    Preferências individuais sobrescrevem esses valores.
  // ─────────────────────────────────────────────────────────────────────────
  const profileCol = app.findCollectionByNameOrId("profile_preferences");

  const profiles = [
    {
      role: "admin",        label: "Administrador",
      preferences: { defaultPage: "/dashboard", sidebar: { collapsed: false }, menu: { order: null }, modules: {} }
    },
    {
      role: "financeiro",   label: "Financeiro",
      preferences: { defaultPage: "/fluxo-caixa", sidebar: { collapsed: false }, menu: { order: null }, modules: {} }
    },
    {
      role: "coordenacao",  label: "Coordenação",
      preferences: { defaultPage: "/escala", sidebar: { collapsed: false }, menu: { order: null }, modules: {} }
    },
    {
      role: "enfermagem",   label: "Enfermagem",
      preferences: { defaultPage: "/eventos-assistenciais", sidebar: { collapsed: false }, menu: { order: null }, modules: {} }
    },
    {
      role: "comercial",    label: "Comercial",
      preferences: { defaultPage: "/leads", sidebar: { collapsed: false }, menu: { order: null }, modules: {} }
    },
    {
      role: "rh",           label: "RH",
      preferences: { defaultPage: "/cuidadoras", sidebar: { collapsed: false }, menu: { order: null }, modules: {} }
    },
    {
      role: "cuidador",     label: "Cuidador",
      preferences: { defaultPage: "/escala", sidebar: { collapsed: true }, menu: { order: null }, modules: {} }
    },
    {
      role: "visualizacao", label: "Visualização",
      preferences: { defaultPage: "/dashboard", sidebar: { collapsed: false }, menu: { order: null }, modules: {} }
    }
  ];

  profiles.forEach(p => {
    const rec = new Record(profileCol);
    rec.set("role",        p.role);
    rec.set("label",       p.label);
    rec.set("preferences", p.preferences);
    app.save(rec);
  });

  console.log("[062] Arquitetura de Configurações: system_settings + profile_preferences criadas; 8 perfis inicializados.");

}, (app) => {
  // ── Rollback ──────────────────────────────────────────────────────────────
  try { app.delete(app.findCollectionByNameOrId("system_settings"));    } catch (e) { console.log("[062 rollback] system_settings:", e.message); }
  try { app.delete(app.findCollectionByNameOrId("profile_preferences")); } catch (e) { console.log("[062 rollback] profile_preferences:", e.message); }

  try {
    const colUsers = app.findCollectionByNameOrId("users");
    colUsers.fields.removeById("json_usr_preferences");
    app.save(colUsers);
    console.log("[062 rollback] users.preferences removido.");
  } catch (e) { console.log("[062 rollback] users.preferences:", e.message); }
});
