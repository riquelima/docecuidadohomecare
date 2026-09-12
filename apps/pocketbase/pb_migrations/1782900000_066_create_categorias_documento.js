/// <reference path="../pb_data/types.d.ts" />
// Sprint Document Studio — Migration 066
// Collection: categorias_documento — bibliotecas documentais configuráveis pelo sistema
migrate((app) => {

  // ─── 1. Criar collection categorias_documento ────────────────────────────
  const collection = new Collection({
    "id": "pbc_cat_documento",
    "name": "categorias_documento",
    "type": "base",
    "system": false,
    "createRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "deleteRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_cat_doc_slug` ON `categorias_documento` (`slug`)",
      "CREATE INDEX `idx_cat_doc_ordem` ON `categorias_documento` (`ordem`)",
      "CREATE INDEX `idx_cat_doc_ativa` ON `categorias_documento` (`ativa`)"
    ],
    "fields": [
      { "id": "text_cat_id", "name": "id", "type": "text", "primaryKey": true, "system": true, "required": true, "autogeneratePattern": "[a-z0-9]{15}", "min": 15, "max": 15, "pattern": "^[a-z0-9]+$", "hidden": false, "presentable": false },
      { "id": "text_cat_nome", "name": "nome", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "min": 0, "max": 100, "pattern": "", "hidden": false },
      { "id": "text_cat_slug", "name": "slug", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 50, "pattern": "", "hidden": false },
      { "id": "text_cat_descricao", "name": "descricao", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 0, "pattern": "", "hidden": false },
      { "id": "text_cat_icone", "name": "icone", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 50, "pattern": "", "hidden": false },
      { "id": "text_cat_cor", "name": "cor", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 20, "pattern": "", "hidden": false },
      { "id": "number_cat_ordem", "name": "ordem", "type": "number", "required": false, "presentable": false, "system": false, "min": 0, "max": null, "onlyInt": true, "hidden": false },
      { "id": "bool_cat_ativa", "name": "ativa", "type": "bool", "required": false, "presentable": false, "system": false, "hidden": false },
      { "id": "autodate_cat_created", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "hidden": false },
      { "id": "autodate_cat_updated", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "hidden": false }
    ]
  });

  try {
    app.save(collection);
  } catch (e) {
    if (e.message && e.message.includes("must be unique")) {
      console.log("[066] categorias_documento já existe.");
    } else { throw e; }
  }

  // ─── 2. Seed — 6 bibliotecas documentais ────────────────────────────────
  const CATEGORIAS = [
    { slug: "comercial",     nome: "Comercial",     descricao: "Propostas, estudos, simulações e cartas comerciais.", icone: "Briefcase",     cor: "#3B82F6", ordem: 1 },
    { slug: "contratual",    nome: "Contratual",    descricao: "Contratos, aditivos, distratos, reajustes e termos.", icone: "FileSignature", cor: "#8B5CF6", ordem: 2 },
    { slug: "assistencial",  nome: "Assistencial",  descricao: "Planos assistenciais, avaliações, evoluções e relatórios.", icone: "Heart",     cor: "#EC4899", ordem: 3 },
    { slug: "financeiro",    nome: "Financeiro",    descricao: "Recibos, faturas, demonstrativos e cobranças.",      icone: "DollarSign",    cor: "#10B981", ordem: 4 },
    { slug: "rh",            nome: "RH",            descricao: "Contratos de prestadores, advertências e declarações.", icone: "Users",      cor: "#F59E0B", ordem: 5 },
    { slug: "administrativo",nome: "Administrativo",descricao: "Declarações, ofícios, atas e comunicações internas.", icone: "Building2",   cor: "#6B7280", ordem: 6 },
  ];

  const col = app.findCollectionByNameOrId("pbc_cat_documento");
  for (const cat of CATEGORIAS) {
    try {
      const existentes = app.findRecordsByFilter("pbc_cat_documento", `slug = "${cat.slug}"`, "", 1, 0);
      if (existentes && existentes.length > 0) { console.log(`[066] '${cat.slug}' já existe.`); continue; }
      const r = new Record(col);
      r.set("nome", cat.nome); r.set("slug", cat.slug); r.set("descricao", cat.descricao);
      r.set("icone", cat.icone); r.set("cor", cat.cor); r.set("ordem", cat.ordem); r.set("ativa", true);
      app.save(r);
      console.log(`[066] Categoria '${cat.nome}' criada.`);
    } catch (e) { console.error(`[066] Erro '${cat.slug}':`, e.message); }
  }
  console.log("[066] Concluída — 6 categorias documentais.");

}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("pbc_cat_documento")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
