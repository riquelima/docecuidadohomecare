/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-003 — Jornada Comercial Guiada, Bloco 1 (Fundação de dados).
//
// Cria `visitas_tecnicas`: registro da etapa "Visita Técnica" da Jornada
// Comercial Oficial (Lead → Primeiro Contato → Visita Técnica Agendada →
// Visita Técnica Realizada → Avaliação Técnica → ...).
//
// DECISÃO DE ARQUITETURA (diretriz do usuário, 2026-07-11): Visita Técnica
// NÃO é um módulo independente — é uma etapa do processo comercial do Lead.
// Esta collection existe só para persistência estruturada dos dados; toda
// navegação/UI (Bloco 2) parte do Lead, nunca de uma tela "Visitas Técnicas"
// autônoma. `lead_id` é TEXT (não relation), mesma convenção já usada em
// `propostas.lead_id`/`contratos.lead_id`/`leads.responsavel_id` neste
// projeto — ver comentário de arquitetura em `1782500013_036_created_leads.js`.
//
// AUDITORIA / PREPARAÇÃO PARA ISA (diretriz do usuário): todo registro desta
// etapa carrega `workflow_id`, `origem_execucao` (manual|sistema|isa),
// `executado_por` e `executado_em` — não implementa IA agora, só prepara a
// estrutura para que uma automação futura (ISA) possa preencher os mesmos
// campos que um humano preencheria hoje.
migrate((app) => {
  const estudos = app.findCollectionByNameOrId("estudos_comerciais");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "visitas_tecnicas",
    "type": "base",
    "system": false,
    "id": "pbc_visitas_tec",
    "indexes": [
      "CREATE INDEX `idx_vt_lead` ON `visitas_tecnicas` (`lead_id`)",
      "CREATE INDEX `idx_vt_status` ON `visitas_tecnicas` (`status`)",
      "CREATE INDEX `idx_vt_data_agendada` ON `visitas_tecnicas` (`data_agendada`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_vt_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      // ── Vínculo com a Jornada (lead é a âncora; estudo é opcional, criado depois) ──
      { "hidden": false, "id": "text_vt_lead_id", "name": "lead_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "rel_vt_estudo", "name": "estudo_comercial_id", "type": "relation", "required": false, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": estudos.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },

      // ── Agendamento / execução ──
      { "hidden": false, "id": "select_vt_status", "name": "status", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["agendada", "realizada", "cancelada", "remarcada"] },
      { "hidden": false, "id": "date_vt_agendada", "name": "data_agendada", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "text_vt_horario", "name": "horario_agendado", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 10, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_vt_responsavel", "name": "responsavel_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_vt_realizacao", "name": "data_realizacao", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },

      // ── Levantamento em campo ──
      { "hidden": false, "id": "bool_vt_endereco_ok", "name": "endereco_validado", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "text_vt_condicoes", "name": "condicoes_domicilio", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_vt_equipamentos", "name": "equipamentos_necessarios", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_vt_necessidades", "name": "necessidades_assistenciais", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_vt_escala_sugerida", "name": "escala_sugerida", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_vt_riscos", "name": "riscos_identificados", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_vt_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },

      // ── Evidências (estrutura pronta; captura de UI fica para o Bloco 2) ──
      { "hidden": false, "id": "file_vt_fotos", "name": "fotos", "type": "file", "required": false, "presentable": false, "system": false, "maxSelect": 10, "maxSize": 10485760, "mimeTypes": ["image/png", "image/jpeg", "image/webp"], "protected": false, "thumbs": [] },
      { "hidden": false, "id": "file_vt_assinatura", "name": "assinatura", "type": "file", "required": false, "presentable": false, "system": false, "maxSelect": 1, "maxSize": 5242880, "mimeTypes": ["image/png", "image/jpeg"], "protected": false, "thumbs": [] },

      // ── Auditoria / preparação ISA (diretriz do usuário) ──
      { "hidden": false, "id": "text_vt_workflow_id", "name": "workflow_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_vt_origem_exec", "name": "origem_execucao", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["manual", "sistema", "isa"] },
      { "hidden": false, "id": "text_vt_executado_por", "name": "executado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_vt_executado_em", "name": "executado_em", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },

      { "hidden": false, "id": "autodate_vt_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_vt_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("visitas_tecnicas já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_visitas_tec")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
