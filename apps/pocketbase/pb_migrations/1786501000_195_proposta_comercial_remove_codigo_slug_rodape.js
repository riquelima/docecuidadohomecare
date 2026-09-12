/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 — rodada "modelo premium homologado em produção" (achado na
// verificação real do PDF exportado pela produção, 13/08/2026, rodada 12 de
// testes do PO após a migration 194):
//
// `DocFooter.props.documento.codigo` na árvore viva do template
// `proposta-comercial` está gravado com o valor `"proposta-comercial"` — o
// SLUG INTERNO do próprio template (identificador técnico do Registry SDP,
// usado em `codigo_template_sdp`/`registry.listar()`), não um número de
// proposta real. Resultado: o rodapé de TODA página exibe literalmente
// "proposta-comercial" para o cliente — vazamento de identificador técnico
// interno, mesma classe de bug da migration 194 (MetadataBar).
//
// Este campo não tem, hoje, nenhuma fonte de um número de proposta real
// vinculado por documento (isso pertenceria a um `propostaComercial.numero`
// resolvido por template, como já existe para `codigo` do MetadataBar
// removido em 194 — `{{propostaComercial.numero}}` — mas o MetadataBar foi
// removido por ser peça de auditoria interna, não decisão de reintroduzir
// esse padrão no rodapé). Até que exista um requisito de produto para expor
// numeração de proposta no rodapé, o correto é NÃO exibir um slug técnico
// no lugar de um dado inexistente — remove-se a chave `codigo` por completo
// (campo é opcional na renderização de DocFooter — html.js só emite a coluna
// se o valor existir).
//
// SQL cru (DynamicModel) + idempotência (comparação de valor, não
// truthiness — lição da 193/194) — mesma disciplina causal das migrations
// 185/190/191/192/193/194.
migrate((app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const SLUG_A_REMOVER = 'proposta-comercial';

  function lerArvoreTexto(tabela, id) {
    const linha = new DynamicModel({ arvore: '' });
    app.db().newQuery(`SELECT arvore FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha.arvore;
  }
  function gravarArvoreTexto(tabela, id, arvoreObjeto) {
    app.db().newQuery(`UPDATE ${tabela} SET arvore = {:nova} WHERE id = {:id}`)
      .bind({ nova: JSON.stringify(arvoreObjeto), id }).execute();
  }

  /** @returns {object|null} nova árvore ou null (nada a fazer — idempotente). */
  function calcular(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;

    const footer = arvore.filhos.find((n) => n && n.tipo === 'DocFooter');
    if (!footer || !footer.props || !footer.props.documento) return null;
    if (footer.props.documento.codigo !== SLUG_A_REMOVER) return null;

    delete footer.props.documento.codigo;
    return arvore;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log('[195] template não encontrado.'); return; }
  const nova = calcular(lerArvoreTexto('sdp_templates', tpl.id));
  if (nova) { gravarArvoreTexto('sdp_templates', tpl.id, nova); console.log('[195] slug técnico removido do rodapé do template.'); }
  else console.log('[195] template já correto (idempotente).');

  const listaIds = arrayOf(new DynamicModel({ id: '' }));
  app.db().newQuery('SELECT id FROM sdp_template_versoes WHERE template = {:tpl}').bind({ tpl: tpl.id }).all(listaIds);
  let n = 0;
  for (const v of listaIds) {
    const nv = calcular(lerArvoreTexto('sdp_template_versoes', v.id));
    if (nv) { gravarArvoreTexto('sdp_template_versoes', v.id, nv); n += 1; }
  }
  console.log(`[195] ${n} versão(ões) atualizada(s).`);
}, (app) => {
  // Rollback: reinsere o slug técnico exatamente como encontrado em
  // produção — mesmo padrão de simetria já usado pela 194.
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const SLUG_ORIGINAL = 'proposta-comercial';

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

    const footer = arvore.filhos.find((n) => n && n.tipo === 'DocFooter');
    if (!footer || !footer.props || !footer.props.documento) return null;
    if ('codigo' in footer.props.documento) return null;

    footer.props.documento.codigo = SLUG_ORIGINAL;
    return arvore;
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
