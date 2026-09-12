/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-001 — Gestão de Leads e Pipeline Comercial (Primeira Etapa da
// Jornada Oficial). Cria a collection `leads` — porta de entrada oficial da
// Jornada Comercial. Ver docs/crm/anexos/LEADS_ARCHITECTURE.md.
//
// Decisões de schema (ver Fase 0 desta EPIC):
// - `origem`/`status`/`temperatura` são TEXT (não `select` com valores fixos
//   no schema) porque a EPIC exige "catálogos configuráveis, não podem
//   ficar hardcoded" — os valores válidos vivem em `leads_catalogos`
//   (migration 038), validados em `leadEngine`, nunca travados no schema do
//   PocketBase (mesmo princípio do catálogo de `tipos_atendimento` do Motor
//   de Escalas).
// - `responsavel_id` é TEXT (não relation) — mesma convenção já usada em
//   `estudos_comerciais.responsavel_atual`/`criado_por` e em
//   `pacientes`/`propostas` (`criado_por`) neste projeto: identificação do
//   usuário por e-mail, não relation rígida a uma collection de auth.
// - `estudo_comercial_id` é relation OPCIONAL — só é preenchido quando o
//   Lead é qualificado e converte em Estudo Comercial (nunca o inverso).
// - Lead NUNCA armazena dados que pertencem ao Estudo Comercial (avaliação,
//   plano, simulações, pricing, memória de cálculo) — ver
//   ESTUDO_COMERCIAL.md e LEADS_ARCHITECTURE.md §"Fronteira Lead × Estudo".
migrate((app) => {
  const estudos = app.findCollectionByNameOrId("estudos_comerciais");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "leads",
    "type": "base",
    "system": false,
    "id": "pbc_leads",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_lead_codigo` ON `leads` (`codigo`)",
      "CREATE INDEX `idx_lead_status` ON `leads` (`status`)",
      "CREATE INDEX `idx_lead_origem` ON `leads` (`origem`)",
      "CREATE INDEX `idx_lead_responsavel` ON `leads` (`responsavel_id`)",
      "CREATE INDEX `idx_lead_temperatura` ON `leads` (`temperatura`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_ld_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "text_ld_codigo", "name": "codigo", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_nome", "name": "nome", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_telefone", "name": "telefone", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_whatsapp", "name": "whatsapp", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_email", "name": "email", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_cidade", "name": "cidade", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_estado", "name": "estado", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 2, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_origem", "name": "origem", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_responsavel", "name": "responsavel_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_status", "name": "status", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_temperatura", "name": "temperatura", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ld_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_ld_tags", "name": "tags", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "date_ld_primeiro", "name": "data_primeiro_contato", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_ld_ultimo", "name": "data_ultimo_contato", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_ld_proximo_fu", "name": "proximo_followup", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "rel_ld_estudo_com", "name": "estudo_comercial_id", "type": "relation", "required": false, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": estudos.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "json_ld_timeline", "name": "timeline", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "autodate_ld_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_ld_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("leads já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_leads")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
