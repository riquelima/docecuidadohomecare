/// <reference path="../pb_data/types.d.ts" />
//
// Migration 168 — corrige o resíduo `piloto-` que ainda aparecia no RODAPÉ
// do documento gerado ("Proposta Comercial"), achado do usuário em
// 2026-07-24 (captura de tela: rodapé mostrando "piloto-proposta-comercial"
// como código do documento).
//
// Causa raiz: a migration 167 (2026-07-24, mais cedo na mesma campanha)
// renomeou CORRETAMENTE os campos `codigo`/`registry_id` (colunas de
// `sdp_templates`) e a chave interna `arvore.meta.template` — mas, por
// escopo deliberadamente restrito (ver comentário da própria 167), não
// tocou num campo DIFERENTE e mais profundo: o nó `DocFooter` da árvore
// semântica carrega seu PRÓPRIO `props.documento.codigo` (o "código do
// documento" mostrado ao usuário no rodapé — 05_COMPONENT_LIBRARY.md,
// `DocFooter` v1.1), preenchido em `piloto-b13/proposta-comercial/
// template.js` a partir da constante `CODIGO` do módulo NO MOMENTO em que o
// template foi publicado pela última vez — ou seja, antes da própria
// renomeação. `CODIGO` já está correto no código-fonte (`proposta-comercial`,
// sem prefixo) desde a migration 167; o problema é exclusivamente o
// snapshot `arvore` já persistido no Registry, nunca republicado depois da
// renomeação. Único template afetado: dos 5 renomeados na migration 167,
// só `proposta-comercial` usa `documento.codigo` no seu Footer — os outros
// 4 (`declaracao-prestacao-servicos`, `ordem-servico`, `plano-assistencial`,
// `recibo-pagamento`) usam o conversor assistido, que nunca preenche esse
// campo (a "idbar" do documento legado foi removida, substituída pelos
// metadados do próprio Registry). `contrato-particular-servicos` também usa
// `documento.codigo` no Footer, mas seu `codigo` nunca teve o prefixo
// `piloto-` — não afetado.
//
// Escopo desta migration: SOMENTE `props.documento.codigo` dentro do nó
// `DocFooter` da árvore (`arvore.filhos`), tanto na linha viva de
// `sdp_templates` quanto na(s) linha(s) de `sdp_template_versoes` do mesmo
// template. NADA MAIS é alterado — mesma disciplina da migration 167.
// Documentos JÁ GERADOS (`documentos_gerados.conteudo_gerado`, um HTML
// congelado no momento da geração) não são tocados por esta migration —
// mesmo precedente da 167 ("documentos já gerados... continuam vinculados
// [sem alteração retroativa de conteúdo]"); toda NOVA geração (e toda
// exportação Word/PDF nativa, que reconstrói a árvore a partir do Registry
// — `reconstruirExportacaoSdp`) passa a usar o código correto assim que
// esta migration roda.
//
// Idempotente: confere se o valor antigo ainda está presente antes de
// alterar; se não encontrar, pula com log — mesmo padrão da 167.

migrate((app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const CODIGO_ANTIGO = 'piloto-proposta-comercial';
  const CODIGO_NOVO = CODIGO_TEMPLATE;

  function corrigirDocFooter(arvore) {
    if (!arvore || !Array.isArray(arvore.filhos)) return false;
    const footer = arvore.filhos.find((n) => n && n.tipo === 'DocFooter');
    if (!footer || !footer.props || !footer.props.documento) return false;
    if (footer.props.documento.codigo !== CODIGO_ANTIGO) return false;
    footer.props.documento.codigo = CODIGO_NOVO;
    return true;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) {
    console.log(`[168] template "${CODIGO_TEMPLATE}" não encontrado em sdp_templates — nada a fazer.`);
    return;
  }

  const arvore = tpl.get('arvore');
  if (corrigirDocFooter(arvore)) {
    tpl.set('arvore', arvore);
    app.save(tpl);
    console.log(`[168] "${tpl.id}" (sdp_templates): DocFooter.documento.codigo corrigido "${CODIGO_ANTIGO}" -> "${CODIGO_NOVO}".`);
  } else {
    console.log(`[168] "${tpl.id}" (sdp_templates): DocFooter.documento.codigo já correto ou ausente — nada a fazer.`);
  }

  const versoes = app.findRecordsByFilter('sdp_template_versoes', `template = "${tpl.id}"`, '', 0, 0);
  let versoesAtualizadas = 0;
  for (const v of versoes) {
    const arvoreVersao = v.get('arvore');
    if (corrigirDocFooter(arvoreVersao)) {
      v.set('arvore', arvoreVersao);
      app.save(v);
      versoesAtualizadas++;
    }
  }
  console.log(`[168] ${versoesAtualizadas} linha(s) de sdp_template_versoes atualizada(s).`);
}, (app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const CODIGO_ATUAL = CODIGO_TEMPLATE;
  const CODIGO_ANTIGO = 'piloto-proposta-comercial';

  function reverterDocFooter(arvore) {
    if (!arvore || !Array.isArray(arvore.filhos)) return false;
    const footer = arvore.filhos.find((n) => n && n.tipo === 'DocFooter');
    if (!footer || !footer.props || !footer.props.documento) return false;
    if (footer.props.documento.codigo !== CODIGO_ATUAL) return false;
    footer.props.documento.codigo = CODIGO_ANTIGO;
    return true;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) {
    console.log(`[168 down] template "${CODIGO_TEMPLATE}" não encontrado — nada a reverter.`);
    return;
  }

  const arvore = tpl.get('arvore');
  if (reverterDocFooter(arvore)) {
    tpl.set('arvore', arvore);
    app.save(tpl);
    console.log(`[168 down] "${tpl.id}" (sdp_templates) revertido.`);
  }

  const versoes = app.findRecordsByFilter('sdp_template_versoes', `template = "${tpl.id}"`, '', 0, 0);
  for (const v of versoes) {
    const arvoreVersao = v.get('arvore');
    if (reverterDocFooter(arvoreVersao)) {
      v.set('arvore', arvoreVersao);
      app.save(v);
    }
  }
});
