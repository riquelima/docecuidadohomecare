/// <reference path="../pb_data/types.d.ts" />
//
// Migration 125 — Fase C1 (Consolidação da Fonte Oficial Única), Grupo 5
//
// Diferente das migrations 122/123/124 (que fizeram BACKFILL — preencher um
// campo oficial vazio a partir do legado), esta migration é APENAS UM
// RELATÓRIO DE AUDITORIA — não grava nada em `contratos` nem em `pacientes`.
//
// Motivo (ver DEC-010, docs/engineering/DECISIONS.md): `contratos.status` já
// é a Fonte Oficial ATIVA e não-nula (todo contrato nasce com um status
// válido, migration 056 já migrou os valores antigos). Diferente dos Grupos
// 1-3, aqui não existe "campo oficial vazio para preencher" — `status`
// sempre tem um valor, e `contratos.status` já governa comportamento real
// (geração de documentos, cálculo comercial, aditivos). Sobrescrevê-lo a
// partir de `pacientes.status_contrato` — um campo comprovadamente sem
// nenhum consumidor de código (ver auditoria da DEC-010) e cujo vocabulário
// nunca foi mantido em sincronia com a migration 056 — seria uma escrita
// arriscada e não solicitada: poderia reverter contratos legitimamente
// `vigente`/`assinado` para um estado incorreto, com efeito colateral real
// (bloquear geração de documento, quebrar cálculo comercial). Por isso esta
// migration só REPORTA divergências para análise manual, nunca corrige
// automaticamente.
//
// O que é reportado (por paciente, considerando o contrato mais recente):
//   - paciente com status_contrato preenchido mas SEM contrato vinculado
//     (não há o que comparar — informação apenas para o relatório);
//   - paciente com status_contrato = 'renovacao' — reportado à parte, pois
//     (DEC-010) esse valor não é um estado, é um EVENTO do ciclo de vida
//     (WF-018), sem correspondente esperado em contratos.status;
//   - divergência "aparente" entre o rótulo legado e o status oficial do
//     contrato mais recente (ex.: pacientes.status_contrato='encerrado' mas
//     contratos.status='vigente') — sinalizada para revisão humana, nunca
//     corrigida aqui.
//
migrate((app) => {
  const stats = {
    pacientesAvaliados: 0,
    semStatusLegado: 0,
    semContratoVinculado: 0,
    valorRenovacaoLegado: 0,
    divergenciasAparentes: 0,
    semDivergencia: 0,
  };
  const relatorioRenovacao = [];
  const relatorioSemContrato = [];
  const relatorioDivergencias = [];

  // Mesmo critério de "aparente equivalência" usado só para fins de
  // relatório — não é um de-para oficial (DEC-010 concluiu que não existe
  // correspondência 1:1 a ser codificada).
  const EQUIVALENCIA_APENAS_PARA_RELATORIO = {
    ativo: ['assinado', 'vigente'],
    suspenso: ['suspenso'],
    encerrado: ['encerrado'],
    // 'renovacao' tratado à parte (ver acima) — não entra nesta tabela.
  };

  const todosPacientes = app.findRecordsByFilter('pacientes', '', '-created', 99999, 0);

  for (const paciente of todosPacientes) {
    const statusLegado = paciente.get('status_contrato');
    if (!statusLegado) {
      stats.semStatusLegado++;
      continue;
    }

    stats.pacientesAvaliados++;

    if (statusLegado === 'renovacao') {
      stats.valorRenovacaoLegado++;
      relatorioRenovacao.push(`[125][RENOVACAO] Paciente ${paciente.id}: status_contrato='renovacao' — evento do ciclo de vida (WF-018), sem correspondente em contratos.status. Mantido apenas como rótulo histórico.`);
      continue;
    }

    const contratosPaciente = app.findRecordsByFilter(
      'contratos',
      `paciente_id = "${paciente.id}"`,
      '-created', 1, 0
    );
    const contrato = contratosPaciente?.[0];

    if (!contrato) {
      stats.semContratoVinculado++;
      relatorioSemContrato.push(`[125][SEM CONTRATO] Paciente ${paciente.id}: status_contrato='${statusLegado}', mas nenhum contrato vinculado encontrado — nada a comparar.`);
      continue;
    }

    const statusOficial = contrato.get('status');
    const equivalentesAceitos = EQUIVALENCIA_APENAS_PARA_RELATORIO[statusLegado] || [];
    if (equivalentesAceitos.includes(statusOficial)) {
      stats.semDivergencia++;
      continue;
    }

    stats.divergenciasAparentes++;
    relatorioDivergencias.push(`[125][DIVERGÊNCIA APARENTE] Paciente ${paciente.id}: status_contrato='${statusLegado}' (legado) vs contrato ${contrato.id} status='${statusOficial}' (oficial) — requer análise manual, nenhuma correção automática aplicada.`);
  }

  console.log('[125] ─── Auditoria status_contrato (legado) × contratos.status (oficial) — Fase C1 / Grupo 5 — Relatório ───');
  console.log(`[125] Pacientes avaliados (com status_contrato preenchido)  : ${stats.pacientesAvaliados}`);
  console.log(`[125] Sem status_contrato preenchido (nada a avaliar)       : ${stats.semStatusLegado}`);
  console.log(`[125] Valor 'renovacao' (evento, não estado — ver DEC-010)  : ${stats.valorRenovacaoLegado}`);
  console.log(`[125] Sem contrato vinculado (nada a comparar)              : ${stats.semContratoVinculado}`);
  console.log(`[125] Sem divergência aparente                              : ${stats.semDivergencia}`);
  console.log(`[125] Divergências aparentes (requer revisão manual)        : ${stats.divergenciasAparentes}`);
  console.log('[125] ────────────────────────────────────────────────────────────────────────────');
  if (relatorioRenovacao.length > 0) {
    console.log('[125] Registros com status_contrato=\'renovacao\' (informativo):');
    relatorioRenovacao.forEach((l) => console.log(`  ${l}`));
  }
  if (relatorioSemContrato.length > 0) {
    console.log('[125] Registros sem contrato vinculado (informativo):');
    relatorioSemContrato.forEach((l) => console.log(`  ${l}`));
  }
  if (relatorioDivergencias.length > 0) {
    console.warn('[125] Divergências aparentes (requer análise manual, nenhuma ação automática):');
    relatorioDivergencias.forEach((l) => console.warn(`  ${l}`));
  }

}, (app) => {
  // DOWN — no-op: esta migration nunca escreveu em nenhuma collection, é
  // apenas um relatório de auditoria (ver comentário no topo do arquivo).
  console.log('[125] DOWN: no-op — esta migration é somente auditoria (nenhuma escrita foi feita).');
});
