/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-003 — Jornada Comercial Guiada, Bloco 1 (Fundação de dados).
//
// `estudos_comerciais.avaliacao_inicial` (JSON, migration 034) nunca foi
// preenchido por nenhum formulário real — é um placeholder morto (confirmado
// por investigação: `EstudoComercialFormModal` é deliberadamente mínimo, só
// identificação). Esta migration NÃO remove o JSON legado (evita quebrar
// quem já lê esse campo), mas adiciona os campos REAIS da Avaliação Técnica
// pedidos pelo usuário, como campos de primeira classe — para alimentar
// Proposta/Contrato sem redigitação.
//
// DECISÃO DE ARQUITETURA (diretriz do usuário, 2026-07-11): Avaliação
// Técnica é a CONTINUAÇÃO da Visita Técnica, não um processo separado —
// por isso `visita_tecnica_id` é o vínculo de origem dos dados.
//
// AUDITORIA / PREPARAÇÃO ISA: mesmos 4 campos de rastreabilidade usados em
// `visitas_tecnicas` (ver 1782900024_090) — workflow_id, origem_execucao,
// executado_por, executado_em — aplicados aqui com prefixo `avaliacao_` para
// não colidir com os equivalentes que já existem/existirão em outras etapas.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("estudos_comerciais");
  const visitas = app.findCollectionByNameOrId("visitas_tecnicas");

  const camposExistentes = new Set(collection.fields.map(f => f.name));
  const novoCampo = (def) => {
    if (camposExistentes.has(def.name)) {
      console.log(`[091-avaliacao-tecnica] Campo '${def.name}' já existe, ignorando.`);
      return null;
    }
    return def;
  };

  const campos = [
    novoCampo({
      "id": "rel_ec_visita", "name": "visita_tecnica_id", "type": "relation",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "cascadeDelete": false, "collectionId": visitas.id, "maxSelect": 1, "minSelect": 0, "displayFields": [],
    }),
    novoCampo({
      "id": "select_ec_at_status", "name": "avaliacao_tecnica_status", "type": "select",
      "required": false, "presentable": true, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["pendente", "em_andamento", "concluida"],
    }),
    novoCampo({
      "id": "text_ec_at_tipo_atend", "name": "avaliacao_tecnica_tipo_atendimento", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "select_ec_at_complex", "name": "avaliacao_tecnica_complexidade", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["baixa", "media", "alta"],
    }),
    novoCampo({
      "id": "text_ec_at_escala", "name": "avaliacao_tecnica_escala", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "num_ec_at_profissionais", "name": "avaliacao_tecnica_profissionais_necessarios", "type": "number",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "onlyInt": true, "min": 0, "max": null,
    }),
    novoCampo({
      "id": "text_ec_at_carga", "name": "avaliacao_tecnica_carga_horaria", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "text_ec_at_servicos", "name": "avaliacao_tecnica_servicos_adicionais", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "text_ec_at_equip", "name": "avaliacao_tecnica_equipamentos", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "text_ec_at_insumos", "name": "avaliacao_tecnica_insumos", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "text_ec_at_obs_clin", "name": "avaliacao_tecnica_observacoes_clinicas", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    // ── Auditoria / preparação ISA ──
    novoCampo({
      "id": "text_ec_at_workflow_id", "name": "avaliacao_tecnica_workflow_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "select_ec_at_origem_exec", "name": "avaliacao_tecnica_origem_execucao", "type": "select",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSelect": 1, "values": ["manual", "sistema", "isa"],
    }),
    novoCampo({
      "id": "text_ec_at_exec_por", "name": "avaliacao_tecnica_executado_por", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
    }),
    novoCampo({
      "id": "date_ec_at_exec_em", "name": "avaliacao_tecnica_executado_em", "type": "date",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "max": "", "min": "",
    }),
  ].filter(Boolean);

  campos.forEach(campo => collection.fields.add(new Field(campo)));

  try { app.save(collection); }
  catch (e) { console.error("[091-avaliacao-tecnica] Erro ao salvar schema:", e); throw e; }

  console.log(`[091-avaliacao-tecnica] estudos_comerciais expandida com ${campos.length} campo(s) de Avaliação Técnica.`);
}, (app) => {
  const collection = app.findCollectionByNameOrId("estudos_comerciais");
  [
    "visita_tecnica_id", "avaliacao_tecnica_status", "avaliacao_tecnica_tipo_atendimento",
    "avaliacao_tecnica_complexidade", "avaliacao_tecnica_escala", "avaliacao_tecnica_profissionais_necessarios",
    "avaliacao_tecnica_carga_horaria", "avaliacao_tecnica_servicos_adicionais", "avaliacao_tecnica_equipamentos",
    "avaliacao_tecnica_insumos", "avaliacao_tecnica_observacoes_clinicas", "avaliacao_tecnica_workflow_id",
    "avaliacao_tecnica_origem_execucao", "avaliacao_tecnica_executado_por", "avaliacao_tecnica_executado_em",
  ].forEach(nome => { try { collection.fields.removeByName(nome); } catch (e) {} });
  app.save(collection);
});
