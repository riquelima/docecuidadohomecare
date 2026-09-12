/// <reference path="../pb_data/types.d.ts" />
// Migration 139 — exclusão do template LEGADO órfão "Contrato Particular de
// Prestação de Serviços" (collection `templates`, id `sebuf72dszvcg7c`),
// autorizada explicitamente pelo usuário (fase de testes, sem necessidade de
// preservar histórico).
//
// Contexto (ver diagnóstico): esse registro não é referenciado por nenhum
// fluxo vivo (nem workflowExecutor.js/ATIVACAO_CONTRATO, nem
// ContratoViewModal.jsx — ambos usam o OUTRO template "Contrato de Prestação
// de Serviços — Particular", id `gdvwuobqvu9jrag`, que permanece intocado).
// Existe 1 documento histórico em `documentos_gerados`
// (id `n20hdl9gh5ditg7`) com `template_id = "sebuf72dszvcg7c"`; o campo é
// relation com `cascadeDelete: false` (migration 020), então essa exclusão
// NÃO apaga nem corrompe o documento — ele mantém `titulo`/`status`/
// `dados_snapshot` gravados na própria linha; apenas o vínculo com o
// template de origem deixa de resolver.
//
// NÃO toca em `sdp_templates` nem no Template Registry da SDP. NÃO altera o
// template "Contrato de Prestação de Serviços — Particular" (`gdvwuobqvu9jrag`).
migrate((app) => {
  const ID_LEGADO_ORFAO = 'sebuf72dszvcg7c';

  let tpl;
  try { tpl = app.findRecordById('templates', ID_LEGADO_ORFAO); } catch (e) { tpl = null; }

  if (!tpl) {
    console.log(`[139-exclusao] template "${ID_LEGADO_ORFAO}" não encontrado em "templates" — nada a fazer (já excluído ou estado mudou).`);
    return;
  }

  const nome = tpl.get('nome');
  console.log(`[139-exclusao] excluindo template legado órfão: id=${ID_LEGADO_ORFAO} nome="${nome}"`);

  // Validação (somente leitura) do documento histórico que referencia este template — só para registrar no log, não bloqueia a exclusão.
  const historicos = app.findRecordsByFilter('documentos_gerados', `template_id = "${ID_LEGADO_ORFAO}"`, '', 100, 0);
  console.log(`[139-exclusao] documentos_gerados referenciando este template: ${historicos.length} (cascadeDelete=false — preservados, apenas o vínculo fica órfão).`);
  for (const h of historicos) {
    console.log(`[139-exclusao]   documentos_gerados id=${h.id} titulo="${h.get('titulo')}" status=${h.get('status')}`);
  }

  app.delete(tpl);
  console.log(`[139-exclusao] concluído: template "${ID_LEGADO_ORFAO}" excluído de "templates".`);
}, (app) => {
  console.log('[139-exclusao][down] irreversível — exclusão de registro não recria conteúdo original. Nenhuma ação executada.');
});
