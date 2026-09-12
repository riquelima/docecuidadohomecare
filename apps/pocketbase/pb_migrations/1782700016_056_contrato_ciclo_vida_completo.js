/// <reference path="../pb_data/types.d.ts" />
// TASK-HML-007+ — Automação de Contrato (pendência #26).
//
// Alinha o schema de `contratos` com o ciclo de vida jurídico completo já
// decidido (ADR-D031/D032, DEC-006) e com os campos que
// `workflowExecutor.criarContratoRascunhoWF` (WF-002) já tentava gravar mas
// não existiam na collection — causa raiz de um bug ativo (campos
// descartados/rejeitados silenciosamente pelo PocketBase na conversão de
// Proposta em Contrato).
//
// Status novo (decisão do usuário 2026-07-07):
//   rascunho → enviado → assinado → vigente → suspenso → encerrado
// "ativo" deixa de existir — contratos existentes com status='ativo' migram
// para 'vigente' (ele já representava contrato em vigor operacional).
//
// Campos novos: proposta_id, estudo_comercial_id, lead_id (rastreabilidade —
// mesmo padrão texto de `cliente_id`, adicionado na migration 046), e os 3
// campos de configuração comercial que o Contrato Rascunho herda da Proposta
// no momento da conversão (base_calculo, valor_fixo, ciclo) — reaproveitados
// depois por `criarConfigFaturamentoWF` na Ativação.
//
// NÃO adiciona `numero_contrato` — o código do workflow é corrigido (arquivo
// workflowExecutor.js) para usar o campo `numero` já existente, evitando
// duplicar a numeração em dois campos.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_contratos");

  // ── 1. Status: novo vocabulário de 6 estados ──────────────────────────────
  const statusField = collection.fields.getByName("status");
  if (statusField) {
    statusField.values = ["rascunho", "enviado", "assinado", "vigente", "suspenso", "encerrado"];
  }

  // ── 2. Campos novos de rastreabilidade + config comercial herdada ─────────
  const camposExistentes = new Set(collection.fields.map(f => f.name));
  const novoCampo = (def) => {
    if (camposExistentes.has(def.name)) {
      console.log(`[056-contrato-ciclo-vida] Campo '${def.name}' já existe, ignorando.`);
      return null;
    }
    return def;
  };

  const propostas = app.findCollectionByNameOrId("propostas");
  const estudos = app.findCollectionByNameOrId("estudos_comerciais");

  const campos = [
    novoCampo({
      "id": "rel_ct_proposta", "name": "proposta_id", "type": "relation",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "cascadeDelete": false, "collectionId": propostas.id, "maxSelect": 1, "minSelect": 0, "displayFields": [],
    }),
    novoCampo({
      "id": "rel_ct_estudo", "name": "estudo_comercial_id", "type": "relation",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "cascadeDelete": false, "collectionId": estudos.id, "maxSelect": 1, "minSelect": 0, "displayFields": [],
    }),
    novoCampo({
      "id": "text_ct_lead_id", "name": "lead_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "select_ct_basecalc", "name": "base_calculo", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["valor_fixo", "por_plantao"],
    }),
    novoCampo({
      "id": "number_ct_valorfixo", "name": "valor_fixo", "type": "number",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "onlyInt": false, "min": null, "max": null,
    }),
    novoCampo({
      "id": "select_ct_ciclo", "name": "ciclo", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["mensal", "quinzenal", "semanal"],
    }),
  ].filter(Boolean);

  campos.forEach(campo => collection.fields.add(new Field(campo)));

  try { app.save(collection); }
  catch (e) { console.error("[056-contrato-ciclo-vida] Erro ao salvar schema:", e); throw e; }

  // ── 3. Backfill: contratos existentes com status='ativo' → 'vigente' ─────
  try {
    const antigos = app.findRecordsByFilter("contratos", `status = "ativo"`, "", 10000, 0);
    antigos.forEach(r => {
      r.set("status", "vigente");
      app.save(r);
    });
    console.log(`[056-contrato-ciclo-vida] ${antigos.length} contrato(s) migrado(s) de 'ativo' para 'vigente'.`);
  } catch (e) {
    console.error("[056-contrato-ciclo-vida] Backfill de status falhou:", e);
  }
}, (app) => {
  // DOWN — reverte o schema PRIMEIRO (senão gravar status='ativo' falha a
  // validação enquanto o select ainda só aceita o vocabulário novo), só
  // depois migra os registros de volta.
  const collection = app.findCollectionByNameOrId("pbc_contratos");

  const statusField = collection.fields.getByName("status");
  if (statusField) {
    statusField.values = ["ativo", "suspenso", "encerrado"];
  }

  ["proposta_id", "estudo_comercial_id", "lead_id", "base_calculo", "valor_fixo", "ciclo"].forEach(nome => {
    collection.fields.removeByName(nome);
  });

  app.save(collection);

  try {
    const novos = app.findRecordsByFilter("contratos", `status = "vigente"`, "", 10000, 0);
    novos.forEach(r => { r.set("status", "ativo"); app.save(r); });
  } catch (e) {}
});
