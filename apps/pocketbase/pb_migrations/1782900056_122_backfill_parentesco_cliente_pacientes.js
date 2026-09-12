/// <reference path="../pb_data/types.d.ts" />
//
// Migration 122 — Fase C1 (Consolidação da Fonte Oficial Única), Grupo 1
//
// Backfill de `pacientes.parentesco_cliente` a partir do campo legado
// `pacientes.parentesco_responsavel`. Migração de DADOS — nenhuma alteração
// de schema/collection (os dois campos já existem: `parentesco_cliente`
// desde a migration 046/EPIC-CRM-002; `parentesco_responsavel` desde a
// migration 004/add_contract_fields_pacientes).
//
// Contexto: a Matriz de Consolidação da Fonte Oficial Única (Fase C, EPIC
// JORNADA_PACIENTE) identificou que os dois campos guardam o mesmo dado —
// grau de parentesco do responsável financeiro com o paciente — dentro da
// MESMA collection. `parentesco_cliente` é a Fonte Oficial aprovada (é o
// campo que acompanha `pacientes.cliente_id`, o relacionamento formal
// Cliente↔Paciente já usado por outras telas). É o único grupo da matriz
// classificado como risco mínimo: não depende de outro service/collection
// para ser resolvido.
//
// Critério de backfill: só preenche `parentesco_cliente` quando estiver
// vazio E `parentesco_responsavel` tiver valor — nunca sobrescreve um
// `parentesco_cliente` já preenchido por outro caminho (ex.: tela que já
// grava diretamente no campo oficial). Consistente com DEC-003 (dado
// existente nunca é substituído silenciosamente).
//
// origem: esta migration não grava campo de origem (não existe collection
// própria aqui, é o mesmo registro de paciente) — o relatório abaixo (via
// console.log) é a única trilha de auditoria desta execução, mesma
// limitação já documentada na migration 026.
//
migrate((app) => {
  const stats = {
    pacientesAvaliados: 0,
    atualizados: 0,
    puladosSemLegado: 0,
    puladosJaTinhaOficial: 0,
    errosSave: 0,
  };

  const pacientes = app.findRecordsByFilter(
    'pacientes',
    'parentesco_responsavel != "" && parentesco_responsavel != null',
    '',
    99999,
    0
  );
  stats.pacientesAvaliados = pacientes.length;

  for (const p of pacientes) {
    const oficial = p.get('parentesco_cliente');
    if (oficial && String(oficial).trim() !== '') {
      stats.puladosJaTinhaOficial++;
      continue;
    }
    const legado = p.get('parentesco_responsavel');
    if (!legado || String(legado).trim() === '') {
      stats.puladosSemLegado++;
      continue;
    }
    try {
      p.set('parentesco_cliente', legado);
      app.save(p);
      stats.atualizados++;
    } catch (e) {
      stats.errosSave++;
      console.warn(`[122][ERRO] Falha ao migrar parentesco do paciente ${p.id}: ${e.message}`);
    }
  }

  console.log('[122] ─── Backfill parentesco_cliente — Fase C1 / Grupo 1 — Relatório ───');
  console.log(`[122] Pacientes com parentesco_responsavel preenchido : ${stats.pacientesAvaliados}`);
  console.log(`[122] Atualizados (parentesco_cliente preenchido)    : ${stats.atualizados}`);
  console.log(`[122] Pulados — já possuía parentesco_cliente        : ${stats.puladosJaTinhaOficial}`);
  console.log(`[122] Pulados — legado vazio (checagem redundante)   : ${stats.puladosSemLegado}`);
  console.log(`[122] Erros de gravação                              : ${stats.errosSave}`);
  console.log('[122] ─────────────────────────────────────────────────────────────────');

}, (app) => {
  // DOWN — não reversível com precisão (não registramos quais linhas foram
  // tocadas nem o valor anterior de `parentesco_cliente`, que nesta migration
  // era sempre vazio antes do backfill). Reversão segura possível: zera
  // `parentesco_cliente` apenas para registros onde os dois campos ficaram
  // idênticos, sinal de que vieram deste backfill (heurística, documentada).
  const pacientes = app.findRecordsByFilter(
    'pacientes',
    'parentesco_responsavel != "" && parentesco_responsavel != null',
    '',
    99999,
    0
  );
  let revertidos = 0;
  for (const p of pacientes) {
    if (p.get('parentesco_cliente') === p.get('parentesco_responsavel')) {
      p.set('parentesco_cliente', '');
      try { app.save(p); revertidos++; } catch (e) { console.warn(`[122] DOWN: falha ao reverter ${p.id}: ${e.message}`); }
    }
  }
  console.log(`[122] DOWN: ${revertidos} registro(s) revertido(s) (heurística: parentesco_cliente idêntico ao legado).`);
});
