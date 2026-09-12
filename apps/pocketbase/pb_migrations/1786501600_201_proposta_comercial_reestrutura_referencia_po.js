/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-013 — reestruturação aprovada pelo PO a partir de uma referência
// visual real (documento gerado nesta mesma campanha, "doc6print.pdf",
// 2026-08-14). Decisões confirmadas explicitamente pelo PO antes desta
// migration:
//   1. O tratamento "alternativas neutras, sem total" já existia no
//      código (comporArvoreDocumentoProposta: Situação só aparece DEPOIS
//      da escolha, "Serviço e Precificação"/Callout "Valor Total" só
//      existem DEPOIS da escolha) — NADA aqui mexe nesse comportamento,
//      que é correto e foi mantido intacto (achado: a referência do PO é
//      simplesmente o estado ANTES da escolha, já suportado).
//   2. "Sobre a Prestadora de Serviços" — PO decidiu MANTER (não está na
//      referência, mas o PO não quer remover).
//   3. Texto de reajuste (IGP-M) — PO confirmou que é o texto REAL, não
//      ilustrativo.
//   4. Telefone/E-mail do cliente — PO decidiu MANTER em "Identificação
//      da Proposta" (a referência não mostra, mas por ser dado de
//      contato útil o PO preferiu manter).
//
// O QUE MUDA (só o que a referência realmente pede, estrutural/estático):
//   a) "Identificação" -> "Identificação da Proposta"; remove o campo
//      "Início Previsto" deste painel (realoca para "Condições
//      Comerciais" — item d); adiciona parágrafo de abertura.
//   b) "Comparativo de Cenários" -> "Comparativo dos Cenários"; novas
//      colunas (Cenário/Escala/Plantões-mês/Equipe/Valor mensal,
//      substituindo Cenário/Tipo de Atendimento/Valor Mensal/Situação);
//      novo Callout de aviso (cenários não devem ser somados).
//   c) "Condições Comerciais": troca os 3 campos antigos (Proposta válida
//      até/Forma de pagamento/Adiantamento) por 2 novos (Forma de
//      Precificação/Início Previsto do Atendimento) + novo Callout de
//      aviso (nenhum total geral nesta seção antes da escolha).
//   d) Nova Section "Validade, Reajuste e Observações" (IGP-M), inserida
//      depois de "Condições Comerciais" e antes de "Aceite".
//   e) "Aceite" -> "Aceite e Assinaturas".
//
// Os 3 lookups por título literal que dependiam de "Comparativo de
// Cenários"/"Aceite" em composicaoDocumentoProposta.js (mesma rodada,
// mesmo commit) foram atualizados para os novos títulos — sem isso, a
// recomposição de Aceite do Cliente/Validação Institucional (assinaturas
// reais) e a remoção condicional do Comparativo em cenário único
// silenciosamente parariam de encontrar as Sections.
//
// SQL cru (DynamicModel) + idempotência por VALOR (mesma disciplina causal
// das migrations 185/193/194/199/200) — cada sub-mudança só é aplicada se
// ainda não está no estado novo.
migrate((app) => {
  const CODIGO_TEMPLATE = 'proposta-comercial';

  const TEXTO_INTRO_IDENTIFICACAO = 'Cuidado domiciliar humanizado e profissional, com equipe certificada e acompanhamento próximo da família.';
  const TEXTO_DISCLAIMER_COMPARATIVO = 'Os cenários apresentados são alternativas independentes. Seus valores não devem ser somados.';
  const TEXTO_DISCLAIMER_CONDICOES = 'Os valores de cada cenário constam nos respectivos blocos e no comparativo — nenhum total geral é apresentado nesta seção antes da escolha.';
  const TEXTO_REAJUSTE = 'Reajuste (resumo comercial): IGP-M (FGV), anual, a partir do aniversário de 12 meses do início do atendimento — redação jurídica completa no Contrato de Prestação de Serviços (Proposta e Contrato não podem divergir quanto a índice, periodicidade ou marco inicial). Validade conforme seção "Identificação" — esta proposta não constitui contrato.';

  const COLUNAS_COMPARATIVO_NOVAS = [
    { chave: 'nome', rotulo: 'Cenário' },
    { chave: 'escala', rotulo: 'Escala' },
    { chave: 'plantoesMes', rotulo: 'Plantões/mês', alinhamento: 'centro' },
    { chave: 'equipe', rotulo: 'Equipe' },
    { chave: 'valorMensal', rotulo: 'Valor mensal', tipoDado: 'moeda', alinhamento: 'fim' },
  ];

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

  /** @returns {object|null} nova árvore ou null se já está tudo no estado novo (idempotente). */
  function calcularNovaArvore(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { console.warn('[201] arvore ilegível — pulando:', e.message); return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;

    let mudou = false;

    // a) Identificação -> Identificação da Proposta
    const secaoIdent = arvore.filhos.find((n) => n && n.tipo === 'Section' && (n.props.titulo === 'Identificação' || n.props.titulo === 'Identificação da Proposta'));
    if (secaoIdent) {
      if (secaoIdent.props.titulo !== 'Identificação da Proposta') { secaoIdent.props.titulo = 'Identificação da Proposta'; mudou = true; }
      const grupo = (secaoIdent.filhos || []).find((f) => f && f.tipo === 'FieldGroup');
      if (grupo && Array.isArray(grupo.filhos)) {
        const antes = grupo.filhos.length;
        grupo.filhos = grupo.filhos.filter((f) => !(f && f.tipo === 'Field' && f.props && f.props.rotulo === 'Início Previsto'));
        if (grupo.filhos.length !== antes) mudou = true;
      }
      const temIntro = (secaoIdent.filhos || []).some((f) => f && f.tipo === 'Paragraph' && f.props && f.props.conteudo === TEXTO_INTRO_IDENTIFICACAO);
      if (!temIntro) { secaoIdent.filhos.push({ tipo: 'Paragraph', props: { conteudo: TEXTO_INTRO_IDENTIFICACAO } }); mudou = true; }
    }

    // b) Comparativo de Cenários -> Comparativo dos Cenários + colunas + aviso
    const secaoComp = arvore.filhos.find((n) => n && n.tipo === 'Section' && (n.props.titulo === 'Comparativo de Cenários' || n.props.titulo === 'Comparativo dos Cenários'));
    if (secaoComp) {
      if (secaoComp.props.titulo !== 'Comparativo dos Cenários') { secaoComp.props.titulo = 'Comparativo dos Cenários'; mudou = true; }
      const tabela = (secaoComp.filhos || []).find((f) => f && f.tipo === 'Table');
      if (tabela && JSON.stringify(tabela.props.colunas) !== JSON.stringify(COLUNAS_COMPARATIVO_NOVAS)) {
        tabela.props.colunas = COLUNAS_COMPARATIVO_NOVAS;
        mudou = true;
      }
      const temAviso = (secaoComp.filhos || []).some((f) => f && f.tipo === 'Callout' && f.props && f.props.conteudo === TEXTO_DISCLAIMER_COMPARATIVO);
      if (!temAviso) { secaoComp.filhos.push({ tipo: 'Callout', props: { tipo: 'nota', conteudo: TEXTO_DISCLAIMER_COMPARATIVO } }); mudou = true; }
    }

    // c) Condições Comerciais: campos novos + aviso
    const secaoCond = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props.titulo === 'Condições Comerciais');
    if (secaoCond) {
      const grupo = (secaoCond.filhos || []).find((f) => f && f.tipo === 'FieldGroup');
      if (grupo) {
        const rotulos = (grupo.filhos || []).map((f) => f && f.props && f.props.rotulo);
        const jaCorreto = rotulos.length === 2 && rotulos.includes('Forma de Precificação') && rotulos.includes('Início Previsto do Atendimento');
        if (!jaCorreto) {
          grupo.filhos = [
            { tipo: 'Field', props: { rotulo: 'Forma de Precificação', valor: 'Valor mensal fixo, conforme cenário contratado' } },
            { tipo: 'Field', props: { rotulo: 'Início Previsto do Atendimento', valor: '{{propostaComercial.inicioPrevisto}}', tipoDado: 'data' } },
          ];
          grupo.props.colunas = 2;
          mudou = true;
        }
      }
      const temAviso = (secaoCond.filhos || []).some((f) => f && f.tipo === 'Callout' && f.props && f.props.conteudo === TEXTO_DISCLAIMER_CONDICOES);
      if (!temAviso) {
        const idxGrupo = secaoCond.filhos.findIndex((f) => f && f.tipo === 'FieldGroup');
        const posicao = idxGrupo >= 0 ? idxGrupo + 1 : secaoCond.filhos.length;
        secaoCond.filhos.splice(posicao, 0, { tipo: 'Callout', props: { tipo: 'nota', conteudo: TEXTO_DISCLAIMER_CONDICOES } });
        mudou = true;
      }
    }

    // d) Nova Section "Validade, Reajuste e Observações" — depois de
    //    "Condições Comerciais", antes de "Aceite"/"Aceite e Assinaturas".
    const temSecaoReajuste = arvore.filhos.some((n) => n && n.tipo === 'Section' && n.props.titulo === 'Validade, Reajuste e Observações');
    if (!temSecaoReajuste) {
      const idxCond = arvore.filhos.findIndex((n) => n && n.tipo === 'Section' && n.props.titulo === 'Condições Comerciais');
      const posicao = idxCond >= 0 ? idxCond + 1 : arvore.filhos.length;
      arvore.filhos.splice(posicao, 0, {
        tipo: 'Section',
        props: { titulo: 'Validade, Reajuste e Observações', nivel: 1, numerada: true, quebra: 'auto' },
        filhos: [{ tipo: 'Paragraph', props: { conteudo: TEXTO_REAJUSTE } }],
      });
      mudou = true;
    }

    // e) Aceite -> Aceite e Assinaturas
    const secaoAceite = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props.titulo === 'Aceite');
    if (secaoAceite) { secaoAceite.props.titulo = 'Aceite e Assinaturas'; mudou = true; }

    return mudou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log(`[201] template "${CODIGO_TEMPLATE}" não encontrado — nada a fazer.`); return; }

  const novaArvoreTpl = calcularNovaArvore(lerArvoreTexto('sdp_templates', tpl.id));
  if (novaArvoreTpl) {
    const linhas = gravarArvoreTexto('sdp_templates', tpl.id, novaArvoreTpl);
    console.log(`[201] sdp_templates "${tpl.id}": reestruturação aplicada via SQL cru (${linhas} linha(s)).`);
  } else {
    console.log(`[201] sdp_templates "${tpl.id}": já no estado novo (ou árvore ilegível) — nada a fazer.`);
  }

  const versoesIds = new DynamicModel({ id: '' });
  const listaIds = arrayOf(versoesIds);
  app.db().newQuery(`SELECT id FROM sdp_template_versoes WHERE template = {:tpl}`).bind({ tpl: tpl.id }).all(listaIds);
  let atualizadas = 0;
  for (const v of listaIds) {
    const novaArvoreVersao = calcularNovaArvore(lerArvoreTexto('sdp_template_versoes', v.id));
    if (novaArvoreVersao) { gravarArvoreTexto('sdp_template_versoes', v.id, novaArvoreVersao); atualizadas += 1; }
  }
  console.log(`[201] ${atualizadas} linha(s) de sdp_template_versoes atualizada(s) via SQL cru (de ${listaIds.length} verificada(s)).`);
}, (app) => {
  // Rollback: reverte cada sub-mudança ao estado anterior a esta migration.
  const CODIGO_TEMPLATE = 'proposta-comercial';

  const TEXTO_INTRO_IDENTIFICACAO = 'Cuidado domiciliar humanizado e profissional, com equipe certificada e acompanhamento próximo da família.';
  const TEXTO_DISCLAIMER_COMPARATIVO = 'Os cenários apresentados são alternativas independentes. Seus valores não devem ser somados.';
  const TEXTO_DISCLAIMER_CONDICOES = 'Os valores de cada cenário constam nos respectivos blocos e no comparativo — nenhum total geral é apresentado nesta seção antes da escolha.';
  const COLUNAS_COMPARATIVO_ANTIGAS = [
    { chave: 'nome', rotulo: 'Cenário' },
    { chave: 'tipoAtendimento', rotulo: 'Tipo de Atendimento' },
    { chave: 'valorMensal', rotulo: 'Valor Mensal', tipoDado: 'moeda', alinhamento: 'fim' },
    { chave: 'situacao', rotulo: 'Situação' },
  ];

  function lerArvoreTexto(tabela, id) {
    const linha = new DynamicModel({ arvore: '' });
    app.db().newQuery(`SELECT arvore FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha.arvore;
  }
  function gravarArvoreTexto(tabela, id, arvoreObjeto) {
    app.db().newQuery(`UPDATE ${tabela} SET arvore = {:nova} WHERE id = {:id}`)
      .bind({ nova: JSON.stringify(arvoreObjeto), id }).execute();
  }

  function calcularArvoreAntiga(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;

    let mudou = false;

    const secaoIdent = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props.titulo === 'Identificação da Proposta');
    if (secaoIdent) {
      secaoIdent.props.titulo = 'Identificação';
      secaoIdent.filhos = (secaoIdent.filhos || []).filter((f) => !(f && f.tipo === 'Paragraph' && f.props && f.props.conteudo === TEXTO_INTRO_IDENTIFICACAO));
      const grupo = (secaoIdent.filhos || []).find((f) => f && f.tipo === 'FieldGroup');
      if (grupo && Array.isArray(grupo.filhos) && !grupo.filhos.some((f) => f.props && f.props.rotulo === 'Início Previsto')) {
        grupo.filhos.push({ tipo: 'Field', props: { rotulo: 'Início Previsto', tipoDado: 'data', valor: '{{propostaComercial.inicioPrevisto}}' } });
      }
      mudou = true;
    }

    const secaoComp = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props.titulo === 'Comparativo dos Cenários');
    if (secaoComp) {
      secaoComp.props.titulo = 'Comparativo de Cenários';
      const tabela = (secaoComp.filhos || []).find((f) => f && f.tipo === 'Table');
      if (tabela) tabela.props.colunas = COLUNAS_COMPARATIVO_ANTIGAS;
      secaoComp.filhos = (secaoComp.filhos || []).filter((f) => !(f && f.tipo === 'Callout' && f.props && f.props.conteudo === TEXTO_DISCLAIMER_COMPARATIVO));
      mudou = true;
    }

    const secaoCond = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props.titulo === 'Condições Comerciais');
    if (secaoCond) {
      const grupo = (secaoCond.filhos || []).find((f) => f && f.tipo === 'FieldGroup');
      if (grupo) {
        grupo.filhos = [
          { tipo: 'Field', props: { rotulo: 'Proposta válida até', tipoDado: 'data', valor: '{{propostaComercial.validade}}' } },
          { tipo: 'Field', props: { rotulo: 'Forma de pagamento', valor: 'Transferência bancária, PIX ou outro meio previamente acordado' } },
          { tipo: 'Field', props: { rotulo: 'Adiantamento', valor: '50% (cinquenta por cento) do valor no primeiro mês de atendimento' } },
        ];
        grupo.props.colunas = 3;
      }
      secaoCond.filhos = (secaoCond.filhos || []).filter((f) => !(f && f.tipo === 'Callout' && f.props && f.props.conteudo === TEXTO_DISCLAIMER_CONDICOES));
      mudou = true;
    }

    const antes = arvore.filhos.length;
    arvore.filhos = arvore.filhos.filter((n) => !(n && n.tipo === 'Section' && n.props.titulo === 'Validade, Reajuste e Observações'));
    if (arvore.filhos.length !== antes) mudou = true;

    const secaoAceite = arvore.filhos.find((n) => n && n.tipo === 'Section' && n.props.titulo === 'Aceite e Assinaturas');
    if (secaoAceite) { secaoAceite.props.titulo = 'Aceite'; mudou = true; }

    return mudou ? arvore : null;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) return;
  const antigaTpl = calcularArvoreAntiga(lerArvoreTexto('sdp_templates', tpl.id));
  if (antigaTpl) gravarArvoreTexto('sdp_templates', tpl.id, antigaTpl);

  const versoesIds = new DynamicModel({ id: '' });
  const listaIds = arrayOf(versoesIds);
  app.db().newQuery(`SELECT id FROM sdp_template_versoes WHERE template = {:tpl}`).bind({ tpl: tpl.id }).all(listaIds);
  for (const v of listaIds) {
    const antigaVersao = calcularArvoreAntiga(lerArvoreTexto('sdp_template_versoes', v.id));
    if (antigaVersao) gravarArvoreTexto('sdp_template_versoes', v.id, antigaVersao);
  }
});
