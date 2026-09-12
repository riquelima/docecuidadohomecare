/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 (rodada multicenário) — Checkpoint C: publica a Section
// "Comparativo de Cenários" na árvore REAL de `proposta-comercial`.
//
// POR QUE UMA MIGRATION (e não editar `template.js`): confirmado por
// inspeção direta do banco (ambiente de testes) que `sdp_templates.arvore`
// para `proposta-comercial` está HOJE completamente dissociada do arquivo-
// fonte `apps/web/src/lib/documentos-sdp/proposta-comercial/template.js` —
// a árvore publicada usa namespace `propostaComercial.*` (compatível com o
// mapper real) e uma estrutura de seções diferente da de `template.js`
// (que usa `proposta.*` e nunca foi republicado desde a seed original,
// migration 128). Editar `template.js` não mudaria nenhum documento real.
// A fonte canônica é a árvore publicada + o mapper + as telas realmente
// usadas — mesmo raciocínio já registrado nas migrations 169/170.
//
// CAUSA RAIZ CONFIRMADA NESTA RODADA (achado NOVO, mais fundo que 169/170):
// `record.get('arvore')` para um campo `json` devolve um valor Go
// (`types.JSONMap`/`types.JSONArray`, confirmado em `pb_data/types.d.ts` —
// "Objects are loaded into types.JSONMap... need to be accessed with
// get(key)") — NUNCA um objeto JS plano. Acesso direto por propriedade
// (`arvore.filhos`) devolve `undefined` (confirmado ao vivo neste ambiente:
// `Array.isArray(arvoreOriginal.filhos)` → `false`, `.length` →
// `undefined`, mesmo com `typeof arvoreOriginal === 'object'`), e
// `JSON.stringify()` sobre esse mesmo valor TAMBÉM não serializa os campos
// aninhados corretamente (a serialização de `JSON.stringify` percorre
// propriedades enumeráveis JS normais — que a proxy Go não expõe). Isso
// explica por que o "clone" da migration 169 nunca foi, na verdade, uma
// cópia fiel — e por que a 170 teve que abandonar o modelo de objeto
// inteiramente para LEITURA-VIA-ESCRITA. Aqui a mesma disciplina é aplicada
// também à LEITURA: em vez de `record.get('arvore')`, o TEXTO cru da coluna
// é lido via SQL (`DynamicModel({ arvore: "" })` — campo STRING, não
// objeto — populado por `app.db().newQuery(...).bind(...).one(...)`) e só
// então `JSON.parse()`ado em JS puro, garantindo um objeto/array 100%
// nativo do motor JS desde a primeira leitura. A escrita usa a mesma
// técnica de SQL cru já validada pela migration 170.
//
// O QUE MUDA: insere 1 Section nova ("Comparativo de Cenários", com 1
// Table) entre "Dados do Cliente" e "Serviço e Precificação". A Table é
// ligada a `{{propostaComercial.cenarios}}` (array — vocabulário JÁ
// existente da SDP para `Table.linhas`, mesmo padrão usado por
// SignatureBlock.signatarios/RevisionHistory.entradas — nenhum nó novo,
// nenhuma mudança de renderer). O mapper (`proposta-comercial.js`, mesma
// rodada) preenche esse array: com `extras.cenariosResolvidos` (proposta
// ligada a um Estudo Comercial multicenário — dado real, resolvido pela
// tela a partir do motor de projeção comercial já existente
// `commercialProjectionEngine.buildNegotiationSnapshot`) — 1 linha por
// cenário, "antes da escolha" todas com situação "Em análise" e SEM soma de
// valores (cada cenário mostra só o seu próprio valor), "depois da
// escolha" com situação "Escolhido"/"Não escolhido" (o destaque é textual —
// a grade/tabela não muda de posição); OU, sem Estudo Comercial associado
// (a maioria das propostas hoje — cenário único), 1 linha derivada dos
// próprios campos achatados da proposta — o documento de uma proposta
// "normal" continua idêntico ao de hoje.
//
// Nenhum outro nó da árvore é tocado. Idempotente: lê o TEXTO atual via SQL
// cru e só grava (via SQL cru) quando a Section ainda não existe.
migrate((app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const TITULO_SECAO = 'Comparativo de Cenários';
  const TITULO_ANCORA = 'Dados do Cliente'; // insere logo depois desta section

  /** Lê o TEXTO cru da coluna `arvore` via SQL — nunca via record.get() (ver nota de cabeçalho). */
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

  function novaSecaoComparativo() {
    return {
      tipo: 'Section',
      props: { titulo: TITULO_SECAO, nivel: 1, numerada: true, quebra: 'auto' },
      filhos: [
        {
          tipo: 'Table',
          props: {
            colunas: [
              { chave: 'nome', rotulo: 'Cenário' },
              { chave: 'tipoAtendimento', rotulo: 'Tipo de Atendimento' },
              { chave: 'valorMensal', rotulo: 'Valor Mensal', tipoDado: 'moeda', alinhamento: 'fim' },
              { chave: 'situacao', rotulo: 'Situação' },
            ],
            linhas: '{{propostaComercial.cenarios}}',
            variante: 'zebrada',
          },
        },
      ],
    };
  }

  /** @returns {object|null} nova árvore (a gravar) ou null se já contém a Section (idempotente) ou o texto for ilegível. */
  function calcularNovaArvore(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { console.warn('[185] arvore ilegível — pulando:', e.message); return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;
    if (arvore.filhos.some((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === TITULO_SECAO)) return null;
    const indiceAncora = arvore.filhos.findIndex((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === TITULO_ANCORA);
    const posicao = indiceAncora >= 0 ? indiceAncora + 1 : Math.max(0, arvore.filhos.length - 1);
    arvore.filhos.splice(posicao, 0, novaSecaoComparativo());
    return arvore;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log(`[185] template "${CODIGO_TEMPLATE}" não encontrado — nada a fazer.`); return; }

  const novaArvoreTpl = calcularNovaArvore(lerArvoreTexto('sdp_templates', tpl.id));
  if (novaArvoreTpl) {
    const linhas = gravarArvoreTexto('sdp_templates', tpl.id, novaArvoreTpl);
    console.log(`[185] sdp_templates "${tpl.id}": Section "${TITULO_SECAO}" inserida via SQL cru (${linhas} linha(s)).`);
  } else {
    console.log(`[185] sdp_templates "${tpl.id}": já continha "${TITULO_SECAO}" (ou árvore ilegível) — nada a fazer.`);
  }

  const versoesIds = new DynamicModel({ id: '' });
  const listaIds = arrayOf(versoesIds);
  app.db().newQuery(`SELECT id FROM sdp_template_versoes WHERE template = {:tpl}`).bind({ tpl: tpl.id }).all(listaIds);
  let atualizadas = 0;
  for (const v of listaIds) {
    const novaArvoreVersao = calcularNovaArvore(lerArvoreTexto('sdp_template_versoes', v.id));
    if (novaArvoreVersao) { gravarArvoreTexto('sdp_template_versoes', v.id, novaArvoreVersao); atualizadas += 1; }
  }
  console.log(`[185] ${atualizadas} linha(s) de sdp_template_versoes atualizada(s) via SQL cru (de ${listaIds.length} verificada(s)).`);
}, (app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';
  const TITULO_SECAO = 'Comparativo de Cenários';

  function lerArvoreTexto(tabela, id) {
    const linha = new DynamicModel({ arvore: '' });
    app.db().newQuery(`SELECT arvore FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha.arvore;
  }
  function gravarArvoreTexto(tabela, id, arvoreObjeto) {
    app.db().newQuery(`UPDATE ${tabela} SET arvore = {:nova} WHERE id = {:id}`)
      .bind({ nova: JSON.stringify(arvoreObjeto), id }).execute();
  }
  function calcularArvoreSemSecao(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;
    const antes = arvore.filhos.length;
    arvore.filhos = arvore.filhos.filter((n) => !(n && n.tipo === 'Section' && n.props && n.props.titulo === TITULO_SECAO));
    return arvore.filhos.length !== antes ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) return;
  const semSecaoTpl = calcularArvoreSemSecao(lerArvoreTexto('sdp_templates', tpl.id));
  if (semSecaoTpl) gravarArvoreTexto('sdp_templates', tpl.id, semSecaoTpl);

  const versoesIds = new DynamicModel({ id: '' });
  const listaIds = arrayOf(versoesIds);
  app.db().newQuery(`SELECT id FROM sdp_template_versoes WHERE template = {:tpl}`).bind({ tpl: tpl.id }).all(listaIds);
  for (const v of listaIds) {
    const semSecaoVersao = calcularArvoreSemSecao(lerArvoreTexto('sdp_template_versoes', v.id));
    if (semSecaoVersao) gravarArvoreTexto('sdp_template_versoes', v.id, semSecaoVersao);
  }
});
