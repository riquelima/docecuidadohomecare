/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Garante que o usuário admin criado anteriormente tenha role = admin
  try {
    const record = app.findFirstRecordByData("users", "email", "admin@docecuidado.com.br");
    record.set("role", "admin");
    app.save(record);
  } catch (e) {
    // usuário pode não existir ainda - ok
  }
}, (app) => {
  // revert: remove role do admin
  try {
    const record = app.findFirstRecordByData("users", "email", "admin@docecuidado.com.br");
    record.set("role", "");
    app.save(record);
  } catch (e) {}
})
