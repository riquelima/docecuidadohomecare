/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-013 — rodada 17 (pedido direto do PO, 13/08/2026): separação
// definitiva PRODUTO × EMPRESA na identidade.
//
// CAUSA RAIZ (histórico completo): `organization_settings.trade_name`
// (Nome Fantasia) era um campo de DUPLO PROPÓSITO — alimentava ao mesmo
// tempo (a) o cabeçalho da Sidebar (que o PO quer exibindo o nome do
// SISTEMA, "Salutis Care OS") e (b) a marca documental (`{{empresa.nome}}`
// nas propostas, que exige o nome fantasia REAL da empresa). Não havia
// valor que satisfizesse os dois ao mesmo tempo: com "Salutis Care OS" no
// campo, o nome do produto vazava para os documentos (rodadas 10-14); com
// "Doce Cuidado Home Care" (migration 196), a Sidebar perdeu o nome do
// sistema. Agravante: o botão "Restaurar padrão" da tela de Identidade
// gravava PLATFORM_NAME no próprio trade_name — foi assim que o dado foi
// contaminado originalmente (BRAND-005).
//
// SOLUÇÃO: campo próprio `system_name` ("Nome do Sistema") —
//   · Sidebar (cabeçalho) ← system_name (fallback: nome do produto);
//   · Documentos          ← trade_name (nome fantasia real, intocado).
// Semeado com "Salutis Care OS" (o valor que o PO quer ver na Sidebar)
// apenas quando vazio — idempotente por comparação de valor.
migrate((app) => {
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
    console.log('[197] campo system_name criado em organization_settings.');
  } else {
    console.log('[197] campo system_name já existe (idempotente).');
  }

  // Seed: nome do sistema desta instalação (só quando vazio).
  const NOME_SISTEMA = 'Salutis Care OS';
  const linhas = arrayOf(new DynamicModel({ id: '', system_name: '' }));
  app.db().newQuery('SELECT id, system_name FROM organization_settings').all(linhas);
  let n = 0;
  for (const org of linhas) {
    if (org.system_name && org.system_name.trim() !== '') continue; // já definido pelo admin
    app.db().newQuery('UPDATE organization_settings SET system_name = {:v} WHERE id = {:id}')
      .bind({ v: NOME_SISTEMA, id: org.id }).execute();
    n += 1;
  }
  console.log(`[197] ${n} organização(ões) com Nome do Sistema semeado.`);
}, (app) => {
  // Rollback: remove o campo (o dado do seed vai junto — comportamento
  // padrão de remoção de coluna; trade_name nunca é tocado por esta
  // migration, em nenhuma direção).
  const col = app.findCollectionByNameOrId('organization_settings');
  const f = col.fields.getByName('system_name');
  if (f) {
    col.fields.removeById(f.id);
    app.save(col);
  }
});
