/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 178 — CONCURRENCY-HARDENING-IMPLEMENTATION-001 (CONC-002)
 *
 * CONCURRENCY-HARDENING-001 (08/08/2026) classificou o Reajuste Contratual
 * como P1: duas chamadas concorrentes de `salvarReajuste` (WF-009), partindo
 * do MESMO `paciente.valor_diario` como base, produzem last-write-wins
 * silencioso em `pacientes.valor_diario` e DOIS registros de auditoria em
 * `reajustes_contratos` — nenhum dos dois documentando que houve conflito.
 *
 * Mecanismo escolhido: optimistic locking via índice único, reaproveitando
 * o MESMO padrão já usado em `atendimentos` (migration 177, CONC-004/001) e
 * em `pagamentos_cuidadoras`/`recebimentos_clientes` (migration 030) — não
 * um campo `versao` novo por conveniência (ver princípio explícito do
 * mandato: "não criar campo versao... se `updated` puder cumprir o papel").
 *
 * Aqui a "versão" implícita já existe no próprio domínio: `valor_anterior`
 * É o valor que o solicitante acredita ser o vigente no momento do pedido —
 * exatamente o token de optimistic lock clássico (compare-and-swap sobre o
 * valor antigo). Duas chamadas que partem do mesmo valor_anterior para a
 * mesma data_reajuste do mesmo paciente são, por definição, a mesma "versão"
 * disputada — a segunda tentativa de INSERT é rejeitada pelo SQLite com uma
 * violação de unicidade real (atômica, sem TOCTOU), tratada em
 * `workflowExecutor.js:salvarReajuste` como WFE049 (conflito controlado).
 *
 * Efeito colateral desejado: como `atualizar_valor_paciente` só executa
 * depois de `salvar_reajuste` no workflow (workflowDefinitions.js,
 * REAJUSTE_CONTRATUAL e RENOVACAO_CONTRATUAL), a segunda chamada nunca
 * chega a sobrescrever `pacientes.valor_diario` — o lost update é evitado
 * transitivamente, não só a duplicidade de auditoria.
 *
 * NULLs: `valor_anterior` é opcional (paciente sem valor_diario prévio).
 * SQLite trata cada NULL como distinto em índice único, então esse caso
 * extremo (primeiro reajuste de um paciente sem valor prévio, concorrente)
 * não é coberto por este índice — cenário raro e sem evidência de
 * concorrência real reportada; registrado como limitação conhecida, não
 * como regressão.
 */
migrate((app) => {
  const col = app.findCollectionByNameOrId("reajustes_contratos");
  col.addIndex(
    "idx_reaj_pac_data_valorant_unique",
    true,
    ["paciente_id", "data_reajuste", "valor_anterior"],
    ""
  );
  app.save(col);
  console.log("[178-concurrency-hardening] reajustes_contratos: índice único (paciente_id, data_reajuste, valor_anterior) criado — CONC-002.");
}, (app) => {
  const col = app.findCollectionByNameOrId("reajustes_contratos");
  col.removeIndex("idx_reaj_pac_data_valorant_unique");
  app.save(col);
  console.log("[178-concurrency-hardening] Rollback concluído.");
});
