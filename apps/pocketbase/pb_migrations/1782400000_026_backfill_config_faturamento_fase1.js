/// <reference path="../pb_data/types.d.ts" />
//
// Migration 026 — TASK-101 / Fase 1 do PLANO_MIGRACAO_COMERCIAL
//
// Backfill de config_faturamento a partir dos campos legados de pacientes,
// apenas para contratos elegíveis. Migração de DADOS — nenhuma alteração de
// schema/collection. Arquitetura CONGELADA para esta sprint: nenhuma decisão
// nova foi tomada aqui, apenas execução do que já está aprovado em
// docs/arquitetura/PLANO_MIGRACAO_COMERCIAL.md (Fase 1) e docs/arquitetura/
// ARQUITETURA_COMERCIAL.md (seção 3.3, DEC-007/DOC-005).
//
// Critérios de elegibilidade (já aprovados, replicados aqui sem alteração):
//   - tipo_cobranca (com fallback para forma_cobranca, mesma regra já usada
//     hoje em financialEngine/calculator.js, escalaShared.js e demais motores
//     — achado do IMPACT-001) em: mensal, quinzenal, semanal, diario.
//     por_hora, por_plantao, pacote, personalizada NÃO são elegíveis nesta
//     fase (TD-006) — ficam no modelo legado, sem migração parcial.
//   - contrato.status === "ativo"
//   - contrato vigente na data de execução (vigencia_inicio/vigencia_fim;
//     campo vazio tratado como "sem restrição naquele extremo")
//   - contrato ainda não possui config_faturamento ativa vinculada (evita
//     sobrescrever dado já digitado via ConfigFinanceiraPage.jsx ou
//     PropostaConverterModal.jsx — achado do IMPACT-001)
//   - contrato é o mais recente e vigente entre os contratos do mesmo
//     paciente_id (evita popular a partir de um contrato substituído)
//
// Mapeamento oficial tipo_cobranca -> ciclo + base_calculo (DEC-007/DOC-005):
//   mensal    -> ciclo=mensal,    base_calculo=valor_fixo,  valor=valor_contrato_mensal
//   quinzenal -> ciclo=quinzenal, base_calculo=valor_fixo,  valor=valor_quinzenal
//   semanal   -> ciclo=semanal,   base_calculo=valor_fixo,  valor=valor_semanal
//   diario    -> ciclo=mensal,    base_calculo=por_diaria,  valor=valor_diario
//
// Fora do escopo aprovado (NÃO preenchidos por esta migration — lacuna
// registrada no relatório de TASK-101, não decidida aqui): dia_emissao,
// gatilho_data, dia_do_mes, regime, centro_custo_id. Apenas dia_vencimento é
// copiado, por ter nome/semântica idêntica nas duas coleções.
//
// origem = "backfill-fase1" em toda linha criada — usado pelo DOWN para
// apagar somente o que esta migration criou, sem tocar em config_faturamento
// pré-existente (criada manualmente pelas telas já em uso).
//
// Hardening (TASK-101B, achado #4 da auditoria TASK-101A): contrato elegível
// sem `vigencia_inicio` cadastrada NÃO recebe fallback para a data de
// execução da migration. Nenhum valor substituto é inventado — o contrato é
// registrado no relatório de exceções e a migration segue normalmente para
// os demais. Consistente com DEC-003 (dado ausente/incerto deve ficar
// visível, não mascarado por um valor plausível).
//
// ── NOTA OPERACIONAL DE EXECUÇÃO (homologação/produção) ─────────────────────
// O relatório de exceções desta migration (contagens + lista de contratos
// não migrados, motivo a motivo) é emitido apenas via console.log/
// console.warn no momento da execução — o PocketBase NÃO persiste esse log
// em nenhuma coleção. Antes de aplicar esta migration em homologação ou
// produção, capture a saída padrão do processo em arquivo, por exemplo:
//
//   ./pocketbase serve --migrationsDir=./pb_migrations ... > migration_fase1.log 2>&1
//
// Sem essa captura, o relatório de exceções (quais contratos ficaram de fora
// e por quê) é perdido assim que o terminal/processo encerrar. Nenhum
// mecanismo de persistência foi implementado para isso — esta é apenas uma
// instrução operacional para quem for aplicar a migration (achado #6 da
// auditoria TASK-101A).
//

migrate((app) => {
  const TIPO_COBRANCA_MAP = {
    mensal:    { ciclo: 'mensal',    base_calculo: 'valor_fixo', campoValor: 'valor_contrato_mensal' },
    quinzenal: { ciclo: 'quinzenal', base_calculo: 'valor_fixo', campoValor: 'valor_quinzenal' },
    semanal:   { ciclo: 'semanal',   base_calculo: 'valor_fixo', campoValor: 'valor_semanal' },
    diario:    { ciclo: 'mensal',    base_calculo: 'por_diaria', campoValor: 'valor_diario' },
  };

  const hojeMs = Date.now();

  const stats = {
    contratosAtivosEncontrados: 0,
    avaliadosAposVigencia: 0,
    criados: 0,
    puladosNaoVigente: 0,
    puladosSubstituidoPorMaisRecente: 0,
    puladosJaTemConfigAtiva: 0,
    puladosPacienteNaoEncontrado: 0,
    puladosTipoCobrancaNaoElegivel: 0,
    puladosSemValor: 0,
    puladosSemVigenciaInicio: 0,
    errosSave: 0,
  };
  const excecoes = [];

  const vigente = (contrato) => {
    const ini = contrato.get('vigencia_inicio');
    const fim = contrato.get('vigencia_fim');
    if (ini && new Date(ini).getTime() > hojeMs) return false;
    if (fim && new Date(fim).getTime() < hojeMs) return false;
    return true;
  };

  const contratosAtivos = app.findRecordsByFilter(
    'contratos',
    'status = "ativo"',
    '-vigencia_inicio',
    99999,
    0
  );
  stats.contratosAtivosEncontrados = contratosAtivos.length;

  // Agrupa por paciente_id para aplicar o critério "mais recente e vigente"
  const porPaciente = {};
  for (const c of contratosAtivos) {
    if (!vigente(c)) {
      stats.puladosNaoVigente++;
      excecoes.push(`[026][EXCEÇÃO] Contrato ${c.id}: não vigente na data de execução (vigencia_inicio/vigencia_fim).`);
      continue;
    }
    const pacId = c.get('paciente_id');
    if (!porPaciente[pacId]) porPaciente[pacId] = [];
    porPaciente[pacId].push(c);
  }

  for (const pacId in porPaciente) {
    const candidatos = porPaciente[pacId];
    // Ordena por vigencia_inicio desc (vazio = mais antigo), depois por created desc
    candidatos.sort((a, b) => {
      const ai = a.get('vigencia_inicio') || '';
      const bi = b.get('vigencia_inicio') || '';
      if (ai !== bi) return ai < bi ? 1 : -1;
      const ac = a.get('created') || '';
      const bc = b.get('created') || '';
      return ac < bc ? 1 : -1;
    });
    const escolhido = candidatos[0];
    for (let i = 1; i < candidatos.length; i++) {
      stats.puladosSubstituidoPorMaisRecente++;
      excecoes.push(`[026][EXCEÇÃO] Contrato ${candidatos[i].id} (paciente ${pacId}): existe contrato mais recente e vigente (${escolhido.id}) para o mesmo paciente — não migrado.`);
    }

    stats.avaliadosAposVigencia++;
    const contrato = escolhido;

    // Já existe config_faturamento ativa vinculada a este contrato?
    const configsExistentes = app.findRecordsByFilter(
      'config_faturamento',
      `contrato_id = "${contrato.id}" && ativo = true`,
      '',
      1,
      0
    );
    if (configsExistentes.length > 0) {
      stats.puladosJaTemConfigAtiva++;
      excecoes.push(`[026][EXCEÇÃO] Contrato ${contrato.id}: já possui config_faturamento ativa (${configsExistentes[0].id}) — não sobrescrito.`);
      continue;
    }

    let paciente;
    try {
      paciente = app.findRecordById('pacientes', pacId);
    } catch (e) {
      stats.puladosPacienteNaoEncontrado++;
      excecoes.push(`[026][EXCEÇÃO] Contrato ${contrato.id}: paciente ${pacId} não encontrado.`);
      continue;
    }

    // tipo_cobranca com fallback para forma_cobranca — mesma regra do motor de
    // cálculo hoje (financialEngine/calculator.js, escalaShared.js etc.)
    let tc = paciente.get('tipo_cobranca') || paciente.get('forma_cobranca') || '';
    if (tc === 'diaria') tc = 'diario'; // mesma normalização da migration 018

    const regra = TIPO_COBRANCA_MAP[tc];
    if (!regra) {
      stats.puladosTipoCobrancaNaoElegivel++;
      excecoes.push(`[026][EXCEÇÃO] Contrato ${contrato.id} (paciente ${pacId}): tipo_cobranca="${tc || '(vazio)'}" não é elegível para a Fase 1 (TD-006).`);
      continue;
    }

    const valor = Number(paciente.get(regra.campoValor)) || 0;
    if (valor <= 0) {
      stats.puladosSemValor++;
      excecoes.push(`[026][EXCEÇÃO] Contrato ${contrato.id} (paciente ${pacId}): campo "${regra.campoValor}" vazio/zero — nada a migrar.`);
      continue;
    }

    // Hardening TASK-101B: contrato sem vigencia_inicio cadastrada NÃO recebe
    // fallback para a data de execução — vira exceção, sem valor substituto.
    const vigenciaInicioContrato = contrato.get('vigencia_inicio');
    if (!vigenciaInicioContrato) {
      stats.puladosSemVigenciaInicio++;
      excecoes.push(`[026][EXCEÇÃO] Contrato ${contrato.id} (paciente ${pacId}): sem vigencia_inicio cadastrada — não é possível determinar desde quando a regra de faturamento é válida. Requer correção do cadastro do contrato antes de migrar.`);
      continue;
    }

    const collection = app.findCollectionByNameOrId('config_faturamento');
    const record = new Record(collection);
    record.set('contrato_id', contrato.id);
    record.set('base_calculo', regra.base_calculo);
    record.set('ciclo', regra.ciclo);
    record.set('valor_fixo', valor);
    record.set('dia_vencimento', Number(paciente.get('dia_vencimento')) || null);
    record.set('vigencia_inicio', vigenciaInicioContrato);
    record.set('vigencia_fim', '');
    record.set('ativo', true);
    record.set('origem', 'backfill-fase1');
    record.set('criado_por', 'TASK-101');
    record.set('observacoes', `Backfill Fase 1 (TASK-101) — origem: pacientes/${pacId}, tipo_cobranca="${tc}".`);

    try {
      app.save(record);
      stats.criados++;
    } catch (e) {
      stats.errosSave++;
      excecoes.push(`[026][ERRO] Falha ao salvar config_faturamento para contrato ${contrato.id}: ${e.message}`);
    }
  }

  console.log('[026] ─── Backfill config_faturamento — Fase 1 / TASK-101 — Relatório ───');
  console.log(`[026] Contratos ativos encontrados                    : ${stats.contratosAtivosEncontrados}`);
  console.log(`[026] Avaliados após filtro de vigência/duplicidade   : ${stats.avaliadosAposVigencia}`);
  console.log(`[026] Criados                                         : ${stats.criados}`);
  console.log(`[026] Pulados — não vigente                           : ${stats.puladosNaoVigente}`);
  console.log(`[026] Pulados — substituído por contrato mais recente : ${stats.puladosSubstituidoPorMaisRecente}`);
  console.log(`[026] Pulados — já possui config_faturamento ativa    : ${stats.puladosJaTemConfigAtiva}`);
  console.log(`[026] Pulados — paciente não encontrado               : ${stats.puladosPacienteNaoEncontrado}`);
  console.log(`[026] Pulados — tipo_cobranca não elegível (TD-006)   : ${stats.puladosTipoCobrancaNaoElegivel}`);
  console.log(`[026] Pulados — sem valor a migrar                    : ${stats.puladosSemValor}`);
  console.log(`[026] Pulados — sem vigencia_inicio cadastrada        : ${stats.puladosSemVigenciaInicio}`);
  console.log(`[026] Erros de gravação                               : ${stats.errosSave}`);
  console.log('[026] ──────────────────────────────────────────────────────────────────');
  if (excecoes.length > 0) {
    console.warn('[026] Relatório de exceções (requer análise manual, nenhuma ação automática):');
    excecoes.forEach(e => console.warn(`  ${e}`));
  }

}, (app) => {
  const criados = app.findRecordsByFilter('config_faturamento', 'origem = "backfill-fase1"', '', 99999, 0);
  console.log(`[026] DOWN: removendo ${criados.length} registro(s) criado(s) pelo backfill da Fase 1.`);
  for (const r of criados) {
    try { app.delete(r); } catch (e) { console.warn(`[026] DOWN: falha ao remover ${r.id}: ${e.message}`); }
  }
});
