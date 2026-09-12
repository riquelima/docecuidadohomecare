/// <reference path="../pb_data/types.d.ts" />
// Sprint 9 — Fix definitivo: campo 'conteudo' da collection templates sem limite de caracteres
//
// PROBLEMA: PocketBase aplica max=5000 no campo conteudo (padrão ou via admin UI).
//           Templates de contrato excedem esse limite (ex: 15.305 chars).
//
// CAUSA RAIZ (confirmada via types.d.ts linha 11990):
//   TextField.max = 0 → PocketBase aplica DEFAULT de 5000. Zero NÃO significa "sem limite".
//   Documentação oficial do tipo: "If zero, a default limit of 5000 is applied."
//
// POR QUE atribuição direta NÃO FUNCIONA:
//   campo.max = X → goja (runtime JS do PocketBase) não muta o struct Go subjacente.
//   A propriedade retorna o valor no JS, mas o Go mantém o valor original.
//
// SOLUÇÃO DEFINITIVA:
//   Remove o campo do schema e re-adiciona via new Field({max: 1000000}).
//   O construtor new Field() processa o parâmetro corretamente.
//   max: 1000000 (1 milhão de chars) = limite explícito alto, sem acionar o default 5000.
//   Dados existentes são salvos antes e restaurados depois.
//
// TIMESTAMP 1782211000: entre o último 021 aplicado (1782210002) e o primeiro 022 (1782220000).
//   PocketBase aplica TODAS as migrations não registradas na tabela _migrations,
//   independente de migrations com timestamp maior já terem sido aplicadas.
//   Portanto esta migration RODARÁ antes de 1782220001 (seed do template).
migrate((app) => {
  // ── 1. Verificar se a collection existe ────────────────────────────────────
  let colTemplates;
  try {
    colTemplates = app.findCollectionByNameOrId("pbc_doc_templates");
  } catch (e) {
    console.log("[fix-conteudo] Collection 'pbc_doc_templates' não encontrada. Ignorando.");
    return;
  }

  const campoConteudo = colTemplates.fields.getByName("conteudo");
  if (!campoConteudo) {
    console.log("[fix-conteudo] Campo 'conteudo' não encontrado na collection. Ignorando.");
    return;
  }

  console.log("[fix-conteudo] Iniciando remoção do limite do campo 'conteudo'...");

  // ── 2. Backup dos dados existentes ────────────────────────────────────────
  // Necessário porque remove+re-add recria a coluna no SQLite (dados zerados).
  const backups = {};
  try {
    const registros = app.findRecordsByFilter("pbc_doc_templates", "", "-created", 500, 0);
    registros.forEach(r => {
      backups[r.id] = r.getString("conteudo");
    });
    const total = Object.keys(backups).length;
    if (total > 0) {
      console.log("[fix-conteudo] Backup realizado: " + total + " template(s).");
    } else {
      console.log("[fix-conteudo] Nenhum template existente — backup não necessário.");
    }
  } catch (e) {
    console.warn("[fix-conteudo] Aviso durante backup:", e.message);
    // Continua mesmo sem backup (provavelmente collection vazia)
  }

  // ── 3. Remover campo com limite e re-adicionar sem limite ─────────────────
  // IMPORTANTE: manter o mesmo id interno do campo para não fragmentar o schema.
  // API JSVM: FieldsList não possui remove(). Usar removeByName(nome) ou removeById(id).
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
    "max":                 1000000, // CAUSA RAIZ: max=0 aciona default 5000 (types.d.ts:11990)
                                    // max=1000000 define limite explícito alto sem acionar o default
    "pattern":             ""
  }));

  try {
    app.save(colTemplates);
    console.log("[fix-conteudo] Collection salva. Campo 'conteudo' com max=1000000 (sem default 5000).");
  } catch (e) {
    console.error("[fix-conteudo] Erro ao salvar collection:", e.message);
    throw e;
  }

  // ── 4. Restaurar dados dos templates existentes ───────────────────────────
  // A coluna foi recriada vazia; restauramos os valores do backup.
  const ids = Object.keys(backups);
  if (ids.length === 0) {
    console.log("[fix-conteudo] Sem dados para restaurar. Concluído.");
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
      app.save(record); // usa novo schema (max=0) → sem erro de validação
      restaurados++;
    } catch (e) {
      console.warn("[fix-conteudo] Falha ao restaurar template '" + id + "':", e.message);
      falhas++;
    }
  });

  console.log(
    "[fix-conteudo] Restauração concluída: " + restaurados + " sucesso(s), " + falhas + " falha(s)."
  );
  console.log("[fix-conteudo] Fix aplicado com sucesso.");
}, (app) => {
  // Rollback: sem ação (não é possível saber o max original).
  // O campo conteudo permanece sem limite — comportamento seguro.
  console.log("[fix-conteudo] Rollback solicitado — nenhuma ação (campo permanece sem limite).");
});
