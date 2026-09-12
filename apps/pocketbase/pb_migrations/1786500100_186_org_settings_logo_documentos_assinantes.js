/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 (rodada multicenário) — Checkpoint D, itens 1/2/9/10:
// branding documental independente + assinantes institucionais.
//
// 1. `logo_documentos` (text): referência do "Logo para Documentos",
//    SEPARADO do `logo` (Logo Principal, usado pela interface). A partir
//    desta rodada, TODA geração de documento resolve a marca exclusivamente
//    por `logo_documentos` (`resolverMarcaDocumental`, wiring
//    `documentos-sdp/marca-organizacao`): sem ele, a geração/exportação é
//    BLOQUEADA com aviso — nunca há fallback para o Logo Principal nem para
//    a logo do produto (`Salutis Care OS`, que continua permitida SOMENTE
//    como fallback da interface/Sidebar).
//    SEM SEED (regra aprovada pelo PO): o campo nasce e permanece VAZIO
//    até o usuário configurar conscientemente o ativo documental via
//    upload em Configurações — nenhuma cópia do Logo Principal, nenhum
//    fallback, bloqueio ativo até a configuração.
//
// 2. `assinantes_institucionais` (json): quem assina documentos PELA
//    organização (validação institucional). Seed com os dois assinantes
//    definidos pelo PO para a Proposta Comercial:
//      Fernanda — Enfermeira | Diretora Técnica
//      William  — Diretor Comercial
//    É DADO da organização (por isso vive em organization_settings, nunca
//    hardcoded em template/código — mesma razão pela qual a árvore usa
//    "Sobre a Prestadora de Serviços" e não o nome real da marca).
//
// Idempotente: só adiciona campo/valor quando ainda não existe.
migrate((app) => {
  const col = app.findCollectionByNameOrId('organization_settings');

  if (!col.fields.getByName('logo_documentos')) {
    col.fields.add(new Field({
      id: 'text_org_logo_docs',
      name: 'logo_documentos',
      type: 'text',
      required: false,
      presentable: false,
      system: false,
      hidden: false,
      autogeneratePattern: '',
      min: 0,
      max: 500,
      pattern: '',
    }));
  }
  if (!col.fields.getByName('assinantes_institucionais')) {
    col.fields.add(new Field({
      id: 'json_org_assinantes',
      name: 'assinantes_institucionais',
      type: 'json',
      required: false,
      presentable: false,
      system: false,
      hidden: false,
      maxSize: 4096,
    }));
  }
  app.save(col);

  // Seeds — via SQL cru (leitura de campo json/texto por record.get() é
  // não-confiável neste JSVM; causa raiz documentada na migration 185).
  // COALESCE: colunas recém-adicionadas vêm NULL — o scan de DynamicModel
  // para string não aceita NULL ("converting NULL to string is unsupported").
  const linhas = arrayOf(new DynamicModel({ id: '', logo: '', logo_documentos: '', assinantes_institucionais: '' }));
  app.db().newQuery(
    "SELECT id, COALESCE(logo, '') AS logo, COALESCE(logo_documentos, '') AS logo_documentos, "
    + "COALESCE(assinantes_institucionais, '') AS assinantes_institucionais FROM organization_settings",
  ).all(linhas);
  const ASSINANTES_SEED = JSON.stringify([
    { nome: 'Fernanda', papel: 'Enfermeira | Diretora Técnica' },
    { nome: 'William', papel: 'Diretor Comercial' },
  ]);
  for (const l of linhas) {
    // CORREÇÃO DO PO (auditoria multicenário): NENHUM seed automático de
    // `logo_documentos` — a regra aprovada é: campo documental vazio
    // permanece vazio; nenhum fallback para o Logo Principal nem para o
    // logo do produto; o usuário configura conscientemente o ativo
    // documental (upload em Configurações). A versão anterior desta
    // migration copiava `logo` → `logo_documentos`; a migration 188 limpa
    // qualquer valor que tenha sido semeado automaticamente por ela.
    const assinantesAtuais = String(l.assinantes_institucionais || '').trim();
    if (!assinantesAtuais || assinantesAtuais === 'null' || assinantesAtuais === '[]' || assinantesAtuais === '""') {
      app.db().newQuery('UPDATE organization_settings SET assinantes_institucionais = {:v} WHERE id = {:id}')
        .bind({ v: ASSINANTES_SEED, id: l.id }).execute();
      console.log(`[186] organization_settings ${l.id}: assinantes_institucionais semeados (Fernanda/William).`);
    }
  }
}, (app) => {
  const col = app.findCollectionByNameOrId('organization_settings');
  const f1 = col.fields.getByName('logo_documentos');
  if (f1) col.fields.removeById(f1.id);
  const f2 = col.fields.getByName('assinantes_institucionais');
  if (f2) col.fields.removeById(f2.id);
  app.save(col);
});
