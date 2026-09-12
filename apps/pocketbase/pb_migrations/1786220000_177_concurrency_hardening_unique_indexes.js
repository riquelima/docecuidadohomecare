/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 177 — CONCURRENCY-HARDENING-IMPLEMENTATION-001 (CONC-004, CONC-001)
 *
 * CERT-X02-FINAL-001 (08/08/2026) confirmou por teste real que duas chamadas
 * concorrentes de Geração de Escala (GERACAO_ESCALA_PADRAO) ou de
 * Substituição avulsa (persistirSubstituicao, sem atendimentoId) produzem
 * atendimentos DUPLICADOS para o mesmo paciente na mesma data — e que esses
 * duplicados carregam faturamento/custo próprios, contaminando a apuração
 * financeira real (dobro do valor esperado em ambos os casos).
 *
 * Invariante de negócio já implícita no próprio código (nunca formalizada no
 * schema): `escalaEngine/generator.js` já pula a geração quando
 * `datasExistentes.has(dataStr)` — ou seja, o sistema já assume desde sempre
 * que só pode existir 1 atendimento por paciente por data (diurno e noturno
 * são sub-campos da MESMA linha, não linhas separadas). A checagem atual é
 * só em memória (lida antes de escrever — TOCTOU clássico), por isso falha
 * sob concorrência real.
 *
 * Esta migration formaliza essa invariante como índice ÚNICO real no banco —
 * defesa em profundidade, mesmo padrão já usado em
 * `pagamentos_cuidadoras`/`recebimentos_clientes` (migration 030,
 * `idx_pag_comp_snap_versao_cuidadora`/`idx_rec_comp_snap_versao_paciente`):
 * a checagem em memória continua existindo (evita custo de erro no caminho
 * feliz), mas agora a segunda escrita concorrente é REJEITADA pelo próprio
 * SQLite com um erro controlado, em vez de duplicar silenciosamente.
 *
 * NÃO substitui `idx_atend_pac_data` (migration 023, não-único, mantido para
 * as queries de relatório) — cria um índice ADICIONAL, único, com nome
 * distinto.
 *
 * ATENÇÃO PARA DEPLOY EM BANCO COM DADOS EXISTENTES: se já houver
 * duplicidade real de (paciente_id, data) na base (por exemplo, produzida
 * pela própria race condition antes desta correção), `addIndex` com
 * `unique=true` falhará ao aplicar. Rodar a consulta de verificação abaixo
 * ANTES de aplicar esta migration em qualquer ambiente com dado real:
 *
 *   SELECT paciente_id, data, COUNT(*) c FROM atendimentos
 *   WHERE paciente_id IS NOT NULL AND paciente_id != ''
 *   GROUP BY paciente_id, data HAVING c > 1;
 *
 * Qualquer linha retornada precisa ser resolvida manualmente (decisão de
 * produto sobre qual registro é o correto) antes de aplicar em produção.
 */
migrate((app) => {
  const col = app.findCollectionByNameOrId("atendimentos");
  col.addIndex("idx_atend_pac_data_unique", true, ["paciente_id", "data"], "");
  app.save(col);
  console.log("[177-concurrency-hardening] atendimentos: índice único (paciente_id, data) criado — CONC-004/CONC-001.");
}, (app) => {
  const col = app.findCollectionByNameOrId("atendimentos");
  col.removeIndex("idx_atend_pac_data_unique");
  app.save(col);
  console.log("[177-concurrency-hardening] Rollback concluído.");
});
