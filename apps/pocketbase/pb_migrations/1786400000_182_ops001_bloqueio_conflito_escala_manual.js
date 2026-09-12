/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 182 — GO-LIVE-BLOCKER-OPS-001 (BUG-006 residual)
 *
 * Definição oficial (Backlog Oficial §2.2, OPS-001): "2 dos 3 modos de
 * geração de escala e a criação manual não chamam `verificarConflito`; não
 * existe camada server-side". Os 2 modos de geração (Escala Padrão,
 * Alocações) já foram corrigidos em CERT-OPS-03C. A Escala Manual
 * (`AtendimentoFormModal.jsx` → `useAtendimentos.saveAtendimento` →
 * `atendimentosService.criar/atualizar` → `pb.collection('atendimentos')
 * .create/update()` direto, SEM Workflow Engine) nunca chamava nenhuma
 * checagem de conflito antes de persistir — o único mecanismo existente
 * (`pb_hooks/alerta-escala.pb.js`) roda em `onRecordAfter*Success`
 * (DEPOIS de já ter persistido) e só cria um registro em `alertas`, nunca
 * bloqueia. Reproduzido ao vivo nesta sessão (baseline vermelho): duas
 * escalas manuais para a MESMA cuidadora, MESMO turno, MESMA data, PACIENTES
 * diferentes — ambas persistem; o alerta é gerado, mas não impede nada.
 *
 * Esta migration é a camada de defesa em profundidade (backstop atômico),
 * MESMO padrão já certificado e usado em migration 177 (CONC-004/CONC-001),
 * 178 (CONC-002) e 180 (CRM-001/G13): um índice único PARCIAL no banco,
 * complementar ao bloqueio de aplicação feito pelo novo hook
 * `bloqueio-conflito-escala.pb.js` (pré-persistência, `onRecordCreateRequest`/
 * `onRecordUpdateRequest`, mesmo padrão de `seguranca-role-guard.pb.js`).
 *
 * Por que dois índices separados (não um índice composto único): a regra de
 * conflito certificada (CERT-OPS-03B, INV-E01: "mesma cuidadora não pode
 * atender 2 pacientes no MESMO TURNO") é por CAMPO/turno, não pelo dia
 * inteiro — `cuidadora_diurno_id` e `cuidadora_noturno_id` são checados
 * independentemente (mesmo critério já usado por
 * `coverageEngine/availability.js::_verificarConflitoAlocacao` e pelo hook de
 * alerta pré-existente). Isso preserva o split 24h legítimo: a MESMA
 * cuidadora pode ocupar `cuidadora_diurno_id` E `cuidadora_noturno_id` na
 * MESMA linha (mesmo atendimento/paciente) sem violar nenhum dos dois
 * índices — a colisão só ocorre quando OUTRA linha (outro paciente) tenta
 * usar o mesmo valor no MESMO campo, na MESMA data.
 *
 * `estado != 'cancelado'` replica exatamente a exceção já certificada em
 * ADR-LIFECYCLE-001 ETAPA 8 (`_verificarConflitoAlocacao`): um atendimento
 * cancelado libera a agenda da cuidadora. Sem essa cláusula, cancelar um
 * atendimento por Alta/Óbito/Substituição jamais liberaria o slot para uma
 * nova escala manual da mesma cuidadora/data/turno — regressão que este
 * mandato não pode introduzir.
 *
 * `cuidadora_diurno_id != ''` / `cuidadora_noturno_id != ''` excluem
 * atendimentos sem cuidadora atribuída naquele turno (`escala_sem_cobertura`,
 * já coberto por outro alerta, fora do escopo de OPS-001) — múltiplas linhas
 * sem cuidadora no mesmo campo nunca devem colidir entre si.
 *
 * ATENÇÃO PARA DEPLOY EM BANCO COM DADOS EXISTENTES (mesmo aviso já usado em
 * 177/178/180): se já houver conflito real de cuidadora não cancelado na
 * base, `addIndex` com `unique=true` falhará. Rodar antes de aplicar em
 * qualquer ambiente com dado real:
 *
 *   SELECT data, cuidadora_diurno_id, COUNT(*) c FROM atendimentos
 *   WHERE cuidadora_diurno_id != '' AND estado != 'cancelado'
 *   GROUP BY data, cuidadora_diurno_id HAVING c > 1;
 *
 *   SELECT data, cuidadora_noturno_id, COUNT(*) c FROM atendimentos
 *   WHERE cuidadora_noturno_id != '' AND estado != 'cancelado'
 *   GROUP BY data, cuidadora_noturno_id HAVING c > 1;
 *
 * Qualquer linha retornada precisa ser resolvida manualmente (decisão de
 * produto sobre qual atendimento é o real) antes de aplicar em produção.
 */
migrate((app) => {
  const col = app.findCollectionByNameOrId("atendimentos");
  col.addIndex(
    "idx_atend_conflito_diurno_unique",
    true,
    ["data", "cuidadora_diurno_id"],
    "cuidadora_diurno_id != '' AND estado != 'cancelado'"
  );
  col.addIndex(
    "idx_atend_conflito_noturno_unique",
    true,
    ["data", "cuidadora_noturno_id"],
    "cuidadora_noturno_id != '' AND estado != 'cancelado'"
  );
  app.save(col);
  console.log("[182-ops001] atendimentos: índices únicos parciais de conflito de cuidadora (diurno/noturno) criados.");
}, (app) => {
  const col = app.findCollectionByNameOrId("atendimentos");
  col.removeIndex("idx_atend_conflito_diurno_unique");
  col.removeIndex("idx_atend_conflito_noturno_unique");
  app.save(col);
  console.log("[182-ops001] Rollback concluído.");
});
