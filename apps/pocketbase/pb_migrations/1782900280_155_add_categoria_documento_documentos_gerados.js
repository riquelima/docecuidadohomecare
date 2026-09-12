/// <reference path="../pb_data/types.d.ts" />
// SDP CUTOVER FINAL — Etapa 3 (2026-07-22): Desacoplamento definitivo da
// categorização documental em relação à collection legada `templates`.
//
// CONTEXTO: hoje a única forma de saber a categoria (ex.: "contrato") de um
// `documentos_gerados` é via `expand: 'template_id'` seguido de
// `template_id.categoria` — uma relation para a collection legada
// `templates`. Esse é o ÚLTIMO ponto de acoplamento funcional real do
// motor SDP com `templates` (confirmado por auditoria completa desta
// etapa): `gerarDocumentoViaSdp` (geracao-consumidor/index.js) consulta
// `templates` exclusivamente para preencher esse relation, nunca para
// renderizar.
//
// `sdp_templates` (SDP Template Registry, migration 126) já possui campo
// `categoria` (texto, obrigatório) desde a criação — é a MESMA informação,
// já disponível em memória no momento da geração via `gerarDocumentoViaSdp`
// (não requer nenhuma consulta nova ao banco). Este campo promove essa
// categoria a um snapshot de primeira classe em `documentos_gerados`,
// mesmo padrão já usado em `contratos_documento.categoria_modelo`
// (migration 099/152) — imutável após a criação, nunca editável livremente,
// nunca recalculado.
//
// `codigo_template_sdp` promove o `codigo` do template no Registry SDP
// (hoje só disponível dentro do JSON `dados_snapshot._meta.codigo_sdp`,
// não indexado/consultável) a um campo de primeira classe também — usado
// por `useContratoDocumentos.criarNovaVersao` para localizar reemissões do
// MESMO template (antes usava `template_id`, a relation legada).
//
// Aditiva e idempotente — não altera nenhum campo existente, não afeta
// nenhum registro (o preenchimento retroativo dos documentos já existentes
// é feito na migration seguinte, 156_backfill_categoria_documento).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");

  const camposNovos = [
    {
      id: "text_dg_categoria_documento",
      name: "categoria_documento",
      indice: "idx_docger_categoria_documento",
    },
    {
      id: "text_dg_codigo_template_sdp",
      name: "codigo_template_sdp",
      indice: "idx_docger_codigo_template_sdp",
    },
  ];

  for (const campo of camposNovos) {
    if (collection.fields.getByName(campo.name)) {
      console.log(`[155] Campo '${campo.name}' já existe em documentos_gerados, ignorando.`);
      continue;
    }
    collection.fields.add(new Field({
      "hidden": false,
      "id": campo.id,
      "name": campo.name,
      "type": "text",
      "required": false,
      "presentable": true,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0,
      "pattern": ""
    }));

    const indexesAtuais = collection.indexes || [];
    const jaTemIndice = indexesAtuais.some((sql) => sql.includes(campo.indice));
    if (!jaTemIndice) {
      collection.indexes = [
        ...(collection.indexes || []),
        `CREATE INDEX \`${campo.indice}\` ON \`documentos_gerados\` (\`${campo.name}\`)`,
      ];
    }
  }

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[155] Erro ao adicionar campos 'categoria_documento'/'codigo_template_sdp':", e);
    throw e;
  }
}, (app) => {
  // Rollback: remover campos e índices.
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  collection.fields.removeByName("categoria_documento");
  collection.fields.removeByName("codigo_template_sdp");
  collection.indexes = (collection.indexes || []).filter(
    (sql) => !sql.includes("idx_docger_categoria_documento") && !sql.includes("idx_docger_codigo_template_sdp")
  );
  return app.save(collection);
});
