/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 106 — Entidade CENÁRIO COMERCIAL (Bloco A · Proposta Multi-Cenários)
// v2 — ajustes de homologação (2026-07-13): data_versao/motivo_versao,
//      tipo_origem, codigo funcional (CEN-NNNNNN), ordem_apresentacao.
// ═══════════════════════════════════════════════════════════════════════════════
//
// DECISÕES: docs/auditoria-go-live/DECISOES_ARQUITETURAIS_CENARIOS.md
// (Decisões 1–4 + Revisão 2, aprovadas em 2026-07-13).
//
// `estudos_comerciais_simulacoes` (mig 041) é formalizada como a entidade
// "Cenário Comercial" — a menor unidade comercial versionável do sistema
// (princípio R2.10). Esta é a ÚNICA migration estrutural de todo o roadmap
// multi-cenários (Blocos A–E) e é 100% ADITIVA.
//
//   1. `status` ganha os estados da máquina oficial do Cenário (R2.1):
//      rascunho → calculado → em_negociacao → enviado → selecionado →
//      aprovado | arquivado.
//      ⚠️ LEGACY: `descartado` (mig 041) permanece APENAS por compatibilidade
//      com dados/fluxos existentes — NÃO UTILIZAR EM CÓDIGO NOVO; o estado
//      terminal oficial é `arquivado` (cenarioEngine trata os dois como
//      sinônimos na leitura).
//   2. `favorito` (bool, R2.6) — ★ tendência durante a negociação. Unicidade
//      (máx. 1 por proposta/EC) é REGRA DE SERVICE (`cenarioService.
//      marcarFavorito` desmarca o anterior) — nunca confiar na interface.
//   3. `versao` (int) + `data_versao` (date) + `motivo_versao` (text) +
//      `cenario_origem_id` (self-relation) — linhagem completa de duplicação/
//      versão para auditoria (R2.2: aprovado/enviado são IMUTÁVEIS; alteração
//      = duplicar → nova versão; o anterior é arquivado, nunca editado).
//   4. `tipo_origem` (select) — rastreia como o cenário nasceu:
//      manual | duplicacao | workflow | isa | importacao.
//   5. `codigo` (text + índice único parcial) — identificador FUNCIONAL e
//      PERMANENTE (CEN-000001, sequencial global), para auditoria, suporte e
//      comunicação ("aprovar o CEN-000042" não muda com a ordenação).
//      Gerado pelo `cenarioService`; backfill abaixo cobre os existentes.
//   6. `ordem_apresentacao` (int) — ordem manual dos cards (R2.7),
//      deliberadamente INDEPENDENTE de `indice` (mig 041), que preserva seu
//      significado original e pode evoluir separado.
//   7. `itens_complementares` (json) — Modelo B (Decisão 2, APROVADA):
//      ⚠️ é o ARMAZENAMENTO VIVO dos itens do cenário (equipamentos/insumos/
//      serviços) e NÃO SUBSTITUI `proposta_itens` — o ESPELHAMENTO para
//      `proposta_itens` (cenário aprovado → espelho materializado) continua
//      OBRIGATÓRIO; todo o downstream (conversão W1.1 → plano_itens,
//      versionamento, documental, financeiro) segue lendo exclusivamente
//      `proposta_itens`. Formato de cada item espelha proposta_itens
//      (tipo_item/descricao/quantidade/valor_unitario/observacoes).
//
// Timeline/comentários/anexos por cenário NÃO precisam de campos: reuso
// polimórfico de timeline_events/atividades_comerciais/documento_vinculos
// (R2.3/R2.4).
// ═══════════════════════════════════════════════════════════════════════════════
migrate((app) => {
  const c = app.findCollectionByNameOrId("estudos_comerciais_simulacoes");

  // 1. Estados novos no select existente (aditivo, idempotente)
  const statusField = c.fields.getByName("status");
  if (statusField) {
    ["em_negociacao", "enviado", "selecionado", "arquivado"].forEach((v) => {
      if (!statusField.values.includes(v)) statusField.values.push(v);
    });
  }

  const addField = (def) => { if (!c.fields.getByName(def.name)) c.fields.add(new Field(def)); };

  // 2. favorito
  addField({
    "id": "bool_ecsim_favorito", "name": "favorito", "type": "bool",
    "required": false, "presentable": false, "system": false, "hidden": false,
  });

  // 3. versao + data_versao + motivo_versao + cenario_origem_id
  addField({
    "id": "num_ecsim_versao", "name": "versao", "type": "number",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "max": null, "min": 1, "onlyInt": true,
  });
  addField({
    "id": "date_ecsim_data_versao", "name": "data_versao", "type": "date",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "max": "", "min": "",
  });
  addField({
    "id": "text_ecsim_motivo_versao", "name": "motivo_versao", "type": "text",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "autogeneratePattern": "", "max": 500, "min": 0, "pattern": "",
  });
  addField({
    "id": "rel_ecsim_origem", "name": "cenario_origem_id", "type": "relation",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "cascadeDelete": false, "collectionId": c.id, "maxSelect": 1, "minSelect": 0,
    "displayFields": [],
  });

  // 4. tipo_origem
  addField({
    "id": "select_ecsim_tipo_origem", "name": "tipo_origem", "type": "select",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "maxSelect": 1, "values": ["manual", "duplicacao", "workflow", "isa", "importacao"],
  });

  // 5. codigo funcional permanente (CEN-NNNNNN)
  addField({
    "id": "text_ecsim_codigo", "name": "codigo", "type": "text",
    "required": false, "presentable": true, "system": false, "hidden": false,
    "autogeneratePattern": "", "max": 20, "min": 0, "pattern": "",
  });
  // Índice ÚNICO PARCIAL: unicidade só quando preenchido (registros antigos
  // sem código não conflitam entre si até o backfill/geração pelo service).
  const idxCodigo = "CREATE UNIQUE INDEX `idx_ecsim_codigo` ON `estudos_comerciais_simulacoes` (`codigo`) WHERE `codigo` != ''";
  if (!c.indexes.includes(idxCodigo)) c.indexes.push(idxCodigo);

  // 6. ordem_apresentacao (independente de `indice`)
  addField({
    "id": "num_ecsim_ordem_apres", "name": "ordem_apresentacao", "type": "number",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "max": null, "min": 0, "onlyInt": true,
  });

  // 7. itens_complementares (Modelo B — armazenamento vivo; espelhamento obrigatório)
  addField({
    "id": "json_ecsim_itens_compl", "name": "itens_complementares", "type": "json",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "maxSize": 2000000,
  });

  app.save(c);

  // ── Backfill dos registros existentes (não-fatal — nunca bloqueia o schema) ──
  // codigo sequencial por ordem de criação · versao=1 · tipo_origem='workflow'
  // (todos os registros atuais nasceram do GERAR_PROPOSTA_RASCUNHO) ·
  // ordem_apresentacao herda `indice` (ou sequência).
  try {
    const registros = app.findRecordsByFilter("estudos_comerciais_simulacoes", "id != ''", "created", 0, 0);
    let seq = 0;
    registros.forEach((r) => {
      seq += 1;
      if (!r.getString("codigo")) r.set("codigo", "CEN-" + String(seq).padStart(6, "0"));
      if (!r.getInt("versao")) r.set("versao", 1);
      if (!r.getString("tipo_origem")) r.set("tipo_origem", "workflow");
      if (!r.getInt("ordem_apresentacao")) r.set("ordem_apresentacao", r.getInt("indice") || seq);
      app.save(r);
    });
    console.log("[106] Backfill de " + seq + " cenário(s) existente(s): codigo/versao/tipo_origem/ordem_apresentacao.");
  } catch (e) {
    console.warn("[106] Backfill não executado (não-fatal — o cenarioService completa na leitura/gravação): " + e);
  }

  console.log("[106] Entidade Cenário Comercial v2: estados R2.1 + favorito + versao/data/motivo + tipo_origem + codigo(+índice único parcial) + ordem_apresentacao + itens_complementares.");
}, (app) => {
  const c = app.findCollectionByNameOrId("estudos_comerciais_simulacoes");
  ["bool_ecsim_favorito", "num_ecsim_versao", "date_ecsim_data_versao", "text_ecsim_motivo_versao",
   "rel_ecsim_origem", "select_ecsim_tipo_origem", "text_ecsim_codigo", "num_ecsim_ordem_apres",
   "json_ecsim_itens_compl"]
    .forEach((id) => { try { c.fields.removeById(id); } catch (e) { /* idempotente */ } });
  c.indexes = c.indexes.filter((i) => !i.includes("idx_ecsim_codigo"));
  const statusField = c.fields.getByName("status");
  if (statusField) {
    statusField.values = statusField.values.filter(
      (v) => !["em_negociacao", "enviado", "selecionado", "arquivado"].includes(v)
    );
  }
  app.save(c);
});
