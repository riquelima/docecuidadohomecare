/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 — rodada "modelo premium homologado em produção" (achado na
// verificação real do PDF exportado pela produção, 13/08/2026, DEPOIS da
// promoção da branch homologada para `main` + restart):
//
// 1) A migration 193 tinha um bug de idempotência REAL: seu guard era
//    `if (header.props.documento && header.props.documento.nome) return null`
//    — checava só PRESENÇA/truthiness, não o VALOR correto. A árvore viva de
//    produção já tinha `header.props.documento = { categoria: "Comercial",
//    nome: "Proposta Comercial" }` (origem anterior a esta campanha, não
//    rastreada) — um título CURTO, não o título obrigatório completo. Por
//    isso 193 rodou e logou "já aplicada (idempotente)" sem nunca corrigir o
//    valor. Corrigido aqui forçando o valor exato (comparação de igualdade,
//    não truthiness) — mesmo tratamento dado ao `DocFooter.documento.nome`,
//    que tem exatamente o mesmo problema (mesma raiz).
//
// 2) `MetadataBar` (ficha técnica Código/Versão/Categoria/Classificação/
//    Emissão) está presente na árvore viva do template `proposta-comercial`
//    — é uma peça de defesa de design system genuína (component-library:
//    `MetadataBar: { ..., Proposta: 'opcional', ... }`), NÃO um bug de
//    renderização. Mas o modelo premium já homologado e verificado
//    visualmente ao longo de toda esta campanha (E1-E6 + reexportação,
//    dezenas de renders conferidos) NUNCA incluiu este componente — é
//    metadado de auditoria interna ("Classificação: Uso Interno") vazando
//    para um documento voltado ao cliente. Removido da árvore viva (é
//    opcional para Proposta, não obrigatório — remover não quebra nenhuma
//    validação estrutural).
//
// SQL cru (DynamicModel) + idempotência — mesma disciplina causal das
// migrations 185/190/191/192/193.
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

  /** @returns {object|null} nova árvore ou null (nada a fazer — idempotente). */
  function calcular(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;

    let mudou = false;

    const header = arvore.filhos.find((n) => n && n.tipo === 'DocHeader');
    if (header && header.props && header.props.documento?.nome !== TITULO_DOCUMENTO) {
      header.props.documento = { nome: TITULO_DOCUMENTO };
      mudou = true;
    }

    const footer = arvore.filhos.find((n) => n && n.tipo === 'DocFooter');
    if (footer && footer.props && footer.props.documento && footer.props.documento.nome !== TITULO_DOCUMENTO) {
      footer.props.documento.nome = TITULO_DOCUMENTO;
      mudou = true;
    }

    const temMetadataBar = arvore.filhos.some((n) => n && n.tipo === 'MetadataBar');
    if (temMetadataBar) {
      arvore.filhos = arvore.filhos.filter((n) => !(n && n.tipo === 'MetadataBar'));
      mudou = true;
    }

    return mudou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log('[194] template não encontrado.'); return; }
  const nova = calcular(lerArvoreTexto('sdp_templates', tpl.id));
  if (nova) { gravarArvoreTexto('sdp_templates', tpl.id, nova); console.log('[194] título corrigido e/ou MetadataBar removido no template.'); }
  else console.log('[194] template já correto (idempotente).');

  const listaIds = arrayOf(new DynamicModel({ id: '' }));
  app.db().newQuery('SELECT id FROM sdp_template_versoes WHERE template = {:tpl}').bind({ tpl: tpl.id }).all(listaIds);
  let n = 0;
  for (const v of listaIds) {
    const nv = calcular(lerArvoreTexto('sdp_template_versoes', v.id));
    if (nv) { gravarArvoreTexto('sdp_template_versoes', v.id, nv); n += 1; }
  }
  console.log(`[194] ${n} versão(ões) atualizada(s).`);
}, (app) => {
  // Rollback: MetadataBar é reinserido com os valores exatos encontrados em
  // produção (posição original: logo após DocHeader). A correção do título
  // NÃO é revertida ao valor curto anterior ("Proposta Comercial") — essa
  // string não tem origem rastreada nesta cadeia de migrations (não foi
  // esta campanha que a criou) e reintroduzi-la de propósito seria
  // reverter para um estado sabidamente incorreto. `down()` remove o campo
  // `documento` por completo (mesmo estado "nunca migrado" de antes da 193),
  // consistente com o rollback já estabelecido pela própria 193.
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const METADATA_BAR_ORIGINAL = {
    tipo: 'MetadataBar',
    props: { categoria: 'Comercial', classificacao: 'Uso Interno', codigo: '{{propostaComercial.numero}}', emissao: '{{propostaComercial.dataEmissao}}', versao: '1.0' },
  };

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

    const header = arvore.filhos.find((n) => n && n.tipo === 'DocHeader');
    if (header && header.props && header.props.documento) { delete header.props.documento; mudou = true; }

    const footer = arvore.filhos.find((n) => n && n.tipo === 'DocFooter');
    if (footer && footer.props && footer.props.documento) { delete footer.props.documento.nome; mudou = true; }

    const temMetadataBar = arvore.filhos.some((n) => n && n.tipo === 'MetadataBar');
    if (!temMetadataBar) {
      const idxHeader = arvore.filhos.findIndex((n) => n && n.tipo === 'DocHeader');
      const posicao = idxHeader >= 0 ? idxHeader + 1 : 0;
      arvore.filhos.splice(posicao, 0, JSON.parse(JSON.stringify(METADATA_BAR_ORIGINAL)));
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
    const nv = desfazer(lerArvoreTexto('sdp_template_versoes', v.id));
    if (nv) gravarArvoreTexto('sdp_template_versoes', v.id, nv);
  }
});
