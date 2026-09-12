/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 — correção 5 da auditoria do PO: `Logo para Documentos` deixa
// de ser um campo textual de URL e passa a ser um ATIVO gerenciado por
// upload na tela de Configurações:
//
//   - `logo_documentos_arquivo` (file, até 2 arquivos): o ativo documental
//     enviado pelo usuário (SVG ou PNG transparente) e, quando a origem é
//     SVG, a VARIANTE PNG rasterizada no upload (adequada ao DOCX — o Word
//     não renderiza SVG de forma confiável).
//   - `logo_documentos_png` (text): referência (URL servida pelo backend)
//     da variante PNG para a porta DOCX. Vazio quando a origem já é PNG.
//
// O campo `logo_documentos` (text, migration 186) continua sendo a
// REFERÊNCIA canônica consumida por `resolverMarcaDocumental` — a tela de
// upload o preenche com a URL servida do arquivo enviado (nunca data-URI —
// anti-padrão migs 077/085) e o limpa na remoção. Nenhum fallback, nenhum
// seed: a configuração é sempre consciente.
migrate((app) => {
  const col = app.findCollectionByNameOrId('organization_settings');

  if (!col.fields.getByName('logo_documentos_arquivo')) {
    col.fields.add(new Field({
      id: 'file_org_logo_docs',
      name: 'logo_documentos_arquivo',
      type: 'file',
      required: false,
      presentable: false,
      system: false,
      hidden: false,
      maxSelect: 2,
      maxSize: 2097152, // 2MB por arquivo — logo documental tratado
      mimeTypes: ['image/svg+xml', 'image/png'],
      thumbs: [],
      protected: false,
    }));
  }
  if (!col.fields.getByName('logo_documentos_png')) {
    col.fields.add(new Field({
      id: 'text_org_logo_docs_png',
      name: 'logo_documentos_png',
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
  app.save(col);
}, (app) => {
  const col = app.findCollectionByNameOrId('organization_settings');
  const f1 = col.fields.getByName('logo_documentos_arquivo');
  if (f1) col.fields.removeById(f1.id);
  const f2 = col.fields.getByName('logo_documentos_png');
  if (f2) col.fields.removeById(f2.id);
  app.save(col);
});
