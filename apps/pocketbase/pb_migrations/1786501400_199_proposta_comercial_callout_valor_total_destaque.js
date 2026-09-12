/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-013 — rodada premium de refinamento visual (2026-08-13), item 1/5
// do pacote aprovado pelo PO ("Rodada 1"): o Callout "Valor Total da
// Proposta" (Section "Serviço e Precificação") saía com o MESMO peso
// tipográfico de um Callout comum — o único totalizador financeiro do
// documento não tinha nenhum destaque visual (achado da auditoria visual
// real do PO nesta rodada, junto com o selo de "Situação" tratado pela
// migration seguinte).
//
// Componente Library (`Callout.projetar`) e Render Engine (portas HTML/DOCX)
// já suportam `props.enfase: 'padrao' | 'destaque'` nesta rodada (extensão
// aditiva do node-types.js — ver ENFASES_CALLOUT). Falta só a árvore VIVA e
// PUBLICADA de `proposta-comercial` receber `enfase: 'destaque'` neste único
// nó — validado nesta rodada com `SDP.updateTemplate()`/`publishTemplate()`
// contra o ambiente de desenvolvimento (versão 2 → 3, publicado); esta
// migration formaliza a MESMA mudança como código replicável (mesma técnica
// causal das migrations 185/193/194 — leitura/escrita via SQL cru sobre o
// TEXTO da coluna `arvore`, nunca via `record.get()` — ver nota de cabeçalho
// da migration 185 para o porquê), para que qualquer ambiente que rode
// `pocketbase migrate` (inclusive o ambiente real do PO) chegue ao mesmo
// estado, independente de quando/se o script ad-hoc já rodou nele.
//
// Nenhum outro nó da árvore é tocado. Idempotente por VALOR (não por
// truthiness — mesma lição da migration 194): só grava quando
// `props.enfase` ainda não é exatamente `'destaque'`.
migrate((app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const TITULO_CALLOUT = 'Valor Total da Proposta';
  const ENFASE = 'destaque';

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

  /** @returns {object|null} nova árvore (a gravar) ou null se já está correta/ilegível (idempotente). */
  function calcularNovaArvore(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { console.warn('[199] arvore ilegível — pulando:', e.message); return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;

    let mudou = false;
    (function percorrer(nos) {
      for (const no of nos ?? []) {
        if (no && no.tipo === 'Callout' && no.props && no.props.titulo === TITULO_CALLOUT && no.props.enfase !== ENFASE) {
          no.props.enfase = ENFASE;
          mudou = true;
        }
        if (no && Array.isArray(no.filhos)) percorrer(no.filhos);
      }
    })(arvore.filhos);

    return mudou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log(`[199] template "${CODIGO_TEMPLATE}" não encontrado — nada a fazer.`); return; }

  const novaArvoreTpl = calcularNovaArvore(lerArvoreTexto('sdp_templates', tpl.id));
  if (novaArvoreTpl) {
    const linhas = gravarArvoreTexto('sdp_templates', tpl.id, novaArvoreTpl);
    console.log(`[199] sdp_templates "${tpl.id}": Callout "${TITULO_CALLOUT}" -> enfase "${ENFASE}" via SQL cru (${linhas} linha(s)).`);
  } else {
    console.log(`[199] sdp_templates "${tpl.id}": Callout já com enfase "${ENFASE}" (ou árvore ilegível) — nada a fazer.`);
  }

  const versoesIds = new DynamicModel({ id: '' });
  const listaIds = arrayOf(versoesIds);
  app.db().newQuery(`SELECT id FROM sdp_template_versoes WHERE template = {:tpl}`).bind({ tpl: tpl.id }).all(listaIds);
  let atualizadas = 0;
  for (const v of listaIds) {
    const novaArvoreVersao = calcularNovaArvore(lerArvoreTexto('sdp_template_versoes', v.id));
    if (novaArvoreVersao) { gravarArvoreTexto('sdp_template_versoes', v.id, novaArvoreVersao); atualizadas += 1; }
  }
  console.log(`[199] ${atualizadas} linha(s) de sdp_template_versoes atualizada(s) via SQL cru (de ${listaIds.length} verificada(s)).`);
}, (app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const TITULO_CALLOUT = 'Valor Total da Proposta';

  function lerArvoreTexto(tabela, id) {
    const linha = new DynamicModel({ arvore: '' });
    app.db().newQuery(`SELECT arvore FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha.arvore;
  }
  function gravarArvoreTexto(tabela, id, arvoreObjeto) {
    app.db().newQuery(`UPDATE ${tabela} SET arvore = {:nova} WHERE id = {:id}`)
      .bind({ nova: JSON.stringify(arvoreObjeto), id }).execute();
  }
  function calcularArvoreSemDestaque(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;

    let mudou = false;
    (function percorrer(nos) {
      for (const no of nos ?? []) {
        if (no && no.tipo === 'Callout' && no.props && no.props.titulo === TITULO_CALLOUT && no.props.enfase === 'destaque') {
          delete no.props.enfase;
          mudou = true;
        }
        if (no && Array.isArray(no.filhos)) percorrer(no.filhos);
      }
    })(arvore.filhos);

    return mudou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) return;
  const semDestaqueTpl = calcularArvoreSemDestaque(lerArvoreTexto('sdp_templates', tpl.id));
  if (semDestaqueTpl) gravarArvoreTexto('sdp_templates', tpl.id, semDestaqueTpl);

  const versoesIds = new DynamicModel({ id: '' });
  const listaIds = arrayOf(versoesIds);
  app.db().newQuery(`SELECT id FROM sdp_template_versoes WHERE template = {:tpl}`).bind({ tpl: tpl.id }).all(listaIds);
  for (const v of listaIds) {
    const semDestaqueVersao = calcularArvoreSemDestaque(lerArvoreTexto('sdp_template_versoes', v.id));
    if (semDestaqueVersao) gravarArvoreTexto('sdp_template_versoes', v.id, semDestaqueVersao);
  }
});
