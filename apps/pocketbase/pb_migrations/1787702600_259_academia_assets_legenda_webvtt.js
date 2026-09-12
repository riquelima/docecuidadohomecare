/// <reference path="../pb_data/types.d.ts" />
//
// [259] academia_assets.legenda — o arquivo WebVTT do vídeo.
//
// POR QUE ESTE CAMPO EXISTE
// -------------------------
// A produção audiovisual da Academia passou a emitir um `captions.vtt` por
// vídeo, com tempos derivados da contagem de quadros da captura (não do
// relógio) — ver `docs/academia/VIDEO_CAPTURE_BASELINE.md` §5. Sem um lugar
// para guardar esse arquivo, a legenda existia no pacote de artefatos e
// NUNCA chegava ao aluno: o `PlayerVideo` não tinha o que passar para o
// elemento `<track>`, e a acessibilidade exigida pelo mandato (§28) ficava
// como promessa de documento.
//
// Esta migration fecha o primeiro elo da cadeia
// `academia_assets → service → hook → PlayerVideo → <track>`.
//
// PROTECTED, IGUAL AO VÍDEO
// -------------------------
// `protected: true` pelo mesmo motivo que levou a migration 230 a proteger
// `arquivo` (ACAD-SEC-004): a legenda é a TRANSCRIÇÃO do conteúdo — nomes de
// tela, procedimentos internos, valores em quadro. Deixá-la pública seria
// contornar, por um arquivo de texto, a proteção que se pôs no binário.
// O acesso passa a exigir token de curta duração, como o vídeo.
//
// ADITIVO E OPCIONAL
// ------------------
// `required: false`. Assets já publicados sem legenda continuam válidos e o
// player simplesmente não renderiza `<track>` — o comportamento anterior.
// Nada quebra por esta migration.
migrate((app) => {
  const colecao = app.findCollectionByNameOrId('academia_assets');

  const jaExiste = colecao.fields.find((f) => f.name === 'legenda');
  if (jaExiste) {
    console.log('[259] academia_assets.legenda já existe — nada a fazer (idempotente).');
    return;
  }

  colecao.fields.add(new Field({
    hidden: false,
    id: 'file_acad_asset_legenda',
    name: 'legenda',
    type: 'file',
    required: false,
    presentable: false,
    system: false,
    maxSelect: 1,
    // 2 MB é folga larga: um WebVTT de vídeo de 10 minutos tem alguns KB.
    maxSize: 2097152,
    // `text/vtt` é o tipo correto; alguns clientes enviam `text/plain` e o
    // PocketBase recusaria o upload legítimo se a lista fosse estrita demais.
    mimeTypes: ['text/vtt', 'text/plain'],
    protected: true,
    thumbs: [],
  }));

  app.save(colecao);
  console.log('[259] academia_assets.legenda criado (file, protected, opcional) — cadeia de legendas habilitada.');
}, (app) => {
  const colecao = app.findCollectionByNameOrId('academia_assets');
  const campo = colecao.fields.find((f) => f.name === 'legenda');
  if (!campo) return;
  colecao.fields.removeById(campo.id);
  app.save(colecao);
  console.log('[259] rollback: academia_assets.legenda removido.');
});
