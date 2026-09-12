/// <reference path="../pb_data/types.d.ts" />
/**
 * FASE 2.4 — Central de Pendências Operacionais
 *
 * Cria a coleção `pendencias_operacionais` que serve como camada de gestão
 * entre a Saúde do Sistema (auditoria) e a equipe operacional.
 *
 * Cadeia: Saúde do Sistema → Pendências Operacionais → Ação da Equipe → Resolução
 *
 * CAMPOS:
 *   titulo           — Título curto da pendência
 *   descricao        — Descrição detalhada e itens afetados
 *   categoria        — comercial | operacional | financeiro | gerencial | sistema
 *   severidade       — critica | alta | media | baixa
 *   origem           — auditoria | manual
 *   entidade_tipo    — Tipo do contexto (ex: 'paciente', 'contrato', 'proposta')
 *   entidade_id      — ID do check de origem (ex: 'pacientes_sem_contrato')
 *   rota             — Rota de navegação para correção (/pacientes)
 *   rota_label       — Label do botão de navegação
 *   responsavel      — Nome ou papel do responsável
 *   status           — aberta | em_andamento | resolvida | ignorada
 *   data_resolucao   — Quando foi resolvida ou ignorada
 *   observacoes      — Notas do operador
 *   chave_dedup      — Chave para deduplicação (categoria::entidade_id)
 *   historico_status — JSON: [{status, data, observacao, autor}]
 *   count_afetados   — Quantidade de registros afetados no momento da criação
 */
migrate((app) => {

  const fields = [
    // ─── Chave primária ────────────────────────────────────────────────────
    {
      "autogeneratePattern": "[a-z0-9]{15}",
      "hidden": false,
      "id": "text_po_id",
      "max": 15, "min": 15,
      "name": "id",
      "pattern": "^[a-z0-9]+$",
      "presentable": false,
      "primaryKey": true,
      "required": true,
      "system": true,
      "type": "text"
    },

    // ─── Título (presentable) ──────────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_po_titulo",
      "name": "titulo",
      "type": "text",
      "required": true,
      "presentable": true,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Descrição ─────────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_po_desc",
      "name": "descricao",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Categoria ─────────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "select_po_cat",
      "name": "categoria",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "maxSelect": 1,
      "values": ["comercial", "operacional", "financeiro", "gerencial", "sistema"]
    },

    // ─── Severidade ────────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "select_po_sev",
      "name": "severidade",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "maxSelect": 1,
      "values": ["critica", "alta", "media", "baixa"]
    },

    // ─── Origem ────────────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "select_po_orig",
      "name": "origem",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "maxSelect": 1,
      "values": ["auditoria", "manual"]
    },

    // ─── Tipo da entidade de contexto ──────────────────────────────────────
    {
      "hidden": false,
      "id": "text_po_entipo",
      "name": "entidade_tipo",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── ID da entidade / check de origem ──────────────────────────────────
    {
      "hidden": false,
      "id": "text_po_enid",
      "name": "entidade_id",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Rota de correção ──────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_po_rota",
      "name": "rota",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Label do botão de rota ────────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_po_rotalabel",
      "name": "rota_label",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Responsável ───────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_po_resp",
      "name": "responsavel",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Status ────────────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "select_po_status",
      "name": "status",
      "type": "select",
      "required": false,
      "presentable": false,
      "system": false,
      "maxSelect": 1,
      "values": ["aberta", "em_andamento", "resolvida", "ignorada"]
    },

    // ─── Data de resolução ─────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "date_po_resolv",
      "name": "data_resolucao",
      "type": "date",
      "required": false,
      "presentable": false,
      "system": false,
      "max": "", "min": ""
    },

    // ─── Observações ───────────────────────────────────────────────────────
    {
      "hidden": false,
      "id": "text_po_obs",
      "name": "observacoes",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Chave de deduplicação ─────────────────────────────────────────────
    // Formato: "{categoria}::{entidade_id}"
    // Permite verificar se já existe pendência aberta para o mesmo problema.
    {
      "hidden": false,
      "id": "text_po_chave",
      "name": "chave_dedup",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    },

    // ─── Histórico de status ───────────────────────────────────────────────
    // JSON: [{status, data, observacao, autor}]
    // Nunca é apagado — mantém trilha de auditoria completa.
    {
      "hidden": false,
      "id": "json_po_hist",
      "name": "historico_status",
      "type": "json",
      "required": false,
      "presentable": false,
      "system": false,
      "maxSize": 2000000
    },

    // ─── Contagem de afetados ──────────────────────────────────────────────
    {
      "hidden": false,
      "id": "num_po_count",
      "name": "count_afetados",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "max": null, "min": null,
      "onlyInt": true
    },

    // ─── Timestamps automáticos ────────────────────────────────────────────
    {
      "hidden": false,
      "id": "autodate_po_c",
      "name": "created",
      "type": "autodate",
      "onCreate": true,
      "onUpdate": false,
      "presentable": false,
      "system": false
    },
    {
      "hidden": false,
      "id": "autodate_po_u",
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
    "name": "pendencias_operacionais",
    "type": "base",
    "system": false,
    "id": "pbc_pendencias_op",
    "indexes": [
      "CREATE INDEX `idx_pend_status`    ON `pendencias_operacionais` (`status`)",
      "CREATE INDEX `idx_pend_severidade` ON `pendencias_operacionais` (`severidade`)",
      "CREATE INDEX `idx_pend_categoria` ON `pendencias_operacionais` (`categoria`)",
      "CREATE INDEX `idx_pend_chave`     ON `pendencias_operacionais` (`chave_dedup`)"
    ],
    "fields": fields
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("must be unique") || e.message.includes("already exists")) {
      console.log("pendencias_operacionais já existe — migration ignorada.");
      return;
    }
    throw e;
  }

}, (app) => {
  // rollback
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_pendencias_op"));
  } catch (e) {
    if (e.message.includes("no rows")) return;
    throw e;
  }
});
