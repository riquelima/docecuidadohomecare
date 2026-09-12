/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-013 — reconciliação real x cloud (2026-08-13): achado ao investigar
// um print do PO (documento "Em branco" mostrando o painel "Identificação"
// como TABELA clássica, não o card premium arredondado que vinha sendo
// validado nesta campanha). Inspeção direta (leitura, cópia local, nunca
// escrita direta no `pb_data` ao vivo — motor de I/O da pasta montada não
// suporta as operações que o SQLite exige, achado real por tentativa) da
// árvore publicada de `proposta-comercial` nos dois ambientes revelou a
// causa raiz exata: os FieldGroup de "Identificação" e "Condições
// Comerciais" estão com `props.variante = "tabela"` no ambiente real, mas
// `"padrao"` (o card premium — fundo, cantos arredondados, divisores
// internos, mesmo tratamento que as migrations 190/191 endereçam via CSS)
// no ambiente cloud onde a campanha vem sendo validada. A troca de
// variante foi feita em sessão anterior via chamada direta à API do
// Registry (mesma classe de gap que a migration 199 corrige para
// `Callout.enfase`) — nunca virou migration replicável, por isso nunca
// chegou ao ambiente real.
//
// NADA na estrutura de campos/seções diverge (conferido campo a campo) —
// só estas 2 props de variante. Idempotente por VALOR (mesma lição da
// migration 194): só grava quando `variante` ainda é exatamente "tabela".
migrate((app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const SECOES_ALVO = ['Identificação', 'Condições Comerciais'];
  const VARIANTE_NOVA = 'padrao';

  function lerArvoreTexto(tabela, id) {
    const linha = new DynamicModel({ arvore: '' });
    app.db().newQuery(`SELECT arvore FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha.arvore;
  }
  function gravarArvoreTexto(tabela, id, arvoreObjeto) {
    return app.db()
      .newQuery(`UPDATE ${tabela} SET arvore = {:nova} WHERE id = {:id}`)
      .bind({ nova: JSON.stringify(arvoreObjeto), id })
      .execute()
      .rowsAffected();
  }

  /** @returns {object|null} nova árvore ou null se já está correta/ilegível (idempotente). */
  function calcularNovaArvore(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { console.warn('[200] arvore ilegível — pulando:', e.message); return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;

    let mudou = false;
    for (const secao of arvore.filhos) {
      if (!secao || secao.tipo !== 'Section' || !SECOES_ALVO.includes(secao.props && secao.props.titulo)) continue;
      for (const filho of secao.filhos ?? []) {
        if (filho && filho.tipo === 'FieldGroup' && filho.props && filho.props.variante === 'tabela') {
          filho.props.variante = VARIANTE_NOVA;
          mudou = true;
        }
      }
    }
    return mudou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log(`[200] template "${CODIGO_TEMPLATE}" não encontrado — nada a fazer.`); return; }

  const novaArvoreTpl = calcularNovaArvore(lerArvoreTexto('sdp_templates', tpl.id));
  if (novaArvoreTpl) {
    const linhas = gravarArvoreTexto('sdp_templates', tpl.id, novaArvoreTpl);
    console.log(`[200] sdp_templates "${tpl.id}": variante "tabela" -> "${VARIANTE_NOVA}" em Identificação/Condições Comerciais via SQL cru (${linhas} linha(s)).`);
  } else {
    console.log(`[200] sdp_templates "${tpl.id}": já com variante "${VARIANTE_NOVA}" (ou árvore ilegível) — nada a fazer.`);
  }

  const versoesIds = new DynamicModel({ id: '' });
  const listaIds = arrayOf(versoesIds);
  app.db().newQuery(`SELECT id FROM sdp_template_versoes WHERE template = {:tpl}`).bind({ tpl: tpl.id }).all(listaIds);
  let atualizadas = 0;
  for (const v of listaIds) {
    const novaArvoreVersao = calcularNovaArvore(lerArvoreTexto('sdp_template_versoes', v.id));
    if (novaArvoreVersao) { gravarArvoreTexto('sdp_template_versoes', v.id, novaArvoreVersao); atualizadas += 1; }
  }
  console.log(`[200] ${atualizadas} linha(s) de sdp_template_versoes atualizada(s) via SQL cru (de ${listaIds.length} verificada(s)).`);
}, (app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const SECOES_ALVO = ['Identificação', 'Condições Comerciais'];

  function lerArvoreTexto(tabela, id) {
    const linha = new DynamicModel({ arvore: '' });
    app.db().newQuery(`SELECT arvore FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha.arvore;
  }
  function gravarArvoreTexto(tabela, id, arvoreObjeto) {
    app.db().newQuery(`UPDATE ${tabela} SET arvore = {:nova} WHERE id = {:id}`)
      .bind({ nova: JSON.stringify(arvoreObjeto), id }).execute();
  }
  function calcularArvoreTabela(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;

    let mudou = false;
    for (const secao of arvore.filhos) {
      if (!secao || secao.tipo !== 'Section' || !SECOES_ALVO.includes(secao.props && secao.props.titulo)) continue;
      for (const filho of secao.filhos ?? []) {
        if (filho && filho.tipo === 'FieldGroup' && filho.props && filho.props.variante === 'padrao') {
          filho.props.variante = 'tabela';
          mudou = true;
        }
      }
    }
    return mudou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) return;
  const comTabelaTpl = calcularArvoreTabela(lerArvoreTexto('sdp_templates', tpl.id));
  if (comTabelaTpl) gravarArvoreTexto('sdp_templates', tpl.id, comTabelaTpl);

  const versoesIds = new DynamicModel({ id: '' });
  const listaIds = arrayOf(versoesIds);
  app.db().newQuery(`SELECT id FROM sdp_template_versoes WHERE template = {:tpl}`).bind({ tpl: tpl.id }).all(listaIds);
  for (const v of listaIds) {
    const comTabelaVersao = calcularArvoreTabela(lerArvoreTexto('sdp_template_versoes', v.id));
    if (comTabelaVersao) gravarArvoreTexto('sdp_template_versoes', v.id, comTabelaVersao);
  }
});
