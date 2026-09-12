/// <reference path="../pb_data/types.d.ts" />
//
// Migration 064 — Foundation: Configuration Engine
//
// Cria a estrutura de dados definitiva do Configuration Engine:
//
//   company_settings   — configurações da empresa (substitui system_settings.company)
//   user_preferences   — preferências por usuário, 1 linha por usuário (substitui users.preferences)
//   feature_flags      — campo JSON adicionado ao profile_preferences
//
// DEPRECIADO: users.preferences (campo json_usr_preferences adicionado na 062)
//   O campo NÃO é removido nesta migration para evitar riscos. Ele simplesmente
//   para de ser lido/escrito pelo código a partir desta versão. Remoção física
//   fica para uma migration de limpeza futura.
//
// Reversível: down() apaga as coleções criadas e remove feature_flags.

migrate((app) => {

  // ──────────────────────────────────────────────────────────────────────────
  // 1. company_settings
  //    Uma única linha representa a empresa operadora do sistema.
  //    Separada de system_settings (chave/valor técnico) para ter schema próprio
  //    e facilitar multiempresa no futuro.
  // ──────────────────────────────────────────────────────────────────────────
  const companyCol = new Collection({
    "id":         "pbc_company_settings",
    "name":       "company_settings",
    "type":       "base",
    "system":     false,
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "createRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "updateRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "deleteRule": null, // imutável — não se deleta a empresa
    "indexes": [],
    "fields": [
      {
        "id": "text_cs_name", "name": "name", "type": "text",
        "required": true, "presentable": true, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 1, "max": 200, "pattern": ""
      },
      {
        "id": "text_cs_logo", "name": "logo", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 500, "pattern": ""
      },
      {
        "id": "text_cs_phone", "name": "phone", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 30, "pattern": ""
      },
      {
        "id": "text_cs_email", "name": "email", "type": "email",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "exceptDomains": null, "onlyDomains": null
      },
      {
        "id": "json_cs_address", "name": "address", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 4096
      },
      {
        "id": "text_cs_schema_version", "name": "schema_version", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 20, "pattern": ""
      }
    ]
  });
  app.save(companyCol);

  // Semente: migra de system_settings.company se existir, senão usa defaults
  let companyName = 'Doce Cuidado Home Care';
  try {
    const sysRec = app.findFirstRecordByFilter('system_settings', 'key = "company"');
    if (sysRec) {
      const val = sysRec.get('value');
      if (val && typeof val === 'object' && val.name) companyName = val.name;
    }
  } catch (e) { /* system_settings.company pode não existir */ }

  const companyRecord = new Record(companyCol);
  companyRecord.set('name',           companyName);
  companyRecord.set('logo',           '');
  companyRecord.set('phone',          '');
  companyRecord.set('email',          '');
  companyRecord.set('address',        null);
  companyRecord.set('schema_version', 'v1');
  app.save(companyRecord);
  console.log('[064] company_settings criada e populada com "' + companyName + '"');


  // ──────────────────────────────────────────────────────────────────────────
  // 2. user_preferences
  //    Uma linha por usuário. Índice UNIQUE em user_id garante integridade.
  //    Substitui users.preferences (json embutido na migration 062 — deprecated).
  // ──────────────────────────────────────────────────────────────────────────
  const upCol = new Collection({
    "id":         "pbc_user_preferences",
    "name":       "user_preferences",
    "type":       "base",
    "system":     false,
    // Cada usuário lê/escreve apenas seus próprios dados
    "listRule":   "@request.auth.id = user_id",
    "viewRule":   "@request.auth.id = user_id",
    "createRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id = user_id",
    "deleteRule": "@request.auth.id = user_id || @request.auth.role = 'admin'",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_up_user_id` ON `user_preferences` (`user_id`)"
    ],
    "fields": [
      {
        "id": "text_up_user_id", "name": "user_id", "type": "text",
        "required": true, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 1, "max": 20, "pattern": ""
      },
      {
        "id": "text_up_version", "name": "version", "type": "number",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "min": 1, "max": null, "noDecimal": true
      },
      {
        "id": "text_up_schema_version", "name": "schema_version", "type": "text",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "autogeneratePattern": "", "min": 0, "max": 20, "pattern": ""
      },
      {
        "id": "json_up_theme", "name": "theme", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 32768
      },
      {
        "id": "json_up_sidebar", "name": "sidebar", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 16384
      },
      {
        "id": "json_up_menu", "name": "menu", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 8192
      },
      {
        "id": "json_up_modules", "name": "modules", "type": "json",
        "required": false, "presentable": false, "system": false, "hidden": false,
        "maxSize": 65536
      }
    ]
  });
  app.save(upCol);
  console.log('[064] user_preferences criada — substitui users.preferences (deprecated)');


  // ──────────────────────────────────────────────────────────────────────────
  // 3. feature_flags em profile_preferences
  //    Estrutura: { moduleKey: boolean }
  //    Fundação apenas — UI administrativa fica para sprint seguinte.
  // ──────────────────────────────────────────────────────────────────────────
  const DEFAULT_FLAGS = {
    admin:       { dashboard: true,  pacientes: true,  profissionais: true,  cuidadoras: true,  escala: true,  pendencias: true,  alertas: true,  financeiro: true,  comercial: true,  assistencial: true,  documentos: true,  configuracoes: true  },
    coordenacao: { dashboard: true,  pacientes: true,  profissionais: true,  cuidadoras: true,  escala: true,  pendencias: true,  alertas: true,  financeiro: true,  comercial: true,  assistencial: true,  documentos: true,  configuracoes: false },
    financeiro:  { dashboard: true,  pacientes: true,  profissionais: false, cuidadoras: false, escala: false, pendencias: false, alertas: false, financeiro: true,  comercial: false, assistencial: false, documentos: true,  configuracoes: false },
    enfermagem:  { dashboard: true,  pacientes: true,  profissionais: false, cuidadoras: false, escala: false, pendencias: false, alertas: false, financeiro: false, comercial: false, assistencial: true,  documentos: false, configuracoes: false },
    comercial:   { dashboard: true,  pacientes: true,  profissionais: false, cuidadoras: false, escala: false, pendencias: false, alertas: false, financeiro: false, comercial: true,  assistencial: false, documentos: false, configuracoes: false },
    rh:          { dashboard: true,  pacientes: true,  profissionais: true,  cuidadoras: true,  escala: false, pendencias: false, alertas: false, financeiro: false, comercial: false, assistencial: false, documentos: true,  configuracoes: false },
    cuidador:    { dashboard: true,  pacientes: false, profissionais: false, cuidadoras: false, escala: false, pendencias: false, alertas: false, financeiro: false, comercial: false, assistencial: false, documentos: false, configuracoes: false },
    visualizacao:{ dashboard: true,  pacientes: true,  profissionais: false, cuidadoras: false, escala: false, pendencias: false, alertas: false, financeiro: false, comercial: true,  assistencial: false, documentos: false, configuracoes: false },
  };

  try {
    const profileCol  = app.findCollectionByNameOrId('profile_preferences');
    const profileRecs = app.findAllRecords('profile_preferences');
    for (const rec of profileRecs) {
      const role  = rec.get('role');
      const flags = DEFAULT_FLAGS[role] || DEFAULT_FLAGS['visualizacao'];
      rec.set('feature_flags', flags);
      app.save(rec);
    }
    console.log('[064] feature_flags populado em ' + profileRecs.length + ' perfis');
  } catch (e) {
    console.warn('[064] feature_flags: não foi possível atualizar profile_preferences:', e.message);
  }

  // Nota: o campo feature_flags precisa existir na coleção profile_preferences.
  // Adicionando via modificação da coleção:
  try {
    const ppCol = app.findCollectionByNameOrId('profile_preferences');
    ppCol.fields.add(new Field({
      "id": "json_pp_feature_flags", "name": "feature_flags", "type": "json",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSize": 8192
    }));
    app.save(ppCol);
    console.log('[064] feature_flags field adicionado ao profile_preferences');

    // Re-seed agora que o campo existe
    const profileRecs2 = app.findAllRecords('profile_preferences');
    for (const rec of profileRecs2) {
      const role  = rec.get('role');
      const flags = DEFAULT_FLAGS[role] || DEFAULT_FLAGS['visualizacao'];
      rec.set('feature_flags', flags);
      app.save(rec);
    }
  } catch (e) {
    console.warn('[064] Não foi possível adicionar feature_flags ao profile_preferences:', e.message);
  }

  console.log('[064] Foundation Configuration Engine — migration completa.');

}, (app) => {
  // ── Rollback ──
  try { app.delete(app.findCollectionByNameOrId('company_settings'));  } catch (e) { console.log('[064 rollback] company_settings:', e.message); }
  try { app.delete(app.findCollectionByNameOrId('user_preferences'));  } catch (e) { console.log('[064 rollback] user_preferences:', e.message); }

  // Remove feature_flags de profile_preferences
  try {
    const ppCol = app.findCollectionByNameOrId('profile_preferences');
    const f     = ppCol.fields.getById('json_pp_feature_flags');
    if (f) { ppCol.fields.remove(f); app.save(ppCol); }
  } catch (e) { console.log('[064 rollback] feature_flags removal:', e.message); }
});
