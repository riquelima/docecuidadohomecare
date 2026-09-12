/// <reference path="../pb_data/types.d.ts" />
//
// Migration 150 — Smart Header Center: Persistência (Fase 2)
//
// Decisão Arquitetural "Congelamento antes da Fase 2" (usuário, 2026-07-19):
//   "Antes de criar migration, verificar se user_preferences já suporta JSON
//   de preferências. Se suportar, apenas adicionar o namespace: smartHeader
//   [...] Evitar proliferar collections."
//
// user_preferences (migrations 064/065) já usa exatamente esse padrão —
// um campo JSON por namespace (theme, sidebar, menu, modules, dashboard,
// notifications). Esta migration soma UM novo campo JSON ao padrão já
// existente — nenhuma collection nova.
//
//   user_preferences.smart_header          — preferências do usuário
//                                             (widgets habilitados, mode, speed)
//   organization_settings.smart_header_defaults
//                                             — "Company Settings" (item 3 da
//                                             Fase 2): default da empresa,
//                                             mesmo princípio ("não criar
//                                             tabela exclusiva").
//
// Reversível: down() remove apenas os dois campos adicionados aqui.

migrate((app) => {

  // ──────────────────────────────────────────────────────────────────────────
  // 1. user_preferences.smart_header
  // ──────────────────────────────────────────────────────────────────────────
  try {
    const upCol = app.findCollectionByNameOrId('user_preferences');
    upCol.fields.add(new Field({
      "id": "json_up_smart_header", "name": "smart_header", "type": "json",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSize": 16384
    }));
    app.save(upCol);
    console.log('[150] user_preferences: campo smart_header adicionado');
  } catch (e) {
    console.warn('[150] user_preferences update:', e.message);
  }

  // ──────────────────────────────────────────────────────────────────────────
  // 2. organization_settings.smart_header_defaults
  // ──────────────────────────────────────────────────────────────────────────
  try {
    const orgCol = app.findCollectionByNameOrId('organization_settings');
    orgCol.fields.add(new Field({
      "id": "json_org_smart_header_defaults", "name": "smart_header_defaults", "type": "json",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSize": 16384
    }));
    app.save(orgCol);
    console.log('[150] organization_settings: campo smart_header_defaults adicionado');
  } catch (e) {
    console.warn('[150] organization_settings update:', e.message);
  }

  console.log('[150] Smart Header Center — persistência (Fase 2) — migration completa.');

}, (app) => {
  // ── Rollback ──
  try {
    const upCol = app.findCollectionByNameOrId('user_preferences');
    const f = upCol.fields.getById('json_up_smart_header');
    if (f) { upCol.fields.remove(f); app.save(upCol); }
  } catch (e) { console.log('[150 rollback] user_preferences:', e.message); }

  try {
    const orgCol = app.findCollectionByNameOrId('organization_settings');
    const f = orgCol.fields.getById('json_org_smart_header_defaults');
    if (f) { orgCol.fields.remove(f); app.save(orgCol); }
  } catch (e) { console.log('[150 rollback] organization_settings:', e.message); }
});
