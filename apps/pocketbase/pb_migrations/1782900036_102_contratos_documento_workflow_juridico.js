/// <reference path="../pb_data/types.d.ts" />
// EPIC-CTR-001 — Sistema de Gestão Contratual, Bloco D.7 (Workflow Jurídico).
//
// Conclui o ciclo de PREPARAÇÃO do Documento Vivo antes do envio para
// assinatura — fica inteiramente dentro de `contratos_documento`, sem tocar
// `contratos.status` (nível de negócio do Contrato, migration 056, que
// continua rascunho/enviado/assinado/vigente/suspenso/encerrado, inalterado)
// nem o DocumentEngine/Theme/Versionamento (Blocos C/D/D.5/D.6).
//
// 1. `status`: amplia o enum existente (["rascunho","congelado"], migration
//    099) para as 8 etapas do fluxo operacional de revisão. Os dois valores
//    atuais continuam válidos — ampliação aditiva, nenhum dado existente
//    perde sentido (rascunho segue sendo o início, congelado o fim).
// 2. `historico_transicoes` (json): array de
//    { de, para, usuario, data_hora, origem, observacoes } — cada mudança de
//    estado, append-only (nunca sobrescreve, mesmo espírito das versões em
//    contratos_documento_versoes).
// 3. `aprovacoes_internas` (json): array de
//    { area, status, responsavel, data, observacao } — seed inicial com as
//    4 áreas (comercial/juridico/financeiro/coordenacao) em "pendente",
//    escrito pelo Service na primeira leitura (ver contratoDocumentoService.js
//    `obterAprovacoes`), não aqui na migration — mantém o padrão já usado em
//    `obterRevisao` (Bloco D.6): defaults calculados em runtime, nunca
//    hardcoded no schema.
//
// Por que migration (e não reaproveitar `manifesto_documento` como no D.6):
// aqui os dados são o motor central do bloco (não "metadado de revisão"),
// merecem campo de primeira classe — índice/filtro futuro por status fica
// mais simples, e evita misturar responsabilidades dentro de um JSON que já
// serve a outro propósito (origem do documento).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("contratos_documento");
  const camposExistentes = new Set(collection.fields.map(f => f.name));

  const statusField = collection.fields.find(f => f.name === "status");
  if (statusField) {
    statusField.values = [
      "rascunho",
      "em_revisao_comercial",
      "em_revisao_juridica",
      "aprovado",
      "pronto_para_envio",
      "enviado",
      "assinado",
      "congelado",
    ];
  } else {
    console.warn("[102-ctrdoc-workflow-juridico] Campo 'status' não encontrado — pulando ampliação do enum.");
  }

  const novoCampo = (def) => {
    if (camposExistentes.has(def.name)) {
      console.log(`[102-ctrdoc-workflow-juridico] Campo '${def.name}' já existe, ignorando.`);
      return null;
    }
    return def;
  };

  const campos = [
    novoCampo({
      "id": "json_ctrdoc_hist_transicoes", "name": "historico_transicoes", "type": "json",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSize": 2000000,
    }),
    novoCampo({
      "id": "json_ctrdoc_aprovacoes", "name": "aprovacoes_internas", "type": "json",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "maxSize": 2000000,
    }),
  ].filter(Boolean);

  campos.forEach(campo => collection.fields.add(new Field(campo)));

  try { app.save(collection); }
  catch (e) { console.error("[102-ctrdoc-workflow-juridico] Erro ao salvar schema:", e); throw e; }

  console.log(`[102-ctrdoc-workflow-juridico] contratos_documento: status ampliado + ${campos.length} campo(s) novo(s).`);
}, (app) => {
  const collection = app.findCollectionByNameOrId("contratos_documento");

  const statusField = collection.fields.find(f => f.name === "status");
  if (statusField) {
    statusField.values = ["rascunho", "congelado"];
  }

  ["historico_transicoes", "aprovacoes_internas"].forEach(nome => {
    try { collection.fields.removeByName(nome); } catch (e) {}
  });

  app.save(collection);
});
