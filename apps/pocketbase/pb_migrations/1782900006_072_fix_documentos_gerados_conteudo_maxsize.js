/// <reference path="../pb_data/types.d.ts" />
// Sprint Document Studio — Migration 072
// Fix: campos conteudo_gerado e template_content_snapshot em documentos_gerados
// têm max=0 que o PocketBase JSVM interpreta como default 5000 chars (types.d.ts:11990).
// Corrigir para max=1000000 (mesmo padrão do fix 021_fix_conteudo_max_definitive).
//
// SINTOMA: "Must be no more than 5000 character(s)." ao gerar documentos longos.
// CAUSA:   max:0 → PocketBase aplica DEFAULT 5000. Zero ≠ sem limite.
// FIX:     removeByName + new Field com max:1000000.
migrate((app) => {

  let col;
  try {
    col = app.findCollectionByNameOrId("pbc_doc_gerados");
  } catch {
    try { col = app.findCollectionByNameOrId("documentos_gerados"); }
    catch (e) { console.error("[072] Collection documentos_gerados não encontrada."); return; }
  }

  // ── Campos a corrigir ─────────────────────────────────────────────────────
  const CAMPOS = [
    {
      id:       "text_dg_conteudo",
      name:     "conteudo_gerado",
      required: true,
    },
    {
      id:       "text_dg_tpl_snapshot",
      name:     "template_content_snapshot",
      required: false,
    },
  ];

  let corrigidos = 0;

  for (const campo of CAMPOS) {
    const existente = col.fields.getByName(campo.name);
    if (!existente) {
      console.log(`[072] Campo '${campo.name}' não encontrado — ignorando.`);
      continue;
    }

    const maxAtual = existente.max;
    if (maxAtual >= 100000) {
      console.log(`[072] Campo '${campo.name}' já tem max=${maxAtual} — ignorando.`);
      continue;
    }

    console.log(`[072] Corrigindo '${campo.name}': max=${maxAtual} → 1000000`);

    col.fields.removeByName(campo.name);
    col.fields.add(new Field({
      "hidden":              false,
      "id":                  campo.id,
      "name":                campo.name,
      "type":                "text",
      "required":            campo.required,
      "presentable":         false,
      "system":              false,
      "autogeneratePattern": "",
      "min":                 0,
      "max":                 1000000,
      "pattern":             ""
    }));
    corrigidos++;
  }

  if (corrigidos === 0) {
    console.log("[072] Nenhum campo precisava de correção.");
    return;
  }

  try {
    app.save(col);
    console.log(`[072] ${corrigidos} campo(s) corrigido(s) com sucesso.`);
  } catch (e) {
    console.error("[072] Erro ao salvar collection:", e.message);
    throw e;
  }

  console.log("[072] Concluída — documentos longos agora podem ser gerados.");

}, (app) => {
  console.log("[072] Rollback: nenhuma ação (campos permanecem com limite atual).");
});
