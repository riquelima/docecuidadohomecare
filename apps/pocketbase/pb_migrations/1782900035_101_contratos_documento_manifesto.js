/// <reference path="../pb_data/types.d.ts" />
// EPIC-CTR-001 — Sistema de Gestão Contratual, Bloco C.2.
//
// Adiciona `manifesto_documento` (JSON) a `contratos_documento`: registra a
// ORIGEM completa do documento vivo no momento em que foi materializado —
// template usado, versão do template, referência do layout/theme aplicado,
// workflow responsável, usuário, data, e o contexto de placeholders
// resolvidos (mesmo espírito de `dados_snapshot`/`_meta` já usado em
// `documentos_gerados`, mas como campo de primeira classe, não texto
// serializado dentro de outro JSON).
//
// Pedido explícito do usuário (2026-07-12): estruturar para crescimento —
// auditoria, troubleshooting, futura migração para PostgreSQL, integração
// ISA. Não é necessário (nem faz sentido agora) preencher todas as chaves
// possíveis; o schema aqui é só "json livre", a forma do objeto é
// responsabilidade de quem grava (DocumentEngine.materializarContratoDocumento).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("contratos_documento");
  const camposExistentes = new Set(collection.fields.map(f => f.name));

  if (camposExistentes.has("manifesto_documento")) {
    console.log("[101-contratos-documento-manifesto] Campo já existe, ignorando.");
    return;
  }

  collection.fields.add(new Field({
    "id": "json_ctrdoc_manifesto", "name": "manifesto_documento", "type": "json",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "maxSize": 2000000,
  }));

  try { app.save(collection); }
  catch (e) { console.error("[101-contratos-documento-manifesto] Erro ao salvar schema:", e); throw e; }

  console.log("[101-contratos-documento-manifesto] contratos_documento expandida com manifesto_documento.");
}, (app) => {
  const collection = app.findCollectionByNameOrId("contratos_documento");
  try { collection.fields.removeByName("manifesto_documento"); } catch (e) {}
  app.save(collection);
});
