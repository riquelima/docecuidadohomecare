/// <reference path="../pb_data/types.d.ts" />
// GL-003 — Onda 8 (Correção da Reabertura de Competência).
//
// PROBLEMA REAL (GL003_ONDA7_FECHAMENTO_2026-08-22.md §8, reproduzido ao
// vivo e confirmado por leitura de código): `competenciaGeracaoFinanceiraService
// .gerarLancamentosFinanceiros` é idempotente por `(competencia_id,
// snapshot_versao)` — correto para não duplicar a MESMA versão — mas não
// tinha nenhuma noção de "versão anterior superada". Ao reabrir uma
// Competência já fechada (que já tinha gerado Recebimentos/Pagamentos a
// partir do Snapshot v1), reapurar, gerar Snapshot v2 e fechar de novo, uma
// nova chamada a `gerarLancamentosFinanceiros` cria um SEGUNDO conjunto de
// registros (`snapshot_versao:2`) e deixa o conjunto de v1 intocado, ambos
// com `status:"pendente"` — dois títulos financeiros simultaneamente
// válidos para o mesmo fato econômico. Nenhuma das duas coleções tinha um
// campo para representar "superado por uma versão mais nova".
//
// CORREÇÃO (menor alteração estrutural suficiente — Alternativa A do
// mandato da Onda 8, combinada com uma trava de segurança da Alternativa
// B): novo campo booleano `vigente` (default conceitual `true` — todo
// registro novo é gravado com `vigente:true` explicitamente pelo service,
// nunca depende de default implícito do schema) em `recebimentos_clientes`
// e `pagamentos_cuidadoras`. Quando uma nova versão de Snapshot gera
// lançamentos para uma Competência que já tinha lançamentos de uma versão
// anterior, o service (não esta migration) marca os registros da versão
// anterior como `vigente:false` ANTES de criar os novos — preservando
// 100% do histórico (nenhum registro é apagado ou tem seu `status`
// sobrescrito) e dando a todo consumidor um filtro trivial e inequívoco
// (`vigente = true`) para obter o total financeiro realmente vigente da
// Competência. Ver `competenciaGeracaoFinanceiraService.js` para a lógica
// completa, incluindo a trava de segurança que IMPEDE a supersessão
// silenciosa de um registro que já teve movimentação real de dinheiro
// (`status != "pendente"`).
//
// Índices não-únicos (apenas para a consulta `competencia_id + vigente`
// introduzida pela correção — não têm relação com os índices únicos já
// existentes de `(competencia_id, snapshot_versao, paciente_id/cuidadora_id)`,
// que continuam intocados).
migrate((app) => {
  const recebimentos = app.findCollectionByNameOrId("recebimentos_clientes");
  const pagamentos = app.findCollectionByNameOrId("pagamentos_cuidadoras");

  if (!recebimentos.fields.getByName("vigente")) {
    recebimentos.fields.add(new Field({
      "id": "bool_rec_vigente",
      "name": "vigente",
      "type": "bool",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false
    }));
  }
  if (!pagamentos.fields.getByName("vigente")) {
    pagamentos.fields.add(new Field({
      "id": "bool_pag_vigente",
      "name": "vigente",
      "type": "bool",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false
    }));
  }

  app.save(recebimentos);
  app.save(pagamentos);

  recebimentos.addIndex("idx_rec_competencia_vigente", false, ["competencia_id", "vigente"], "");
  pagamentos.addIndex("idx_pag_competencia_vigente", false, ["competencia_id", "vigente"], "");
  app.save(recebimentos);
  app.save(pagamentos);

  // Backfill: todo registro já existente (gerado antes desta correção)
  // passa a ser `vigente:true` — comportamento idêntico ao atual (nenhuma
  // versão antiga pré-existente é marcada como superada retroativamente;
  // isso só passa a acontecer para reaberturas futuras, a partir de agora).
  // Sem isso, registros legados ficariam com `vigente:false`/vazio e
  // desapareceriam dos totais "vigentes" incorretamente.
  let atualizadosRec = 0;
  const recTodos = app.findRecordsByFilter("recebimentos_clientes", "vigente = false", "", 99999, 0);
  for (const r of recTodos) {
    r.set("vigente", true);
    app.save(r);
    atualizadosRec++;
  }
  let atualizadosPag = 0;
  const pagTodos = app.findRecordsByFilter("pagamentos_cuidadoras", "vigente = false", "", 99999, 0);
  for (const p of pagTodos) {
    p.set("vigente", true);
    app.save(p);
    atualizadosPag++;
  }
  console.log(`[212-onda8-vigencia] campo 'vigente' criado em recebimentos_clientes/pagamentos_cuidadoras; backfill: ${atualizadosRec} recebimentos, ${atualizadosPag} pagamentos marcados vigente=true.`);
}, (app) => {
  const recebimentos = app.findCollectionByNameOrId("recebimentos_clientes");
  const pagamentos = app.findCollectionByNameOrId("pagamentos_cuidadoras");
  recebimentos.removeIndex("idx_rec_competencia_vigente");
  pagamentos.removeIndex("idx_pag_competencia_vigente");
  recebimentos.fields.removeById("bool_rec_vigente");
  pagamentos.fields.removeById("bool_pag_vigente");
  app.save(recebimentos);
  app.save(pagamentos);
  console.log("[212-onda8-vigencia] Rollback concluído.");
});
