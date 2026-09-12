/// <reference path="../pb_data/types.d.ts" />
/**
 * PA-3.2 — Eventos Assistenciais
 *
 * Cria a coleção `eventos_assistenciais` — prescrição de atendimento
 * especializado vinculada ao Plano Assistencial.
 *
 * Cadeia: Plano Assistencial → Evento Assistencial → Agenda → Financeiro
 *
 * Tipos suportados:
 *   supervisao_enfermagem | fisioterapia | nutricao
 *   fonoaudiologia | psicologia | terapia_ocupacional
 *
 * CAMPOS:
 *   paciente_id       — Relação com pacientes
 *   contrato_id       — Relação com contratos
 *   plano_id          — Relação com planos_assistenciais
 *   tipo              — Tipo do evento (enum)
 *   titulo            — Título descritivo
 *   descricao         — Detalhamento clínico
 *   frequencia_qtd    — Quantidade por período (ex: 2)
 *   frequencia_periodo — semana | quinzena | mes
 *   profissional_nome — Nome livre do profissional
 *   valor_sessao      — Valor por sessão
 *   data_inicio       — Início da prescrição
 *   data_fim          — Fim previsto (opcional)
 *   status            — ativo | suspenso | concluido | cancelado
 *   observacoes       — Notas clínicas
 */
migrate((app) => {

  // Buscar coleções referenciadas para relations
  const pacientes = app.findCollectionByNameOrId("pacientes");
  const contratos = app.findCollectionByNameOrId("contratos");
  const planos    = app.findCollectionByNameOrId("planos_assistenciais");

  const fields = [

    // ─── ID primário ──────────────────────────────────────────────────────
    {
      "autogeneratePattern": "[a-z0-9]{15}",
      "hidden": false,
      "id": "text_ea_id",
      "max": 15, "min": 15,
      "name": "id",
      "pattern": "^[a-z0-9]+$",
      "presentable": false,
      "primaryKey": true,
      "required": true,
      "system": true,
      "type": "text"
    },

    // ─── Relação: paciente ────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "relation_ea_paciente",
      "name": "paciente_id",
      "type": "relation",
      "required": true,
      "presentable": true,
      "system": false,
      "cascadeDelete": false,
      "collectionId": pacientes.id,
      "displayFields": ["nome"],
      "maxSelect": 1,
      "minSelect": 0
    },

    // ─── Relação: contrato ────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "relation_ea_contrato",
      "name": "contrato_id",
      "type": "relation",
      "required": false,
      "presentable": false,
      "system": false,
      "cascadeDelete": false,
      "collectionId": contratos.id,
      "displayFields": [],
      "maxSelect": 1,
      "minSelect": 0
    },

    // ─── Relação: plano assistencial ──────────────────────────────────────
    {
      "hidden": false,
      "id": "relation_ea_plano",
      "name": "plano_id",
      "type": "relation",
      "required": false,
      "presentable": false,
      "system": false,
      "cascadeDelete": false,
      "collectionId": planos.id,
      "displayFields": [],
      "maxSelect": 1,
      "minSelect": 0
    },

    // ─── Tipo do evento ───────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "select_ea_tipo",
      "name": "tipo",
      "type": "select",
      "required": true,
      "presentable": false,
      "system": false,
      "maxSelect": 1,
      "values": [
        "supervisao_enfermagem",
        "fisioterapia",
        "nutricao",
        "fonoaudiologia",
        "psicologia",
        "terapia_ocupacional"
      ]
    },

    // ─── Título (presentable) ─────────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_ea_titulo",
      "name": "titulo",
      "type": "text",
      "required": true,
      "presentable": true,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Descrição ────────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_ea_descricao",
      "name": "descricao",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Frequência: quantidade ───────────────────────────────────────────
    {
      "hidden": false,
      "id": "number_ea_freq_qtd",
      "name": "frequencia_qtd",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "min": null,
      "max": null,
      "onlyInt": true
    },

    // ─── Frequência: período ──────────────────────────────────────────────
    {
      "hidden": false,
      "id": "select_ea_freq_per",
      "name": "frequencia_periodo",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "maxSelect": 1,
      "values": ["semana", "quinzena", "mes"]
    },

    // ─── Profissional (nome livre) ────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_ea_profissional",
      "name": "profissional_nome",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Valor por sessão ─────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "number_ea_valor",
      "name": "valor_sessao",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "min": null,
      "max": null,
      "onlyInt": false
    },

    // ─── Data início ──────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "date_ea_inicio",
      "name": "data_inicio",
      "type": "date",
      "required": false,
      "presentable": false,
      "system": false,
      "max": "",
      "min": ""
    },

    // ─── Data fim (opcional) ──────────────────────────────────────────────
    {
      "hidden": false,
      "id": "date_ea_fim",
      "name": "data_fim",
      "type": "date",
      "required": false,
      "presentable": false,
      "system": false,
      "max": "",
      "min": ""
    },

    // ─── Status ───────────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "select_ea_status",
      "name": "status",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "maxSelect": 1,
      "values": ["ativo", "suspenso", "concluido", "cancelado"]
    },

    // ─── Observações ──────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_ea_obs",
      "name": "observacoes",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Timestamps ───────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "autodate_ea_c",
      "name": "created",
      "type": "autodate",
      "onCreate": true,
      "onUpdate": false,
      "presentable": false,
      "system": false
    },
    {
      "hidden": false,
      "id": "autodate_ea_u",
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
    "name": "eventos_assistenciais",
    "type": "base",
    "system": false,
    "id": "pbc_eventos_assist",
    "indexes": [
      "CREATE INDEX `idx_ea_paciente` ON `eventos_assistenciais` (`paciente_id`)",
      "CREATE INDEX `idx_ea_plano`    ON `eventos_assistenciais` (`plano_id`)",
      "CREATE INDEX `idx_ea_tipo`     ON `eventos_assistenciais` (`tipo`)",
      "CREATE INDEX `idx_ea_status`   ON `eventos_assistenciais` (`status`)"
    ],
    "fields": fields
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("must be unique") || e.message.includes("already exists")) {
      console.log("eventos_assistenciais já existe — migration ignorada.");
      return;
    }
    throw e;
  }

}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_eventos_assist"));
  } catch (e) {
    if (e.message.includes("no rows")) return;
    throw e;
  }
});
