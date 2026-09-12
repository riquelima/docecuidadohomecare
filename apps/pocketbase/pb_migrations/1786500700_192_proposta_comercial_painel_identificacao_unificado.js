/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-012 — rodada de ACABAMENTO VISUAL FINAL (correção 2 do PO):
// aproximar o painel de "Identificação" da referência homologada
// (570c2705-ce67-4686-8bb3-b79106f7ef20.png) — fundo cinza-claro, cantos
// arredondados, divisões internas sutis, 1ª linha com proposta/emissão/
// validade e 2ª linha com cliente/responsável/paciente.
//
// Hoje "Identificação" (4 campos: Número/Emissão/Validade/Início Previsto)
// e "Dados do Cliente" (5 campos: Cliente/Paciente/Responsável Financeiro/
// Telefone/E-mail) são DUAS Sections separadas — por isso o painel de
// identificação nunca chega perto da referência (que mostra os dois grupos
// como UM painel de duas linhas). Esta migration MESCLA os campos das duas
// Sections em um único FieldGroup(colunas:3) dentro de "Identificação",
// removendo a Section "Dados do Cliente" (conteúdo INTEIRO absorvido, nada
// é descartado):
//   linha 1 (3 campos): Número · Emissão · Validade
//   linha 2 (3 campos): Cliente · Responsável Financeiro · Paciente
//   linha 3 (3 campos): Início Previsto · Telefone · E-mail
// 9 campos ÷ 3 colunas = exatamente 3 linhas completas (nenhuma célula
// vazia) — as duas primeiras são a identificação "de letterhead" pedida
// pelo PO; a terceira mantém Início Previsto/Telefone/E-mail visíveis (sem
// esta migration, removê-los apagaria dado hoje exibido — nenhum campo
// tem duplicata em outra Section desta árvore, confirmado por inspeção da
// árvore publicada antes de escrever esta migration).
//
// A aparência (fundo/cantos/divisórias) é responsabilidade do Structural
// Stylesheet (`.doc-fieldgroup`, camada dds) — não desta migration, que só
// reorganiza CONTEÚDO/ESTRUTURA (mesma separação de responsabilidade das
// migrations 190/191: árvore semântica aqui, CSS lá).
//
// SQL cru (DynamicModel) + idempotência — mesma disciplina causal da 185.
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

  function porRotulo(campos, rotulo) {
    return campos.find((c) => c && c.tipo === 'Field' && c.props && c.props.rotulo === rotulo) || null;
  }

  /** @returns {object|null} nova árvore ou null (já aplicada/ilegível/estrutura inesperada — idempotente). */
  function calcular(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;

    const idxIdent = arvore.filhos.findIndex((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Identificação');
    const idxCliente = arvore.filhos.findIndex((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Dados do Cliente');
    if (idxIdent === -1 || idxCliente === -1) return null; // já mesclada (ou árvore não reconhecida) — idempotente

    const ident = arvore.filhos[idxIdent];
    const grupoIdent = Array.isArray(ident.filhos) ? ident.filhos.find((f) => f && f.tipo === 'FieldGroup') : null;
    const cliente = arvore.filhos[idxCliente];
    const grupoCliente = Array.isArray(cliente.filhos) ? cliente.filhos.find((f) => f && f.tipo === 'FieldGroup') : null;
    if (!grupoIdent || !grupoCliente) return null;

    const camposIdent = grupoIdent.filhos || [];
    const camposCliente = grupoCliente.filhos || [];

    const numero = porRotulo(camposIdent, 'Número');
    const emissao = porRotulo(camposIdent, 'Emissão');
    const validade = porRotulo(camposIdent, 'Validade');
    const inicioPrevisto = porRotulo(camposIdent, 'Início Previsto');
    const clienteCampo = porRotulo(camposCliente, 'Cliente');
    const paciente = porRotulo(camposCliente, 'Paciente');
    const responsavel = porRotulo(camposCliente, 'Responsável Financeiro');
    const telefone = porRotulo(camposCliente, 'Telefone');
    const email = porRotulo(camposCliente, 'E-mail');
    // Guarda de segurança: se algum campo esperado não existir (árvore já
    // editada manualmente de forma divergente), não mescla — evita perder
    // dado silenciosamente. Idempotente por omissão (retorna null).
    const esperados = [numero, emissao, validade, clienteCampo, responsavel, paciente, inicioPrevisto, telefone, email];
    if (esperados.some((c) => !c)) {
      console.log('[192] campos esperados não encontrados em Identificação/Dados do Cliente — pulando (estrutura já diverge do esperado).');
      return null;
    }

    grupoIdent.filhos = [numero, emissao, validade, clienteCampo, responsavel, paciente, inicioPrevisto, telefone, email];
    // FieldGroup.titulo "Cliente" era sub-título da Section "Dados do
    // Cliente" — redundante/confuso dentro do painel mesclado (a própria
    // Section já se chama "Identificação"); nenhum outro FieldGroup desta
    // árvore usa `titulo`, então omiti-lo aqui não quebra nenhum padrão.
    delete grupoIdent.titulo;

    arvore.filhos.splice(idxCliente, 1); // remove a Section "Dados do Cliente" (conteúdo já absorvido)
    return arvore;
  }

  const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${CODIGO_TEMPLATE}"`);
  if (!tpl) { console.log('[192] template não encontrado.'); return; }
  const nova = calcular(lerArvoreTexto('sdp_templates', tpl.id));
  if (nova) { gravarArvoreTexto('sdp_templates', tpl.id, nova); console.log('[192] painel de Identificação unificado no template.'); }
  else console.log('[192] já aplicada (idempotente).');

  const listaIds = arrayOf(new DynamicModel({ id: '' }));
  app.db().newQuery('SELECT id FROM sdp_template_versoes WHERE template = {:tpl}').bind({ tpl: tpl.id }).all(listaIds);
  let n = 0;
  for (const v of listaIds) {
    const nv = calcular(lerArvoreTexto('sdp_template_versoes', v.id));
    if (nv) { gravarArvoreTexto('sdp_template_versoes', v.id, nv); n += 1; }
  }
  console.log(`[192] ${n} versão(ões) atualizada(s).`);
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
  function porRotulo(campos, rotulo) {
    return campos.find((c) => c && c.tipo === 'Field' && c.props && c.props.rotulo === rotulo) || null;
  }
  function desfazer(arvoreTexto) {
    if (!arvoreTexto) return null;
    let arvore;
    try { arvore = JSON.parse(arvoreTexto); } catch (e) { return null; }
    if (!arvore || !Array.isArray(arvore.filhos)) return null;
    const idxIdent = arvore.filhos.findIndex((n) => n && n.tipo === 'Section' && n.props && n.props.titulo === 'Identificação');
    if (idxIdent === -1) return null;
    const ident = arvore.filhos[idxIdent];
    const grupoIdent = Array.isArray(ident.filhos) ? ident.filhos.find((f) => f && f.tipo === 'FieldGroup') : null;
    if (!grupoIdent || (grupoIdent.filhos || []).length !== 9) return null; // já desfeita/estrutura diferente — idempotente

    const campos = grupoIdent.filhos;
    const numero = porRotulo(campos, 'Número');
    const emissao = porRotulo(campos, 'Emissão');
    const validade = porRotulo(campos, 'Validade');
    const inicioPrevisto = porRotulo(campos, 'Início Previsto');
    const clienteCampo = porRotulo(campos, 'Cliente');
    const paciente = porRotulo(campos, 'Paciente');
    const responsavel = porRotulo(campos, 'Responsável Financeiro');
    const telefone = porRotulo(campos, 'Telefone');
    const email = porRotulo(campos, 'E-mail');

    grupoIdent.filhos = [numero, emissao, validade, inicioPrevisto];
    const secaoCliente = {
      tipo: 'Section',
      props: { nivel: 1, numerada: true, quebra: 'auto', titulo: 'Dados do Cliente' },
      filhos: [{ tipo: 'FieldGroup', props: { colunas: 3, titulo: 'Cliente' }, filhos: [clienteCampo, paciente, responsavel, telefone, email] }],
    };
    arvore.filhos.splice(idxIdent + 1, 0, secaoCliente);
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
