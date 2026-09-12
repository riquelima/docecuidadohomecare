/// <reference path="../pb_data/types.d.ts" />
// EPIC-CORE-001 — Consolidação da Jornada Comercial (Core do Salutis Care OS).
// Cria o núcleo comercial único "Estudo Comercial": objeto que concentra Lead
// (referência, ainda sem collection própria — ver ROADMAP_CRM.md EPIC-CRM-001),
// Avaliação Inicial, Plano Assistencial (estudo/hipótese), Simulações, Cenários,
// Pricing, Memória de Cálculo, Observações, Versões, Histórico, Status, Origem
// e Timeline. Ver docs/crm/anexos/ESTUDO_COMERCIAL.md para o desenho completo.
//
// Decisões de arquitetura (ver TASK #62, aprovado pelo usuário nesta EPIC):
// - Versionamento mirror do padrão já comprovado em `planos_assistenciais`
//   (número + versão, índice único, invariante de uma única "vigente").
// - `avaliacao_inicial`/`simulacoes`/`pricing_atual`/`memoria_calculo`/`timeline`
//   são JSON embutido nesta 1ª versão (não collections separadas) — decisão
//   deliberada para não expandir o escopo desta EPIC além do que foi aprovado
//   (não cria `leads`, não cria `avaliacoes_iniciais` como collection própria;
//   ver ROADMAP_CRM.md EPIC-CRM-001/EPIC-CRM-002/EPIC-CRM-003 para a evolução
//   futura dessas estruturas em collections dedicadas).
// - `memoria_calculo` aqui é a ÚNICA origem oficial da memória de cálculo do
//   fluxo comercial (nunca a Proposta, nunca o Paciente, nunca o Plano) — ver
//   ESTUDO_COMERCIAL.md §"Memória de Cálculo".
// - A relação com Proposta é UNIDIRECIONAL (propostas.estudo_comercial_id +
//   estudo_versao, migration 035) — mesmo padrão já usado entre
//   planos_assistenciais → contratos. O Estudo não guarda proposta_id; a
//   consulta inversa ("qual Proposta veio deste Estudo?") é feita via
//   filtro em `propostas` (estudo_comercial_id = X), evitando duplicar a
//   referência nos dois lados.
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "estudos_comerciais",
    "type": "base",
    "system": false,
    "id": "pbc_estudos_com",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_estudo_numero_versao` ON `estudos_comerciais` (`numero_estudo`,`versao`)",
      "CREATE INDEX `idx_estudo_status` ON `estudos_comerciais` (`status`)",
      "CREATE INDEX `idx_estudo_vigente` ON `estudos_comerciais` (`vigente`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_ec_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "text_ec_numero", "name": "numero_estudo", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "num_ec_versao", "name": "versao", "type": "number", "required": true, "presentable": false, "system": false, "max": null, "min": 1, "onlyInt": true },
      { "hidden": false, "id": "bool_ec_vigente", "name": "vigente", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "select_ec_status", "name": "status", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["em_andamento", "avaliacao_pendente", "simulacao", "precificado", "publicado", "convertido", "arquivado"] },
      { "hidden": false, "id": "select_ec_origem", "name": "origem", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["whatsapp", "instagram", "telefone", "google", "site", "indicacao", "parceiro", "hospital", "medico", "manual"] },
      { "hidden": false, "id": "json_ec_lead_ref", "name": "lead_referencia", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "text_ec_pac_ref", "name": "paciente_nome_referencia", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ec_cidade", "name": "cidade", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_ec_responsavel_ref", "name": "responsavel_referencia", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "json_ec_avaliacao", "name": "avaliacao_inicial", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "json_ec_plano_estudo", "name": "plano_assistencial_estudo", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "json_ec_simulacoes", "name": "simulacoes", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "num_ec_cenario_idx", "name": "cenario_escolhido_index", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": 0, "onlyInt": true },
      { "hidden": false, "id": "json_ec_pricing", "name": "pricing_atual", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "json_ec_memoria", "name": "memoria_calculo", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "text_ec_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_ec_documentos", "name": "documentos", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "text_ec_responsavel", "name": "responsavel_atual", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ec_criadopor", "name": "criado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_ec_timeline", "name": "timeline", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "autodate_ec_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_ec_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("estudos_comerciais já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_estudos_com")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
