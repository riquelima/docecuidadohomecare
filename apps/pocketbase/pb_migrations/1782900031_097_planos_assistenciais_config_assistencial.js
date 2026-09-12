/// <reference path="../pb_data/types.d.ts" />
// EPIC-OPS-001 — Implantação Automática do Paciente, Bloco A (fundação de
// dados). Ao ativar um Contrato, `criarPlanoDeAtivacaoWF` (workflowExecutor.js)
// deve copiar os campos da Avaliação Técnica (`estudos_comerciais.avaliacao_
// tecnica_*`, migration 091) para o Plano Assistencial do paciente — SEM
// redigitação. Esta migration só abre os campos de destino em
// `planos_assistenciais`; a cópia em si é feita no Bloco B (código do
// workflow), separado desta fundação de dados (mesmo padrão disciplinar já
// usado na Jornada Comercial: Bloco 1 = dado, Bloco 2 = lógica/UI).
//
// Mapeamento 1:1 com a Avaliação Técnica (decisão de arquitetura aprovada:
// campos diretos aqui, sem fragmentar em `plano_itens` — 1 registro por
// paciente, mais simples de auditar/exibir):
//   avaliacao_tecnica_tipo_atendimento        → tipo_atendimento
//   avaliacao_tecnica_escala                  → escala
//   avaliacao_tecnica_carga_horaria           → carga_horaria
//   avaliacao_tecnica_profissionais_necessarios → profissionais_necessarios
//   avaliacao_tecnica_equipamentos            → equipamentos
//   avaliacao_tecnica_insumos                 → insumos
//   avaliacao_tecnica_observacoes_clinicas    → observacoes_clinicas
// (`grau_complexidade` já existe na collection desde a migration 008 e já
// recebe `avaliacao_tecnica_complexidade` — não duplicado aqui.)
migrate((app) => {
  const collection = app.findCollectionByNameOrId("planos_assistenciais");

  const camposExistentes = new Set(collection.fields.map(f => f.name));
  const novoCampo = (def) => {
    if (camposExistentes.has(def.name)) {
      console.log(`[097-plano-config-assistencial] Campo '${def.name}' já existe, ignorando.`);
      return null;
    }
    return def;
  };

  const campos = [
    novoCampo({
      "id": "text_pa_tipo_atend", "name": "tipo_atendimento", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "text_pa_escala", "name": "escala", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "text_pa_carga_hor", "name": "carga_horaria", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "num_pa_profissionais", "name": "profissionais_necessarios", "type": "number",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "onlyInt": true, "min": 0, "max": null,
    }),
    novoCampo({
      "id": "text_pa_equip", "name": "equipamentos", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "text_pa_insumos", "name": "insumos", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "text_pa_obs_clin", "name": "observacoes_clinicas", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
  ].filter(Boolean);

  campos.forEach(campo => collection.fields.add(new Field(campo)));

  try { app.save(collection); }
  catch (e) { console.error("[097-plano-config-assistencial] Erro ao salvar schema:", e); throw e; }

  console.log(`[097-plano-config-assistencial] planos_assistenciais expandida com ${campos.length} campo(s).`);
}, (app) => {
  const collection = app.findCollectionByNameOrId("planos_assistenciais");
  [
    "tipo_atendimento", "escala", "carga_horaria", "profissionais_necessarios",
    "equipamentos", "insumos", "observacoes_clinicas",
  ].forEach(nome => { try { collection.fields.removeByName(nome); } catch (e) {} });
  app.save(collection);
});
