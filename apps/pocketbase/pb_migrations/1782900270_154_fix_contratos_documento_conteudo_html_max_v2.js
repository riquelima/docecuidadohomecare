/// <reference path="../pb_data/types.d.ts" />
// SDP CUTOVER FINAL — correção da migration 153 (2026-07-22)
//
// A migration 153 rodou com sucesso (log confirmado: "[153]
// contratos_documento.conteudo_html agora é sem limite de tamanho.") mas o
// teste em runtime, logo depois, continuou recebendo o MESMO erro
// `validation_max_text_constraint` com `max:5000` — ou seja, `field.max = 0`
// não removeu de fato o teto armazenado.
//
// CAUSA PROVÁVEL: campos numéricos zero costumam ser omitidos na
// serialização JSON usada para persistir a collection (`omitempty`); ao
// gravar `max: 0`, o valor pode não ter sido escrito de volta no registro da
// collection, deixando o teto anterior (5000) intacto no schema salvo.
//
// CORREÇÃO: em vez de "0 = sem limite", define um teto explícito e alto
// (5.000.000 caracteres — ~5MB de HTML, muito acima de qualquer documento
// real da SDP) para garantir que o valor seja de fato serializado e
// sobrescreva o anterior. Puramente técnico, mesma collection/campo da 153,
// sem qualquer regra de negócio envolvida.
migrate((app) => {
  const nomes = ["contratos_documento", "contratos_documento_versoes"];
  for (const nome of nomes) {
    const col = app.findCollectionByNameOrId(nome);
    const field = col.fields.getByName("conteudo_html");
    if (field) {
      field.max = 5000000;
      app.save(col);
      console.log(`[154] ${nome}.conteudo_html agora com teto de 5.000.000 caracteres.`);
    } else {
      console.log(`[154] Campo conteudo_html não encontrado em ${nome} — nada a fazer.`);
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
        console.log(`[154] Rollback: ${nome}.conteudo_html voltou ao teto de 5000.`);
      }
    } catch (e) {
      console.error(`[154] Rollback falhou para ${nome}:`, e.message);
    }
  }
});
