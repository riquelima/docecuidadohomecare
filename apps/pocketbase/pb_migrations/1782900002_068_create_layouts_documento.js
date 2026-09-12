/// <reference path="../pb_data/types.d.ts" />
// Sprint Document Studio — Migration 068
// Collection: layouts_documento — Identidade visual separada do conteúdo
// Cada layout define cabeçalho, rodapé e estilos CSS. O conteúdo do template
// é injetado no placeholder {{CONTEUDO}} do layout na hora da geração.
// Isso permite atualizar a identidade visual de TODOS os documentos editando apenas o layout.
migrate((app) => {

  // ─── 1. Criar collection layouts_documento ───────────────────────────────
  const collection = new Collection({
    "id": "pbc_doc_layouts",
    "name": "layouts_documento",
    "type": "base",
    "system": false,
    "createRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "deleteRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "indexes": [
      "CREATE INDEX `idx_layout_padrao` ON `layouts_documento` (`padrao`)",
      "CREATE INDEX `idx_layout_ativo` ON `layouts_documento` (`ativo`)"
    ],
    "fields": [
      { "id": "text_layout_id",       "name": "id",       "type": "text", "primaryKey": true, "system": true, "required": true, "autogeneratePattern": "[a-z0-9]{15}", "min": 15, "max": 15, "pattern": "^[a-z0-9]+$", "hidden": false, "presentable": false },
      { "id": "text_layout_nome",      "name": "nome",      "type": "text", "required": true,  "presentable": true,  "system": false, "autogeneratePattern": "", "min": 0, "max": 150, "pattern": "", "hidden": false },
      { "id": "text_layout_descricao", "name": "descricao", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 0,   "pattern": "", "hidden": false },
      // HTML do cabeçalho (aparece no topo de cada página)
      { "id": "text_layout_cabecalho", "name": "cabecalho", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 0,   "pattern": "", "hidden": false },
      // HTML do rodapé (aparece no fim de cada página)
      { "id": "text_layout_rodape",    "name": "rodape",    "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 0,   "pattern": "", "hidden": false },
      // CSS customizado do layout
      { "id": "text_layout_css",       "name": "css_custom", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 0,   "pattern": "", "hidden": false },
      // Indica se é o layout padrão (usado quando template não especifica)
      { "id": "bool_layout_padrao",    "name": "padrao", "type": "bool", "required": false, "presentable": false, "system": false, "hidden": false },
      { "id": "bool_layout_ativo",     "name": "ativo",  "type": "bool", "required": false, "presentable": false, "system": false, "hidden": false },
      { "id": "autodate_layout_crt",   "name": "created", "type": "autodate", "onCreate": true,  "onUpdate": false, "presentable": false, "system": false, "hidden": false },
      { "id": "autodate_layout_upd",   "name": "updated", "type": "autodate", "onCreate": true,  "onUpdate": true,  "presentable": false, "system": false, "hidden": false }
    ]
  });

  try {
    app.save(collection);
  } catch (e) {
    if (e.message && e.message.includes("must be unique")) {
      console.log("[068] layouts_documento já existe.");
    } else { throw e; }
  }

  // ─── 2. Seed — Layout padrão Doce Cuidado ───────────────────────────────
  try {
    const col = app.findCollectionByNameOrId("pbc_doc_layouts");
    const existentes = app.findRecordsByFilter("pbc_doc_layouts", `padrao = true`, "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[068] Layout padrão já existe.");
    } else {

      const cabecalho = `<div style="width:100%;border-bottom:2px solid #e5e7eb;padding-bottom:16px;margin-bottom:24px;display:flex;align-items:center;justify-content:space-between;">
  <div>
    <div style="font-size:18px;font-weight:700;color:#111827;letter-spacing:0.5px;">{{EMPRESA.NOME_FANTASIA}}</div>
    <div style="font-size:11px;color:#6b7280;margin-top:2px;">CNPJ: {{EMPRESA.CNPJ}}</div>
    <div style="font-size:11px;color:#6b7280;">{{EMPRESA.ENDERECO}}</div>
    <div style="font-size:11px;color:#6b7280;">Tel: {{EMPRESA.TELEFONE}} | {{EMPRESA.EMAIL}}</div>
  </div>
  <div style="text-align:right;">
    <div style="font-size:11px;color:#9ca3af;">Documento: <strong>{{DOCUMENTO.NUMERO}}</strong></div>
    <div style="font-size:11px;color:#9ca3af;">Emitido em: {{DOCUMENTO.DATA_EMISSAO}}</div>
    <div style="font-size:11px;color:#9ca3af;">Versão: {{DOCUMENTO.VERSAO}}</div>
    <div style="margin-top:4px;display:inline-block;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:600;background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0;">{{DOCUMENTO.STATUS}}</div>
  </div>
</div>`;

      const rodape = `<div style="width:100%;border-top:1px solid #e5e7eb;padding-top:12px;margin-top:32px;display:flex;justify-content:space-between;align-items:center;">
  <div style="font-size:10px;color:#9ca3af;">
    <strong>{{EMPRESA.RAZAO_SOCIAL}}</strong> — CNPJ {{EMPRESA.CNPJ}}<br>
    {{EMPRESA.ENDERECO}} | {{EMPRESA.TELEFONE}} | {{EMPRESA.SITE}}
  </div>
  <div style="font-size:10px;color:#9ca3af;text-align:right;">
    {{DOCUMENTO.NUMERO}} · v{{DOCUMENTO.VERSAO}} · {{DOCUMENTO.DATA_EMISSAO}}<br>
    Documento gerado pelo Salutis Care OS
  </div>
</div>`;

      const css = `
body { font-family: 'Arial', 'Helvetica', sans-serif; color: #1a1a1a; line-height: 1.6; }
h1 { font-size: 20px; font-weight: 700; color: #111827; margin: 0 0 8px 0; }
h2 { font-size: 16px; font-weight: 600; color: #374151; margin: 24px 0 8px 0; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
h3 { font-size: 14px; font-weight: 600; color: #374151; margin: 16px 0 4px 0; }
p  { margin: 0 0 12px 0; font-size: 13px; }
table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
th { background: #f9fafb; font-weight: 600; text-align: left; padding: 8px 12px; border: 1px solid #e5e7eb; }
td { padding: 8px 12px; border: 1px solid #e5e7eb; vertical-align: top; }
tr:nth-child(even) td { background: #f9fafb; }
ul, ol { padding-left: 20px; margin: 8px 0; font-size: 13px; }
li { margin-bottom: 4px; }
.page-break { page-break-after: always; }
.assinatura-block { margin-top: 48px; display: flex; gap: 40px; }
.assinatura-item { flex: 1; text-align: center; }
.assinatura-linha { border-top: 1px solid #374151; padding-top: 8px; margin-top: 48px; font-size: 12px; }
.highlight { background: #fef9c3; padding: 2px 4px; border-radius: 2px; }
.info-box { background: #f0f9ff; border-left: 3px solid #0ea5e9; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; }
.warning-box { background: #fff7ed; border-left: 3px solid #f97316; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0; }`;

      const r = new Record(col);
      r.set("nome",      "Layout Padrão — Doce Cuidado");
      r.set("descricao", "Identidade visual oficial da Doce Cuidado Home Care. Cabeçalho com logo, dados da empresa e identificação do documento. Rodapé com dados institucionais e rastreabilidade.");
      r.set("cabecalho", cabecalho);
      r.set("rodape",    rodape);
      r.set("css_custom", css);
      r.set("padrao",    true);
      r.set("ativo",     true);
      app.save(r);
      console.log("[068] Layout padrão Doce Cuidado criado.");
    }
  } catch (e) {
    console.error("[068] Erro ao criar layout padrão:", e.message);
  }

  console.log("[068] Concluída — sistema de layouts criado.");

}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("pbc_doc_layouts")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
