/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-006 §6.1/§6.4 — Vínculo do Lead com o Modelo de Objetivo do
// Atendimento (Fase 2, Proposta Comercial).
//
// RETROCOMPATIBILIDADE (checkpoint do PO): todos os campos abaixo nascem
// OPCIONAIS (`required: false`) no schema — nenhum Lead existente é
// invalidado por esta migration. A obrigatoriedade do Objetivo é regra de
// APLICAÇÃO, aplicada somente no momento de criar/emitir uma Proposta
// (SDP-PO-005 REV01 §3.1: "Obrigatório antes de criar/emitir a Proposta"),
// nunca no salvamento do Lead nem retroativamente sobre registros antigos.
migrate((app) => {
  const leads = app.findCollectionByNameOrId("leads");
  const modelosObjetivo = app.findCollectionByNameOrId("modelos_objetivo_atendimento");

  const addField = (def) => { if (!leads.fields.getByName(def.name)) leads.fields.add(new Field(def)); };

  // Relation para a VERSÃO específica do modelo escolhido (SDP-PO-005 REV01
  // §3.1: "Valor salvo no Lead: identificador e versão do modelo
  // selecionado" — a relation aponta para a linha-versão exata, não só para
  // a família/código, preservando a seleção mesmo se uma versão nova for
  // publicada depois).
  addField({
    "id": "rel_ld_objetivo", "name": "objetivo_atendimento_id", "type": "relation",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "cascadeDelete": false, "collectionId": modelosObjetivo.id, "maxSelect": 1, "minSelect": 0, "displayFields": [],
  });

  // Espelho redundante da versão no momento da seleção — leitura rápida sem
  // expand, e resiliente a qualquer futura mudança de `versao` na linha
  // relacionada (não deveria mudar, já que cada versão é uma linha própria,
  // mas o campo garante auditoria explícita mesmo assim).
  addField({
    "id": "num_ld_objetivo_versao", "name": "objetivo_atendimento_versao", "type": "number",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "max": null, "min": 1, "onlyInt": true,
  });

  // Complemento do objetivo — exclusivo de OUTRO_ESTRUTURADO (SDP-PO-006
  // §6.4): "salvar o complemento no Lead, nunca no PDF ou no template
  // final".
  addField({
    "id": "text_ld_objetivo_complemento", "name": "objetivo_atendimento_complemento", "type": "text",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
  });

  // Auditoria da validação comercial do complemento (§6.4: "auditar autor,
  // data e conteúdo aprovado"; "conteúdo aprovado" é o próprio
  // `objetivo_atendimento_complemento` no momento da validação — não
  // duplicado em campo separado para não criar uma segunda fonte de
  // verdade do texto).
  addField({
    "id": "text_ld_objetivo_compl_valid_por", "name": "objetivo_atendimento_complemento_validado_por", "type": "text",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "",
  });
  addField({
    "id": "date_ld_objetivo_compl_valid_em", "name": "objetivo_atendimento_complemento_validado_em", "type": "date",
    "required": false, "presentable": false, "system": false, "hidden": false,
    "max": "", "min": "",
  });

  app.save(leads);
  console.log("[184] leads: campos de Objetivo do Atendimento adicionados (todos opcionais — retrocompatível).");
}, (app) => {
  const leads = app.findCollectionByNameOrId("leads");
  ["rel_ld_objetivo", "num_ld_objetivo_versao", "text_ld_objetivo_complemento",
   "text_ld_objetivo_compl_valid_por", "date_ld_objetivo_compl_valid_em"]
    .forEach((id) => { try { leads.fields.removeById(id); } catch (e) { /* idempotente */ } });
  app.save(leads);
});
