/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 (rodada multicenário) — Checkpoint D, itens 7/8/9/10:
// rodapé institucional completo + aceite com data + assinaturas
// institucionais na árvore REAL de `proposta-comercial`.
//
// Mesma disciplina técnica da migration 185 (fonte canônica = árvore
// publicada; leitura do TEXTO cru da coluna via SQL + JSON.parse em JS puro;
// escrita via SQL cru — nunca record.get()/app.save() para campo json; ver
// causa raiz no cabeçalho da 185).
//
// O QUE MUDA (2 ajustes, ambos com o vocabulário JÁ existente da SDP):
//
// 1. DocFooter — de `{mostrarDadosLegais, mostrarPaginacao}` para o padrão
//    definitivo v1.1 completo (3 colunas): mantém os dados legais (razão
//    social + CNPJ + endereço, projetados dos slots da marca pelo Component
//    Library — nada literal aqui) e ADICIONA a coluna central de
//    identificação do documento (`documento: {nome, codigo}`) e a coluna
//    direita de data de geração (`dataGeracao`), ambas propriedades ADITIVAS
//    já documentadas na ficha do DocFooter (SDP Configuration Fase 1) e já
//    renderizadas por HTML/Print/DOCX — nenhum renderer é alterado.
//
// 2. Section "Aceite" — ganha:
//    a. Paragraph de aceite do cliente COM CAMPO DE DATA (linhas para
//       preenchimento manual no papel/PDF — o aceite formal digital continua
//       sendo o fluxo sancionado de aprovação da Proposta no sistema, com
//       carimbo de auditoria; este campo é a materialização documental);
//    b. SignatureBlock com `signatarios` trocado da dupla fixa
//       (cliente + representante em branco) para o placeholder de array
//       `{{propostaComercial.signatarios}}` (extensão B10 já existente do
//       SignatureBlock — mesmo padrão de Table.linhas), resolvido pelo
//       mapper: cliente/responsável financeiro + assinantes institucionais
//       de `organization_settings.assinantes_institucionais` (migration
//       186 — Fernanda: Enfermeira | Diretora Técnica; William: Diretor
//       Comercial). Nenhum nome real fica gravado na árvore (SC-FUND-01).
//
// Idempotente nos dois ajustes; down() restaura o shape anterior.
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

  const PARAGRAFO_ACEITE_MARCADOR = 'De acordo com os termos desta proposta';
  function novoParagrafoAceite() {
    return {
      tipo: 'Paragraph',
      props: {
        conteudo: 'De acordo com os termos desta proposta. Local e data do aceite: '
          + '________________________________, ______/______/__________.',
      },
    };
  }

  /** @returns {object|null} nova árvore a gravar, ou null se nada a fazer (idempotente/ilegível). */
  function calcularNovaArvore(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { console.warn('[187] arvore ilegível — pulando:', e.message); return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;
    let mudou = false;

    // ── 1. DocFooter → padrão definitivo v1.1 completo ──────────────────────
    const footer = arvore.filhos.find((n) => n && n.tipo === 'DocFooter');
    if (footer) {
      footer.props = footer.props || {};
      if (!footer.props.documento) {
        // `documento.codigo` é LITERAL (o código do template — mesma
        // convenção dos DocFooters já publicados, ex. migration 162:
        // "contrato-particular-servicos"). NUNCA placeholder aqui: o
        // Placeholder Engine resolve props string de nível raiz e os três
        // arrays documentados, não objetos aninhados — um placeholder em
        // `documento.codigo` chegaria cru ao HTML (verificado ao vivo).
        footer.props.documento = { nome: 'Proposta Comercial', codigo: 'proposta-comercial' };
        mudou = true;
      }
      if (!footer.props.dataGeracao) {
        footer.props.dataGeracao = '{{propostaComercial.dataGeracao}}';
        mudou = true;
      }
    }

    // ── 2. Section "Aceite" → data do aceite + signatários por placeholder ──
    const aceite = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Aceite');
    if (aceite && Array.isArray(aceite.filhos)) {
      const jaTemParagrafo = aceite.filhos.some((f) => f && f.tipo === 'Paragraph'
        && typeof f.props?.conteudo === 'string' && f.props.conteudo.indexOf(PARAGRAFO_ACEITE_MARCADOR) === 0);
      if (!jaTemParagrafo) {
        const idxAssinatura = aceite.filhos.findIndex((f) => f && f.tipo === 'SignatureBlock');
        const posicao = idxAssinatura >= 0 ? idxAssinatura : aceite.filhos.length;
        aceite.filhos.splice(posicao, 0, novoParagrafoAceite());
        mudou = true;
      }
      const bloco = aceite.filhos.find((f) => f && f.tipo === 'SignatureBlock');
      if (bloco && bloco.props && bloco.props.signatarios !== '{{propostaComercial.signatarios}}') {
        bloco.props.signatarios = '{{propostaComercial.signatarios}}';
        mudou = true;
      }
    }

    return mudou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log(`[187] template "${CODIGO_TEMPLATE}" não encontrado — nada a fazer.`); return; }

  const novaTpl = calcularNovaArvore(lerArvoreTexto('sdp_templates', tpl.id));
  if (novaTpl) {
    gravarArvoreTexto('sdp_templates', tpl.id, novaTpl);
    console.log(`[187] sdp_templates "${tpl.id}": rodapé completo + aceite com data + signatários por placeholder aplicados.`);
  } else {
    console.log(`[187] sdp_templates "${tpl.id}": já atualizado (ou ilegível) — nada a fazer.`);
  }

  const listaIds = arrayOf(new DynamicModel({ id: '' }));
  app.db().newQuery('SELECT id FROM sdp_template_versoes WHERE template = {:tpl}').bind({ tpl: tpl.id }).all(listaIds);
  let atualizadas = 0;
  for (const v of listaIds) {
    const nova = calcularNovaArvore(lerArvoreTexto('sdp_template_versoes', v.id));
    if (nova) { gravarArvoreTexto('sdp_template_versoes', v.id, nova); atualizadas += 1; }
  }
  console.log(`[187] ${atualizadas} linha(s) de sdp_template_versoes atualizada(s) (de ${listaIds.length}).`);
}, (app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const PARAGRAFO_ACEITE_MARCADOR = 'De acordo com os termos desta proposta';

  function lerArvoreTexto(tabela, id) {
    const linha = new DynamicModel({ arvore: '' });
    app.db().newQuery(`SELECT arvore FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha.arvore;
  }
  function gravarArvoreTexto(tabela, id, arvoreObjeto) {
    app.db().newQuery(`UPDATE ${tabela} SET arvore = {:nova} WHERE id = {:id}`)
      .bind({ nova: JSON.stringify(arvoreObjeto), id }).execute();
  }
  function reverterArvore(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;
    let mudou = false;
    const footer = arvore.filhos.find((n) => n && n.tipo === 'DocFooter');
    if (footer && footer.props) {
      if (footer.props.documento) { delete footer.props.documento; mudou = true; }
      if (footer.props.dataGeracao) { delete footer.props.dataGeracao; mudou = true; }
    }
    const aceite = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Aceite');
    if (aceite && Array.isArray(aceite.filhos)) {
      const antes = aceite.filhos.length;
      aceite.filhos = aceite.filhos.filter((f) => !(f && f.tipo === 'Paragraph'
        && typeof f.props?.conteudo === 'string' && f.props.conteudo.indexOf(PARAGRAFO_ACEITE_MARCADOR) === 0));
      if (aceite.filhos.length !== antes) mudou = true;
      const bloco = aceite.filhos.find((f) => f && f.tipo === 'SignatureBlock');
      if (bloco && bloco.props && bloco.props.signatarios === '{{propostaComercial.signatarios}}') {
        bloco.props.signatarios = [
          { nome: '{{propostaComercial.responsavelFinanceiroNome}}', papel: 'Cliente / Responsável Financeiro' },
          { nome: '{{propostaComercial.representanteEmpresa}}', papel: 'empresa' },
        ];
        mudou = true;
      }
    }
    return mudou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) return;
  const revTpl = reverterArvore(lerArvoreTexto('sdp_templates', tpl.id));
  if (revTpl) gravarArvoreTexto('sdp_templates', tpl.id, revTpl);
  const listaIds = arrayOf(new DynamicModel({ id: '' }));
  app.db().newQuery('SELECT id FROM sdp_template_versoes WHERE template = {:tpl}').bind({ tpl: tpl.id }).all(listaIds);
  for (const v of listaIds) {
    const rev = reverterArvore(lerArvoreTexto('sdp_template_versoes', v.id));
    if (rev) gravarArvoreTexto('sdp_template_versoes', v.id, rev);
  }
});
