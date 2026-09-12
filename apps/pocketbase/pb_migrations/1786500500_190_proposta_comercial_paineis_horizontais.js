/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 — rodada VISUAL (formatação aprovada pelo PO): a seção
// "Identificação" da Proposta Comercial deixa de ser uma pilha vertical de
// Fields soltos e vira um PAINEL HORIZONTAL organizado (FieldGroup com 3
// colunas — rótulos em caixa alta sobre valores fortes, referência visual
// aprovada). "Dados do Cliente" (que já era FieldGroup) passa de 2 para 3
// colunas pela mesma razão (ocupação equilibrada da página).
//
// Nenhum campo/placeholder muda — é exclusivamente a ESTRUTURA visual dos
// mesmos nós (vocabulário existente: FieldGroup.colunas 1..3, validador
// oficial). Mesma disciplina de SQL cru + idempotência das migrations
// 185/187 (causa raiz do JSVM documentada na 185).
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

  /** @returns {object|null} nova árvore ou null (já aplicada/ilegível — idempotente). */
  function calcularNovaArvore(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;
    let mudou = false;

    // 1. Identificação: Fields soltos → FieldGroup colunas 3 (painel)
    const ident = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Identificação');
    if (ident && Array.isArray(ident.filhos) && ident.filhos.length > 0 && ident.filhos.every((f) => f && f.tipo === 'Field')) {
      ident.filhos = [{ tipo: 'FieldGroup', props: { colunas: 3 }, filhos: ident.filhos }];
      mudou = true;
    }

    // 2. Dados do Cliente: FieldGroup 2 colunas → 3 colunas
    const dados = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Dados do Cliente');
    const grupoDados = dados && Array.isArray(dados.filhos)
      ? dados.filhos.find((f) => f && f.tipo === 'FieldGroup')
      : null;
    if (grupoDados && grupoDados.props && grupoDados.props.colunas === 2) {
      grupoDados.props.colunas = 3;
      mudou = true;
    }

    return mudou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log('[190] template não encontrado — nada a fazer.'); return; }

  const nova = calcularNovaArvore(lerArvoreTexto('sdp_templates', tpl.id));
  if (nova) {
    gravarArvoreTexto('sdp_templates', tpl.id, nova);
    console.log(`[190] sdp_templates ${tpl.id}: painéis horizontais aplicados (Identificação → FieldGroup 3 col; Dados do Cliente → 3 col).`);
  } else {
    console.log(`[190] sdp_templates ${tpl.id}: já aplicada (idempotente) — nada a fazer.`);
  }

  const listaIds = arrayOf(new DynamicModel({ id: '' }));
  app.db().newQuery('SELECT id FROM sdp_template_versoes WHERE template = {:tpl}').bind({ tpl: tpl.id }).all(listaIds);
  let atualizadas = 0;
  for (const v of listaIds) {
    const novaVersao = calcularNovaArvore(lerArvoreTexto('sdp_template_versoes', v.id));
    if (novaVersao) { gravarArvoreTexto('sdp_template_versoes', v.id, novaVersao); atualizadas += 1; }
  }
  console.log(`[190] ${atualizadas} versão(ões) atualizada(s) de ${listaIds.length}.`);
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
    if (ident && Array.isArray(ident.filhos) && ident.filhos.length === 1 && ident.filhos[0].tipo === 'FieldGroup') {
      ident.filhos = ident.filhos[0].filhos;
      mudou = true;
    }
    const dados = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Dados do Cliente');
    const grupoDados = dados && Array.isArray(dados.filhos) ? dados.filhos.find((f) => f && f.tipo === 'FieldGroup') : null;
    if (grupoDados && grupoDados.props && grupoDados.props.colunas === 3) {
      grupoDados.props.colunas = 2;
      mudou = true;
    }
    return mudou ? arvore : null;
  }
  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) return;
  const nova = desfazer(lerArvoreTexto('sdp_templates', tpl.id));
  if (nova) gravarArvoreTexto('sdp_templates', tpl.id, nova);
  const listaIds = arrayOf(new DynamicModel({ id: '' }));
  app.db().newQuery('SELECT id FROM sdp_template_versoes WHERE template = {:tpl}').bind({ tpl: tpl.id }).all(listaIds);
  for (const v of listaIds) {
    const novaVersao = desfazer(lerArvoreTexto('sdp_template_versoes', v.id));
    if (novaVersao) gravarArvoreTexto('sdp_template_versoes', v.id, novaVersao);
  }
});
