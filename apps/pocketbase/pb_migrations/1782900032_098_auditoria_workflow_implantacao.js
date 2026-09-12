/// <reference path="../pb_data/types.d.ts" />
// EPIC-OPS-001 — Implantação Automática do Paciente, Bloco A (fundação de
// dados). Padrão de auditoria oficial do projeto (workflow_id/origem_execucao/
// executado_por/executado_em — ver visitas_tecnicas mig. 090, propostas mig.
// 093, contratos mig. 094) aplicado às 4 collections que a Implantação
// Automática cria/atualiza e que hoje não têm nenhuma rastreabilidade de
// "quem/quando/via qual workflow": clientes, pacientes, planos_assistenciais,
// config_faturamento. Preparação para ISA — nenhuma lógica de IA aqui, só
// estrutura. `origem_execucao` já nasce com o enum final (não o legado
// ["manual","sistema","isa"]) — evita uma migration de ajuste futura.
migrate((app) => {
  const ORIGEM_EXECUCAO_VALUES = ["manual", "workflow", "isa", "api", "importacao"];

  const camposAuditoria = (prefixoId) => ([
    {
      "id": `text_${prefixoId}_wf_id`, "name": "workflow_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    },
    {
      "id": `select_${prefixoId}_origem_exec`, "name": "origem_execucao", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ORIGEM_EXECUCAO_VALUES,
    },
    {
      "id": `text_${prefixoId}_exec_por`, "name": "executado_por", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    },
    {
      "id": `date_${prefixoId}_exec_em`, "name": "executado_em", "type": "date",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "max": "", "min": "",
    },
  ]);

  const alvos = [
    { collectionName: "clientes", prefixoId: "cl" },
    { collectionName: "pacientes", prefixoId: "pc" },
    { collectionName: "planos_assistenciais", prefixoId: "pa" },
    { collectionName: "config_faturamento", prefixoId: "cf" },
  ];

  alvos.forEach(({ collectionName, prefixoId }) => {
    const collection = app.findCollectionByNameOrId(collectionName);
    const camposExistentes = new Set(collection.fields.map(f => f.name));

    const campos = camposAuditoria(prefixoId).filter(def => {
      if (camposExistentes.has(def.name)) {
        console.log(`[098-auditoria-implantacao] ${collectionName}.${def.name} já existe, ignorando.`);
        return false;
      }
      return true;
    });

    campos.forEach(campo => collection.fields.add(new Field(campo)));

    try { app.save(collection); }
    catch (e) { console.error(`[098-auditoria-implantacao] Erro ao salvar ${collectionName}:`, e); throw e; }

    console.log(`[098-auditoria-implantacao] ${collectionName} expandida com ${campos.length} campo(s) de auditoria.`);
  });
}, (app) => {
  ["clientes", "pacientes", "planos_assistenciais", "config_faturamento"].forEach(collectionName => {
    const collection = app.findCollectionByNameOrId(collectionName);
    ["workflow_id", "origem_execucao", "executado_por", "executado_em"].forEach(nome => {
      try { collection.fields.removeByName(nome); } catch (e) {}
    });
    app.save(collection);
  });
});
