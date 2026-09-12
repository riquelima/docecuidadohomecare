/// <reference path="../pb_data/types.d.ts" />
// Sprint 9 — Fix definitivo (parte 2): corrige BDs onde 1782211000 já foi aplicada
//
// CONTEXTO:
//   A migration 1782211000_021_fix_template_conteudo_nolimit.js foi projetada para
//   remover o limite de 5000 chars do campo 'conteudo', mas usou max=0 no construtor
//   do novo campo. Conforme types.d.ts (linha 11990):
//     "If zero, a default limit of 5000 is applied."
//   Resultado: campo continuou com limite de 5000 após a migration "de fix".
//
// CAUSA RAIZ (types.d.ts linha 11990):
//   TextField.max = 0 → PocketBase aplica DEFAULT de 5000.
//   Zero NÃO significa "sem limite". Requer valor explícito > 0.
//
// O QUE ESTA MIGRATION FAZ:
//   Corrigi definitivamente o campo 'conteudo' para max=1000000.
//   Cobre instâncias existentes onde 1782211000 já foi registrada em _migrations.
//   Idempotente: segura para rodar em qualquer estado do BD.
//
// TIMESTAMP 1782215000: entre 1782211000 (021 fix errado) e 1782220000 (primeiro 022).
//   Garante execução antes do seed 1782220001_022_seed_template_contrato.js.

migrate((app) => {
  // ── 1. Verificar se a collection existe ────────────────────────────────────
  let colTemplates;
  try {
    colTemplates = app.findCollectionByNameOrId("pbc_doc_templates");
  } catch (e) {
    console.log("[fix-conteudo-max] Collection 'pbc_doc_templates' não encontrada. Ignorando.");
    return;
  }

  // ── 2. Verificar estado atual do campo ────────────────────────────────────
  const campoAtual = colTemplates.fields.getByName("conteudo");
  if (!campoAtual) {
    console.log("[fix-conteudo-max] Campo 'conteudo' não encontrado na collection. Ignorando.");
    return;
  }

  // Log do estado atual para diagnóstico
  console.log("[fix-conteudo-max] Estado atual do campo 'conteudo':");
  console.log("  type:     " + campoAtual.type());
  console.log("  required: " + campoAtual.required);
  console.log("  min:      " + campoAtual.min);
  console.log("  max:      " + campoAtual.max + " (se 0 → PocketBase aplica default 5000)");

  // ── 3. Backup dos dados existentes ────────────────────────────────────────
  const backups = {};
  try {
    const registros = app.findRecordsByFilter("pbc_doc_templates", "", "-created", 500, 0);
    registros.forEach(r => {
      backups[r.id] = r.getString("conteudo");
    });
    const total = Object.keys(backups).length;
    console.log("[fix-conteudo-max] Backup: " + total + " template(s) salvos.");
  } catch (e) {
    console.warn("[fix-conteudo-max] Aviso durante backup:", e.message);
  }

  // ── 4. Remover e re-adicionar campo com max explícito ─────────────────────
  // Usar removeByName + new Field() porque:
  //   a) Atribuição direta (campo.max = X) não muta o struct Go via goja
  //   b) O construtor new Field() processa o parâmetro corretamente
  //   c) max: 1000000 define limite explícito, evitando o default 5000 (tipos.d.ts:11990)
  colTemplates.fields.removeByName("conteudo");

  colTemplates.fields.add(new Field({
    "hidden":              false,
    "id":                  "text_tpl_conteudo",  // mesmo id da migration original
    "name":                "conteudo",
    "type":                "text",
    "required":            true,
    "presentable":         false,
    "system":              false,
    "autogeneratePattern": "",
    "min":                 0,
    "max":                 1000000, // FIX: valor explícito evita default 5000 (types.d.ts:11990)
    "pattern":             ""
  }));

  try {
    app.save(colTemplates);
  } catch (e) {
    console.error("[fix-conteudo-max] Erro ao salvar collection:", e.message);
    throw e;
  }

  // ── 5. Verificar campo após salvar ───────────────────────────────────────
  try {
    const colVerif = app.findCollectionByNameOrId("pbc_doc_templates");
    const campoVerif = colVerif.fields.getByName("conteudo");
    console.log("[fix-conteudo-max] Verificação pós-save:");
    console.log("  max persistido: " + campoVerif.max);
  } catch (e) {
    console.warn("[fix-conteudo-max] Aviso na verificação:", e.message);
  }

  // ── 6. Restaurar dados dos templates existentes ───────────────────────────
  const ids = Object.keys(backups);
  if (ids.length === 0) {
    console.log("[fix-conteudo-max] Sem dados para restaurar. Concluído.");
    return;
  }

  let restaurados = 0;
  let falhas = 0;

  ids.forEach(id => {
    const conteudo = backups[id];
    if (!conteudo) return;
    try {
      const record = app.findRecordById("pbc_doc_templates", id);
      record.set("conteudo", conteudo);
      app.save(record);
      restaurados++;
    } catch (e) {
      console.warn("[fix-conteudo-max] Falha ao restaurar template '" + id + "':", e.message);
      falhas++;
    }
  });

  console.log(
    "[fix-conteudo-max] Restauração: " + restaurados + " sucesso(s), " + falhas + " falha(s)."
  );
  console.log("[fix-conteudo-max] Fix definitivo aplicado. Campo 'conteudo' com max=1000000.");

}, (app) => {
  console.log("[fix-conteudo-max] Rollback solicitado — nenhuma ação (campo permanece sem limite).");
});
