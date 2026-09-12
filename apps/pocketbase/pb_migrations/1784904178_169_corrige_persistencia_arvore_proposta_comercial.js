/// <reference path="../pb_data/types.d.ts" />
//
// Migration 169 — a migration 168 (mesma campanha, minutos antes) rodou sem
// erro e logou "já correto ou ausente — nada a fazer", mas a palavra
// "piloto" continuou aparecendo no rodapé depois do usuário reiniciar o
// PocketBase e testar de novo. Inspeção direta do `data.db` confirmou: o
// valor errado (`documento.codigo = "piloto-proposta-comercial"`) SEGUIA lá
// — a 168 não alterou nada, apesar de logar como se tivesse checado.
//
// Causa raiz (nova, diferente da 167/168 em si): no JSVM do PocketBase
// (goja), o valor de um campo `json` obtido por `record.get(campo)` é uma
// estrutura Go exposta à JS por reflexão — navegar/comparar propriedades
// aninhadas profundas costuma funcionar para LEITURA, mas mutar essa
// mesma referência em memória (`objetoLido.a.b.c = x`) e devolver a
// MESMA referência via `record.set(campo, objetoLido)` não necessariamente
// persiste: o `set`/`save` pode não marcar o campo como alterado quando a
// referência não muda, e a navegação por métodos de array (`.find`) sobre
// a estrutura vinda do Go pode nem retornar o nó esperado. A migration 167
// tem o mesmo defeito (silencioso, nunca notado, porque `arvore.meta.
// template` é um campo interno, não visível ao usuário): seu `arvore.meta.
// template` também PERMANECE com o valor antigo até hoje — confirmado na
// mesma inspeção.
//
// Correção estrutural: em vez de mutar a referência lida, reconstrói a
// árvore inteira via `JSON.parse(JSON.stringify(record.get('arvore')))` —
// isso força uma cópia 100% nativa do motor JS (não mais uma estrutura
// Go por reflexão), garantindo que `.find`, acesso aninhado e a
// reatribuição funcionem como JS puro, e que `record.set('arvore', copia)`
// receba uma referência genuinamente NOVA (nunca é um no-op por
// comparação de referência).
//
// Escopo: EXATAMENTE os 2 campos já prometidos pelas migrations 167/168 e
// nunca antes efetivamente gravados — `arvore.meta.template` e
// `arvore.filhos[DocFooter].props.documento.codigo` — para o template
// `proposta-comercial`, em `sdp_templates` e em todas as suas linhas de
// `sdp_template_versoes`. Nada além disso.
//
// Idempotente: confere o valor antigo antes de gravar; se já estiver
// correto (por exemplo, se rodar de novo depois de bem-sucedida), pula com
// log.

migrate((app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const ANTIGO = 'piloto-proposta-comercial';
  const NOVO = 'proposta-comercial';

  function corrigirClone(arvoreOriginal) {
    // Cópia 100% nativa do motor JS — quebra qualquer referência à
    // estrutura Go original (causa raiz desta migration).
    const arvore = JSON.parse(JSON.stringify(arvoreOriginal ?? null));
    if (!arvore) return null;

    let alterou = false;
    if (arvore.meta && arvore.meta.template === ANTIGO) {
      arvore.meta.template = NOVO;
      alterou = true;
    }
    if (Array.isArray(arvore.filhos)) {
      const footer = arvore.filhos.find((n) => n && n.tipo === 'DocFooter');
      if (footer && footer.props && footer.props.documento && footer.props.documento.codigo === ANTIGO) {
        footer.props.documento.codigo = NOVO;
        alterou = true;
      }
    }
    return alterou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) {
    console.log(`[169] template "${CODIGO_TEMPLATE}" não encontrado em sdp_templates — nada a fazer.`);
    return;
  }

  const corrigida = corrigirClone(tpl.get('arvore'));
  if (corrigida) {
    tpl.set('arvore', corrigida);
    app.save(tpl);
    console.log(`[169] "${tpl.id}" (sdp_templates): arvore.meta.template e/ou DocFooter.documento.codigo corrigidos (clone JSON — grava de verdade desta vez).`);
  } else {
    console.log(`[169] "${tpl.id}" (sdp_templates): já correto — nada a fazer.`);
  }

  const versoes = app.findRecordsByFilter('sdp_template_versoes', `template = "${tpl.id}"`, '', 0, 0);
  let versoesAtualizadas = 0;
  for (const v of versoes) {
    const corrigidaVersao = corrigirClone(v.get('arvore'));
    if (corrigidaVersao) {
      v.set('arvore', corrigidaVersao);
      app.save(v);
      versoesAtualizadas++;
    }
  }
  console.log(`[169] ${versoesAtualizadas} linha(s) de sdp_template_versoes corrigida(s).`);
}, (app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const ATUAL = 'proposta-comercial';
  const ANTIGO = 'piloto-proposta-comercial';

  function reverterClone(arvoreOriginal) {
    const arvore = JSON.parse(JSON.stringify(arvoreOriginal ?? null));
    if (!arvore) return null;

    let alterou = false;
    if (arvore.meta && arvore.meta.template === ATUAL) {
      arvore.meta.template = ANTIGO;
      alterou = true;
    }
    if (Array.isArray(arvore.filhos)) {
      const footer = arvore.filhos.find((n) => n && n.tipo === 'DocFooter');
      if (footer && footer.props && footer.props.documento && footer.props.documento.codigo === ATUAL) {
        footer.props.documento.codigo = ANTIGO;
        alterou = true;
      }
    }
    return alterou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) {
    console.log(`[169 down] template "${CODIGO_TEMPLATE}" não encontrado — nada a reverter.`);
    return;
  }

  const revertida = reverterClone(tpl.get('arvore'));
  if (revertida) {
    tpl.set('arvore', revertida);
    app.save(tpl);
    console.log(`[169 down] "${tpl.id}" (sdp_templates) revertido.`);
  }

  const versoes = app.findRecordsByFilter('sdp_template_versoes', `template = "${tpl.id}"`, '', 0, 0);
  for (const v of versoes) {
    const revertidaVersao = reverterClone(v.get('arvore'));
    if (revertidaVersao) {
      v.set('arvore', revertidaVersao);
      app.save(v);
    }
  }
});
