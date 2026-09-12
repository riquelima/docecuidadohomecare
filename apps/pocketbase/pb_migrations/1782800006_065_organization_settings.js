/// <reference path="../pb_data/types.d.ts" />
//
// Migration 065 — Fundação Definitiva: Organization Settings
//
// Esta migration consolida a arquitetura do Configuration Engine:
//
//   1. organization_settings   — substitui company_settings (naming mais preciso,
//                                 preparado para multiempresa/franquias/clínicas)
//
//   2. user_preferences        — adiciona campos: migrated_from, dashboard,
//                                 notifications (enriquece o schema v1)
//
//   3. settings_audit          — adiciona: device, browser, app_version,
//                                 session_id (rastreabilidade completa)
//
//   4. profile_preferences     — atualiza feature_flags para formato rico:
//                                 { enabled, beta, readonly, experimental }
//
// DEPRECIAÇÃO: company_settings (migration 064) — NÃO é removida nesta migration.
//   A coleção permanece no banco para segurança de rollback. Os services passam
//   a ler/escrever exclusivamente em organization_settings.
//   Remoção física fica para uma migration de limpeza pós-estabilização.
//
// Reversível: down() apaga somente os campos/coleções adicionados aqui.

migrate((app) => {

  // ──────────────────────────────────────────────────────────────────────────
  // 1. organization_settings
  //    Representa a organização operadora. Preparada para multiempresa:
  //    cada registro será uma unidade/filial/franquia no futuro.
  //    Hoje: uma única linha (slug = "main").
  // ──────────────────────────────────────────────────────────────────────────
  const orgCol = new Collection({
    "id":         "pbc_org_settings",
    "name":       "organization_settings",
    "type":       "base",
    "system":     false,
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "createRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "updateRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "deleteRule": null,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_org_slug` ON `organization_settings` (`slug`)"
    ],
    "fields": [
      {
        "id": "text_org_slug", "name": "slug", "type": "text",
        "required": true, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 1, "max": 50, "pattern": "^[a-z0-9_-]+$"
      },
      {
        "id": "text_org_name", "name": "name", "type": "text",
        "required": true, "presentable": true, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 1, "max": 200, "pattern": ""
      },
      {
        "id": "text_org_trade_name", "name": "trade_name", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 200, "pattern": ""
      },
      {
        "id": "text_org_logo", "name": "logo", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 500, "pattern": ""
      },
      {
        "id": "text_org_phone", "name": "phone", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 30, "pattern": ""
      },
      {
        "id": "email_org_email", "name": "email", "type": "email",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "exceptDomains": null, "onlyDomains": null
      },
      {
        "id": "json_org_address", "name": "address", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 4096
      },
      {
        "id": "text_org_document", "name": "document", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 30, "pattern": ""
      },
      {
        "id": "text_org_type", "name": "org_type", "type": "select",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSelect": 1,
        "values": ["empresa", "clinica", "franquia", "filial", "unidade"]
      },
      {
        "id": "bool_org_active", "name": "active", "type": "bool",
        "required": false, "presentable": false, "system": false, "hidden": false
      },
      {
        "id": "text_org_schema_version", "name": "schema_version", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 20, "pattern": ""
      }
    ]
  });
  app.save(orgCol);

  // Semente: migra de company_settings (064) → organization_settings
  let orgName = 'Doce Cuidado Home Care';
  try {
    const companyRecs = app.findAllRecords('company_settings');
    if (companyRecs.length > 0) {
      const c = companyRecs[0];
      if (c.get('name')) orgName = c.get('name');
    }
  } catch (_) { /* company_settings pode não existir */ }

  // Tenta ler de system_settings.company como fallback
  try {
    const sysRec = app.findFirstRecordByFilter('system_settings', 'key = "company"');
    if (sysRec) {
      const val = sysRec.get('value');
      if (val && typeof val === 'object' && val.name) orgName = val.name;
    }
  } catch (_) { /* ignorar */ }

  const orgRecord = new Record(orgCol);
  orgRecord.set('slug',           'main');
  orgRecord.set('name',           orgName);
  orgRecord.set('trade_name',     '');
  orgRecord.set('logo',           '');
  orgRecord.set('phone',          '');
  orgRecord.set('email',          '');
  orgRecord.set('address',        null);
  orgRecord.set('document',       '');
  orgRecord.set('org_type',       'empresa');
  orgRecord.set('active',         true);
  orgRecord.set('schema_version', 'v1');
  app.save(orgRecord);
  console.log('[065] organization_settings criada — "' + orgName + '" (slug: main)');


  // ──────────────────────────────────────────────────────────────────────────
  // 2. user_preferences — adiciona campos novos (não existentes ainda)
  // ──────────────────────────────────────────────────────────────────────────
  try {
    const upCol = app.findCollectionByNameOrId('user_preferences');

    upCol.fields.add(new Field({
      "id": "text_up_migrated_from", "name": "migrated_from", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "min": 0, "max": 50, "pattern": ""
    }));
    upCol.fields.add(new Field({
      "id": "json_up_dashboard", "name": "dashboard", "type": "json",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSize": 32768
    }));
    upCol.fields.add(new Field({
      "id": "json_up_notifications", "name": "notifications", "type": "json",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSize": 8192
    }));

    app.save(upCol);
    console.log('[065] user_preferences: campos migrated_from + dashboard + notifications adicionados');
  } catch (e) {
    console.warn('[065] user_preferences update:', e.message);
  }


  // ──────────────────────────────────────────────────────────────────────────
  // 3. settings_audit — adiciona campos de rastreabilidade
  // ──────────────────────────────────────────────────────────────────────────
  try {
    const auditCol = app.findCollectionByNameOrId('settings_audit');

    auditCol.fields.add(new Field({
      "id": "text_sa_device", "name": "device", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "min": 0, "max": 100, "pattern": ""
    }));
    auditCol.fields.add(new Field({
      "id": "text_sa_browser", "name": "browser", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "min": 0, "max": 300, "pattern": ""
    }));
    auditCol.fields.add(new Field({
      "id": "text_sa_app_version", "name": "app_version", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "min": 0, "max": 30, "pattern": ""
    }));
    auditCol.fields.add(new Field({
      "id": "text_sa_session_id", "name": "session_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "min": 0, "max": 40, "pattern": ""
    }));
    // Reservado para captura futura de IP (LGPD: não capturado automaticamente)
    auditCol.fields.add(new Field({
      "id": "text_sa_ip_hash", "name": "ip_hash", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "min": 0, "max": 64, "pattern": ""
    }));

    app.save(auditCol);
    console.log('[065] settings_audit: device + browser + app_version + session_id + ip_hash adicionados');
  } catch (e) {
    console.warn('[065] settings_audit update:', e.message);
  }


  // ──────────────────────────────────────────────────────────────────────────
  // 4. profile_preferences — atualiza feature_flags para formato rico
  //    { enabled, beta, readonly, experimental } em vez de boolean simples
  // ──────────────────────────────────────────────────────────────────────────

  // Converte boolean → objeto rico
  const toRich = (val, defaults = {}) => {
    if (val && typeof val === 'object') {
      // já está no formato rico
      return { enabled: true, beta: false, readonly: false, experimental: false, ...val };
    }
    return {
      enabled:      val === true || val === undefined ? true : false,
      beta:         defaults.beta         ?? false,
      readonly:     defaults.readonly     ?? false,
      experimental: defaults.experimental ?? false,
    };
  };

  const RICH_FLAGS_DEFAULTS = {
    admin: {
      dashboard:    { enabled: true,  beta: false, readonly: false, experimental: false },
      pacientes:    { enabled: true,  beta: false, readonly: false, experimental: false },
      profissionais:{ enabled: true,  beta: false, readonly: false, experimental: false },
      cuidadoras:   { enabled: true,  beta: false, readonly: false, experimental: false },
      escala:       { enabled: true,  beta: false, readonly: false, experimental: false },
      pendencias:   { enabled: true,  beta: false, readonly: false, experimental: false },
      alertas:      { enabled: true,  beta: false, readonly: false, experimental: false },
      financeiro:   { enabled: true,  beta: false, readonly: false, experimental: false },
      comercial:    { enabled: true,  beta: false, readonly: false, experimental: false },
      assistencial: { enabled: true,  beta: false, readonly: false, experimental: false },
      documentos:   { enabled: true,  beta: false, readonly: false, experimental: false },
      configuracoes:{ enabled: true,  beta: false, readonly: false, experimental: false },
    },
    coordenacao: {
      dashboard:    { enabled: true,  beta: false, readonly: false, experimental: false },
      pacientes:    { enabled: true,  beta: false, readonly: false, experimental: false },
      profissionais:{ enabled: true,  beta: false, readonly: false, experimental: false },
      cuidadoras:   { enabled: true,  beta: false, readonly: false, experimental: false },
      escala:       { enabled: true,  beta: false, readonly: false, experimental: false },
      pendencias:   { enabled: true,  beta: false, readonly: false, experimental: false },
      alertas:      { enabled: true,  beta: false, readonly: false, experimental: false },
      financeiro:   { enabled: true,  beta: false, readonly: true,  experimental: false },
      comercial:    { enabled: true,  beta: false, readonly: false, experimental: false },
      assistencial: { enabled: true,  beta: false, readonly: false, experimental: false },
      documentos:   { enabled: true,  beta: false, readonly: false, experimental: false },
      configuracoes:{ enabled: false, beta: false, readonly: false, experimental: false },
    },
    financeiro: {
      dashboard:    { enabled: true,  beta: false, readonly: false, experimental: false },
      pacientes:    { enabled: true,  beta: false, readonly: true,  experimental: false },
      profissionais:{ enabled: false, beta: false, readonly: false, experimental: false },
      cuidadoras:   { enabled: false, beta: false, readonly: false, experimental: false },
      escala:       { enabled: false, beta: false, readonly: false, experimental: false },
      pendencias:   { enabled: false, beta: false, readonly: false, experimental: false },
      alertas:      { enabled: false, beta: false, readonly: false, experimental: false },
      financeiro:   { enabled: true,  beta: false, readonly: false, experimental: false },
      comercial:    { enabled: false, beta: false, readonly: false, experimental: false },
      assistencial: { enabled: false, beta: false, readonly: false, experimental: false },
      documentos:   { enabled: true,  beta: false, readonly: false, experimental: false },
      configuracoes:{ enabled: false, beta: false, readonly: false, experimental: false },
    },
    enfermagem: {
      dashboard:    { enabled: true,  beta: false, readonly: false, experimental: false },
      pacientes:    { enabled: true,  beta: false, readonly: false, experimental: false },
      profissionais:{ enabled: false, beta: false, readonly: false, experimental: false },
      cuidadoras:   { enabled: false, beta: false, readonly: false, experimental: false },
      escala:       { enabled: false, beta: false, readonly: false, experimental: false },
      pendencias:   { enabled: false, beta: false, readonly: false, experimental: false },
      alertas:      { enabled: false, beta: false, readonly: false, experimental: false },
      financeiro:   { enabled: false, beta: false, readonly: false, experimental: false },
      comercial:    { enabled: false, beta: false, readonly: false, experimental: false },
      assistencial: { enabled: true,  beta: false, readonly: false, experimental: false },
      documentos:   { enabled: false, beta: false, readonly: false, experimental: false },
      configuracoes:{ enabled: false, beta: false, readonly: false, experimental: false },
    },
    comercial: {
      dashboard:    { enabled: true,  beta: false, readonly: false, experimental: false },
      pacientes:    { enabled: true,  beta: false, readonly: true,  experimental: false },
      profissionais:{ enabled: false, beta: false, readonly: false, experimental: false },
      cuidadoras:   { enabled: false, beta: false, readonly: false, experimental: false },
      escala:       { enabled: false, beta: false, readonly: false, experimental: false },
      pendencias:   { enabled: false, beta: false, readonly: false, experimental: false },
      alertas:      { enabled: false, beta: false, readonly: false, experimental: false },
      financeiro:   { enabled: false, beta: false, readonly: false, experimental: false },
      comercial:    { enabled: true,  beta: false, readonly: false, experimental: false },
      assistencial: { enabled: false, beta: false, readonly: false, experimental: false },
      documentos:   { enabled: false, beta: false, readonly: false, experimental: false },
      configuracoes:{ enabled: false, beta: false, readonly: false, experimental: false },
    },
    rh: {
      dashboard:    { enabled: true,  beta: false, readonly: false, experimental: false },
      pacientes:    { enabled: true,  beta: false, readonly: true,  experimental: false },
      profissionais:{ enabled: true,  beta: false, readonly: false, experimental: false },
      cuidadoras:   { enabled: true,  beta: false, readonly: false, experimental: false },
      escala:       { enabled: false, beta: false, readonly: false, experimental: false },
      pendencias:   { enabled: false, beta: false, readonly: false, experimental: false },
      alertas:      { enabled: false, beta: false, readonly: false, experimental: false },
      financeiro:   { enabled: false, beta: false, readonly: false, experimental: false },
      comercial:    { enabled: false, beta: false, readonly: false, experimental: false },
      assistencial: { enabled: false, beta: false, readonly: false, experimental: false },
      documentos:   { enabled: true,  beta: false, readonly: false, experimental: false },
      configuracoes:{ enabled: false, beta: false, readonly: false, experimental: false },
    },
    cuidador: {
      dashboard:    { enabled: true,  beta: false, readonly: true,  experimental: false },
      pacientes:    { enabled: false, beta: false, readonly: false, experimental: false },
      profissionais:{ enabled: false, beta: false, readonly: false, experimental: false },
      cuidadoras:   { enabled: false, beta: false, readonly: false, experimental: false },
      escala:       { enabled: false, beta: false, readonly: false, experimental: false },
      pendencias:   { enabled: false, beta: false, readonly: false, experimental: false },
      alertas:      { enabled: false, beta: false, readonly: false, experimental: false },
      financeiro:   { enabled: false, beta: false, readonly: false, experimental: false },
      comercial:    { enabled: false, beta: false, readonly: false, experimental: false },
      assistencial: { enabled: false, beta: false, readonly: false, experimental: false },
      documentos:   { enabled: false, beta: false, readonly: false, experimental: false },
      configuracoes:{ enabled: false, beta: false, readonly: false, experimental: false },
    },
    visualizacao: {
      dashboard:    { enabled: true,  beta: false, readonly: true,  experimental: false },
      pacientes:    { enabled: true,  beta: false, readonly: true,  experimental: false },
      profissionais:{ enabled: false, beta: false, readonly: false, experimental: false },
      cuidadoras:   { enabled: false, beta: false, readonly: false, experimental: false },
      escala:       { enabled: false, beta: false, readonly: false, experimental: false },
      pendencias:   { enabled: false, beta: false, readonly: false, experimental: false },
      alertas:      { enabled: false, beta: false, readonly: false, experimental: false },
      financeiro:   { enabled: false, beta: false, readonly: false, experimental: false },
      comercial:    { enabled: true,  beta: false, readonly: true,  experimental: false },
      assistencial: { enabled: false, beta: false, readonly: false, experimental: false },
      documentos:   { enabled: false, beta: false, readonly: false, experimental: false },
      configuracoes:{ enabled: false, beta: false, readonly: false, experimental: false },
    },
  };

  try {
    const profileRecs = app.findAllRecords('profile_preferences');
    let updated = 0;
    for (const rec of profileRecs) {
      const role     = rec.get('role');
      const richFlags = RICH_FLAGS_DEFAULTS[role];
      if (richFlags) {
        rec.set('feature_flags', richFlags);
        app.save(rec);
        updated++;
      }
    }
    console.log('[065] feature_flags (formato rico) atualizados em ' + updated + ' perfis');
  } catch (e) {
    console.warn('[065] feature_flags rich update:', e.message);
  }

  console.log('[065] Migration completa — fundação definitiva do Configuration Engine.');

}, (app) => {
  // ── Rollback ──
  try { app.delete(app.findCollectionByNameOrId('organization_settings')); }
  catch (e) { console.log('[065 rollback] organization_settings:', e.message); }

  // Remove campos adicionados a user_preferences
  try {
    const upCol = app.findCollectionByNameOrId('user_preferences');
    ['text_up_migrated_from', 'json_up_dashboard', 'json_up_notifications'].forEach(id => {
      try { const f = upCol.fields.getById(id); if (f) { upCol.fields.remove(f); } } catch (_) {}
    });
    app.save(upCol);
  } catch (e) { console.log('[065 rollback] user_preferences:', e.message); }

  // Remove campos adicionados a settings_audit
  try {
    const auditCol = app.findCollectionByNameOrId('settings_audit');
    ['text_sa_device','text_sa_browser','text_sa_app_version','text_sa_session_id','text_sa_ip_hash'].forEach(id => {
      try { const f = auditCol.fields.getById(id); if (f) { auditCol.fields.remove(f); } } catch (_) {}
    });
    app.save(auditCol);
  } catch (e) { console.log('[065 rollback] settings_audit:', e.message); }
});
