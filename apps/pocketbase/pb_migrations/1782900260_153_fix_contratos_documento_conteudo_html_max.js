/// <reference path="../pb_data/types.d.ts" />
// SDP CUTOVER FINAL — homologação ao vivo do Documento Vivo (2026-07-22)
//
// CAUSA RAIZ (confirmada em runtime, não suposição): ao tentar materializar
// o primeiro Documento Vivo via `contratoDocumentoService.gerarInicial()`
// (pós migration 152, motor 100% SDP.generate/SDP.preview), o `pb.create()`
// falhou com `validation_max_text_constraint` — "Must be no more than 5000
// character(s)" no campo `conteudo_html`.
//
// As migrations de origem (099 `contratos_documento`, 100
// `contratos_documento_versoes`) documentam `conteudo_html` com
// `"max": 0` (sem limite) — mas ambas têm um `try/catch` que SKIPA
// `app.save()` quando a collection já existe (`"Collection name must be
// unique"`). Ou seja: se a collection já tivesse sido criada antes (ex.:
// prototipagem via Admin UI, onde o campo "Plain text" nasce com um teto
// padrão), a intenção documentada no código-fonte (max:0) nunca chegou a
// ser aplicada no banco real — o schema em produção ficou divergente do
// migration file. Confirmado: o erro runtime relata exatamente `max:5000`.
//
// Isso é puramente estrutural/técnico — nenhuma regra de negócio depende de
// um teto de 5000 caracteres no HTML de um documento jurídico; a SDP
// (Master Layout Premium, DDS) produz HTML consideravelmente maior que
// qualquer template legado simples. Corrige ambas as collections (o
// documento vivo atual E seu histórico de versões — mesma natureza de
// conteúdo, mesmo risco).
migrate((app) => {
  const nomes = ["contratos_documento", "contratos_documento_versoes"];
  for (const nome of nomes) {
    const col = app.findCollectionByNameOrId(nome);
    const field = col.fields.getByName("conteudo_html");
    if (field) {
      field.max = 0; // 0 = sem limite (mesmo valor já documentado nas migrations 099/100)
      app.save(col);
      console.log(`[153] ${nome}.conteudo_html agora é sem limite de tamanho.`);
    } else {
      console.log(`[153] Campo conteudo_html não encontrado em ${nome} — nada a fazer.`);
    }
  }
}, (app) => {
  const nomes = ["contratos_documento", "contratos_documento_versoes"];
  for (const nome of nomes) {
    try {
      const col = app.findCollectionByNameOrId(nome);
      const field = col.fields.getByName("conteudo_html");
      if (field) {
        field.max = 5000;
        app.save(col);
        console.log(`[153] Rollback: ${nome}.conteudo_html voltou ao teto de 5000.`);
      }
    } catch (e) {
      console.error(`[153] Rollback falhou para ${nome}:`, e.message);
    }
  }
});
