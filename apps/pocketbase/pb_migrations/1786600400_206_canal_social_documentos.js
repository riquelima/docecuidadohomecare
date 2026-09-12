/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-014 — canal social institucional no rodapé documental.
//
// Decisão do PO de 15/08/2026 (5ª rodada de refino): o rodapé passa a listar
// o perfil social da empresa junto com e-mail, telefone e site.
//
// O dado não existia em lugar nenhum. Ele PODERIA ter sido escrito direto no
// renderizador — é uma string só —, e teria sido a terceira vez neste projeto
// que um dado institucional vira literal dentro de um template: foi assim que
// o rodapé legado acabou com o endereço da empresa cravado numa migration
// (116), impossível de alterar pela interface e divergente do cadastro.
//
// Por isso o campo entra em `organization_settings`, ao lado de email/phone/
// site, e o documento apenas o lê. Trocar o perfil passa a ser edição de
// cadastro, não deploy.
//
// IDEMPOTENTE em duas dimensões: só cria o campo se ele não existir, e só
// grava o valor se ele estiver vazio — reexecutar não sobrescreve um perfil
// que o PO tenha corrigido pela interface depois.

const PERFIL = '@homecaredocecuidado';

migrate((app) => {
  const colecao = app.findCollectionByNameOrId('organization_settings');

  const existentes = new Set(colecao.fields.map((f) => f.name));
  if (!existentes.has('social_instagram')) {
    colecao.fields.add(new Field({
      id: 'text_org_social_ig',
      name: 'social_instagram',
      type: 'text',
      required: false,
      presentable: false,
      system: false,
      hidden: false,
      autogeneratePattern: '',
      min: 0,
      max: 100,
      pattern: '',
    }));
    app.save(colecao);
    console.log('[206] campo social_instagram criado em organization_settings.');
  } else {
    console.log('[206] campo social_instagram já existe, nada a criar.');
  }

  let registro = null;
  try {
    registro = app.findFirstRecordByFilter('organization_settings', 'slug = {:s}', { s: 'main' });
  } catch (e) {
    registro = null;
  }
  if (!registro) {
    console.log('[206] registro main ausente — nada a preencher.');
    return;
  }

  // Leitura por SQL cru com COALESCE: o DynamicModel do JSVM tipa a coluna
  // pelo valor inicial e o driver recusa converter NULL para string. Um campo
  // recém-criado é NULL em todas as linhas — ou seja, o caso normal desta
  // migration é justamente o que quebraria sem o COALESCE (foi assim que a
  // 205 abortou na primeira execução).
  const linha = new DynamicModel({ social_instagram: '' });
  app.db().newQuery("SELECT COALESCE(social_instagram, '') AS social_instagram FROM organization_settings WHERE id = {:id}")
    .bind({ id: registro.id }).one(linha);

  if (String(linha.social_instagram || '').trim()) {
    console.log('[206] perfil social já preenchido, preservado.');
    return;
  }

  app.db().newQuery('UPDATE organization_settings SET social_instagram = {:v} WHERE id = {:id}')
    .bind({ v: PERFIL, id: registro.id }).execute();
  console.log(`[206] perfil social gravado: ${PERFIL}`);
}, (app) => {
  // down(): devolve o campo ao estado vazio, mas NÃO remove a coluna — outras
  // migrations posteriores podem tê-la assumido, e derrubar coluna é a única
  // operação daqui que perderia dado que o PO tenha digitado.
  try {
    const registro = app.findFirstRecordByFilter('organization_settings', 'slug = {:s}', { s: 'main' });
    const linha = new DynamicModel({ social_instagram: '' });
    app.db().newQuery("SELECT COALESCE(social_instagram, '') AS social_instagram FROM organization_settings WHERE id = {:id}")
      .bind({ id: registro.id }).one(linha);
    if (String(linha.social_instagram || '').trim() !== PERFIL) return;
    app.db().newQuery("UPDATE organization_settings SET social_instagram = '' WHERE id = {:id}")
      .bind({ id: registro.id }).execute();
    console.log('[206][down] perfil social limpo.');
  } catch (e) {
    console.log('[206][down] nada a desfazer: ' + e);
  }
});
