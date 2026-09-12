/// <reference path="../pb_data/types.d.ts" />
//
// Migration 256 — Missão 052-C (Identificador Operacional de Paciente,
// Subetapa 3/3: índice único real).
//
// Cria o índice ÚNICO real `idx_pac_codigo_unique` sobre `pacientes.codigo`
// — defesa em profundidade no nível do banco, mesmo padrão já usado neste
// repositório em `atendimentos` (migration 177,
// `idx_atend_pac_data_unique`) e em `pagamentos_cuidadoras`/
// `recebimentos_clientes` (migration 030): a checagem otimista em memória
// feita pelo hook `paciente-codigo-operacional.pb.js` (Missão 052-A,
// leitura do maior código + recheque antes de escrever) continua existindo
// e cobre o caminho feliz, mas agora uma segunda escrita concorrente que
// escape dessa checagem é REJEITADA pelo próprio SQLite com um erro
// controlado, em vez de duplicar silenciosamente `codigo`.
//
// ORDEM CORRETA (mesma lição já documentada nas migrations 145→146→148,
// "documentos_gerados.documento_logico_id"): índice único só pode ser
// criado DEPOIS que todos os registros existentes já têm um valor não-vazio
// e sem duplicidade — senão a criação do índice falha ao colidir em `''`
// para todos os registros ainda não codificados. Por isso esta migration só
// é aplicada DEPOIS da Missão 052-B (backfill real dos 57 pacientes,
// validado 57/57, 0 sem código, 0 duplicados) — nunca antes.
//
// NÃO substitui nem remove nenhum índice existente — `pacientes` não tinha
// nenhum índice próprio sobre `codigo` até aqui (só o índice implícito da
// chave primária). Este é um índice ADICIONAL.
//
// NÃO cria ainda (fora de escopo da 052-C): RESOLVEDORES.PACIENTE,
// `localizarPacientePorCodigo`, UI, E2E conversacional — Missão 052-D em
// diante.
migrate((app) => {
  const col = app.findCollectionByNameOrId("pacientes");
  col.addIndex("idx_pac_codigo_unique", true, ["codigo"], "");
  return app.save(col);
}, (app) => {
  const col = app.findCollectionByNameOrId("pacientes");
  col.removeIndex("idx_pac_codigo_unique");
  return app.save(col);
});
