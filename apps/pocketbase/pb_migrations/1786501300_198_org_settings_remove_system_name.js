/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-013 — rodada 18 (decisão final do PO, 13/08/2026): o nome exibido
// no cabeçalho da Sidebar é o nome do SISTEMA e é FIXO (PLATFORM_NAME em
// branding.js) — não é um dado configurável. O campo `system_name` criado
// pela migration 197 (rodada 17) tornou-se desnecessário e é removido aqui.
//
// Idempotente nos dois sentidos: se a 197 nunca rodou nesta base (o PO não
// reiniciou entre as rodadas 17 e 18), o campo não existe e esta migration
// é um no-op; se rodou, o campo (e o seed) são removidos. O Nome Fantasia
// (trade_name) não é tocado em nenhum caso — permanece como identidade da
// EMPRESA nos documentos.
migrate((app) => {
  const col = app.findCollectionByNameOrId('organization_settings');
  const f = col.fields.getByName('system_name');
  if (f) {
    col.fields.removeById(f.id);
    app.save(col);
    console.log('[198] campo system_name removido (nome do sistema é fixo no produto).');
  } else {
    console.log('[198] campo system_name não existe — nada a fazer (idempotente).');
  }
}, (app) => {
  // Rollback: recria o campo vazio (mesma definição da 197, sem seed).
  const col = app.findCollectionByNameOrId('organization_settings');
  if (!col.fields.getByName('system_name')) {
    col.fields.add(new Field({
      id: 'text_org_system_name',
      name: 'system_name',
      type: 'text',
      required: false,
      presentable: false,
      system: false,
      hidden: false,
      autogeneratePattern: '',
      min: 0,
      max: 200,
      pattern: '',
    }));
    app.save(col);
  }
});
