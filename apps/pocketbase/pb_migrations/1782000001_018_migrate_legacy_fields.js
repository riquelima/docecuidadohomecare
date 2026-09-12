/// <reference path="../pb_data/types.d.ts" />
//
// Migration 018 — Migração de campos legados para campos oficiais
//
// BUG-002: modalidade_atendimento (legado) → tipo_atendimento (oficial)
// BUG-003: forma_cobranca (legado) → tipo_cobranca (oficial)
//
// Regras de mapeamento BUG-002:
//   diurno_diario      → diurno_todos_dias
//   noturno_diario     → noturno_todos_dias
//   24h_diario         → 24_horas
//   diurno_seg_sex     → seg_sex
//   noturno_seg_sex    → personalizado  (+ dias_semana_personalizado + turno_personalizado)
//   24h_seg_sex        → personalizado  (+ escala_personalizada com 24h seg a sex)
//   fins_de_semana     → fins_semana
//   apenas_sabados     → personalizado  (+ dias_semana_personalizado: ['sab'])
//   apenas_domingos    → personalizado  (+ dias_semana_personalizado: ['dom'])
//   personalizado      → personalizado  (sem alteração de valor; mantém dias/turno já gravados)
//
// Regras de mapeamento BUG-003:
//   diaria             → diario  (único valor diferente; os demais são idênticos)
//
// Após migração bem-sucedida, modalidade_atendimento e forma_cobranca são esvaziados.
// Em caso de valor desconhecido, o campo legado é PRESERVADO e o aviso é logado.
//

migrate((app) => {
  // ── Mapeamentos BUG-002 ────────────────────────────────────────────────────
  const MAP_SIMPLES = {
    'diurno_diario':  'diurno_todos_dias',
    'noturno_diario': 'noturno_todos_dias',
    '24h_diario':     '24_horas',
    'diurno_seg_sex': 'seg_sex',
    'fins_de_semana': 'fins_semana',
    'personalizado':  'personalizado',
  };

  const MAP_EXTRA = {
    'noturno_seg_sex': {
      tipo_atendimento: 'personalizado',
      dias_semana_personalizado: ['seg', 'ter', 'qua', 'qui', 'sex'],
      turno_personalizado: 'noturno',
    },
    '24h_seg_sex': {
      tipo_atendimento: 'personalizado',
      escala_personalizada: JSON.stringify({
        seg: '24h', ter: '24h', qua: '24h', qui: '24h', sex: '24h',
        sab: 'Folga', dom: 'Folga'
      }),
    },
    'apenas_sabados': {
      tipo_atendimento: 'personalizado',
      dias_semana_personalizado: ['sab'],
      turno_personalizado: 'diurno',
    },
    'apenas_domingos': {
      tipo_atendimento: 'personalizado',
      dias_semana_personalizado: ['dom'],
      turno_personalizado: 'diurno',
    },
  };

  // ── Contadores para log detalhado ──────────────────────────────────────────
  const stats = {
    modalidade: {
      total:           0,  // tinham modalidade_atendimento preenchido
      migrados:        0,  // legado → oficial (tipo_atendimento era vazio)
      ja_preenchidos:  0,  // oficial já tinha valor; legado apenas esvaziado
      sem_mapeamento:  0,  // valor desconhecido; legado PRESERVADO por segurança
      erros_save:      0,  // falha ao persistir
    },
    cobranca: {
      total:           0,
      migrados:        0,
      ja_preenchidos:  0,
      erros_save:      0,
    },
  };
  const avisos = [];

  // ── Busca todos os pacientes com ao menos um campo legado preenchido ───────
  // Nota: limit=99999 é explícito para evitar ambiguidade com limit=0 em
  // algumas versões do PocketBase JSVM (comportamento de "sem limite" não
  // é garantido pela documentação pública ao usar 0 neste contexto).
  const pacientes = app.findRecordsByFilter(
    'pacientes',
    'modalidade_atendimento != "" || forma_cobranca != ""',
    '-created',
    99999,
    0
  );

  for (const pac of pacientes) {
    let alterado = false;

    // ── BUG-002: modalidade_atendimento → tipo_atendimento ─────────────────
    const modalidadeLegada = pac.getString('modalidade_atendimento');
    if (modalidadeLegada) {
      stats.modalidade.total++;
      const tipoAtual = pac.getString('tipo_atendimento');

      if (tipoAtual) {
        // Campo oficial já preenchido — apenas esvazia o legado.
        pac.set('modalidade_atendimento', '');
        alterado = true;
        stats.modalidade.ja_preenchidos++;

      } else {
        const simples = MAP_SIMPLES[modalidadeLegada];
        const extra   = MAP_EXTRA[modalidadeLegada];

        if (simples !== undefined) {
          // Mapeamento direto 1:1
          pac.set('tipo_atendimento', simples);
          pac.set('modalidade_atendimento', '');
          alterado = true;
          stats.modalidade.migrados++;

        } else if (extra !== undefined) {
          // Mapeamento com campos complementares
          pac.set('tipo_atendimento', extra.tipo_atendimento);
          if (extra.dias_semana_personalizado) {
            pac.set('dias_semana_personalizado', extra.dias_semana_personalizado);
          }
          if (extra.turno_personalizado) {
            pac.set('turno_personalizado', extra.turno_personalizado);
          }
          if (extra.escala_personalizada && !pac.getString('escala_personalizada')) {
            pac.set('escala_personalizada', extra.escala_personalizada);
          }
          pac.set('modalidade_atendimento', '');
          alterado = true;
          stats.modalidade.migrados++;

        } else {
          // VALOR DESCONHECIDO — NÃO apaga o campo legado (preservação de dados).
          stats.modalidade.sem_mapeamento++;
          avisos.push(
            `[018][PRESERVADO] Paciente ${pac.getId()} ("${pac.getString('nome')}"): ` +
            `modalidade_atendimento="${modalidadeLegada}" sem mapeamento definido. ` +
            `Campo legado mantido. Requer revisão manual.`
          );
        }
      }
    }

    // ── BUG-003: forma_cobranca → tipo_cobranca ─────────────────────────────
    const formaLegada = pac.getString('forma_cobranca');
    if (formaLegada) {
      stats.cobranca.total++;
      const tipoCobrancaAtual = pac.getString('tipo_cobranca');

      if (tipoCobrancaAtual) {
        // Campo oficial já preenchido — apenas esvazia o legado.
        pac.set('forma_cobranca', '');
        alterado = true;
        stats.cobranca.ja_preenchidos++;

      } else {
        // 'diaria' → 'diario'; todos os demais valores são idênticos nos dois campos.
        const novoValor = formaLegada === 'diaria' ? 'diario' : formaLegada;
        pac.set('tipo_cobranca', novoValor);
        pac.set('forma_cobranca', '');
        alterado = true;
        stats.cobranca.migrados++;
      }
    }

    // ── Persiste somente se houve alteração ────────────────────────────────
    if (alterado) {
      try {
        app.save(pac);
      } catch (e) {
        const msg = `[018][ERRO] Falha ao salvar paciente ${pac.getId()} ("${pac.getString('nome')}"): ${e.message}`;
        avisos.push(msg);
        // Contabiliza o erro na categoria correspondente
        if (pac.getString('modalidade_atendimento') !== '' || stats.modalidade.total > 0) {
          stats.modalidade.erros_save++;
        }
        if (pac.getString('forma_cobranca') !== '' || stats.cobranca.total > 0) {
          stats.cobranca.erros_save++;
        }
      }
    }
  }

  // ── Relatório de execução ──────────────────────────────────────────────────
  console.log('[018] ─── Migração de Campos Legados — Relatório ───────────────');
  console.log(`[018] BUG-002 (modalidade_atendimento → tipo_atendimento):`);
  console.log(`[018]   Total processados   : ${stats.modalidade.total}`);
  console.log(`[018]   Migrados            : ${stats.modalidade.migrados}`);
  console.log(`[018]   Já preenchidos      : ${stats.modalidade.ja_preenchidos}`);
  console.log(`[018]   Sem mapeamento (!)  : ${stats.modalidade.sem_mapeamento}`);
  console.log(`[018]   Erros de save       : ${stats.modalidade.erros_save}`);
  console.log(`[018] BUG-003 (forma_cobranca → tipo_cobranca):`);
  console.log(`[018]   Total processados   : ${stats.cobranca.total}`);
  console.log(`[018]   Migrados            : ${stats.cobranca.migrados}`);
  console.log(`[018]   Já preenchidos      : ${stats.cobranca.ja_preenchidos}`);
  console.log(`[018]   Erros de save       : ${stats.cobranca.erros_save}`);
  console.log('[018] ──────────────────────────────────────────────────────────');

  if (avisos.length > 0) {
    console.warn('[018] Itens que requerem atenção:');
    avisos.forEach(a => console.warn(`  ${a}`));
  }

  const totalErros = stats.modalidade.erros_save + stats.cobranca.erros_save +
                     stats.modalidade.sem_mapeamento;
  if (totalErros > 0) {
    console.warn(`[018] ATENÇÃO: ${totalErros} registro(s) requerem revisão manual.`);
  } else {
    console.log('[018] Migração concluída sem erros críticos.');
  }

}, (app) => {
  // ── DOWN: migration de dados não é reversível automaticamente ─────────────
  // Os campos legados foram esvaziados e o dado foi copiado para os oficiais.
  // Para reverter, restaure um backup do banco anterior a esta migration.
  console.warn('[018] DOWN: migração de dados NÃO é reversível automaticamente.');
  console.warn('[018] Para reverter, restaure um backup do banco anterior a esta migration.');
});
