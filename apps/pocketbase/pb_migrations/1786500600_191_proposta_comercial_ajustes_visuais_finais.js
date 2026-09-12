/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 — rodada VISUAL, ajustes finais da árvore (referência aprovada):
//   1. "Identificação" passa a numerada:true — ganha a mesma FAIXA azul de
//      seção das demais (na referência aprovada, "Identificação da Proposta"
//      é a seção nº 1 com faixa; hoje ela renderiza como heading solto).
//   2. "Condições Comerciais": o FieldGroup interno "Condições" passa de 1
//      para 3 colunas — painel horizontal (mesma razão da migration 190).
// Vocabulário existente, SQL cru, idempotente (disciplina das 185/187/190).
migrate((app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  function lerArvoreTexto(tabela, id) {
    const linha = new DynamicModel({ arvore: '' });
    app.db().newQuery(`SELECT arvore FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha.arvore;
  }
  function gravarArvoreTexto(tabela, id, arvoreObjeto) {
    app.db().newQuery(`UPDATE ${tabela} SET arvore = {:nova} WHERE id = {:id}`)
      .bind({ nova: JSON.stringify(arvoreObjeto), id }).execute();
  }
  function calcular(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;
    let mudou = false;
    const ident = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Identificação');
    if (ident && ident.props.numerada !== true) { ident.props.numerada = true; mudou = true; }
    const cond = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Condições Comerciais');
    const grupo = cond && Array.isArray(cond.filhos) ? cond.filhos.find((f) => f && f.tipo === 'FieldGroup') : null;
    if (grupo && grupo.props && grupo.props.colunas === 1) { grupo.props.colunas = 3; mudou = true; }
    return mudou ? arvore : null;
  }
  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log('[191] template não encontrado.'); return; }
  const nova = calcular(lerArvoreTexto('sdp_templates', tpl.id));
  if (nova) { gravarArvoreTexto('sdp_templates', tpl.id, nova); console.log('[191] ajustes visuais aplicados no template.'); }
  else console.log('[191] já aplicada (idempotente).');
  const listaIds = arrayOf(new DynamicModel({ id: '' }));
  app.db().newQuery('SELECT id FROM sdp_template_versoes WHERE template = {:tpl}').bind({ tpl: tpl.id }).all(listaIds);
  let n = 0;
  for (const v of listaIds) {
    const nv = calcular(lerArvoreTexto('sdp_template_versoes', v.id));
    if (nv) { gravarArvoreTexto('sdp_template_versoes', v.id, nv); n += 1; }
  }
  console.log(`[191] ${n} versão(ões) atualizada(s).`);
}, (app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  function lerArvoreTexto(tabela, id) {
    const linha = new DynamicModel({ arvore: '' });
    app.db().newQuery(`SELECT arvore FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha.arvore;
  }
  function gravarArvoreTexto(tabela, id, arvoreObjeto) {
    app.db().newQuery(`UPDATE ${tabela} SET arvore = {:nova} WHERE id = {:id}`)
      .bind({ nova: JSON.stringify(arvoreObjeto), id }).execute();
  }
  function desfazer(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;
    let mudou = false;
    const ident = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Identificação');
    if (ident && ident.props.numerada === true) { ident.props.numerada = false; mudou = true; }
    const cond = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Condições Comerciais');
    const grupo = cond && Array.isArray(cond.filhos) ? cond.filhos.find((f) => f && f.tipo === 'FieldGroup') : null;
    if (grupo && grupo.props && grupo.props.colunas === 3) { grupo.props.colunas = 1; mudou = true; }
    return mudou ? arvore : null;
  }
  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) return;
  const nova = desfazer(lerArvoreTexto('sdp_templates', tpl.id));
  if (nova) gravarArvoreTexto('sdp_templates', tpl.id, nova);
  const listaIds = arrayOf(new DynamicModel({ id: '' }));
  app.db().newQuery('SELECT id FROM sdp_template_versoes WHERE template = {:tpl}').bind({ tpl: tpl.id }).all(listaIds);
  for (const v of listaIds) {
    const nv = desfazer(lerArvoreTexto('sdp_template_versoes', v.id));
    if (nv) gravarArvoreTexto('sdp_template_versoes', v.id, nv);
  }
});
