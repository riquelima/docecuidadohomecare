/// <reference path="../pb_data/types.d.ts" />
/**
 * Migration 032 — TASK-OPS-001A: eliminação definitiva do legado do Motor de Escalas
 *
 * Contexto: existe hoje um único campo oficial de tipo de atendimento
 * (`pacientes.tipo_atendimento`, 12 valores, migration 014). O campo legado
 * `modalidade_atendimento` (migration 005, 9 valores + "personalizado") já foi
 * migrado e esvaziado pela migration 018 e não é mais gravado por nenhum
 * componente da aplicação. A collection `tipos_atendimento` (migration 024)
 * também mantinha 9 registros legados (`ativo:false`, códigos anteriores à
 * migration 014) para fins de retrocompatibilidade de exibição.
 *
 * Como não existem dados oficiais em produção (collection `pacientes` vazia),
 * esta migration remove definitivamente:
 *   1. O campo `pacientes.modalidade_atendimento` (não apenas desativa).
 *   2. Os 9 registros legados de `tipos_atendimento`.
 *
 * O vocabulário oficial de tipo_atendimento passa a ser exclusivamente os
 * 12 valores da migration 014 / seeds oficiais da migration 024.
 */

const CODIGOS_LEGADOS_TIPOS_ATENDIMENTO = [
  'diurno_diario',
  'noturno_diario',
  '24h_diario',
  'diurno_seg_sex',
  'noturno_seg_sex',
  '24h_seg_sex',
  'fins_de_semana',
  'apenas_sabados',
  'apenas_domingos',
];

migrate((app) => {
  // ── 1. Remover pacientes.modalidade_atendimento ───────────────────────────
  const colPacientes = app.findCollectionByNameOrId('pacientes');
  const campoLegado = colPacientes.fields.getByName('modalidade_atendimento');
  if (campoLegado) {
    colPacientes.fields.removeById(campoLegado.id);
    app.save(colPacientes);
    console.log('[032] pacientes.modalidade_atendimento removido.');
  } else {
    console.log('[032] pacientes.modalidade_atendimento já não existia — nada a fazer.');
  }

  // ── 2. Remover os 9 registros legados de tipos_atendimento ────────────────
  let removidos = 0;
  for (const codigo of CODIGOS_LEGADOS_TIPOS_ATENDIMENTO) {
    try {
      const recs = app.findRecordsByFilter('tipos_atendimento', `codigo = "${codigo}"`, '', 1, 0);
      if (recs && recs.length > 0) {
        app.delete(recs[0]);
        removidos++;
      }
    } catch (e) {
      console.warn(`[032] Falha ao remover tipo_atendimento legado '${codigo}':`, e.message);
    }
  }
  console.log(`[032] tipos_atendimento: ${removidos} registro(s) legado(s) removido(s).`);
  console.log('[032] Motor de Escalas — vocabulário oficial único consolidado (12 tipos, sem legado).');

}, (app) => {
  // ── DOWN: recria o campo (schema) mas NÃO restaura os registros legados ──
  // Consistente com o padrão já usado na migration 018: remoção/migração de
  // dados legados não é revertida automaticamente. Para restaurar os 9
  // registros de tipos_atendimento, reaplique a migration 024 em um banco novo.
  const colPacientes = app.findCollectionByNameOrId('pacientes');
  if (!colPacientes.fields.getByName('modalidade_atendimento')) {
    colPacientes.fields.add(new Field({
      name: 'modalidade_atendimento',
      type: 'select',
      required: false,
      maxSelect: 1,
      values: [
        'diurno_diario', 'noturno_diario', '24h_diario', 'diurno_seg_sex',
        'noturno_seg_sex', '24h_seg_sex', 'fins_de_semana', 'apenas_sabados',
        'apenas_domingos', 'personalizado',
      ],
    }));
    app.save(colPacientes);
  }
  console.warn('[032] DOWN: campo modalidade_atendimento recriado (schema only). Registros legados de tipos_atendimento NÃO são restaurados — reaplique a migration 024 em um banco novo, se necessário.');
});
