/// <reference path="../pb_data/types.d.ts" />
//
// Migration 165 — exclusão definitiva do template SDP arquivado
// "piloto-contrato-particular" (`sdp_templates`, id `r98g7zyosdq7gny`),
// autorizada explicitamente pelo usuário.
//
// Diagnóstico (que autoriza esta exclusão):
//   - Este é o ÚNICO template em estado `arquivado` em `sdp_templates` hoje.
//     Já estava oculto de toda a UI (Document Center/Document Studio
//     filtram `estado !== 'arquivado'` — ver `useSdpTemplateRegistry.js`).
//   - Preservado como `arquivado` (não excluído) durante a Fase 5 (Onda 4),
//     fielmente ao estado do backup pré-reset — não era pendência, era o
//     estado original.
//   - Verificação de referências cruzadas em TODAS as 70 tabelas de negócio
//     (colunas contendo "template"/"codigo"/"sdp"): ZERO linhas em
//     `documentos_gerados` ou qualquer outra tabela referenciam este
//     template (nem por `id`, nem por `registry_id`, nem por `codigo`).
//   - NÃO confundir com o template LEGADO homônimo da collection `templates`
//     (id `gdvwuobqvu9jrag`, "Contrato Particular de Prestação de
//     Serviços") — esse é o template REAL em uso hoje pelo workflow de
//     contratos (`ContratoViewModal.jsx`/`workflowExecutor.js`) e NÃO é
//     tocado por esta migration.
//
// Efeito: remove a linha de `sdp_templates` (id `r98g7zyosdq7gny`) e sua
// única versão em `sdp_template_versoes` (versao 1, pós-Base-Zero,
// migration 164). Nenhuma outra tabela é alterada.
//
// down(): reversão real exige restaurar o backup
// `backups_pre_reset/FASE6_DEL_ARQUIVADO_data_backup_pre_migration_20260723.db`
// manualmente — o down() abaixo é um no-op que apenas avisa, seguindo o
// mesmo padrão já adotado na migration 164 para operações destrutivas
// intencionais.

migrate((app) => {
  const ID_TEMPLATE = 'r98g7zyosdq7gny';
  const CODIGO_ESPERADO = 'piloto-contrato-particular';

  let tpl;
  try { tpl = app.findRecordById('sdp_templates', ID_TEMPLATE); } catch (e) { tpl = null; }

  if (!tpl) {
    console.log(`[165] template "${ID_TEMPLATE}" não encontrado em sdp_templates — nada a fazer (já excluído ou estado mudou).`);
    return;
  }

  if (tpl.get('codigo') !== CODIGO_ESPERADO || tpl.get('estado') !== 'arquivado') {
    console.warn(`[165] template "${ID_TEMPLATE}" não corresponde ao esperado (codigo="${tpl.get('codigo')}", estado="${tpl.get('estado')}") — abortando por segurança, nada foi excluído.`);
    return;
  }

  const versoes = app.findRecordsByFilter('sdp_template_versoes', `template = "${ID_TEMPLATE}"`, '', 0, 0);
  for (const v of versoes) {
    app.delete(v);
  }
  app.delete(tpl);

  console.log(`[165] template arquivado "${CODIGO_ESPERADO}" (${ID_TEMPLATE}) excluído — ${versoes.length} versão(ões) removida(s) junto.`);
}, (app) => {
  console.warn(
    "[165] down() é um NO-OP intencional: a exclusão do template arquivado " +
      "foi uma ação destrutiva autorizada explicitamente pelo usuário, não " +
      "reversível a partir desta migration. Para restaurar, use o backup " +
      "backups_pre_reset/FASE6_DEL_ARQUIVADO_data_backup_pre_migration_20260723.db"
  );
});
