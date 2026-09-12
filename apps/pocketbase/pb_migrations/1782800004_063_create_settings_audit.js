/// <reference path="../pb_data/types.d.ts" />
//
// Migration 063 — Settings Audit Log (Fase 4/4)
//
// Cria a coleção `settings_audit` para registrar todas as alterações de
// configurações do sistema (system_settings, profile_preferences e
// redefinições de preferências de usuários).
//
// O log é imutável: nenhum usuário pode editar ou excluir registros de
// auditoria — apenas admins podem visualizar. Isso é enforçado pelas
// API rules abaixo (deleteRule = null, updateRule = null).
//
// Campos:
//   user_id     — ID do usuário que realizou a ação
//   user_name   — nome denormalizado (preservado mesmo se o usuário for excluído)
//   origin      — origem da mudança: sistema | perfil | usuario | reset | importacao
//   setting_key — chave alterada (ex.: "company", "admin.defaultPage", "theme")
//   role_target — role afetado (preenchido apenas para alterações de perfil)
//   valor_anterior — valor JSON anterior à mudança
//   valor_novo     — valor JSON após a mudança
//   created     — timestamp automático do PocketBase
//
// Compatibilidade: coleção aditiva, sem impacto em coleções existentes.
// Reversível via down().

migrate((app) => {
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.id != '' && @request.auth.role = 'admin'";

  const col = new Collection({
    "id":         "pbc_settings_audit",
    "name":       "settings_audit",
    "type":       "base",
    "system":     false,
    "listRule":   ADMIN,   // somente admin visualiza
    "viewRule":   ADMIN,
    "createRule": AUTH,    // qualquer autenticado pode criar (via service)
    "updateRule": null,    // imutável — ninguém edita registros de auditoria
    "deleteRule": null,    // imutável — ninguém exclui registros de auditoria
    "indexes": [
      "CREATE INDEX `idx_sa_user`   ON `settings_audit` (`user_id`)",
      "CREATE INDEX `idx_sa_origin` ON `settings_audit` (`origin`)"
    ],
    "fields": [
      {
        "id": "text_sa_user_id", "name": "user_id", "type": "text",
        "required": true, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 1, "max": 20, "pattern": ""
      },
      {
        "id": "text_sa_user_name", "name": "user_name", "type": "text",
        "required": false, "presentable": true, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 200, "pattern": ""
      },
      {
        "id": "select_sa_origin", "name": "origin", "type": "select",
        "required": true, "presentable": true, "system": false, "hidden": false,
        "maxSelect": 1,
        "values": ["sistema", "perfil", "usuario", "reset", "importacao"]
      },
      {
        "id": "text_sa_setting_key", "name": "setting_key", "type": "text",
        "required": true, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 1, "max": 200, "pattern": ""
      },
      {
        "id": "text_sa_role_target", "name": "role_target", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 50, "pattern": ""
      },
      {
        "id": "json_sa_valor_anterior", "name": "valor_anterior", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 65536
      },
      {
        "id": "json_sa_valor_novo", "name": "valor_novo", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 65536
      }
    ]
  });
  app.save(col);

  console.log("[063] settings_audit criada — log imutável de alterações de configuração.");

}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("settings_audit")); } catch (e) {
    console.log("[063 rollback] settings_audit:", e.message);
  }
});
