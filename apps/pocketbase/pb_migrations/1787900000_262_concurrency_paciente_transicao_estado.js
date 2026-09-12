/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 262 — GAP-OSE-006 (CICLO 24)
 *
 * Fecha a janela de concorrência do CICLO DE VIDA DO PACIENTE: duas mudanças
 * de estado simultâneas para o MESMO paciente.
 *
 * ─── O que acontece hoje, medido no C23/C24 ───────────────────────────────
 *
 * Os cinco handlers de estado (`atualizarEstadoPacienteAlta`,
 * `...Obito`, `...Suspensao`, `...Internacao`, `...Reativacao`) fazem
 * `pb.collection('pacientes').update({ status })` DIRETO — sem ler o estado
 * anterior, sem checar nada. Duas execuções simultâneas produzem:
 *
 *   ALTA × ÓBITO   → ambas escrevem; o estado final é o da última a gravar,
 *                    e os DOIS eventos são publicados. O sistema afirma que o
 *                    paciente teve alta E faleceu.
 *   ALTA × ALTA    → ambas escrevem 'alta' (estado final correto por acaso),
 *                    mas o evento `PacienteEstadoAlterado` sai DUAS vezes.
 *
 * ─── Por que os mecanismos existentes não servem ──────────────────────────
 *
 * `atendimento_faturamento_locks` (migration 261) usa a técnica CERTA —
 * índice único como reivindicação atômica — com a chave errada para este
 * caso: ela é sobre atendimento e competência, não sobre paciente.
 *
 * Um lock keyed por `paciente_id` sozinho seria um mutex permanente: o
 * primeiro estado que o paciente deixasse travaria o registro para sempre.
 *
 * ─── A chave: (paciente_id, estado_anterior) ──────────────────────────────
 *
 * A reivindicação é feita sobre O ESTADO DE ORIGEM, não sobre o de destino.
 * Isso emula um COMPARE-AND-SET, que é exatamente a primitiva que falta:
 *
 *   duas transições concorrentes leem o MESMO estado anterior ('ativo')
 *     → ambas tentam criar (paciente, 'ativo')
 *     → o índice único deixa passar UMA
 *     → a perdedora lê a linha vencedora e decide:
 *          mesmo estado_novo  → é a MESMA operação: sucesso idempotente
 *          estado_novo difere → é OUTRA operação: recusa explícita
 *
 * Se a chave fosse `(paciente_id, estado_anterior, estado_novo)`, ALTA e
 * ÓBITO produziriam linhas diferentes e nunca colidiriam — o cenário mais
 * grave ficaria desprotegido. É por isso que `estado_novo` fica FORA do índice.
 *
 * ─── Por que a linha não fica presa para sempre ───────────────────────────
 *
 * Ao ENTRAR num estado X, o executor apaga a reivindicação `(paciente, X)`.
 * Assim sobra no máximo uma linha por (paciente, estado-que-ele-deixou), e
 * reentrar num estado libera a saída futura dele:
 *
 *   ativo → suspenso   cria (pac,'ativo')
 *   suspenso → ativo   cria (pac,'suspenso') e APAGA (pac,'ativo')
 *   ativo → suspenso   cria (pac,'ativo') de novo — livre
 *
 * Não há expiração por relógio, pela mesma razão registrada no CICLO 17:
 * expirar reabriria a janela que a reivindicação fecha. A liberação é
 * semântica (reentrar no estado), nunca temporal.
 *
 * ─── O que esta migration NÃO faz ─────────────────────────────────────────
 *
 * Não toca em `pacientes`, não cria campo, não altera nenhuma coleção de
 * negócio, não reativa `estado_operacional` (decisão de PO do C23: `status` é
 * a fonte canônica) e não tem efeito financeiro. É aditiva.
 */
migrate((app) => {
  const pacientesCollection = app.findCollectionByNameOrId("pacientes");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    // Deletar é parte do mecanismo: o executor apaga a reivindicação do
    // estado em que o paciente ENTRA, liberando a saída futura dele. Também
    // é a via de recuperação manual caso uma execução morra no meio.
    "deleteRule": "@request.auth.id != ''",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_pte_id",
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
      { "hidden": false, "id": "relation_pte_paciente", "name": "paciente_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": true, "collectionId": pacientesCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "text_pte_anterior", "name": "estado_anterior", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_pte_novo", "name": "estado_novo", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_pte_workflow", "name": "workflow_id", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_pte_operador", "name": "executado_por", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_pte_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate_pte_updated", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_paciente_transicao_estado",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_pte_paciente_anterior_unique` ON `paciente_transicao_estado` (`paciente_id`, `estado_anterior`)"
    ],
    "listRule": "@request.auth.id != ''",
    "name": "paciente_transicao_estado",
    "system": false,
    "type": "base",
    // Uma reivindicação nunca é editada: ela é criada (vence) ou colide
    // (perde). Permitir update abriria caminho para reescrever o vencedor.
    "updateRule": null,
    "viewRule": "@request.auth.id != ''"
  });

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_paciente_transicao_estado");
  return app.delete(collection);
});
