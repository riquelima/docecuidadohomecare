/// <reference path="../pb_data/types.d.ts" />
//
// Migration 255 — Missão 052-A (Identificador Operacional de Paciente,
// Subetapa 1/3: schema).
//
// Adiciona `pacientes.codigo` (Missão 050D/051, decisão aprovada: CRIAR
// pacientes.codigo). Identificador operacional não-PII, próprio da
// entidade Paciente — nunca derivado de contrato. Motivação (Missão 050D,
// dados reais): `pacientes.numero_contrato` está vazio em 57/57 pacientes
// reais, é campo legado congelado desde a Fase C1/DEC-010
// (`PacienteFormModal.jsx`, "Fonte Oficial Única" — `contratos.numero`
// passou a ser a fonte oficial, `pacientes.numero_contrato` nunca mais é
// escrito) e representa semanticamente o CONTRATO, não o PACIENTE — ver
// docs/ai/PATIENT-ENTITY-RESOLUTION.md.
//
// Formato: `PAC-NNNNN` (5 dígitos, zero-padded) — ex.: `PAC-00001`.
// Geração automática (nunca aceita do cliente) pelo hook
// `paciente-codigo-operacional.pb.js`, publicado no MESMO deploy desta
// migration (Missão 052-A).
//
// `required: false` NESTA etapa — deliberado (Missão 051 §13): os 57
// pacientes existentes ainda não têm código (backfill é a Missão 052-B) e
// o índice único real só é criado na Missão 052-C, DEPOIS do backfill —
// criar o índice único agora, com todos os registros existentes ainda
// vazios, colidiria em `''` para todos eles e quebraria a aplicação da
// migration (mesma lição já documentada neste repositório nas migrations
// 145→146→148, "documentos_gerados.documento_logico_id").
//
// NÃO criado nesta migration (fora de escopo da 052-A):
//   - índice único (`idx_pac_codigo_unique`) — Missão 052-C;
//   - backfill dos 57 registros existentes — Missão 052-B;
//   - RESOLVEDORES.PACIENTE / tool `localizarPacientePorCodigo` — Missão 052-D.
migrate((app) => {
  const col = app.findCollectionByNameOrId("pacientes");

  if (!col.fields.getByName("codigo")) {
    col.fields.add(new TextField({
      name: "codigo",
      required: false,
      presentable: true,
      hidden: false,
      min: 9,
      max: 9,
      pattern: "^PAC-\\d{5}$",
    }));
  }

  return app.save(col);
}, (app) => {
  const col = app.findCollectionByNameOrId("pacientes");
  const campo = col.fields.getByName("codigo");
  if (campo) col.fields.removeById(campo.id);
  return app.save(col);
});
