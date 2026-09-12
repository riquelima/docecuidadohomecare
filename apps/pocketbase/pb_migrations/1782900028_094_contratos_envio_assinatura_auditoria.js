/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-003 — Jornada Comercial Guiada, Bloco 1 (Fundação de dados).
//
// Espelha em `contratos` a mesma auditoria de envio/assinatura criada em
// `propostas` (migration 093) — diretriz do usuário item 6: "todas as
// etapas devem possuir identificador do workflow, data/hora, usuário
// responsável, origem da ação (manual, sistema ou ISA)". Contrato Enviado
// e Contrato Assinado são 2 das 16 etapas da Jornada Oficial e hoje só
// existiam como `status` (migration 056), sem nenhum dado de quem/quando/
// como. `assinado_por` é texto livre (cliente/família, sem conta no
// sistema), mesma lógica de `propostas.aceite_por`.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_contratos");

  const camposExistentes = new Set(collection.fields.map(f => f.name));
  const novoCampo = (def) => {
    if (camposExistentes.has(def.name)) {
      console.log(`[094-contratos-envio-assinatura] Campo '${def.name}' já existe, ignorando.`);
      return null;
    }
    return def;
  };

  const campos = [
    // ── Envio ──
    novoCampo({
      "id": "select_ct_canal_envio", "name": "canal_envio", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["whatsapp", "email", "telefone", "presencial", "outro"],
    }),
    novoCampo({
      "id": "date_ct_data_envio", "name": "data_envio", "type": "date",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "max": "", "min": "",
    }),
    novoCampo({
      "id": "text_ct_enviado_por", "name": "enviado_por", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    // ── Assinatura ──
    novoCampo({
      "id": "date_ct_data_assinatura", "name": "data_assinatura", "type": "date",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "max": "", "min": "",
    }),
    novoCampo({
      "id": "select_ct_forma_assinatura", "name": "forma_assinatura", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["assinatura_digital", "presencial", "whatsapp", "email", "outro"],
    }),
    novoCampo({
      "id": "text_ct_assinado_por", "name": "assinado_por", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    // ── Auditoria / preparação ISA ──
    novoCampo({
      "id": "text_ct_workflow_id", "name": "workflow_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "select_ct_origem_exec", "name": "origem_execucao", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["manual", "sistema", "isa"],
    }),
  ].filter(Boolean);

  campos.forEach(campo => collection.fields.add(new Field(campo)));

  try { app.save(collection); }
  catch (e) { console.error("[094-contratos-envio-assinatura] Erro ao salvar schema:", e); throw e; }

  console.log(`[094-contratos-envio-assinatura] contratos expandida com ${campos.length} campo(s) de envio/assinatura/auditoria.`);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_contratos");
  [
    "canal_envio", "data_envio", "enviado_por", "data_assinatura", "forma_assinatura",
    "assinado_por", "workflow_id", "origem_execucao",
  ].forEach(nome => { try { collection.fields.removeByName(nome); } catch (e) {} });
  app.save(collection);
});
