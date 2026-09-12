/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 — rodada de ACABAMENTO VISUAL FINAL (correção 1 do PO):
// "Doce Cuidado Home Care" não deve substituir o título principal do
// cabeçalho documental — o título obrigatório é "Proposta Comercial de
// Assistência Domiciliar", centralizado na altura do logo, em uma única
// linha; "Doce Cuidado Home Care" já aparece no conteúdo institucional e
// no rodapé (não precisa repetir no cabeçalho).
//
// CAUSA RAIZ (achada só na verificação visual real desta rodada, não na
// implementação de código): o node `DocHeader` da árvore VIVA (tabela
// sdp_templates/sdp_template_versoes, é o que a Central de Documentos e o
// Print Engine realmente renderizam) tem props { variante, mostrarSlogan }
// e NUNCA teve o campo aditivo `documento` — por isso o cabeçalho renderiza
// o nome da empresa (fallback quando `documento` está ausente), mesmo já
// existindo desde antes desta rodada: (a) o suporte em
// `engine/document-api/builder.js` (`.Header({documento})`), (b) a
// validação em `node-types.js`, (c) os dois renderers (html.js/docx.js) e
// (d) o CSS `.doc-header--documento` no Structural Stylesheet. Um arquivo
// JS solto (`documentos-sdp/proposta-comercial/template.js`) TAMBÉM foi
// editado nesta rodada para passar `documento`, mas esse arquivo está
// confirmado (grep de importações) sem nenhum consumidor real — é código
// morto para o fluxo em produção/homologação, que lê a árvore do banco.
// Faltava exatamente este último elo: gravar `documento` na árvore viva.
//
// SQL cru (DynamicModel) + idempotência — mesma disciplina causal das
// migrations 185/190/191/192.
migrate((app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const TITULO_DOCUMENTO = 'Proposta Comercial de Assistência Domiciliar';

  function lerArvoreTexto(tabela, id) {
    const linha = new DynamicModel({ arvore: '' });
    app.db().newQuery(`SELECT arvore FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha.arvore;
  }
  function gravarArvoreTexto(tabela, id, arvoreObjeto) {
    app.db().newQuery(`UPDATE ${tabela} SET arvore = {:nova} WHERE id = {:id}`)
      .bind({ nova: JSON.stringify(arvoreObjeto), id }).execute();
  }

  /** @returns {object|null} nova árvore ou null (já aplicada/ilegível/estrutura inesperada — idempotente). */
  function calcular(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;

    const header = arvore.filhos.find((n) => n && n.tipo === 'DocHeader');
    if (!header || !header.props) return null;
    if (header.props.documento && header.props.documento.nome) return null; // já aplicada

    header.props.documento = { nome: TITULO_DOCUMENTO };
    return arvore;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log('[193] template não encontrado.'); return; }
  const nova = calcular(lerArvoreTexto('sdp_templates', tpl.id));
  if (nova) { gravarArvoreTexto('sdp_templates', tpl.id, nova); console.log('[193] título documental do cabeçalho definido no template.'); }
  else console.log('[193] já aplicada (idempotente).');

  const listaIds = arrayOf(new DynamicModel({ id: '' }));
  app.db().newQuery('SELECT id FROM sdp_template_versoes WHERE template = {:tpl}').bind({ tpl: tpl.id }).all(listaIds);
  let n = 0;
  for (const v of listaIds) {
    const nv = calcular(lerArvoreTexto('sdp_template_versoes', v.id));
    if (nv) { gravarArvoreTexto('sdp_template_versoes', v.id, nv); n += 1; }
  }
  console.log(`[193] ${n} versão(ões) atualizada(s).`);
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
    const header = arvore.filhos.find((n) => n && n.tipo === 'DocHeader');
    if (!header || !header.props || !header.props.documento) return null; // já desfeita
    delete header.props.documento;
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
