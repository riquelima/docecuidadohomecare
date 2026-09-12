/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 261 — GAP-COMP-004 (CICLO 17)
 *
 * Fecha a última janela de concorrência conhecida da cadeia financeira: duas
 * Competências DISTINTAS fechando SIMULTANEAMENTE e congelando o MESMO
 * atendimento — cada uma passando pela barreira do CICLO 15 porque, no
 * instante da checagem, a outra ainda não estava `fechada`.
 *
 * ─── Por que os mecanismos existentes não servem ──────────────────────────
 *
 * `competencia_transicao_locks` (migration 179) usa a técnica CERTA — índice
 * único como reivindicação atômica — com a CHAVE ERRADA para este caso:
 * `UNIQUE (competencia_id, versao_travada)` começa por `competencia_id`, então
 * duas Competências diferentes produzem linhas diferentes e NUNCA colidem. Ela
 * protege duas transições da MESMA Competência, que é outro problema (e
 * continua protegendo — nada nela é alterado aqui).
 *
 * `idempotency_keys` (migration 237) tem a forma certa — `UNIQUE (cache_key)`,
 * genérica — mas sua `createRule` é `@request.auth.is_agente_isa = true`:
 * reservada ao agente ISA. Reusá-la exigiria alargar a escrita de uma coleção
 * de agente para qualquer operador, o que é uma mudança de segurança, não de
 * concorrência.
 *
 * Nenhuma coleção existente consegue expressar "um só vencedor por
 * atendimento, entre competências". Daí esta tabela.
 *
 * ─── O que ela faz ────────────────────────────────────────────────────────
 *
 * Antes de gravar `fechada`, a Competência reivindica cada atendimento do seu
 * Snapshot inserindo `(atendimento_id, tipo)`. O índice único garante que
 * apenas UMA inserção concorrente sobrevive — a segunda recebe violação de
 * unicidade real (SQLite, atômica, sem TOCTOU) e o fechamento é recusado antes
 * de qualquer escrita de estado.
 *
 * `tipo` faz parte da chave de propósito: faturar e pagar o mesmo atendimento
 * são fluxos de dinheiro diferentes e legítimos simultaneamente. Sem ele, todo
 * fechamento de pagamento travaria o faturamento do mesmo mês.
 *
 * `competencia_id` registra QUEM venceu — é o que permite tratar a
 * reivindicação como idempotente: reencontrar a própria linha não é conflito,
 * é retomada. Isso torna seguro repetir um fechamento interrompido no meio,
 * sem precisar de rollback nem deixar lock órfão.
 *
 * `cascadeDelete` nos dois lados: excluir o atendimento ou cancelar/excluir a
 * Competência libera a reivindicação — nunca deixa um atendimento preso a algo
 * que não existe mais.
 *
 * Não é tabela de negócio: é infraestrutura técnica de concorrência, no mesmo
 * espírito das migrations 177 (Escala/Substituição), 178 (Reajuste) e 179
 * (Transição de Competência). Linhas nunca são atualizadas.
 */
migrate((app) => {
  const atendimentosCollection = app.findCollectionByNameOrId("atendimentos");
  const competenciasCollection = app.findCollectionByNameOrId("competencias");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    // Deletar libera o atendimento para outra Competência — decisão de
    // negócio real (cancelar uma Competência), permitida ao mesmo público que
    // pode operar Competências. Nunca acontece implicitamente.
    "deleteRule": "@request.auth.id != ''",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_afl_id",
        "max": 15,
        "min": 15,
        "name": "id",
        "pattern": "^[a-z0-9]+$",
        "presentable": false,
        "primaryKey": true,
        "required": true,
        "system": true,
        "type": "text"
      },
      { "hidden": false, "id": "relation_afl_atendimento", "name": "atendimento_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": true, "collectionId": atendimentosCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "text_afl_tipo", "name": "tipo", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "relation_afl_competencia", "name": "competencia_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": true, "collectionId": competenciasCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "text_afl_snapshot", "name": "snapshot_id", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_afl_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate_afl_updated", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_atendimento_faturamento_locks",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_afl_atendimento_tipo_unique` ON `atendimento_faturamento_locks` (`atendimento_id`, `tipo`)"
    ],
    "listRule": "@request.auth.id != ''",
    "name": "atendimento_faturamento_locks",
    "system": false,
    "type": "base",
    "updateRule": null,
    "viewRule": "@request.auth.id != ''"
  });

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_atendimento_faturamento_locks");
  return app.delete(collection);
});
