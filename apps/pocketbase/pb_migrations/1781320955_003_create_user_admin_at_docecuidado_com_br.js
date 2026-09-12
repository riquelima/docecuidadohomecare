/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("users");
  const record = new Record(collection);
  record.set("email", "admin@docecuidado.com.br");
  // S-001-ROTATION-001 (09/08/2026): esta migration hardcodava uma senha
  // literal, que se tornou a credencial comprometida rastreada como S-001 —
  // e por rodar em todo bootstrap "do zero" (novo ambiente, CI, disaster
  // recovery), continuaria recriando esse mesmo valor conhecido para sempre,
  // mesmo depois de qualquer rotação manual na instância já existente.
  // Corrigido para seguir o mesmo padrão já usado em
  // 1764579159_create_superuser.js: lê PB_APP_ADMIN_PASSWORD do ambiente
  // (nunca versionado); se ausente, gera uma senha aleatória forte via
  // $security.randomString — nunca um valor fixo, nunca logado.
  const senhaAdmin = $os.getenv("PB_APP_ADMIN_PASSWORD") || $security.randomString(32);
  record.setPassword(senhaAdmin);
  record.set("name", "Admin");
  try {
    return app.save(record);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    const record = app.findFirstRecordByData("users", "email", "admin@docecuidado.com.br");
    app.delete(record);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Auth record not found, skipping rollback");
      return;
    }
    throw e;
  }
})
