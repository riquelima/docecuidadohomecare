/// <reference path="../pb_data/types.d.ts" />
// Sprint Document Studio — Migration 069 (v3 — padrão correto PB 0.27)
// Adiciona categoria_id e layout_id na collection templates.
// PADRÃO: findCollectionByNameOrId + fields.add(new Field({...})) + app.save()
// Mesmo padrão da migration 057 (add_altura_peso_leads) que funciona corretamente.
migrate((app) => {

  let col;
  try {
    col = app.findCollectionByNameOrId("pbc_doc_templates");
  } catch (e) {
    try { col = app.findCollectionByNameOrId("templates"); }
    catch { console.error("[069] Collection templates não encontrada."); throw e; }
  }

  // ── Adicionar categoria_id (texto — armazena ID da categoria) ──────────────
  if (!col.fields.getByName("categoria_id")) {
    col.fields.add(new Field({
      "id":                  "text_tpl_cat_id",
      "name":                "categoria_id",
      "type":                "text",
      "required":            false,
      "presentable":         false,
      "system":              false,
      "hidden":              false,
      "autogeneratePattern": "",
      "min":                 0,
      "max":                 15,
      "pattern":             ""
    }));
    console.log("[069] Campo categoria_id adicionado.");
  } else {
    console.log("[069] categoria_id já existe.");
  }

  // ── Adicionar layout_id (texto — armazena ID do layout) ───────────────────
  if (!col.fields.getByName("layout_id")) {
    col.fields.add(new Field({
      "id":                  "text_tpl_layout_id",
      "name":                "layout_id",
      "type":                "text",
      "required":            false,
      "presentable":         false,
      "system":              false,
      "hidden":              false,
      "autogeneratePattern": "",
      "min":                 0,
      "max":                 15,
      "pattern":             ""
    }));
    console.log("[069] Campo layout_id adicionado.");
  } else {
    console.log("[069] layout_id já existe.");
  }

  app.save(col);
  console.log("[069] Schema de templates atualizado.");

  // ── Popular categoria_id + layout_id nos templates existentes ──────────────
  const SLUG_MAP = {
    "contrato": "contratual", "proposta": "comercial", "recibo": "financeiro",
    "declaracao": "administrativo", "notificacao": "administrativo",
    "plano_assistencial": "assistencial", "autorizacao": "administrativo",
    "evolucao": "assistencial", "relatorio": "assistencial",
    "termo": "contratual", "outro": "administrativo",
  };

  try {
    const layouts = app.findRecordsByFilter("pbc_doc_layouts", `padrao = true`, "", 1, 0);
    const layoutId = layouts && layouts.length > 0 ? layouts[0].id : null;
    const templates = app.findRecordsByFilter("templates", `categoria_id = ""`, "", 500, 0);
    let migrados = 0;

    for (const tpl of (templates || [])) {
      try {
        const slugAntigo = tpl.get("categoria") || "";
        const slugNovo   = SLUG_MAP[slugAntigo] || slugAntigo || "administrativo";
        const cats = app.findRecordsByFilter("pbc_cat_documento", `slug = "${slugNovo}"`, "", 1, 0);
        if (cats && cats.length > 0) tpl.set("categoria_id", cats[0].id);
        if (layoutId) tpl.set("layout_id", layoutId);
        app.save(tpl);
        migrados++;
      } catch (e2) { console.error("[069] Erro ao migrar template:", e2.message); }
    }
    console.log(`[069] ${migrados} templates migrados.`);
  } catch (e) {
    console.error("[069] Erro na migração de dados:", e.message);
  }

  console.log("[069] Concluída.");

}, (app) => {
  try {
    const col = app.findCollectionByNameOrId("pbc_doc_templates");
    col.fields.removeById("text_tpl_cat_id");
    col.fields.removeById("text_tpl_layout_id");
    app.save(col);
  } catch (e) { console.error("[069] Rollback:", e.message); }
});
