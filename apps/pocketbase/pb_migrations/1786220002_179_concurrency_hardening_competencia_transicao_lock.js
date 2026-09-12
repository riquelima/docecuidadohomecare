/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 179 — CONCURRENCY-HARDENING-IMPLEMENTATION-001 (CONC-003)
 *
 * CONCURRENCY-HARDENING-001/CERT-PERF-001 confirmaram (achado P2, sem
 * impacto financeiro) que `competenciaService._transicionar` sofre lost
 * update sob concorrência real: duas chamadas concorrentes de
 * abrir()/fechar()/reabrir()/cancelar() para a MESMA Competência leem o
 * MESMO `historico_estados` base e a segunda escrita sobrescreve
 * silenciosamente o resultado da primeira — uma entrada de histórico é
 * perdida, mesmo com as duas chamadas retornando sucesso.
 *
 * Uma primeira tentativa de correção usou apenas uma releitura +
 * comparação do campo `updated` imediatamente antes de escrever
 * (optimistic locking em memória, sem novo campo/tabela). Teste real
 * (Promise.allSettled com 2 chamadas genuinamente concorrentes) confirmou
 * que essa técnica NÃO é suficiente aqui: como nenhuma das duas chamadas
 * escreve antes da outra terminar sua própria checagem, as duas passam na
 * revalidação e as duas escrevem — o SDK do PocketBase não expõe um
 * `update` condicional (`WHERE updated = ?`) para fechar essa janela.
 *
 * Esta migration formaliza um mecanismo de lock real e atômico, reusando
 * EXATAMENTE o mesmo padrão já validado nesta mesma leva de correções para
 * Escala/Substituição (migration 177) e Reajuste (migration 178): um índice
 * único no banco. Cada tentativa de transição precisa primeiro "reivindicar"
 * a versão que está tentando modificar — inserindo uma linha
 * (competencia_id, versao_travada) nesta tabela, onde `versao_travada` é o
 * `updated` da Competência no momento da leitura (o mesmo valor seria usado
 * por qualquer chamada concorrente que tenha lido a MESMA versão). Só uma
 * das duas inserções concorrentes pode ter sucesso — a segunda recebe uma
 * violação de unicidade real (SQLite, atômica, sem TOCTOU) e é tratada como
 * conflito de concorrência controlado (CE_SVC004), sem chegar a escrever.
 *
 * Não é uma tabela de dados de negócio — é infraestrutura técnica de
 * concorrência, análoga a uma tabela de "locks otimistas". Linhas nunca são
 * atualizadas nem removidas (histórico técnico, custo de armazenamento
 * desprezível face ao volume de transições de Competência).
 */
migrate((app) => {
  const competenciasCollection = app.findCollectionByNameOrId("competencias");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": null,
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_ctl_id",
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
      { "hidden": false, "id": "relation_ctl_competencia", "name": "competencia_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": true, "collectionId": competenciasCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "text_ctl_versao", "name": "versao_travada", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ctl_acao", "name": "acao", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_ctl_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate_ctl_updated", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_competencia_transicao_locks",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ctl_competencia_versao_unique` ON `competencia_transicao_locks` (`competencia_id`, `versao_travada`)"
    ],
    "listRule": "@request.auth.id != ''",
    "name": "competencia_transicao_locks",
    "system": false,
    "type": "base",
    "updateRule": null,
    "viewRule": "@request.auth.id != ''"
  });

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_competencia_transicao_locks");
  return app.delete(collection);
});
