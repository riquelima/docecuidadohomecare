/// <reference path="../pb_data/types.d.ts" />
// Migration 137 — Sprint 0 (Gate 4, ADR-013): reparo pontual de escrita
// parcial em sdp_templates.versao_atual do template
// "contrato-particular-servicos". NÃO implementa a ADR-013, NÃO altera o
// Template Registry, NÃO toca em arvore/componentes/placeholders/permissoes/
// autor/criado_em, e NÃO cria/altera/remove nenhuma linha em
// sdp_template_versoes. Apenas o contador `versao_atual` é corrigido.
//
// Diagnóstico que autoriza este reparo (Gate 4): duas execuções sucessivas
// do Publisher, com o defeito de versionamento da ADR-013 ainda não
// corrigido, deixaram sdp_templates.versao_atual = 3 enquanto
// sdp_template_versoes só tem as linhas versao=1 (seed) e versao=2
// (Publisher). Comparação estrutural completa (deep diff) confirmou que
// sdp_templates.arvore (hoje) é IDÊNTICO ao arvore da linha versao=2 — não
// existe conteúdo de uma "versão 3" real para preservar; o contador avançou
// sozinho porque sdp_templates.update() teve sucesso mas
// sdp_template_versoes.create() falhou por violação do índice único
// (template+versao).
migrate((app) => {
  const CODIGO = 'contrato-particular-servicos';
  const VERSAO_ATUAL_ESPERADA_ANTES = 3;
  const VERSAO_ATUAL_CORRIGIDA = 2;

  let rec;
  try {
    rec = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO}"`);
  } catch (e) {
    rec = null;
  }
  if (!rec) {
    console.log(`[137-reparo] template "${CODIGO}" não encontrado em sdp_templates — nada a fazer.`);
    return;
  }

  const versaoAtual = rec.get('versao_atual');
  if (versaoAtual !== VERSAO_ATUAL_ESPERADA_ANTES) {
    console.log(`[137-reparo] versao_atual atual é ${versaoAtual} (esperado ${VERSAO_ATUAL_ESPERADA_ANTES}) — nenhuma alteração feita (reparo já aplicado ou estado mudou desde o diagnóstico).`);
  } else {
    rec.set('versao_atual', VERSAO_ATUAL_CORRIGIDA);
    app.save(rec);
    console.log(`[137-reparo] sdp_templates.versao_atual de "${CODIGO}" corrigido: ${VERSAO_ATUAL_ESPERADA_ANTES} -> ${VERSAO_ATUAL_CORRIGIDA}. id=${rec.id}`);
  }

  // Validação (somente leitura) — estado final após o reparo.
  const recAtualizado = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO}"`);
  const versoes = app.findRecordsByFilter('sdp_template_versoes', `template = "${recAtualizado.id}"`, '+versao', 100, 0);
  console.log('[137-reparo][validação] sdp_templates.versao_atual =', recAtualizado.get('versao_atual'));
  console.log('[137-reparo][validação] sdp_templates.atualizado_em =', recAtualizado.get('atualizado_em'));
  console.log('[137-reparo][validação] sdp_template_versoes — total de linhas:', versoes.length);
  for (const v of versoes) {
    console.log(`[137-reparo][validação]   versao=${v.get('versao')} motivo="${v.get('motivo')}" data=${v.get('data')}`);
  }
}, (app) => {
  const CODIGO = 'contrato-particular-servicos';
  let rec;
  try {
    rec = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO}"`);
  } catch (e) {
    rec = null;
  }
  if (!rec) {
    console.log(`[137-reparo][down] template "${CODIGO}" não encontrado — nada a reverter.`);
    return;
  }
  rec.set('versao_atual', 3);
  app.save(rec);
  console.log(`[137-reparo][down] sdp_templates.versao_atual de "${CODIGO}" revertido: 2 -> 3.`);
});
