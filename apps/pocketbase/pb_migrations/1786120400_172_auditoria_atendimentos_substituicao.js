/// <reference path="../pb_data/types.d.ts" />
// BUGFIX-003 (07/08/2026) — Substituições Operacionais.
// Padrão de auditoria oficial do projeto (workflow_id/origem_execucao/
// executado_por/executado_em — ver visitas_tecnicas mig. 090, propostas
// mig. 093, contratos mig. 094, clientes/pacientes/planos_assistenciais/
// config_faturamento mig. 098) aplicado agora também a `atendimentos`.
//
// Motivação: o CERT-OPS-03C (07/08/2026) comprovou por execução real que o
// Processo Operacional não tinha NENHUMA rastreabilidade de "quem/quando/via
// qual workflow" alterou um atendimento — nem para geração de escala, nem
// para substituições. Esta migration é pré-requisito de código do
// BUGFIX-003 (persistência real do fluxo de Substituições com os dois modos
// definidos pelo PO — automático/assistido), que passa a preencher estes 4
// campos em toda substituição persistida pelo Workflow Engine.
migrate((app) => {
  const ORIGEM_EXECUCAO_VALUES = ["manual", "workflow", "isa", "api", "importacao"];
  const prefixoId = "at";

  const camposAuditoria = [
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
  ];

  const collection = app.findCollectionByNameOrId("atendimentos");
  const camposExistentes = new Set(collection.fields.map(f => f.name));

  const campos = camposAuditoria.filter(def => {
    if (camposExistentes.has(def.name)) {
      console.log(`[172-auditoria-atendimentos] atendimentos.${def.name} já existe, ignorando.`);
      return false;
    }
    return true;
  });

  campos.forEach(campo => collection.fields.add(new Field(campo)));

  try { app.save(collection); }
  catch (e) { console.error(`[172-auditoria-atendimentos] Erro ao salvar atendimentos:`, e); throw e; }

  console.log(`[172-auditoria-atendimentos] atendimentos expandida com ${campos.length} campo(s) de auditoria.`);
}, (app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");
  ["workflow_id", "origem_execucao", "executado_por", "executado_em"].forEach(nome => {
    try { collection.fields.removeByName(nome); } catch (e) {}
  });
  app.save(collection);
});
