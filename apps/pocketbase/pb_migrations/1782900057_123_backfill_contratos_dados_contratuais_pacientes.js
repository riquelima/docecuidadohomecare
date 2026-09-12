/// <reference path="../pb_data/types.d.ts" />
//
// Migration 123 — Fase C1 (Consolidação da Fonte Oficial Única), Grupo 2
//
// Backfill de `contratos.numero`/`vigencia_inicio`/`vigencia_fim` a partir dos
// campos legados de `pacientes` (numero_contrato, inicio_vigencia/
// data_inicio_contrato, fim_vigencia/data_fim_contrato). Migração de DADOS —
// nenhuma alteração de schema/collection (todos os campos já existem).
//
// Contexto: a Matriz de Consolidação da Fonte Oficial Única (Fase C, EPIC
// JORNADA_PACIENTE) classificou este grupo ("Dados Contratuais") como oficial
// em `contratos`, com `pacientes.*` como cópia legada a congelar. Diferente da
// migration 026 (que cria registros novos em config_faturamento), esta migration
// só ATUALIZA contratos já existentes — nunca cria contrato novo (isso é papel
// do fluxo normal de cadastro/conversão de proposta).
//
// Critério de elegibilidade por paciente:
//   - deve ter pelo menos 1 contrato (qualquer status — mesmo critério de
//     "contrato aberto" usado por comercialEngine.buscarContratoParaSincronizacao,
//     BUG-026/Achado 3: qualquer estado não-terminal conta, mas aqui incluímos
//     também `encerrado` porque o objetivo é só preencher um campo vazio num
//     registro histórico, não decidir criar/atualizar);
//   - se houver mais de 1 contrato para o mesmo paciente, usa o mais recente
//     (`-created`) — mesmo critério de desempate já usado nas migrations 026/122;
//   - só grava em `contratos.numero`/`vigencia_inicio`/`vigencia_fim` quando o
//     campo estiver vazio no contrato E o campo legado correspondente em
//     `pacientes` tiver valor — nunca sobrescreve dado já existente no contrato
//     (consistente com DEC-003: dado existente nunca é substituído silenciosamente).
//
// Mapeamento (mesmo da Matriz de Consolidação, Grupo 2):
//   pacientes.numero_contrato                          -> contratos.numero
//   pacientes.inicio_vigencia || data_inicio_contrato   -> contratos.vigencia_inicio
//   pacientes.fim_vigencia || data_fim_contrato         -> contratos.vigencia_fim
//
// Fora do escopo desta migration (Grupo 5, bloqueado): status_contrato,
// data_assinatura — nenhum dos dois é tocado aqui.
//
migrate((app) => {
  const stats = {
    contratosAvaliados: 0,
    atualizados: 0,
    puladosSemCampoLegado: 0,
    puladosJaTinhaOficial: 0,
    puladosSubstituidoPorMaisRecente: 0,
    puladosPacienteNaoEncontrado: 0,
    errosSave: 0,
  };
  const excecoes = [];

  const todosContratos = app.findRecordsByFilter('contratos', '', '-created', 99999, 0);

  // Agrupa por paciente_id — só o mais recente de cada paciente é elegível.
  const porPaciente = {};
  for (const c of todosContratos) {
    const pacId = c.get('paciente_id');
    if (!pacId) continue;
    if (!porPaciente[pacId]) porPaciente[pacId] = [];
    porPaciente[pacId].push(c);
  }

  for (const pacId in porPaciente) {
    const candidatos = porPaciente[pacId]; // já vem ordenado por -created (findRecordsByFilter)
    const contrato = candidatos[0];
    for (let i = 1; i < candidatos.length; i++) {
      stats.puladosSubstituidoPorMaisRecente++;
      excecoes.push(`[123][EXCEÇÃO] Contrato ${candidatos[i].id} (paciente ${pacId}): existe contrato mais recente (${contrato.id}) para o mesmo paciente — não avaliado para backfill.`);
    }

    stats.contratosAvaliados++;

    let paciente;
    try {
      paciente = app.findRecordById('pacientes', pacId);
    } catch (e) {
      stats.puladosPacienteNaoEncontrado++;
      excecoes.push(`[123][EXCEÇÃO] Contrato ${contrato.id}: paciente ${pacId} não encontrado.`);
      continue;
    }

    const patch = {};

    const numeroOficial = contrato.get('numero');
    const numeroLegado = paciente.get('numero_contrato');
    if ((!numeroOficial || String(numeroOficial).trim() === '') && numeroLegado) {
      patch.numero = numeroLegado;
    }

    const vigenciaInicioOficial = contrato.get('vigencia_inicio');
    const vigenciaInicioLegado = paciente.get('inicio_vigencia') || paciente.get('data_inicio_contrato');
    if (!vigenciaInicioOficial && vigenciaInicioLegado) {
      patch.vigencia_inicio = vigenciaInicioLegado;
    }

    const vigenciaFimOficial = contrato.get('vigencia_fim');
    const vigenciaFimLegado = paciente.get('fim_vigencia') || paciente.get('data_fim_contrato');
    if (!vigenciaFimOficial && vigenciaFimLegado) {
      patch.vigencia_fim = vigenciaFimLegado;
    }

    if (Object.keys(patch).length === 0) {
      if (numeroOficial || vigenciaInicioOficial || vigenciaFimOficial) {
        stats.puladosJaTinhaOficial++;
      } else {
        stats.puladosSemCampoLegado++;
      }
      continue;
    }

    try {
      Object.entries(patch).forEach(([campo, valor]) => contrato.set(campo, valor));
      app.save(contrato);
      stats.atualizados++;
    } catch (e) {
      stats.errosSave++;
      excecoes.push(`[123][ERRO] Falha ao atualizar contrato ${contrato.id} (paciente ${pacId}): ${e.message}`);
    }
  }

  console.log('[123] ─── Backfill dados contratuais (numero/vigencia_inicio/vigencia_fim) — Fase C1 / Grupo 2 — Relatório ───');
  console.log(`[123] Contratos avaliados (1 por paciente, o mais recente) : ${stats.contratosAvaliados}`);
  console.log(`[123] Atualizados                                          : ${stats.atualizados}`);
  console.log(`[123] Pulados — já tinha algum campo oficial preenchido    : ${stats.puladosJaTinhaOficial}`);
  console.log(`[123] Pulados — sem nenhum campo legado para copiar        : ${stats.puladosSemCampoLegado}`);
  console.log(`[123] Pulados — substituído por contrato mais recente      : ${stats.puladosSubstituidoPorMaisRecente}`);
  console.log(`[123] Pulados — paciente não encontrado                    : ${stats.puladosPacienteNaoEncontrado}`);
  console.log(`[123] Erros de gravação                                    : ${stats.errosSave}`);
  console.log('[123] ────────────────────────────────────────────────────────────────────────────');
  if (excecoes.length > 0) {
    console.warn('[123] Relatório de exceções (requer análise manual, nenhuma ação automática):');
    excecoes.forEach((e) => console.warn(`  ${e}`));
  }

}, (app) => {
  // DOWN — não reversível com precisão (não registramos o valor anterior de
  // cada campo, que era sempre vazio antes do backfill nesta migration).
  // Sem heurística segura de reversão aqui (diferente da migration 122):
  // `numero`/`vigencia_inicio`/`vigencia_fim` podem legitimamente já ter sido
  // preenchidos por outro caminho (workflow oficial, ConfigFinanceiraPage)
  // depois desta migration rodar, e não há como distinguir isso do valor
  // copiado por ela. DOWN é um no-op deliberado — reversão exigiria backup
  // prévio do banco, não um script automático.
  console.log('[123] DOWN: no-op deliberado — ver comentário no arquivo da migration para o motivo.');
});
