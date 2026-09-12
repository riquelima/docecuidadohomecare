/// <reference path="../pb_data/types.d.ts" />
// BIBLIOTECA CORPORATIVA DOCUMENTAL — evolução do schema (aditiva).
//
// A "Biblioteca de Componentes" (migrations 103/104) passa a ser
// oficialmente entendida como a BIBLIOTECA CORPORATIVA DOCUMENTAL: o
// repositório único de componentes reutilizáveis de toda a plataforma
// (Propostas, Contratos, Aditivos, Distratos, Atas, PAD, Evoluções,
// Relatórios, Memorandos, RH, Financeiro, Administrativo, ISA). Decisão do
// usuário (2026-07-12): daqui pra frente, nenhum componente reutilizável
// deve nascer direto num Template — sempre nasce aqui (ver ADR-008).
//
// Esta migration é 100% aditiva sobre `componentes_documentais` — nenhum
// campo das migrations 103/104 é alterado, renomeado ou removido.
// Precondição verificada antes de escrever esta migration: a collection
// está vazia (nenhum componente foi criado ainda), por isso `codigo` pode
// nascer `required + único` sem precisar de backfill.
//
// Campos novos:
//   - codigo (obrigatório, único): código funcional legível — CLA-001,
//     TAB-015, HDR-001, etc. Gerado automaticamente pelo service
//     (componentesDocumentaisService.gerarCodigo), editável manualmente só
//     por admin. Usado por auditoria/documentação/ISA/suporte/APIs futuras.
//   - descricao_funcional: texto livre para a ISA localizar componentes
//     semanticamente (ex.: "Cláusula de reajuste anual pelo IPCA").
//   - conteudo_texto: extração literal (não semântica) de `conteudo_html`,
//     SEMPRE regenerada pelo service sempre que `conteudo_html` muda —
//     nunca editada manualmente pela UI. Separação conceitual proposital
//     entre conteúdo renderizado (conteudo_html) e conteúdo indexável
//     (conteudo_texto), preparando o terreno para busca semântica/
//     embeddings/integração futura com a ISA, sem implementar nada disso
//     ainda.
//   - aplicavel_em (json, array de tipos de documento): filtra em quais
//     tipos de documento o componente pode ser inserido. REGRA OFICIAL:
//     null ou array vazio = disponível para TODOS os tipos — nunca oculta
//     componente antigo por ausência do campo (aplicada no service, não no
//     schema).
//   - obrigatorio (bool): quando true, o componente não pode ser desativado
//     sem confirmação administrativa extra (aplicado na UI, Bloco 5) — não
//     bloqueia remoção de documento nenhum ainda (regra futura).
//   - depends_on (json, array de IDs de outros componentes): sugestão de
//     relacionamento apenas — NÃO bloqueia inserção, NÃO valida ciclos
//     nesta fase (limitação conhecida, documentada na ADR-008).
//   - versao_minima_template / versao_maxima_template (number): preparação
//     estrutural para compatibilidade com evoluções futuras dos Modelos
//     Jurídicos — sem validação nenhuma implementada ainda.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("componentes_documentais");
  const camposExistentes = new Set(collection.fields.map(f => f.name));

  const novoCampo = (def) => {
    if (camposExistentes.has(def.name)) {
      console.log(`[105-biblioteca-corporativa] Campo '${def.name}' já existe, ignorando.`);
      return null;
    }
    return def;
  };

  const campos = [
    novoCampo({
      "id": "text_compdoc_codigo", "name": "codigo", "type": "text",
      "required": true, "presentable": true, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 20, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "text_compdoc_desc_func", "name": "descricao_funcional", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "text_compdoc_conteudo_texto", "name": "conteudo_texto", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "json_compdoc_aplicavel_em", "name": "aplicavel_em", "type": "json",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSize": 20000,
    }),
    novoCampo({
      "id": "bool_compdoc_obrigatorio", "name": "obrigatorio", "type": "bool",
      "required": false, "presentable": true, "system": false, "hidden": false,
    }),
    novoCampo({
      "id": "json_compdoc_depends_on", "name": "depends_on", "type": "json",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSize": 20000,
    }),
    novoCampo({
      "id": "number_compdoc_versao_min_tpl", "name": "versao_minima_template", "type": "number",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "max": null, "min": 1, "onlyInt": true,
    }),
    novoCampo({
      "id": "number_compdoc_versao_max_tpl", "name": "versao_maxima_template", "type": "number",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "max": null, "min": 1, "onlyInt": true,
    }),
  ].filter(Boolean);

  campos.forEach(campo => collection.fields.add(new Field(campo)));

  // Índice único de código funcional — só é seguro porque a collection está
  // vazia nesta migration (verificado na auditoria, Bloco 1 desta frente).
  const indexesExistentes = new Set(collection.indexes || []);
  const idxCodigo = "CREATE UNIQUE INDEX `idx_compdoc_codigo` ON `componentes_documentais` (`codigo`)";
  if (![...indexesExistentes].some(i => i.includes("idx_compdoc_codigo"))) {
    collection.indexes = [...(collection.indexes || []), idxCodigo];
  }

  try { app.save(collection); }
  catch (e) { console.error("[105-biblioteca-corporativa] Erro ao salvar schema:", e); throw e; }

  console.log(`[105-biblioteca-corporativa] componentes_documentais: ${campos.length} campo(s) novo(s) + índice único de código.`);
}, (app) => {
  const collection = app.findCollectionByNameOrId("componentes_documentais");

  collection.indexes = (collection.indexes || []).filter(i => !i.includes("idx_compdoc_codigo"));

  [
    "codigo", "descricao_funcional", "conteudo_texto", "aplicavel_em",
    "obrigatorio", "depends_on", "versao_minima_template", "versao_maxima_template",
  ].forEach(nome => { try { collection.fields.removeByName(nome); } catch (e) {} });

  app.save(collection);
});
