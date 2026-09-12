/// <reference path="../pb_data/types.d.ts" />
/**
 * PA-3.2 — Agenda de Eventos Assistenciais
 *
 * Cria a coleção `agenda_eventos_assistenciais` — instâncias concretas
 * (sessões agendadas) de um Evento Assistencial.
 *
 * Cadeia: Plano Assistencial → Evento Assistencial → Agenda → Financeiro
 *
 * Status de sessão:
 *   agendado | realizado | cancelado | falta_profissional | falta_paciente
 *
 * CAMPOS:
 *   evento_id         — Relação com eventos_assistenciais
 *   paciente_id       — Relação direta com pacientes (expand para exibição)
 *   data_hora         — Data e hora da sessão
 *   duracao_minutos   — Duração prevista em minutos
 *   profissional_nome — Profissional confirmado para esta sessão
 *   status            — Status da sessão
 *   observacoes       — Evolução clínica / intercorrências
 *   valor_cobrado     — Valor desta sessão (puxado do evento)
 *   data_realizacao   — Preenchido ao marcar como realizado
 */
migrate((app) => {

  const pacientes = app.findCollectionByNameOrId("pacientes");
  const eventos   = app.findCollectionByNameOrId("eventos_assistenciais");

  const fields = [

    // ─── ID primário ──────────────────────────────────────────────────────
    {
      "autogeneratePattern": "[a-z0-9]{15}",
      "hidden": false,
      "id": "text_aga_id",
      "max": 15, "min": 15,
      "name": "id",
      "pattern": "^[a-z0-9]+$",
      "presentable": false,
      "primaryKey": true,
      "required": true,
      "system": true,
      "type": "text"
    },

    // ─── Relação: evento assistencial ─────────────────────────────────────
    {
      "hidden": false,
      "id": "relation_aga_evento",
      "name": "evento_id",
      "type": "relation",
      "required": true,
      "presentable": false,
      "system": false,
      "cascadeDelete": true,
      "collectionId": eventos.id,
      "displayFields": [],
      "maxSelect": 1,
      "minSelect": 0
    },

    // ─── Relação: paciente (expand para exibição) ─────────────────────────
    {
      "hidden": false,
      "id": "relation_aga_paciente",
      "name": "paciente_id",
      "type": "relation",
      "required": false,
      "presentable": true,
      "system": false,
      "cascadeDelete": false,
      "collectionId": pacientes.id,
      "displayFields": ["nome"],
      "maxSelect": 1,
      "minSelect": 0
    },

    // ─── Data e hora da sessão ────────────────────────────────────────────
    {
      "hidden": false,
      "id": "date_aga_datahora",
      "name": "data_hora",
      "type": "date",
      "required": true,
      "presentable": false,
      "system": false,
      "max": "",
      "min": ""
    },

    // ─── Duração em minutos ───────────────────────────────────────────────
    {
      "hidden": false,
      "id": "number_aga_duracao",
      "name": "duracao_minutos",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "min": null,
      "max": null,
      "onlyInt": true
    },

    // ─── Profissional confirmado ──────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_aga_profissional",
      "name": "profissional_nome",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Status da sessão ─────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "select_aga_status",
      "name": "status",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "maxSelect": 1,
      "values": ["agendado", "realizado", "cancelado", "falta_profissional", "falta_paciente"]
    },

    // ─── Observações / evolução ───────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_aga_obs",
      "name": "observacoes",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Valor cobrado ────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "number_aga_valor",
      "name": "valor_cobrado",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "min": null,
      "max": null,
      "onlyInt": false
    },

    // ─── Data de realização ───────────────────────────────────────────────
    {
      "hidden": false,
      "id": "date_aga_realizacao",
      "name": "data_realizacao",
      "type": "date",
      "required": false,
      "presentable": false,
      "system": false,
      "max": "",
      "min": ""
    },

    // ─── Timestamps ───────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "autodate_aga_c",
      "name": "created",
      "type": "autodate",
      "onCreate": true,
      "onUpdate": false,
      "presentable": false,
      "system": false
    },
    {
      "hidden": false,
      "id": "autodate_aga_u",
      "name": "updated",
      "type": "autodate",
      "onCreate": true,
      "onUpdate": true,
      "presentable": false,
      "system": false
    }
  ];

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "agenda_eventos_assistenciais",
    "type": "base",
    "system": false,
    "id": "pbc_agenda_eventos",
    "indexes": [
      "CREATE INDEX `idx_aga_evento`   ON `agenda_eventos_assistenciais` (`evento_id`)",
      "CREATE INDEX `idx_aga_paciente` ON `agenda_eventos_assistenciais` (`paciente_id`)",
      "CREATE INDEX `idx_aga_status`   ON `agenda_eventos_assistenciais` (`status`)",
      "CREATE INDEX `idx_aga_datahora` ON `agenda_eventos_assistenciais` (`data_hora`)"
    ],
    "fields": fields
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("must be unique") || e.message.includes("already exists")) {
      console.log("agenda_eventos_assistenciais já existe — migration ignorada.");
      return;
    }
    throw e;
  }

}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_agenda_eventos"));
  } catch (e) {
    if (e.message.includes("no rows")) return;
    throw e;
  }
});
