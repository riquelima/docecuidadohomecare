/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-003 — Jornada Comercial Guiada, Bloco 1 (Fundação de dados).
//
// Diretriz do usuário (2026-07-11), item 5: quando a Proposta for enviada,
// registrar automaticamente data de envio, responsável e canal (estrutura
// preparada para WhatsApp/e-mail); quando for aceita, registrar data,
// forma e responsável pelo aceite — dados de auditoria/indicadores
// comerciais. Esta migration só cria os campos; o preenchimento automático
// nas transições de status é lógica do Bloco 5 (automações), não desta
// migration.
//
// `enviado_por` segue a convenção já usada no projeto (texto/e-mail, não
// relation — ver `leads.responsavel_id`/`estudos_comerciais.criado_por`).
// `aceite_por` é texto livre porque quem aceita pode ser o cliente/família
// (sem conta de usuário no sistema), não necessariamente um operador.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("propostas");

  const camposExistentes = new Set(collection.fields.map(f => f.name));
  const novoCampo = (def) => {
    if (camposExistentes.has(def.name)) {
      console.log(`[093-propostas-envio-aceite] Campo '${def.name}' já existe, ignorando.`);
      return null;
    }
    return def;
  };

  const campos = [
    // ── Envio ──
    novoCampo({
      "id": "select_pr_canal_envio", "name": "canal_envio", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["whatsapp", "email", "telefone", "presencial", "outro"],
    }),
    novoCampo({
      "id": "date_pr_data_envio", "name": "data_envio", "type": "date",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "max": "", "min": "",
    }),
    novoCampo({
      "id": "text_pr_enviado_por", "name": "enviado_por", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    // ── Aceite ──
    novoCampo({
      "id": "date_pr_data_aceite", "name": "data_aceite", "type": "date",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "max": "", "min": "",
    }),
    novoCampo({
      "id": "select_pr_forma_aceite", "name": "forma_aceite", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["whatsapp", "email", "assinatura_digital", "presencial", "telefone", "outro"],
    }),
    novoCampo({
      "id": "text_pr_aceite_por", "name": "aceite_por", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    // ── Auditoria / preparação ISA (diretriz do usuário, item 6) ──
    novoCampo({
      "id": "text_pr_workflow_id", "name": "workflow_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "select_pr_origem_exec", "name": "origem_execucao", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["manual", "sistema", "isa"],
    }),
  ].filter(Boolean);

  campos.forEach(campo => collection.fields.add(new Field(campo)));

  try { app.save(collection); }
  catch (e) { console.error("[093-propostas-envio-aceite] Erro ao salvar schema:", e); throw e; }

  console.log(`[093-propostas-envio-aceite] propostas expandida com ${campos.length} campo(s) de envio/aceite/auditoria.`);
}, (app) => {
  const collection = app.findCollectionByNameOrId("propostas");
  [
    "canal_envio", "data_envio", "enviado_por", "data_aceite", "forma_aceite",
    "aceite_por", "workflow_id", "origem_execucao",
  ].forEach(nome => { try { collection.fields.removeByName(nome); } catch (e) {} });
  app.save(collection);
});
