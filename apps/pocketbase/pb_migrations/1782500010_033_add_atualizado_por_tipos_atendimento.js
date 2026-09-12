/// <reference path="../pb_data/types.d.ts" />
/**
 * Migration 033 — TASK-OPS-001A: rastreabilidade de auditoria no Motor de Escalas
 *
 * Adiciona `atualizado_por` (texto livre) à collection `tipos_atendimento`,
 * seguindo o mesmo padrão já usado por `criado_por` em outras collections
 * (contratos, propostas, planos_assistenciais, config_faturamento, etc.):
 * campo de texto simples, não relation, preenchido pela aplicação no momento
 * do save. Necessário para exibir "Responsável pela alteração" na listagem
 * administrativa do Motor de Escalas.
 *
 * "Data da última alteração" usa o campo nativo `updated` do PocketBase
 * (automático em toda collection) — não requer novo campo.
 */

migrate((app) => {
  const collection = app.findCollectionByNameOrId('tipos_atendimento');

  if (!collection.fields.getByName('atualizado_por')) {
    collection.fields.add(new Field({
      name: 'atualizado_por',
      type: 'text',
      required: false,
      max: 200,
    }));
    app.save(collection);
    console.log('[033] tipos_atendimento.atualizado_por adicionado.');
  } else {
    console.log('[033] tipos_atendimento.atualizado_por já existia — nada a fazer.');
  }

}, (app) => {
  const collection = app.findCollectionByNameOrId('tipos_atendimento');
  const campo = collection.fields.getByName('atualizado_por');
  if (campo) {
    collection.fields.removeById(campo.id);
    app.save(collection);
  }
});
