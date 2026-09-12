/// <reference path="../pb_data/types.d.ts" />
// DDS-1 · B13 — Fase 3, Batch 4: registra no Template Registry persistente
// os 24 templates restantes das categorias `recibo` (7), `declaracao` (5)
// e `outro` (12). Ao final deste lote, todos os 56 templates do inventario
// legado estao presentes na SDP (10 contrato + 8 proposta + 8 plano_assistencial
// + 10 recibo + 8 declaracao + 12 outro = 56, cada categoria com seu piloto
// do Batch 0 ja registrado anteriormente).
//
// Dados EMBUTIDOS SAO PRE-COMPUTADOS: arvore/componentes/placeholders de cada
// registro foram gerados executando a MESMA logica de negocio real
// (SDP.registerTemplate + SDP.publishTemplate, apps/web/src/lib/sdp) contra
// os templates de apps/web/src/lib/documentos-sdp/migracao-b13/{recibo,declaracao,outro}/*,
// e capturados via dump automatizado (nenhum dado aqui foi editado a mao).
// A logica de validacao/versionamento em si NAO roda de novo aqui (o JS
// runtime do PocketBase nao importa codigo Node/SDP) — esta migration so
// materializa o resultado ja validado e testado (240/240 testes, ver
// B13_FASE3_BATCH4.md).
//
// IDEMPOTENTE: cada bloco confere por `codigo` antes de criar; se o registro
// ja existir, pula com log e nao duplica. Seguro rodar mais de uma vez.
//
// down() remove os 24 registros por `codigo` (e seu historico via filtro
// `template`).
migrate((app) => {

  // ── cobranca ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "cobranca"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "cobranca" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_cobranca = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"cobranca\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Responsável\",\"valor\":\"{{cobranca.responsavelNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{cobranca.pacienteNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Contrato\",\"valor\":\"{{cobranca.contratoNumero}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{cobranca.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Prezado(a) Sr(a). {{cobranca.responsavelNome}},\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Verificamos que existe(m) valor(es) em aberto referente(s) ao contrato n.º {{cobranca.contratoNumero}} de prestação de serviços de home care para o(a) paciente {{cobranca.pacienteNome}}.\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Valores em Aberto\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"referencia\",\"rotulo\":\"Referência\"},{\"chave\":\"vencimento\",\"rotulo\":\"Vencimento\"},{\"chave\":\"valorOriginal\",\"rotulo\":\"Valor Original\",\"alinhamento\":\"fim\"},{\"chave\":\"correcaoJuros\",\"rotulo\":\"Correção/Juros\",\"alinhamento\":\"fim\"},{\"chave\":\"totalAtualizado\",\"rotulo\":\"Total Atualizado\",\"alinhamento\":\"fim\"}],\"linhas\":\"{{cobranca.valoresEmAberto}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Total a Pagar\",\"valor\":\"{{cobranca.totalAPagar}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"atencao\",\"conteudo\":\"Sobre valores em atraso incidem juros de 1% ao mês e multa de 2%, conforme cláusula V do contrato. O não pagamento poderá resultar na suspensão dos serviços.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Como Regularizar\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Entre em contato conosco pelo telefone {{cobranca.telefoneContato}} para negociar um parcelamento ou obter os dados bancários para pagamento.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Caso já tenha efetuado o pagamento, desconsidere esta mensagem e nos envie o comprovante.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Atenciosamente,\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{cobranca.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_cobranca = JSON.parse("[{\"nome\":\"Callout\",\"versao\":\"1.0\"},{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"},{\"nome\":\"Table\",\"versao\":\"1.0\"}]");
    var placeholders_r_cobranca = JSON.parse("[{\"namespace\":\"cobranca\",\"campo\":\"contratoNumero\",\"chave\":\"cobranca.contratoNumero\"},{\"namespace\":\"cobranca\",\"campo\":\"dataEmissao\",\"chave\":\"cobranca.dataEmissao\"},{\"namespace\":\"cobranca\",\"campo\":\"pacienteNome\",\"chave\":\"cobranca.pacienteNome\"},{\"namespace\":\"cobranca\",\"campo\":\"responsavelNome\",\"chave\":\"cobranca.responsavelNome\"},{\"namespace\":\"cobranca\",\"campo\":\"signatarios\",\"chave\":\"cobranca.signatarios\"},{\"namespace\":\"cobranca\",\"campo\":\"telefoneContato\",\"chave\":\"cobranca.telefoneContato\"},{\"namespace\":\"cobranca\",\"campo\":\"totalAPagar\",\"chave\":\"cobranca.totalAPagar\"},{\"namespace\":\"cobranca\",\"campo\":\"valoresEmAberto\",\"chave\":\"cobranca.valoresEmAberto\"}]");
    var permissoes_r_cobranca = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_cobranca_81e94bea-40e1-4776-bdc5-6042491ce85b",
      "codigo": "cobranca",
      "nome": "Cobrança",
      "categoria": "recibo",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_cobranca,
      "componentes": componentes_r_cobranca,
      "placeholders": placeholders_r_cobranca,
      "permissoes": permissoes_r_cobranca,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.221Z",
      "atualizado_em": "2026-07-15T03:24:43.223Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_cobranca = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"cobranca\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Responsável\",\"valor\":\"{{cobranca.responsavelNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{cobranca.pacienteNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Contrato\",\"valor\":\"{{cobranca.contratoNumero}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{cobranca.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Prezado(a) Sr(a). {{cobranca.responsavelNome}},\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Verificamos que existe(m) valor(es) em aberto referente(s) ao contrato n.º {{cobranca.contratoNumero}} de prestação de serviços de home care para o(a) paciente {{cobranca.pacienteNome}}.\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Valores em Aberto\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"referencia\",\"rotulo\":\"Referência\"},{\"chave\":\"vencimento\",\"rotulo\":\"Vencimento\"},{\"chave\":\"valorOriginal\",\"rotulo\":\"Valor Original\",\"alinhamento\":\"fim\"},{\"chave\":\"correcaoJuros\",\"rotulo\":\"Correção/Juros\",\"alinhamento\":\"fim\"},{\"chave\":\"totalAtualizado\",\"rotulo\":\"Total Atualizado\",\"alinhamento\":\"fim\"}],\"linhas\":\"{{cobranca.valoresEmAberto}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Total a Pagar\",\"valor\":\"{{cobranca.totalAPagar}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"atencao\",\"conteudo\":\"Sobre valores em atraso incidem juros de 1% ao mês e multa de 2%, conforme cláusula V do contrato. O não pagamento poderá resultar na suspensão dos serviços.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Como Regularizar\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Entre em contato conosco pelo telefone {{cobranca.telefoneContato}} para negociar um parcelamento ou obter os dados bancários para pagamento.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Caso já tenha efetuado o pagamento, desconsidere esta mensagem e nos envie o comprovante.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Atenciosamente,\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{cobranca.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.221Z\"}]");
    for (var i = 0; i < historico_r_cobranca.length; i++) {
      var h = historico_r_cobranca[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "cobranca" + " criado. registry_id=" + registro.id);
  })();

  // ── demonstrativo-financeiro ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "demonstrativo-financeiro"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "demonstrativo-financeiro" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_demonstrativo_financeiro = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"demonstrativo-financeiro\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{demonstrativoFinanceiro.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Responsável\",\"valor\":\"{{demonstrativoFinanceiro.responsavelNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Contrato\",\"valor\":\"{{demonstrativoFinanceiro.contratoNumero}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Competência\",\"valor\":\"{{demonstrativoFinanceiro.mesAno}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Serviços Prestados\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"servico\",\"rotulo\":\"Serviço\"},{\"chave\":\"qtd\",\"rotulo\":\"Qtd\",\"alinhamento\":\"centro\"},{\"chave\":\"valorUnit\",\"rotulo\":\"Valor Unit.\",\"alinhamento\":\"fim\"},{\"chave\":\"total\",\"rotulo\":\"Total\",\"alinhamento\":\"fim\"}],\"linhas\":\"{{demonstrativoFinanceiro.servicos}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Total do Mês\",\"valor\":\"{{demonstrativoFinanceiro.totalDoMes}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Situação do Pagamento\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Valor Faturado\",\"valor\":\"{{demonstrativoFinanceiro.valorFaturado}}\",\"tipoDado\":\"moeda\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Valor Pago\",\"valor\":\"{{demonstrativoFinanceiro.valorPago}}\",\"tipoDado\":\"moeda\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Saldo\",\"valor\":\"{{demonstrativoFinanceiro.saldo}}\",\"tipoDado\":\"moeda\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Situação\",\"valor\":\"{{demonstrativoFinanceiro.situacao}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data do Pagamento\",\"valor\":\"{{demonstrativoFinanceiro.dataPagamento}}\",\"tipoDado\":\"data\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Observações\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{demonstrativoFinanceiro.observacoes}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Assinaturas\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{demonstrativoFinanceiro.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_demonstrativo_financeiro = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"},{\"nome\":\"Table\",\"versao\":\"1.0\"}]");
    var placeholders_r_demonstrativo_financeiro = JSON.parse("[{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"contratoNumero\",\"chave\":\"demonstrativoFinanceiro.contratoNumero\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"dataPagamento\",\"chave\":\"demonstrativoFinanceiro.dataPagamento\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"mesAno\",\"chave\":\"demonstrativoFinanceiro.mesAno\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"observacoes\",\"chave\":\"demonstrativoFinanceiro.observacoes\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"pacienteNome\",\"chave\":\"demonstrativoFinanceiro.pacienteNome\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"responsavelNome\",\"chave\":\"demonstrativoFinanceiro.responsavelNome\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"saldo\",\"chave\":\"demonstrativoFinanceiro.saldo\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"servicos\",\"chave\":\"demonstrativoFinanceiro.servicos\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"signatarios\",\"chave\":\"demonstrativoFinanceiro.signatarios\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"situacao\",\"chave\":\"demonstrativoFinanceiro.situacao\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"totalDoMes\",\"chave\":\"demonstrativoFinanceiro.totalDoMes\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"valorFaturado\",\"chave\":\"demonstrativoFinanceiro.valorFaturado\"},{\"namespace\":\"demonstrativoFinanceiro\",\"campo\":\"valorPago\",\"chave\":\"demonstrativoFinanceiro.valorPago\"}]");
    var permissoes_r_demonstrativo_financeiro = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_demonstrativo-financeiro_f638955c-33c2-4e19-8bd7-5e5a6b5249b8",
      "codigo": "demonstrativo-financeiro",
      "nome": "Demonstrativo Financeiro",
      "categoria": "recibo",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_demonstrativo_financeiro,
      "componentes": componentes_r_demonstrativo_financeiro,
      "placeholders": placeholders_r_demonstrativo_financeiro,
      "permissoes": permissoes_r_demonstrativo_financeiro,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.223Z",
      "atualizado_em": "2026-07-15T03:24:43.224Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_demonstrativo_financeiro = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"demonstrativo-financeiro\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{demonstrativoFinanceiro.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Responsável\",\"valor\":\"{{demonstrativoFinanceiro.responsavelNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Contrato\",\"valor\":\"{{demonstrativoFinanceiro.contratoNumero}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Competência\",\"valor\":\"{{demonstrativoFinanceiro.mesAno}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Serviços Prestados\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"servico\",\"rotulo\":\"Serviço\"},{\"chave\":\"qtd\",\"rotulo\":\"Qtd\",\"alinhamento\":\"centro\"},{\"chave\":\"valorUnit\",\"rotulo\":\"Valor Unit.\",\"alinhamento\":\"fim\"},{\"chave\":\"total\",\"rotulo\":\"Total\",\"alinhamento\":\"fim\"}],\"linhas\":\"{{demonstrativoFinanceiro.servicos}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Total do Mês\",\"valor\":\"{{demonstrativoFinanceiro.totalDoMes}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Situação do Pagamento\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Valor Faturado\",\"valor\":\"{{demonstrativoFinanceiro.valorFaturado}}\",\"tipoDado\":\"moeda\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Valor Pago\",\"valor\":\"{{demonstrativoFinanceiro.valorPago}}\",\"tipoDado\":\"moeda\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Saldo\",\"valor\":\"{{demonstrativoFinanceiro.saldo}}\",\"tipoDado\":\"moeda\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Situação\",\"valor\":\"{{demonstrativoFinanceiro.situacao}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data do Pagamento\",\"valor\":\"{{demonstrativoFinanceiro.dataPagamento}}\",\"tipoDado\":\"data\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Observações\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{demonstrativoFinanceiro.observacoes}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Assinaturas\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{demonstrativoFinanceiro.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.223Z\"}]");
    for (var i = 0; i < historico_r_demonstrativo_financeiro.length; i++) {
      var h = historico_r_demonstrativo_financeiro[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "demonstrativo-financeiro" + " criado. registry_id=" + registro.id);
  })();

  // ── fatura-servicos ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "fatura-servicos"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "fatura-servicos" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_fatura_servicos = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"fatura-servicos\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Fatura N.º\",\"valor\":\"{{faturaServicos.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Competência\",\"valor\":\"{{faturaServicos.mesAno}}\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Emitente\",\"valor\":\"{{empresa.razaoSocial}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"CNPJ Emitente\",\"valor\":\"{{empresa.cnpj}}\",\"tipoDado\":\"cpfCnpj\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Destinatário\",\"valor\":\"{{faturaServicos.destinatarioNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{faturaServicos.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Contrato\",\"valor\":\"{{faturaServicos.contratoNumero}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Emissão\",\"valor\":\"{{faturaServicos.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Vencimento\",\"valor\":\"{{faturaServicos.diaVencimento}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Itens Faturados\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Serviços de Home Care — {{faturaServicos.cargaHoraria}}/dia — Competência {{faturaServicos.mesAno}} · {{faturaServicos.plantoesMes}} plantões.\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":2},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Quantidade\",\"valor\":\"{{faturaServicos.plantoesMes}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Valor\",\"valor\":\"{{faturaServicos.valorMensal}}\",\"tipoDado\":\"moeda\"}}]},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Total da Fatura\",\"valor\":\"{{faturaServicos.valorMensal}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Dados para Pagamento\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"PIX\",\"valor\":\"{{faturaServicos.chavePix}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Banco\",\"valor\":\"{{faturaServicos.banco}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Agência / Conta\",\"valor\":\"{{faturaServicos.agenciaConta}}\"}}]},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Após o pagamento, envie o comprovante pelo WhatsApp para {{faturaServicos.chavePix}}. Atraso gera juros de 1% a.m. e multa de 2%.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_fatura_servicos = JSON.parse("[{\"nome\":\"Callout\",\"versao\":\"1.0\"},{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"}]");
    var placeholders_r_fatura_servicos = JSON.parse("[{\"namespace\":\"empresa\",\"campo\":\"cnpj\",\"chave\":\"empresa.cnpj\"},{\"namespace\":\"empresa\",\"campo\":\"razaoSocial\",\"chave\":\"empresa.razaoSocial\"},{\"namespace\":\"faturaServicos\",\"campo\":\"agenciaConta\",\"chave\":\"faturaServicos.agenciaConta\"},{\"namespace\":\"faturaServicos\",\"campo\":\"banco\",\"chave\":\"faturaServicos.banco\"},{\"namespace\":\"faturaServicos\",\"campo\":\"cargaHoraria\",\"chave\":\"faturaServicos.cargaHoraria\"},{\"namespace\":\"faturaServicos\",\"campo\":\"chavePix\",\"chave\":\"faturaServicos.chavePix\"},{\"namespace\":\"faturaServicos\",\"campo\":\"contratoNumero\",\"chave\":\"faturaServicos.contratoNumero\"},{\"namespace\":\"faturaServicos\",\"campo\":\"dataEmissao\",\"chave\":\"faturaServicos.dataEmissao\"},{\"namespace\":\"faturaServicos\",\"campo\":\"destinatarioNome\",\"chave\":\"faturaServicos.destinatarioNome\"},{\"namespace\":\"faturaServicos\",\"campo\":\"diaVencimento\",\"chave\":\"faturaServicos.diaVencimento\"},{\"namespace\":\"faturaServicos\",\"campo\":\"mesAno\",\"chave\":\"faturaServicos.mesAno\"},{\"namespace\":\"faturaServicos\",\"campo\":\"numero\",\"chave\":\"faturaServicos.numero\"},{\"namespace\":\"faturaServicos\",\"campo\":\"pacienteNome\",\"chave\":\"faturaServicos.pacienteNome\"},{\"namespace\":\"faturaServicos\",\"campo\":\"plantoesMes\",\"chave\":\"faturaServicos.plantoesMes\"},{\"namespace\":\"faturaServicos\",\"campo\":\"valorMensal\",\"chave\":\"faturaServicos.valorMensal\"}]");
    var permissoes_r_fatura_servicos = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_fatura-servicos_6b7182d5-c203-49b7-8c9d-ec4cc2ac0533",
      "codigo": "fatura-servicos",
      "nome": "Fatura de Serviços",
      "categoria": "recibo",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_fatura_servicos,
      "componentes": componentes_r_fatura_servicos,
      "placeholders": placeholders_r_fatura_servicos,
      "permissoes": permissoes_r_fatura_servicos,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.226Z",
      "atualizado_em": "2026-07-15T03:24:43.226Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_fatura_servicos = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"fatura-servicos\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Fatura N.º\",\"valor\":\"{{faturaServicos.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Competência\",\"valor\":\"{{faturaServicos.mesAno}}\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Emitente\",\"valor\":\"{{empresa.razaoSocial}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"CNPJ Emitente\",\"valor\":\"{{empresa.cnpj}}\",\"tipoDado\":\"cpfCnpj\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Destinatário\",\"valor\":\"{{faturaServicos.destinatarioNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{faturaServicos.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Contrato\",\"valor\":\"{{faturaServicos.contratoNumero}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Emissão\",\"valor\":\"{{faturaServicos.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Vencimento\",\"valor\":\"{{faturaServicos.diaVencimento}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Itens Faturados\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Serviços de Home Care — {{faturaServicos.cargaHoraria}}/dia — Competência {{faturaServicos.mesAno}} · {{faturaServicos.plantoesMes}} plantões.\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":2},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Quantidade\",\"valor\":\"{{faturaServicos.plantoesMes}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Valor\",\"valor\":\"{{faturaServicos.valorMensal}}\",\"tipoDado\":\"moeda\"}}]},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Total da Fatura\",\"valor\":\"{{faturaServicos.valorMensal}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Dados para Pagamento\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"PIX\",\"valor\":\"{{faturaServicos.chavePix}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Banco\",\"valor\":\"{{faturaServicos.banco}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Agência / Conta\",\"valor\":\"{{faturaServicos.agenciaConta}}\"}}]},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Após o pagamento, envie o comprovante pelo WhatsApp para {{faturaServicos.chavePix}}. Atraso gera juros de 1% a.m. e multa de 2%.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.226Z\"}]");
    for (var i = 0; i < historico_r_fatura_servicos.length; i++) {
      var h = historico_r_fatura_servicos[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "fatura-servicos" + " criado. registry_id=" + registro.id);
  })();

  // ── nota-debito ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "nota-debito"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "nota-debito" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_nota_debito = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"nota-debito\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Nota de Débito N.º\",\"valor\":\"{{notaDebito.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Emissão\",\"valor\":\"{{notaDebito.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{notaDebito.responsavelNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{notaDebito.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Contrato\",\"valor\":\"{{notaDebito.contratoNumero}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Competência\",\"valor\":\"{{notaDebito.mesAno}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Itens da Nota de Débito\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"descricao\",\"rotulo\":\"Descrição\"},{\"chave\":\"qtd\",\"rotulo\":\"Qtd\",\"alinhamento\":\"centro\"},{\"chave\":\"valorUnit\",\"rotulo\":\"Valor Unit.\",\"alinhamento\":\"fim\"},{\"chave\":\"total\",\"rotulo\":\"Total\",\"alinhamento\":\"fim\"}],\"linhas\":\"{{notaDebito.itens}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Total\",\"valor\":\"{{notaDebito.totalDebito}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Vencimento\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{notaDebito.vencimentoTexto}}\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Emitida por {{empresa.nome}} em {{notaDebito.dataEmissao}}.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_nota_debito = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"Table\",\"versao\":\"1.0\"}]");
    var placeholders_r_nota_debito = JSON.parse("[{\"namespace\":\"empresa\",\"campo\":\"nome\",\"chave\":\"empresa.nome\"},{\"namespace\":\"notaDebito\",\"campo\":\"contratoNumero\",\"chave\":\"notaDebito.contratoNumero\"},{\"namespace\":\"notaDebito\",\"campo\":\"dataEmissao\",\"chave\":\"notaDebito.dataEmissao\"},{\"namespace\":\"notaDebito\",\"campo\":\"itens\",\"chave\":\"notaDebito.itens\"},{\"namespace\":\"notaDebito\",\"campo\":\"mesAno\",\"chave\":\"notaDebito.mesAno\"},{\"namespace\":\"notaDebito\",\"campo\":\"numero\",\"chave\":\"notaDebito.numero\"},{\"namespace\":\"notaDebito\",\"campo\":\"pacienteNome\",\"chave\":\"notaDebito.pacienteNome\"},{\"namespace\":\"notaDebito\",\"campo\":\"responsavelNome\",\"chave\":\"notaDebito.responsavelNome\"},{\"namespace\":\"notaDebito\",\"campo\":\"totalDebito\",\"chave\":\"notaDebito.totalDebito\"},{\"namespace\":\"notaDebito\",\"campo\":\"vencimentoTexto\",\"chave\":\"notaDebito.vencimentoTexto\"}]");
    var permissoes_r_nota_debito = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_nota-debito_c6a917af-a979-4055-8481-ec364d5a4064",
      "codigo": "nota-debito",
      "nome": "Nota de Débito",
      "categoria": "recibo",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_nota_debito,
      "componentes": componentes_r_nota_debito,
      "placeholders": placeholders_r_nota_debito,
      "permissoes": permissoes_r_nota_debito,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.227Z",
      "atualizado_em": "2026-07-15T03:24:43.227Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_nota_debito = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"nota-debito\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Nota de Débito N.º\",\"valor\":\"{{notaDebito.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Emissão\",\"valor\":\"{{notaDebito.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{notaDebito.responsavelNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{notaDebito.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Contrato\",\"valor\":\"{{notaDebito.contratoNumero}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Competência\",\"valor\":\"{{notaDebito.mesAno}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Itens da Nota de Débito\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"descricao\",\"rotulo\":\"Descrição\"},{\"chave\":\"qtd\",\"rotulo\":\"Qtd\",\"alinhamento\":\"centro\"},{\"chave\":\"valorUnit\",\"rotulo\":\"Valor Unit.\",\"alinhamento\":\"fim\"},{\"chave\":\"total\",\"rotulo\":\"Total\",\"alinhamento\":\"fim\"}],\"linhas\":\"{{notaDebito.itens}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Total\",\"valor\":\"{{notaDebito.totalDebito}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Vencimento\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{notaDebito.vencimentoTexto}}\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Emitida por {{empresa.nome}} em {{notaDebito.dataEmissao}}.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.227Z\"}]");
    for (var i = 0; i < historico_r_nota_debito.length; i++) {
      var h = historico_r_nota_debito[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "nota-debito" + " criado. registry_id=" + registro.id);
  })();

  // ── prestacao-contas ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "prestacao-contas"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "prestacao-contas" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_prestacao_contas = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"prestacao-contas\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Competência\",\"valor\":\"{{prestacaoContas.mesAno}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{prestacaoContas.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Prezado(a) {{prestacaoContas.responsavelNome}}, segue abaixo a prestação de contas referente aos serviços de home care prestados à {{prestacaoContas.pacienteNome}}, contrato n.º {{prestacaoContas.contratoNumero}}.\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Pagamentos — Últimos 3 meses\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"mes\",\"rotulo\":\"Mês\"},{\"chave\":\"faturado\",\"rotulo\":\"Faturado\",\"alinhamento\":\"fim\"},{\"chave\":\"pago\",\"rotulo\":\"Pago\",\"alinhamento\":\"fim\"},{\"chave\":\"dataPgto\",\"rotulo\":\"Data Pgto\"},{\"chave\":\"status\",\"rotulo\":\"Status\"}],\"linhas\":\"{{prestacaoContas.historicoPagamentos}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Saldo em Aberto\",\"valor\":\"{{prestacaoContas.saldoEmAberto}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Observações\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{prestacaoContas.observacoes}}\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Em caso de divergências, favor entrar em contato com o financeiro em até 5 dias úteis da emissão deste documento.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Emitido em {{prestacaoContas.dataEmissao}} por {{empresa.nome}}.\",\"alinhamento\":\"centro\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_prestacao_contas = JSON.parse("[{\"nome\":\"Callout\",\"versao\":\"1.0\"},{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"Table\",\"versao\":\"1.0\"}]");
    var placeholders_r_prestacao_contas = JSON.parse("[{\"namespace\":\"empresa\",\"campo\":\"nome\",\"chave\":\"empresa.nome\"},{\"namespace\":\"prestacaoContas\",\"campo\":\"contratoNumero\",\"chave\":\"prestacaoContas.contratoNumero\"},{\"namespace\":\"prestacaoContas\",\"campo\":\"dataEmissao\",\"chave\":\"prestacaoContas.dataEmissao\"},{\"namespace\":\"prestacaoContas\",\"campo\":\"historicoPagamentos\",\"chave\":\"prestacaoContas.historicoPagamentos\"},{\"namespace\":\"prestacaoContas\",\"campo\":\"mesAno\",\"chave\":\"prestacaoContas.mesAno\"},{\"namespace\":\"prestacaoContas\",\"campo\":\"observacoes\",\"chave\":\"prestacaoContas.observacoes\"},{\"namespace\":\"prestacaoContas\",\"campo\":\"pacienteNome\",\"chave\":\"prestacaoContas.pacienteNome\"},{\"namespace\":\"prestacaoContas\",\"campo\":\"responsavelNome\",\"chave\":\"prestacaoContas.responsavelNome\"},{\"namespace\":\"prestacaoContas\",\"campo\":\"saldoEmAberto\",\"chave\":\"prestacaoContas.saldoEmAberto\"}]");
    var permissoes_r_prestacao_contas = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_prestacao-contas_b4269cf1-1abe-4ee1-a37a-8e0c3bb7d829",
      "codigo": "prestacao-contas",
      "nome": "Prestação de Contas",
      "categoria": "recibo",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_prestacao_contas,
      "componentes": componentes_r_prestacao_contas,
      "placeholders": placeholders_r_prestacao_contas,
      "permissoes": permissoes_r_prestacao_contas,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.228Z",
      "atualizado_em": "2026-07-15T03:24:43.228Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_prestacao_contas = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"prestacao-contas\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Competência\",\"valor\":\"{{prestacaoContas.mesAno}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{prestacaoContas.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Prezado(a) {{prestacaoContas.responsavelNome}}, segue abaixo a prestação de contas referente aos serviços de home care prestados à {{prestacaoContas.pacienteNome}}, contrato n.º {{prestacaoContas.contratoNumero}}.\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Pagamentos — Últimos 3 meses\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"mes\",\"rotulo\":\"Mês\"},{\"chave\":\"faturado\",\"rotulo\":\"Faturado\",\"alinhamento\":\"fim\"},{\"chave\":\"pago\",\"rotulo\":\"Pago\",\"alinhamento\":\"fim\"},{\"chave\":\"dataPgto\",\"rotulo\":\"Data Pgto\"},{\"chave\":\"status\",\"rotulo\":\"Status\"}],\"linhas\":\"{{prestacaoContas.historicoPagamentos}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Saldo em Aberto\",\"valor\":\"{{prestacaoContas.saldoEmAberto}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Observações\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{prestacaoContas.observacoes}}\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Em caso de divergências, favor entrar em contato com o financeiro em até 5 dias úteis da emissão deste documento.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Emitido em {{prestacaoContas.dataEmissao}} por {{empresa.nome}}.\",\"alinhamento\":\"centro\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.228Z\"}]");
    for (var i = 0; i < historico_r_prestacao_contas.length; i++) {
      var h = historico_r_prestacao_contas[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "prestacao-contas" + " criado. registry_id=" + registro.id);
  })();

  // ── recibo-pagamento-prestador ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "recibo-pagamento-prestador"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "recibo-pagamento-prestador" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_recibo_pagamento_prestador = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"recibo-pagamento-prestador\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Competência\",\"valor\":\"{{reciboPagamentoPrestador.mesAno}}\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Declaração de Recebimento\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Recebemos de {{empresa.razaoSocial}} (CNPJ: {{empresa.cnpj}}), referente a honorários pelos serviços de {{reciboPagamentoPrestador.profissionalFuncao}} prestados no mês de {{reciboPagamentoPrestador.mesAno}}, para atendimento do(a) paciente {{reciboPagamentoPrestador.pacienteNome}}.\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Período\",\"valor\":\"{{reciboPagamentoPrestador.periodo}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Quantidade de Plantões\",\"valor\":\"{{reciboPagamentoPrestador.quantidadePlantoes}}\"}}]},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Valor recebido: {{reciboPagamentoPrestador.valor}}. Valor por extenso: {{reciboPagamentoPrestador.valorPorExtenso}}.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Detalhamento\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"titulo\":\"Detalhamento\",\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Prestador(a)\",\"valor\":\"{{reciboPagamentoPrestador.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"CPF\",\"valor\":\"{{reciboPagamentoPrestador.profissionalCpf}}\",\"tipoDado\":\"cpfCnpj\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Valor\",\"valor\":\"{{reciboPagamentoPrestador.valor}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Chave PIX / Dados Bancários\",\"valor\":\"{{reciboPagamentoPrestador.chavePix}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data do Pagamento\",\"valor\":\"{{reciboPagamentoPrestador.dataPagamento}}\",\"tipoDado\":\"data\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Assinatura\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Declaro, para todos os fins de direito, que recebi o valor acima discriminado, dando plena quitação pelo período especificado. Por ser verdade, firmo o presente recibo.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{reciboPagamentoPrestador.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_recibo_pagamento_prestador = JSON.parse("[{\"nome\":\"Callout\",\"versao\":\"1.0\"},{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_recibo_pagamento_prestador = JSON.parse("[{\"namespace\":\"empresa\",\"campo\":\"cnpj\",\"chave\":\"empresa.cnpj\"},{\"namespace\":\"empresa\",\"campo\":\"razaoSocial\",\"chave\":\"empresa.razaoSocial\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"chavePix\",\"chave\":\"reciboPagamentoPrestador.chavePix\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"dataPagamento\",\"chave\":\"reciboPagamentoPrestador.dataPagamento\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"mesAno\",\"chave\":\"reciboPagamentoPrestador.mesAno\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"pacienteNome\",\"chave\":\"reciboPagamentoPrestador.pacienteNome\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"periodo\",\"chave\":\"reciboPagamentoPrestador.periodo\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"profissionalCpf\",\"chave\":\"reciboPagamentoPrestador.profissionalCpf\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"profissionalFuncao\",\"chave\":\"reciboPagamentoPrestador.profissionalFuncao\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"profissionalNome\",\"chave\":\"reciboPagamentoPrestador.profissionalNome\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"quantidadePlantoes\",\"chave\":\"reciboPagamentoPrestador.quantidadePlantoes\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"signatarios\",\"chave\":\"reciboPagamentoPrestador.signatarios\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"valor\",\"chave\":\"reciboPagamentoPrestador.valor\"},{\"namespace\":\"reciboPagamentoPrestador\",\"campo\":\"valorPorExtenso\",\"chave\":\"reciboPagamentoPrestador.valorPorExtenso\"}]");
    var permissoes_r_recibo_pagamento_prestador = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_recibo-pagamento-prestador_6b2e0fd6-c733-4f4e-b8ab-7ed67bc22115",
      "codigo": "recibo-pagamento-prestador",
      "nome": "Recibo de Pagamento ao Prestador",
      "categoria": "recibo",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_recibo_pagamento_prestador,
      "componentes": componentes_r_recibo_pagamento_prestador,
      "placeholders": placeholders_r_recibo_pagamento_prestador,
      "permissoes": permissoes_r_recibo_pagamento_prestador,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.229Z",
      "atualizado_em": "2026-07-15T03:24:43.229Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_recibo_pagamento_prestador = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"recibo-pagamento-prestador\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Competência\",\"valor\":\"{{reciboPagamentoPrestador.mesAno}}\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Declaração de Recebimento\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Recebemos de {{empresa.razaoSocial}} (CNPJ: {{empresa.cnpj}}), referente a honorários pelos serviços de {{reciboPagamentoPrestador.profissionalFuncao}} prestados no mês de {{reciboPagamentoPrestador.mesAno}}, para atendimento do(a) paciente {{reciboPagamentoPrestador.pacienteNome}}.\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Período\",\"valor\":\"{{reciboPagamentoPrestador.periodo}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Quantidade de Plantões\",\"valor\":\"{{reciboPagamentoPrestador.quantidadePlantoes}}\"}}]},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Valor recebido: {{reciboPagamentoPrestador.valor}}. Valor por extenso: {{reciboPagamentoPrestador.valorPorExtenso}}.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Detalhamento\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"titulo\":\"Detalhamento\",\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Prestador(a)\",\"valor\":\"{{reciboPagamentoPrestador.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"CPF\",\"valor\":\"{{reciboPagamentoPrestador.profissionalCpf}}\",\"tipoDado\":\"cpfCnpj\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Valor\",\"valor\":\"{{reciboPagamentoPrestador.valor}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Chave PIX / Dados Bancários\",\"valor\":\"{{reciboPagamentoPrestador.chavePix}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data do Pagamento\",\"valor\":\"{{reciboPagamentoPrestador.dataPagamento}}\",\"tipoDado\":\"data\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Assinatura\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Declaro, para todos os fins de direito, que recebi o valor acima discriminado, dando plena quitação pelo período especificado. Por ser verdade, firmo o presente recibo.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{reciboPagamentoPrestador.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.229Z\"}]");
    for (var i = 0; i < historico_r_recibo_pagamento_prestador.length; i++) {
      var h = historico_r_recibo_pagamento_prestador[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "recibo-pagamento-prestador" + " criado. registry_id=" + registro.id);
  })();

  // ── reembolso ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "reembolso"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "reembolso" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_reembolso = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"reembolso\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{reembolso.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Solicitante\",\"valor\":\"{{reembolso.solicitanteNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{reembolso.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Tipo\",\"valor\":\"{{reembolso.tipo}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Despesas para Reembolso\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"data\",\"rotulo\":\"Data\"},{\"chave\":\"descricao\",\"rotulo\":\"Descrição\"},{\"chave\":\"notaRecibo\",\"rotulo\":\"Nota/Recibo\"},{\"chave\":\"valor\",\"rotulo\":\"Valor\",\"alinhamento\":\"fim\"}],\"linhas\":\"{{reembolso.despesas}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Total Reembolso\",\"valor\":\"{{reembolso.totalReembolso}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Forma de Devolução\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Forma\",\"valor\":\"{{reembolso.formaDevolucao}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Chave PIX / Dados\",\"valor\":\"{{reembolso.chavePixDados}}\"}}]},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{reembolso.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_reembolso = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"},{\"nome\":\"Table\",\"versao\":\"1.0\"}]");
    var placeholders_r_reembolso = JSON.parse("[{\"namespace\":\"reembolso\",\"campo\":\"chavePixDados\",\"chave\":\"reembolso.chavePixDados\"},{\"namespace\":\"reembolso\",\"campo\":\"dataEmissao\",\"chave\":\"reembolso.dataEmissao\"},{\"namespace\":\"reembolso\",\"campo\":\"despesas\",\"chave\":\"reembolso.despesas\"},{\"namespace\":\"reembolso\",\"campo\":\"formaDevolucao\",\"chave\":\"reembolso.formaDevolucao\"},{\"namespace\":\"reembolso\",\"campo\":\"pacienteNome\",\"chave\":\"reembolso.pacienteNome\"},{\"namespace\":\"reembolso\",\"campo\":\"signatarios\",\"chave\":\"reembolso.signatarios\"},{\"namespace\":\"reembolso\",\"campo\":\"solicitanteNome\",\"chave\":\"reembolso.solicitanteNome\"},{\"namespace\":\"reembolso\",\"campo\":\"tipo\",\"chave\":\"reembolso.tipo\"},{\"namespace\":\"reembolso\",\"campo\":\"totalReembolso\",\"chave\":\"reembolso.totalReembolso\"}]");
    var permissoes_r_reembolso = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_reembolso_5b7b9ed3-7cf0-4a67-8571-a8e733e017ce",
      "codigo": "reembolso",
      "nome": "Reembolso",
      "categoria": "recibo",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_reembolso,
      "componentes": componentes_r_reembolso,
      "placeholders": placeholders_r_reembolso,
      "permissoes": permissoes_r_reembolso,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.230Z",
      "atualizado_em": "2026-07-15T03:24:43.231Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_reembolso = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"reembolso\",\"categoria\":\"recibo\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{reembolso.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Solicitante\",\"valor\":\"{{reembolso.solicitanteNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{reembolso.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Tipo\",\"valor\":\"{{reembolso.tipo}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Despesas para Reembolso\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"data\",\"rotulo\":\"Data\"},{\"chave\":\"descricao\",\"rotulo\":\"Descrição\"},{\"chave\":\"notaRecibo\",\"rotulo\":\"Nota/Recibo\"},{\"chave\":\"valor\",\"rotulo\":\"Valor\",\"alinhamento\":\"fim\"}],\"linhas\":\"{{reembolso.despesas}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Total Reembolso\",\"valor\":\"{{reembolso.totalReembolso}}\",\"tipoDado\":\"moeda\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Forma de Devolução\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Forma\",\"valor\":\"{{reembolso.formaDevolucao}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Chave PIX / Dados\",\"valor\":\"{{reembolso.chavePixDados}}\"}}]},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{reembolso.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.230Z\"}]");
    for (var i = 0; i < historico_r_reembolso.length; i++) {
      var h = historico_r_reembolso[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "reembolso" + " criado. registry_id=" + registro.id);
  })();

  // ── comunicacao-interna ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "comunicacao-interna"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "comunicacao-interna" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_comunicacao_interna = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"comunicacao-interna\",\"categoria\":\"declaracao\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"CI N.º\",\"valor\":\"{{comunicacaoInterna.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{comunicacaoInterna.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{comunicacaoInterna.para}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"De\",\"valor\":\"{{comunicacaoInterna.de}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Assunto\",\"valor\":\"{{comunicacaoInterna.assunto}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Urgência\",\"valor\":\"{{comunicacaoInterna.urgencia}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Conteúdo\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{comunicacaoInterna.conteudo}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Ação Necessária\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{comunicacaoInterna.acaoNecessaria}}\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{comunicacaoInterna.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_comunicacao_interna = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_comunicacao_interna = JSON.parse("[{\"namespace\":\"comunicacaoInterna\",\"campo\":\"acaoNecessaria\",\"chave\":\"comunicacaoInterna.acaoNecessaria\"},{\"namespace\":\"comunicacaoInterna\",\"campo\":\"assunto\",\"chave\":\"comunicacaoInterna.assunto\"},{\"namespace\":\"comunicacaoInterna\",\"campo\":\"conteudo\",\"chave\":\"comunicacaoInterna.conteudo\"},{\"namespace\":\"comunicacaoInterna\",\"campo\":\"dataEmissao\",\"chave\":\"comunicacaoInterna.dataEmissao\"},{\"namespace\":\"comunicacaoInterna\",\"campo\":\"de\",\"chave\":\"comunicacaoInterna.de\"},{\"namespace\":\"comunicacaoInterna\",\"campo\":\"numero\",\"chave\":\"comunicacaoInterna.numero\"},{\"namespace\":\"comunicacaoInterna\",\"campo\":\"para\",\"chave\":\"comunicacaoInterna.para\"},{\"namespace\":\"comunicacaoInterna\",\"campo\":\"signatarios\",\"chave\":\"comunicacaoInterna.signatarios\"},{\"namespace\":\"comunicacaoInterna\",\"campo\":\"urgencia\",\"chave\":\"comunicacaoInterna.urgencia\"}]");
    var permissoes_r_comunicacao_interna = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_comunicacao-interna_98330ce4-facd-4c34-baa0-4ef181cae8d3",
      "codigo": "comunicacao-interna",
      "nome": "Comunicação Interna",
      "categoria": "declaracao",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_comunicacao_interna,
      "componentes": componentes_r_comunicacao_interna,
      "placeholders": placeholders_r_comunicacao_interna,
      "permissoes": permissoes_r_comunicacao_interna,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.231Z",
      "atualizado_em": "2026-07-15T03:24:43.232Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_comunicacao_interna = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"comunicacao-interna\",\"categoria\":\"declaracao\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"CI N.º\",\"valor\":\"{{comunicacaoInterna.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{comunicacaoInterna.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{comunicacaoInterna.para}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"De\",\"valor\":\"{{comunicacaoInterna.de}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Assunto\",\"valor\":\"{{comunicacaoInterna.assunto}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Urgência\",\"valor\":\"{{comunicacaoInterna.urgencia}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Conteúdo\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{comunicacaoInterna.conteudo}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Ação Necessária\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{comunicacaoInterna.acaoNecessaria}}\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{comunicacaoInterna.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.231Z\"}]");
    for (var i = 0; i < historico_r_comunicacao_interna.length; i++) {
      var h = historico_r_comunicacao_interna[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "comunicacao-interna" + " criado. registry_id=" + registro.id);
  })();

  // ── declaracao-funcao ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "declaracao-funcao"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "declaracao-funcao" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_declaracao_funcao = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"declaracao-funcao\",\"categoria\":\"declaracao\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{empresa.razaoSocial}}, inscrita no CNPJ sob o n.º {{empresa.cnpj}}, por meio de sua representante legal, DECLARA para os devidos fins que:\",\"alinhamento\":\"centro\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Profissional\",\"valor\":\"{{declaracaoFuncao.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"CPF\",\"valor\":\"{{declaracaoFuncao.profissionalCpf}}\",\"tipoDado\":\"cpfCnpj\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{declaracaoFuncao.profissionalFuncao}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data de Início\",\"valor\":\"{{declaracaoFuncao.dataInicio}}\",\"tipoDado\":\"data\"}}]},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Os serviços são prestados de forma autônoma, sem vínculo empregatício, conforme contrato de prestação de serviços firmado entre as partes.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A presente declaração é fornecida a pedido do(a) interessado(a), para fins de {{declaracaoFuncao.finalidade}}, e não implica reconhecimento de qualquer relação trabalhista.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{declaracaoFuncao.cidade}}, {{declaracaoFuncao.dataEmissao}}.\",\"alinhamento\":\"centro\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{declaracaoFuncao.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_declaracao_funcao = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_declaracao_funcao = JSON.parse("[{\"namespace\":\"declaracaoFuncao\",\"campo\":\"cidade\",\"chave\":\"declaracaoFuncao.cidade\"},{\"namespace\":\"declaracaoFuncao\",\"campo\":\"dataEmissao\",\"chave\":\"declaracaoFuncao.dataEmissao\"},{\"namespace\":\"declaracaoFuncao\",\"campo\":\"dataInicio\",\"chave\":\"declaracaoFuncao.dataInicio\"},{\"namespace\":\"declaracaoFuncao\",\"campo\":\"finalidade\",\"chave\":\"declaracaoFuncao.finalidade\"},{\"namespace\":\"declaracaoFuncao\",\"campo\":\"profissionalCpf\",\"chave\":\"declaracaoFuncao.profissionalCpf\"},{\"namespace\":\"declaracaoFuncao\",\"campo\":\"profissionalFuncao\",\"chave\":\"declaracaoFuncao.profissionalFuncao\"},{\"namespace\":\"declaracaoFuncao\",\"campo\":\"profissionalNome\",\"chave\":\"declaracaoFuncao.profissionalNome\"},{\"namespace\":\"declaracaoFuncao\",\"campo\":\"signatarios\",\"chave\":\"declaracaoFuncao.signatarios\"},{\"namespace\":\"empresa\",\"campo\":\"cnpj\",\"chave\":\"empresa.cnpj\"},{\"namespace\":\"empresa\",\"campo\":\"razaoSocial\",\"chave\":\"empresa.razaoSocial\"}]");
    var permissoes_r_declaracao_funcao = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_declaracao-funcao_c933a488-b067-4ca6-8ec9-74a6e6bfb885",
      "codigo": "declaracao-funcao",
      "nome": "Declaração de Função",
      "categoria": "declaracao",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_declaracao_funcao,
      "componentes": componentes_r_declaracao_funcao,
      "placeholders": placeholders_r_declaracao_funcao,
      "permissoes": permissoes_r_declaracao_funcao,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.232Z",
      "atualizado_em": "2026-07-15T03:24:43.232Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_declaracao_funcao = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"declaracao-funcao\",\"categoria\":\"declaracao\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{empresa.razaoSocial}}, inscrita no CNPJ sob o n.º {{empresa.cnpj}}, por meio de sua representante legal, DECLARA para os devidos fins que:\",\"alinhamento\":\"centro\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Profissional\",\"valor\":\"{{declaracaoFuncao.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"CPF\",\"valor\":\"{{declaracaoFuncao.profissionalCpf}}\",\"tipoDado\":\"cpfCnpj\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{declaracaoFuncao.profissionalFuncao}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data de Início\",\"valor\":\"{{declaracaoFuncao.dataInicio}}\",\"tipoDado\":\"data\"}}]},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Os serviços são prestados de forma autônoma, sem vínculo empregatício, conforme contrato de prestação de serviços firmado entre as partes.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A presente declaração é fornecida a pedido do(a) interessado(a), para fins de {{declaracaoFuncao.finalidade}}, e não implica reconhecimento de qualquer relação trabalhista.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{declaracaoFuncao.cidade}}, {{declaracaoFuncao.dataEmissao}}.\",\"alinhamento\":\"centro\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{declaracaoFuncao.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.232Z\"}]");
    for (var i = 0; i < historico_r_declaracao_funcao.length; i++) {
      var h = historico_r_declaracao_funcao[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "declaracao-funcao" + " criado. registry_id=" + registro.id);
  })();

  // ── memorando ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "memorando"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "memorando" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_memorando = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"memorando\",\"categoria\":\"declaracao\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Memorando N.º\",\"valor\":\"{{memorando.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"De\",\"valor\":\"{{memorando.de}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{memorando.para}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{memorando.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Assunto\",\"valor\":\"{{memorando.assunto}}\",\"obrigatorio\":true}}]},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{memorando.conteudo}}\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Remetente\",\"valor\":\"{{memorando.remetenteNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Cargo / Setor\",\"valor\":\"{{memorando.remetenteCargo}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_memorando = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"}]");
    var placeholders_r_memorando = JSON.parse("[{\"namespace\":\"memorando\",\"campo\":\"assunto\",\"chave\":\"memorando.assunto\"},{\"namespace\":\"memorando\",\"campo\":\"conteudo\",\"chave\":\"memorando.conteudo\"},{\"namespace\":\"memorando\",\"campo\":\"dataEmissao\",\"chave\":\"memorando.dataEmissao\"},{\"namespace\":\"memorando\",\"campo\":\"de\",\"chave\":\"memorando.de\"},{\"namespace\":\"memorando\",\"campo\":\"numero\",\"chave\":\"memorando.numero\"},{\"namespace\":\"memorando\",\"campo\":\"para\",\"chave\":\"memorando.para\"},{\"namespace\":\"memorando\",\"campo\":\"remetenteCargo\",\"chave\":\"memorando.remetenteCargo\"},{\"namespace\":\"memorando\",\"campo\":\"remetenteNome\",\"chave\":\"memorando.remetenteNome\"}]");
    var permissoes_r_memorando = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_memorando_de1f7aa1-d3cc-4a93-b664-afdfcea3af87",
      "codigo": "memorando",
      "nome": "Memorando",
      "categoria": "declaracao",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_memorando,
      "componentes": componentes_r_memorando,
      "placeholders": placeholders_r_memorando,
      "permissoes": permissoes_r_memorando,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.233Z",
      "atualizado_em": "2026-07-15T03:24:43.233Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_memorando = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"memorando\",\"categoria\":\"declaracao\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Memorando N.º\",\"valor\":\"{{memorando.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"De\",\"valor\":\"{{memorando.de}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{memorando.para}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{memorando.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Assunto\",\"valor\":\"{{memorando.assunto}}\",\"obrigatorio\":true}}]},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{memorando.conteudo}}\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Remetente\",\"valor\":\"{{memorando.remetenteNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Cargo / Setor\",\"valor\":\"{{memorando.remetenteCargo}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.233Z\"}]");
    for (var i = 0; i < historico_r_memorando.length; i++) {
      var h = historico_r_memorando[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "memorando" + " criado. registry_id=" + registro.id);
  })();

  // ── oficio ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "oficio"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "oficio" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_oficio = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"oficio\",\"categoria\":\"declaracao\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Ofício N.º\",\"valor\":\"{{oficio.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{oficio.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"titulo\":\"Destinatário\",\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"A\",\"valor\":\"{{oficio.destinatarioNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Cargo/Setor\",\"valor\":\"{{oficio.destinatarioCargo}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Instituição\",\"valor\":\"{{oficio.destinatarioInstituicao}}\"}}]},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{oficio.saudacaoDestinatario}},\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A {{empresa.razaoSocial}}, inscrita no CNPJ sob o n.º {{empresa.cnpj}}, com sede em {{empresa.endereco}}, vem mui respeitosamente à presença de Vossa Senhoria para {{oficio.conteudo}}\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Certos do atendimento, desde já agradecemos.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Atenciosamente,\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{oficio.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":2},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Telefone\",\"valor\":\"{{oficio.telefoneContato}}\",\"tipoDado\":\"telefone\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"E-mail\",\"valor\":\"{{oficio.emailContato}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_oficio = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_oficio = JSON.parse("[{\"namespace\":\"empresa\",\"campo\":\"cnpj\",\"chave\":\"empresa.cnpj\"},{\"namespace\":\"empresa\",\"campo\":\"endereco\",\"chave\":\"empresa.endereco\"},{\"namespace\":\"empresa\",\"campo\":\"razaoSocial\",\"chave\":\"empresa.razaoSocial\"},{\"namespace\":\"oficio\",\"campo\":\"conteudo\",\"chave\":\"oficio.conteudo\"},{\"namespace\":\"oficio\",\"campo\":\"dataEmissao\",\"chave\":\"oficio.dataEmissao\"},{\"namespace\":\"oficio\",\"campo\":\"destinatarioCargo\",\"chave\":\"oficio.destinatarioCargo\"},{\"namespace\":\"oficio\",\"campo\":\"destinatarioInstituicao\",\"chave\":\"oficio.destinatarioInstituicao\"},{\"namespace\":\"oficio\",\"campo\":\"destinatarioNome\",\"chave\":\"oficio.destinatarioNome\"},{\"namespace\":\"oficio\",\"campo\":\"emailContato\",\"chave\":\"oficio.emailContato\"},{\"namespace\":\"oficio\",\"campo\":\"numero\",\"chave\":\"oficio.numero\"},{\"namespace\":\"oficio\",\"campo\":\"saudacaoDestinatario\",\"chave\":\"oficio.saudacaoDestinatario\"},{\"namespace\":\"oficio\",\"campo\":\"signatarios\",\"chave\":\"oficio.signatarios\"},{\"namespace\":\"oficio\",\"campo\":\"telefoneContato\",\"chave\":\"oficio.telefoneContato\"}]");
    var permissoes_r_oficio = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_oficio_31a9f321-e125-41ef-9f72-a65b813603ca",
      "codigo": "oficio",
      "nome": "Ofício",
      "categoria": "declaracao",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_oficio,
      "componentes": componentes_r_oficio,
      "placeholders": placeholders_r_oficio,
      "permissoes": permissoes_r_oficio,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.233Z",
      "atualizado_em": "2026-07-15T03:24:43.234Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_oficio = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"oficio\",\"categoria\":\"declaracao\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Ofício N.º\",\"valor\":\"{{oficio.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{oficio.dataEmissao}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"titulo\":\"Destinatário\",\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"A\",\"valor\":\"{{oficio.destinatarioNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Cargo/Setor\",\"valor\":\"{{oficio.destinatarioCargo}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Instituição\",\"valor\":\"{{oficio.destinatarioInstituicao}}\"}}]},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{oficio.saudacaoDestinatario}},\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A {{empresa.razaoSocial}}, inscrita no CNPJ sob o n.º {{empresa.cnpj}}, com sede em {{empresa.endereco}}, vem mui respeitosamente à presença de Vossa Senhoria para {{oficio.conteudo}}\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Certos do atendimento, desde já agradecemos.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Atenciosamente,\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{oficio.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":2},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Telefone\",\"valor\":\"{{oficio.telefoneContato}}\",\"tipoDado\":\"telefone\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"E-mail\",\"valor\":\"{{oficio.emailContato}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.233Z\"}]");
    for (var i = 0; i < historico_r_oficio.length; i++) {
      var h = historico_r_oficio[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "oficio" + " criado. registry_id=" + registro.id);
  })();

  // ── ata-reuniao-corporativa ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "ata-reuniao-corporativa"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "ata-reuniao-corporativa" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_ata_reuniao_corporativa = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"ata-reuniao-corporativa\",\"categoria\":\"declaracao\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Título da Reunião\",\"valor\":\"{{ataReuniaoCorporativa.titulo}}\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação da Reunião\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":2},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Número\",\"valor\":\"{{ataReuniaoCorporativa.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Tipo\",\"valor\":\"{{ataReuniaoCorporativa.tipo}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{ataReuniaoCorporativa.data}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Status\",\"valor\":\"{{ataReuniaoCorporativa.status}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Hora Início\",\"valor\":\"{{ataReuniaoCorporativa.horaInicio}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Hora Término\",\"valor\":\"{{ataReuniaoCorporativa.horaFim}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Duração\",\"valor\":\"{{ataReuniaoCorporativa.duracao}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Modalidade\",\"valor\":\"{{ataReuniaoCorporativa.modalidade}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Local\",\"valor\":\"{{ataReuniaoCorporativa.local}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Link (se online)\",\"valor\":\"{{ataReuniaoCorporativa.link}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Facilitador\",\"valor\":\"{{ataReuniaoCorporativa.facilitador}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Secretário\",\"valor\":\"{{ataReuniaoCorporativa.secretario}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Solicitante\",\"valor\":\"{{ataReuniaoCorporativa.solicitante}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Departamento\",\"valor\":\"{{ataReuniaoCorporativa.departamento}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Projeto Relacionado\",\"valor\":\"{{ataReuniaoCorporativa.projeto}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Participantes\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"numero\",\"rotulo\":\"#\",\"alinhamento\":\"centro\"},{\"chave\":\"nome\",\"rotulo\":\"Nome\"},{\"chave\":\"cargo\",\"rotulo\":\"Cargo\"},{\"chave\":\"empresaDepto\",\"rotulo\":\"Empresa / Depto.\"},{\"chave\":\"telefone\",\"rotulo\":\"Telefone\"},{\"chave\":\"email\",\"rotulo\":\"E-mail\"},{\"chave\":\"assinatura\",\"rotulo\":\"Assinatura\"}],\"linhas\":\"{{ataReuniaoCorporativa.participantes}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Objetivos da Reunião\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Objetivo: {{ataReuniaoCorporativa.objetivo}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Pauta\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"item\",\"rotulo\":\"Item\",\"alinhamento\":\"centro\"},{\"chave\":\"descricao\",\"rotulo\":\"Descrição\"},{\"chave\":\"tempoPrevisto\",\"rotulo\":\"Tempo Previsto\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"},{\"chave\":\"status\",\"rotulo\":\"Status\"}],\"linhas\":\"{{ataReuniaoCorporativa.pauta}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Desenvolvimento\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{ataReuniaoCorporativa.desenvolvimento}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Decisões Tomadas\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"numero\",\"rotulo\":\"N.º\"},{\"chave\":\"decisao\",\"rotulo\":\"Decisão\"},{\"chave\":\"justificativa\",\"rotulo\":\"Justificativa\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"}],\"linhas\":\"{{ataReuniaoCorporativa.decisoes}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Plano de Ação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"id\",\"rotulo\":\"ID\"},{\"chave\":\"atividade\",\"rotulo\":\"Atividade\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"},{\"chave\":\"prioridade\",\"rotulo\":\"Prioridade\"},{\"chave\":\"dataLimite\",\"rotulo\":\"Data Limite\"},{\"chave\":\"status\",\"rotulo\":\"Status\"},{\"chave\":\"observacoes\",\"rotulo\":\"Observações\"}],\"linhas\":\"{{ataReuniaoCorporativa.planoAcao}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Pendências\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"pendencia\",\"rotulo\":\"Pendência\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"},{\"chave\":\"prazo\",\"rotulo\":\"Prazo\"},{\"chave\":\"impacto\",\"rotulo\":\"Impacto\"}],\"linhas\":\"{{ataReuniaoCorporativa.pendencias}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Riscos Identificados\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"risco\",\"rotulo\":\"Risco\"},{\"chave\":\"probabilidade\",\"rotulo\":\"Probabilidade\"},{\"chave\":\"impacto\",\"rotulo\":\"Impacto\"},{\"chave\":\"mitigacao\",\"rotulo\":\"Mitigação\"}],\"linhas\":\"{{ataReuniaoCorporativa.riscos}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Observações Gerais\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Observações: {{ataReuniaoCorporativa.observacoesGerais}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Próxima Reunião\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":2},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{ataReuniaoCorporativa.proximaReuniaoData}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Hora\",\"valor\":\"{{ataReuniaoCorporativa.proximaReuniaoHora}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Local\",\"valor\":\"{{ataReuniaoCorporativa.proximaReuniaoLocal}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Convocação\",\"valor\":\"{{ataReuniaoCorporativa.proximaReuniaoResponsavel}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Objetivo\",\"valor\":\"{{ataReuniaoCorporativa.proximaReuniaoObjetivo}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Encerramento\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Não havendo outros assuntos a tratar, encerrou-se a presente reunião, sendo esta ata lavrada para registro dos fatos, decisões e encaminhamentos deliberados, passando a produzir seus efeitos administrativos após a ciência dos participantes.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{ataReuniaoCorporativa.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_ata_reuniao_corporativa = JSON.parse("[{\"nome\":\"Callout\",\"versao\":\"1.0\"},{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"},{\"nome\":\"Table\",\"versao\":\"1.0\"}]");
    var placeholders_r_ata_reuniao_corporativa = JSON.parse("[{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"data\",\"chave\":\"ataReuniaoCorporativa.data\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"decisoes\",\"chave\":\"ataReuniaoCorporativa.decisoes\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"departamento\",\"chave\":\"ataReuniaoCorporativa.departamento\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"desenvolvimento\",\"chave\":\"ataReuniaoCorporativa.desenvolvimento\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"duracao\",\"chave\":\"ataReuniaoCorporativa.duracao\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"facilitador\",\"chave\":\"ataReuniaoCorporativa.facilitador\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"horaFim\",\"chave\":\"ataReuniaoCorporativa.horaFim\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"horaInicio\",\"chave\":\"ataReuniaoCorporativa.horaInicio\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"link\",\"chave\":\"ataReuniaoCorporativa.link\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"local\",\"chave\":\"ataReuniaoCorporativa.local\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"modalidade\",\"chave\":\"ataReuniaoCorporativa.modalidade\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"numero\",\"chave\":\"ataReuniaoCorporativa.numero\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"objetivo\",\"chave\":\"ataReuniaoCorporativa.objetivo\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"observacoesGerais\",\"chave\":\"ataReuniaoCorporativa.observacoesGerais\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"participantes\",\"chave\":\"ataReuniaoCorporativa.participantes\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"pauta\",\"chave\":\"ataReuniaoCorporativa.pauta\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"pendencias\",\"chave\":\"ataReuniaoCorporativa.pendencias\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"planoAcao\",\"chave\":\"ataReuniaoCorporativa.planoAcao\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"projeto\",\"chave\":\"ataReuniaoCorporativa.projeto\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"proximaReuniaoData\",\"chave\":\"ataReuniaoCorporativa.proximaReuniaoData\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"proximaReuniaoHora\",\"chave\":\"ataReuniaoCorporativa.proximaReuniaoHora\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"proximaReuniaoLocal\",\"chave\":\"ataReuniaoCorporativa.proximaReuniaoLocal\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"proximaReuniaoObjetivo\",\"chave\":\"ataReuniaoCorporativa.proximaReuniaoObjetivo\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"proximaReuniaoResponsavel\",\"chave\":\"ataReuniaoCorporativa.proximaReuniaoResponsavel\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"riscos\",\"chave\":\"ataReuniaoCorporativa.riscos\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"secretario\",\"chave\":\"ataReuniaoCorporativa.secretario\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"signatarios\",\"chave\":\"ataReuniaoCorporativa.signatarios\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"solicitante\",\"chave\":\"ataReuniaoCorporativa.solicitante\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"status\",\"chave\":\"ataReuniaoCorporativa.status\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"tipo\",\"chave\":\"ataReuniaoCorporativa.tipo\"},{\"namespace\":\"ataReuniaoCorporativa\",\"campo\":\"titulo\",\"chave\":\"ataReuniaoCorporativa.titulo\"}]");
    var permissoes_r_ata_reuniao_corporativa = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_ata-reuniao-corporativa_a7f9a981-524c-403e-8c03-00a45672b3bd",
      "codigo": "ata-reuniao-corporativa",
      "nome": "Ata de Reunião",
      "categoria": "declaracao",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_ata_reuniao_corporativa,
      "componentes": componentes_r_ata_reuniao_corporativa,
      "placeholders": placeholders_r_ata_reuniao_corporativa,
      "permissoes": permissoes_r_ata_reuniao_corporativa,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.235Z",
      "atualizado_em": "2026-07-15T03:24:43.237Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_ata_reuniao_corporativa = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"ata-reuniao-corporativa\",\"categoria\":\"declaracao\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Título da Reunião\",\"valor\":\"{{ataReuniaoCorporativa.titulo}}\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação da Reunião\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":2},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Número\",\"valor\":\"{{ataReuniaoCorporativa.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Tipo\",\"valor\":\"{{ataReuniaoCorporativa.tipo}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{ataReuniaoCorporativa.data}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Status\",\"valor\":\"{{ataReuniaoCorporativa.status}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Hora Início\",\"valor\":\"{{ataReuniaoCorporativa.horaInicio}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Hora Término\",\"valor\":\"{{ataReuniaoCorporativa.horaFim}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Duração\",\"valor\":\"{{ataReuniaoCorporativa.duracao}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Modalidade\",\"valor\":\"{{ataReuniaoCorporativa.modalidade}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Local\",\"valor\":\"{{ataReuniaoCorporativa.local}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Link (se online)\",\"valor\":\"{{ataReuniaoCorporativa.link}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Facilitador\",\"valor\":\"{{ataReuniaoCorporativa.facilitador}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Secretário\",\"valor\":\"{{ataReuniaoCorporativa.secretario}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Solicitante\",\"valor\":\"{{ataReuniaoCorporativa.solicitante}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Departamento\",\"valor\":\"{{ataReuniaoCorporativa.departamento}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Projeto Relacionado\",\"valor\":\"{{ataReuniaoCorporativa.projeto}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Participantes\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"numero\",\"rotulo\":\"#\",\"alinhamento\":\"centro\"},{\"chave\":\"nome\",\"rotulo\":\"Nome\"},{\"chave\":\"cargo\",\"rotulo\":\"Cargo\"},{\"chave\":\"empresaDepto\",\"rotulo\":\"Empresa / Depto.\"},{\"chave\":\"telefone\",\"rotulo\":\"Telefone\"},{\"chave\":\"email\",\"rotulo\":\"E-mail\"},{\"chave\":\"assinatura\",\"rotulo\":\"Assinatura\"}],\"linhas\":\"{{ataReuniaoCorporativa.participantes}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Objetivos da Reunião\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Objetivo: {{ataReuniaoCorporativa.objetivo}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Pauta\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"item\",\"rotulo\":\"Item\",\"alinhamento\":\"centro\"},{\"chave\":\"descricao\",\"rotulo\":\"Descrição\"},{\"chave\":\"tempoPrevisto\",\"rotulo\":\"Tempo Previsto\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"},{\"chave\":\"status\",\"rotulo\":\"Status\"}],\"linhas\":\"{{ataReuniaoCorporativa.pauta}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Desenvolvimento\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{ataReuniaoCorporativa.desenvolvimento}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Decisões Tomadas\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"numero\",\"rotulo\":\"N.º\"},{\"chave\":\"decisao\",\"rotulo\":\"Decisão\"},{\"chave\":\"justificativa\",\"rotulo\":\"Justificativa\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"}],\"linhas\":\"{{ataReuniaoCorporativa.decisoes}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Plano de Ação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"id\",\"rotulo\":\"ID\"},{\"chave\":\"atividade\",\"rotulo\":\"Atividade\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"},{\"chave\":\"prioridade\",\"rotulo\":\"Prioridade\"},{\"chave\":\"dataLimite\",\"rotulo\":\"Data Limite\"},{\"chave\":\"status\",\"rotulo\":\"Status\"},{\"chave\":\"observacoes\",\"rotulo\":\"Observações\"}],\"linhas\":\"{{ataReuniaoCorporativa.planoAcao}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Pendências\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"pendencia\",\"rotulo\":\"Pendência\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"},{\"chave\":\"prazo\",\"rotulo\":\"Prazo\"},{\"chave\":\"impacto\",\"rotulo\":\"Impacto\"}],\"linhas\":\"{{ataReuniaoCorporativa.pendencias}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Riscos Identificados\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"risco\",\"rotulo\":\"Risco\"},{\"chave\":\"probabilidade\",\"rotulo\":\"Probabilidade\"},{\"chave\":\"impacto\",\"rotulo\":\"Impacto\"},{\"chave\":\"mitigacao\",\"rotulo\":\"Mitigação\"}],\"linhas\":\"{{ataReuniaoCorporativa.riscos}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Observações Gerais\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Observações: {{ataReuniaoCorporativa.observacoesGerais}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Próxima Reunião\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":2},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{ataReuniaoCorporativa.proximaReuniaoData}}\",\"tipoDado\":\"data\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Hora\",\"valor\":\"{{ataReuniaoCorporativa.proximaReuniaoHora}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Local\",\"valor\":\"{{ataReuniaoCorporativa.proximaReuniaoLocal}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Convocação\",\"valor\":\"{{ataReuniaoCorporativa.proximaReuniaoResponsavel}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Objetivo\",\"valor\":\"{{ataReuniaoCorporativa.proximaReuniaoObjetivo}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Encerramento\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Não havendo outros assuntos a tratar, encerrou-se a presente reunião, sendo esta ata lavrada para registro dos fatos, decisões e encaminhamentos deliberados, passando a produzir seus efeitos administrativos após a ciência dos participantes.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{ataReuniaoCorporativa.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.235Z\"}]");
    for (var i = 0; i < historico_r_ata_reuniao_corporativa.length; i++) {
      var h = historico_r_ata_reuniao_corporativa[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "ata-reuniao-corporativa" + " criado. registry_id=" + registro.id);
  })();

  // ── advertencia ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "advertencia"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "advertencia" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_advertencia = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"advertencia\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{advertencia.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{advertencia.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{advertencia.profissionalFuncao}}\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A {{advertencia.empresaNomeFantasia}} vem, por meio desta, formalizar advertência ao(à) profissional {{advertencia.profissionalNome}}, em função dos seguintes fatos ocorridos:\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Motivo da Advertência\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{advertencia.motivo}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Data(s) da Ocorrência\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{advertencia.datasOcorrencia}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Base Legal e Contratual\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A conduta acima descrita contraria:\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Cláusulas Contrariadas\",\"valor\":\"{{advertencia.baseLegal}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Consequências e Expectativas\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A reincidência de condutas semelhantes poderá acarretar em suspensão ou rescisão do contrato de prestação de serviços, sem prejuízo das responsabilidades civis ou criminais eventualmente cabíveis.\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"atencao\",\"conteudo\":\"O(A) profissional declara ter lido e compreendido o teor desta advertência e reconhece os fatos acima descritos.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{advertencia.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_advertencia = JSON.parse("[{\"nome\":\"Callout\",\"versao\":\"1.0\"},{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_advertencia = JSON.parse("[{\"namespace\":\"advertencia\",\"campo\":\"baseLegal\",\"chave\":\"advertencia.baseLegal\"},{\"namespace\":\"advertencia\",\"campo\":\"dataEmissao\",\"chave\":\"advertencia.dataEmissao\"},{\"namespace\":\"advertencia\",\"campo\":\"datasOcorrencia\",\"chave\":\"advertencia.datasOcorrencia\"},{\"namespace\":\"advertencia\",\"campo\":\"empresaNomeFantasia\",\"chave\":\"advertencia.empresaNomeFantasia\"},{\"namespace\":\"advertencia\",\"campo\":\"motivo\",\"chave\":\"advertencia.motivo\"},{\"namespace\":\"advertencia\",\"campo\":\"profissionalFuncao\",\"chave\":\"advertencia.profissionalFuncao\"},{\"namespace\":\"advertencia\",\"campo\":\"profissionalNome\",\"chave\":\"advertencia.profissionalNome\"},{\"namespace\":\"advertencia\",\"campo\":\"signatarios\",\"chave\":\"advertencia.signatarios\"}]");
    var permissoes_r_advertencia = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_advertencia_f5d1cf2a-b563-4a9e-95f2-f1398bd6a08b",
      "codigo": "advertencia",
      "nome": "Advertência",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_advertencia,
      "componentes": componentes_r_advertencia,
      "placeholders": placeholders_r_advertencia,
      "permissoes": permissoes_r_advertencia,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.238Z",
      "atualizado_em": "2026-07-15T03:24:43.238Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_advertencia = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"advertencia\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{advertencia.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{advertencia.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{advertencia.profissionalFuncao}}\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A {{advertencia.empresaNomeFantasia}} vem, por meio desta, formalizar advertência ao(à) profissional {{advertencia.profissionalNome}}, em função dos seguintes fatos ocorridos:\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Motivo da Advertência\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{advertencia.motivo}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Data(s) da Ocorrência\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{advertencia.datasOcorrencia}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Base Legal e Contratual\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A conduta acima descrita contraria:\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Cláusulas Contrariadas\",\"valor\":\"{{advertencia.baseLegal}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Consequências e Expectativas\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A reincidência de condutas semelhantes poderá acarretar em suspensão ou rescisão do contrato de prestação de serviços, sem prejuízo das responsabilidades civis ou criminais eventualmente cabíveis.\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"atencao\",\"conteudo\":\"O(A) profissional declara ter lido e compreendido o teor desta advertência e reconhece os fatos acima descritos.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{advertencia.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.238Z\"}]");
    for (var i = 0; i < historico_r_advertencia.length; i++) {
      var h = historico_r_advertencia[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "advertencia" + " criado. registry_id=" + registro.id);
  })();

  // ── avaliacao-profissional ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "avaliacao-profissional"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "avaliacao-profissional" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_avaliacao_profissional = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"avaliacao-profissional\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{avaliacaoProfissional.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Profissional\",\"valor\":\"{{avaliacaoProfissional.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{avaliacaoProfissional.profissionalFuncao}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente Atendido\",\"valor\":\"{{avaliacaoProfissional.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Período Avaliado\",\"valor\":\"{{avaliacaoProfissional.periodoAvaliado}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Avaliado por\",\"valor\":\"{{avaliacaoProfissional.avaliadoPor}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Cargo do Avaliador\",\"valor\":\"{{avaliacaoProfissional.cargoAvaliador}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Critérios de Avaliação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Pontuação: 1 = Insatisfatório · 2 = Regular · 3 = Bom · 4 = Muito Bom · 5 = Excelente\"}},{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"criterio\",\"rotulo\":\"Critério\"},{\"chave\":\"nota\",\"rotulo\":\"Nota\",\"alinhamento\":\"centro\"},{\"chave\":\"observacoes\",\"rotulo\":\"Observações\"}],\"linhas\":\"{{avaliacaoProfissional.criterios}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Média Geral\",\"valor\":\"{{avaliacaoProfissional.mediaGeral}}\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Pontos Fortes\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{avaliacaoProfissional.pontosFortes}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Pontos de Melhoria\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{avaliacaoProfissional.pontosMelhoria}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Recomendação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{avaliacaoProfissional.recomendacao}}\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{avaliacaoProfissional.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_avaliacao_profissional = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"},{\"nome\":\"Table\",\"versao\":\"1.0\"}]");
    var placeholders_r_avaliacao_profissional = JSON.parse("[{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"avaliadoPor\",\"chave\":\"avaliacaoProfissional.avaliadoPor\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"cargoAvaliador\",\"chave\":\"avaliacaoProfissional.cargoAvaliador\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"criterios\",\"chave\":\"avaliacaoProfissional.criterios\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"dataEmissao\",\"chave\":\"avaliacaoProfissional.dataEmissao\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"mediaGeral\",\"chave\":\"avaliacaoProfissional.mediaGeral\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"pacienteNome\",\"chave\":\"avaliacaoProfissional.pacienteNome\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"periodoAvaliado\",\"chave\":\"avaliacaoProfissional.periodoAvaliado\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"pontosFortes\",\"chave\":\"avaliacaoProfissional.pontosFortes\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"pontosMelhoria\",\"chave\":\"avaliacaoProfissional.pontosMelhoria\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"profissionalFuncao\",\"chave\":\"avaliacaoProfissional.profissionalFuncao\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"profissionalNome\",\"chave\":\"avaliacaoProfissional.profissionalNome\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"recomendacao\",\"chave\":\"avaliacaoProfissional.recomendacao\"},{\"namespace\":\"avaliacaoProfissional\",\"campo\":\"signatarios\",\"chave\":\"avaliacaoProfissional.signatarios\"}]");
    var permissoes_r_avaliacao_profissional = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_avaliacao-profissional_68fb085b-640e-48f2-ab09-4a4b9e33eaab",
      "codigo": "avaliacao-profissional",
      "nome": "Avaliação do Profissional",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_avaliacao_profissional,
      "componentes": componentes_r_avaliacao_profissional,
      "placeholders": placeholders_r_avaliacao_profissional,
      "permissoes": permissoes_r_avaliacao_profissional,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.238Z",
      "atualizado_em": "2026-07-15T03:24:43.239Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_avaliacao_profissional = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"avaliacao-profissional\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{avaliacaoProfissional.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Profissional\",\"valor\":\"{{avaliacaoProfissional.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{avaliacaoProfissional.profissionalFuncao}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente Atendido\",\"valor\":\"{{avaliacaoProfissional.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Período Avaliado\",\"valor\":\"{{avaliacaoProfissional.periodoAvaliado}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Avaliado por\",\"valor\":\"{{avaliacaoProfissional.avaliadoPor}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Cargo do Avaliador\",\"valor\":\"{{avaliacaoProfissional.cargoAvaliador}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Critérios de Avaliação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Pontuação: 1 = Insatisfatório · 2 = Regular · 3 = Bom · 4 = Muito Bom · 5 = Excelente\"}},{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"criterio\",\"rotulo\":\"Critério\"},{\"chave\":\"nota\",\"rotulo\":\"Nota\",\"alinhamento\":\"centro\"},{\"chave\":\"observacoes\",\"rotulo\":\"Observações\"}],\"linhas\":\"{{avaliacaoProfissional.criterios}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Média Geral\",\"valor\":\"{{avaliacaoProfissional.mediaGeral}}\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Pontos Fortes\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{avaliacaoProfissional.pontosFortes}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Pontos de Melhoria\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{avaliacaoProfissional.pontosMelhoria}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Recomendação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{avaliacaoProfissional.recomendacao}}\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{avaliacaoProfissional.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.238Z\"}]");
    for (var i = 0; i < historico_r_avaliacao_profissional.length; i++) {
      var h = historico_r_avaliacao_profissional[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "avaliacao-profissional" + " criado. registry_id=" + registro.id);
  })();

  // ── checklist-implantacao ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "checklist-implantacao"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "checklist-implantacao" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_checklist_implantacao = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"checklist-implantacao\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data de Início\",\"valor\":\"{{checklistImplantacao.contratoDataInicio}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{checklistImplantacao.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Responsável\",\"valor\":\"{{checklistImplantacao.responsavelNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Cuidador(a) Escalado\",\"valor\":\"{{checklistImplantacao.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Enfermeiro Responsável\",\"valor\":\"{{checklistImplantacao.enfermeiroNome}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Documentação — Paciente\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"item\",\"rotulo\":\"Item\"},{\"chave\":\"ok\",\"rotulo\":\"OK\",\"alinhamento\":\"centro\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"}],\"linhas\":\"{{checklistImplantacao.documentacaoPaciente}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Documentação — Profissional\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"item\",\"rotulo\":\"Item\"},{\"chave\":\"ok\",\"rotulo\":\"OK\",\"alinhamento\":\"centro\"}],\"linhas\":\"{{checklistImplantacao.documentacaoProfissional}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Ambiente e Materiais\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"item\",\"rotulo\":\"Item\"},{\"chave\":\"ok\",\"rotulo\":\"OK\",\"alinhamento\":\"centro\"},{\"chave\":\"observacoes\",\"rotulo\":\"Observações\"}],\"linhas\":\"{{checklistImplantacao.ambienteMateriais}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Orientações à Família\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"item\",\"rotulo\":\"Item\"},{\"chave\":\"realizado\",\"rotulo\":\"Realizado\",\"alinhamento\":\"centro\"}],\"linhas\":\"{{checklistImplantacao.orientacoesFamilia}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{checklistImplantacao.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_checklist_implantacao = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"},{\"nome\":\"Table\",\"versao\":\"1.0\"}]");
    var placeholders_r_checklist_implantacao = JSON.parse("[{\"namespace\":\"checklistImplantacao\",\"campo\":\"ambienteMateriais\",\"chave\":\"checklistImplantacao.ambienteMateriais\"},{\"namespace\":\"checklistImplantacao\",\"campo\":\"contratoDataInicio\",\"chave\":\"checklistImplantacao.contratoDataInicio\"},{\"namespace\":\"checklistImplantacao\",\"campo\":\"documentacaoPaciente\",\"chave\":\"checklistImplantacao.documentacaoPaciente\"},{\"namespace\":\"checklistImplantacao\",\"campo\":\"documentacaoProfissional\",\"chave\":\"checklistImplantacao.documentacaoProfissional\"},{\"namespace\":\"checklistImplantacao\",\"campo\":\"enfermeiroNome\",\"chave\":\"checklistImplantacao.enfermeiroNome\"},{\"namespace\":\"checklistImplantacao\",\"campo\":\"orientacoesFamilia\",\"chave\":\"checklistImplantacao.orientacoesFamilia\"},{\"namespace\":\"checklistImplantacao\",\"campo\":\"pacienteNome\",\"chave\":\"checklistImplantacao.pacienteNome\"},{\"namespace\":\"checklistImplantacao\",\"campo\":\"profissionalNome\",\"chave\":\"checklistImplantacao.profissionalNome\"},{\"namespace\":\"checklistImplantacao\",\"campo\":\"responsavelNome\",\"chave\":\"checklistImplantacao.responsavelNome\"},{\"namespace\":\"checklistImplantacao\",\"campo\":\"signatarios\",\"chave\":\"checklistImplantacao.signatarios\"}]");
    var permissoes_r_checklist_implantacao = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_checklist-implantacao_f917cf88-92f5-4a51-bbd9-f53d1ac4de38",
      "codigo": "checklist-implantacao",
      "nome": "Checklist de Implantação",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_checklist_implantacao,
      "componentes": componentes_r_checklist_implantacao,
      "placeholders": placeholders_r_checklist_implantacao,
      "permissoes": permissoes_r_checklist_implantacao,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.239Z",
      "atualizado_em": "2026-07-15T03:24:43.240Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_checklist_implantacao = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"checklist-implantacao\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data de Início\",\"valor\":\"{{checklistImplantacao.contratoDataInicio}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{checklistImplantacao.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Responsável\",\"valor\":\"{{checklistImplantacao.responsavelNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Cuidador(a) Escalado\",\"valor\":\"{{checklistImplantacao.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Enfermeiro Responsável\",\"valor\":\"{{checklistImplantacao.enfermeiroNome}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Documentação — Paciente\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"item\",\"rotulo\":\"Item\"},{\"chave\":\"ok\",\"rotulo\":\"OK\",\"alinhamento\":\"centro\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"}],\"linhas\":\"{{checklistImplantacao.documentacaoPaciente}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Documentação — Profissional\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"item\",\"rotulo\":\"Item\"},{\"chave\":\"ok\",\"rotulo\":\"OK\",\"alinhamento\":\"centro\"}],\"linhas\":\"{{checklistImplantacao.documentacaoProfissional}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Ambiente e Materiais\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"item\",\"rotulo\":\"Item\"},{\"chave\":\"ok\",\"rotulo\":\"OK\",\"alinhamento\":\"centro\"},{\"chave\":\"observacoes\",\"rotulo\":\"Observações\"}],\"linhas\":\"{{checklistImplantacao.ambienteMateriais}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Orientações à Família\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"item\",\"rotulo\":\"Item\"},{\"chave\":\"realizado\",\"rotulo\":\"Realizado\",\"alinhamento\":\"centro\"}],\"linhas\":\"{{checklistImplantacao.orientacoesFamilia}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{checklistImplantacao.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.239Z\"}]");
    for (var i = 0; i < historico_r_checklist_implantacao.length; i++) {
      var h = historico_r_checklist_implantacao[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "checklist-implantacao" + " criado. registry_id=" + registro.id);
  })();

  // ── comunicacao-cliente ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "comunicacao-cliente"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "comunicacao-cliente" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_comunicacao_cliente = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"comunicacao-cliente\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{comunicacaoCliente.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Responsável\",\"valor\":\"{{comunicacaoCliente.responsavelNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{comunicacaoCliente.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Prezado(a) Sr(a). {{comunicacaoCliente.responsavelNome}},\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A equipe da {{empresa.nome}} entra em contato para comunicar a seguinte informação operacional referente ao atendimento do(a) paciente {{comunicacaoCliente.pacienteNome}}:\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Assunto: {{comunicacaoCliente.assunto}}. {{comunicacaoCliente.conteudo}}\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Ações Necessárias da Família\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{comunicacaoCliente.acoesFamilia}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Prazo\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Solicitamos sua resposta ou ação até: {{comunicacaoCliente.prazoResposta}}.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Para esclarecimentos, entre em contato pelo telefone {{comunicacaoCliente.telefoneContato}} ou WhatsApp.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Atenciosamente,\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{comunicacaoCliente.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_comunicacao_cliente = JSON.parse("[{\"nome\":\"Callout\",\"versao\":\"1.0\"},{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_comunicacao_cliente = JSON.parse("[{\"namespace\":\"comunicacaoCliente\",\"campo\":\"acoesFamilia\",\"chave\":\"comunicacaoCliente.acoesFamilia\"},{\"namespace\":\"comunicacaoCliente\",\"campo\":\"assunto\",\"chave\":\"comunicacaoCliente.assunto\"},{\"namespace\":\"comunicacaoCliente\",\"campo\":\"conteudo\",\"chave\":\"comunicacaoCliente.conteudo\"},{\"namespace\":\"comunicacaoCliente\",\"campo\":\"dataEmissao\",\"chave\":\"comunicacaoCliente.dataEmissao\"},{\"namespace\":\"comunicacaoCliente\",\"campo\":\"pacienteNome\",\"chave\":\"comunicacaoCliente.pacienteNome\"},{\"namespace\":\"comunicacaoCliente\",\"campo\":\"prazoResposta\",\"chave\":\"comunicacaoCliente.prazoResposta\"},{\"namespace\":\"comunicacaoCliente\",\"campo\":\"responsavelNome\",\"chave\":\"comunicacaoCliente.responsavelNome\"},{\"namespace\":\"comunicacaoCliente\",\"campo\":\"signatarios\",\"chave\":\"comunicacaoCliente.signatarios\"},{\"namespace\":\"comunicacaoCliente\",\"campo\":\"telefoneContato\",\"chave\":\"comunicacaoCliente.telefoneContato\"},{\"namespace\":\"empresa\",\"campo\":\"nome\",\"chave\":\"empresa.nome\"}]");
    var permissoes_r_comunicacao_cliente = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_comunicacao-cliente_c9800dd6-f7f5-4a49-a30e-18671888a913",
      "codigo": "comunicacao-cliente",
      "nome": "Comunicação ao Cliente",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_comunicacao_cliente,
      "componentes": componentes_r_comunicacao_cliente,
      "placeholders": placeholders_r_comunicacao_cliente,
      "permissoes": permissoes_r_comunicacao_cliente,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.241Z",
      "atualizado_em": "2026-07-15T03:24:43.241Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_comunicacao_cliente = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"comunicacao-cliente\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{comunicacaoCliente.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Responsável\",\"valor\":\"{{comunicacaoCliente.responsavelNome}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{comunicacaoCliente.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Prezado(a) Sr(a). {{comunicacaoCliente.responsavelNome}},\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A equipe da {{empresa.nome}} entra em contato para comunicar a seguinte informação operacional referente ao atendimento do(a) paciente {{comunicacaoCliente.pacienteNome}}:\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Assunto: {{comunicacaoCliente.assunto}}. {{comunicacaoCliente.conteudo}}\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Ações Necessárias da Família\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{comunicacaoCliente.acoesFamilia}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Prazo\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Solicitamos sua resposta ou ação até: {{comunicacaoCliente.prazoResposta}}.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Para esclarecimentos, entre em contato pelo telefone {{comunicacaoCliente.telefoneContato}} ou WhatsApp.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Atenciosamente,\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{comunicacaoCliente.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.241Z\"}]");
    for (var i = 0; i < historico_r_comunicacao_cliente.length; i++) {
      var h = historico_r_comunicacao_cliente[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "comunicacao-cliente" + " criado. registry_id=" + registro.id);
  })();

  // ── comunicacao-profissional ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "comunicacao-profissional"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "comunicacao-profissional" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_comunicacao_profissional = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"comunicacao-profissional\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{comunicacaoProfissional.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{comunicacaoProfissional.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{comunicacaoProfissional.profissionalFuncao}}\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A coordenação da {{comunicacaoProfissional.empresaNomeFantasia}} comunica as seguintes informações referentes à sua escala/atendimento:\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Assunto: {{comunicacaoProfissional.assunto}}. {{comunicacaoProfissional.conteudo}}\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Ação Necessária\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{comunicacaoProfissional.acaoNecessaria}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Prazo para Confirmação\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Solicitamos confirmação de recebimento e ação até: {{comunicacaoProfissional.prazoConfirmacao}}.\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"atencao\",\"conteudo\":\"A não confirmação neste prazo poderá resultar em remanejamento da escala e aplicação das penalidades previstas no contrato de prestação.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Dúvidas: {{comunicacaoProfissional.telefoneContato}}.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{comunicacaoProfissional.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_comunicacao_profissional = JSON.parse("[{\"nome\":\"Callout\",\"versao\":\"1.0\"},{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_comunicacao_profissional = JSON.parse("[{\"namespace\":\"comunicacaoProfissional\",\"campo\":\"acaoNecessaria\",\"chave\":\"comunicacaoProfissional.acaoNecessaria\"},{\"namespace\":\"comunicacaoProfissional\",\"campo\":\"assunto\",\"chave\":\"comunicacaoProfissional.assunto\"},{\"namespace\":\"comunicacaoProfissional\",\"campo\":\"conteudo\",\"chave\":\"comunicacaoProfissional.conteudo\"},{\"namespace\":\"comunicacaoProfissional\",\"campo\":\"dataEmissao\",\"chave\":\"comunicacaoProfissional.dataEmissao\"},{\"namespace\":\"comunicacaoProfissional\",\"campo\":\"empresaNomeFantasia\",\"chave\":\"comunicacaoProfissional.empresaNomeFantasia\"},{\"namespace\":\"comunicacaoProfissional\",\"campo\":\"prazoConfirmacao\",\"chave\":\"comunicacaoProfissional.prazoConfirmacao\"},{\"namespace\":\"comunicacaoProfissional\",\"campo\":\"profissionalFuncao\",\"chave\":\"comunicacaoProfissional.profissionalFuncao\"},{\"namespace\":\"comunicacaoProfissional\",\"campo\":\"profissionalNome\",\"chave\":\"comunicacaoProfissional.profissionalNome\"},{\"namespace\":\"comunicacaoProfissional\",\"campo\":\"signatarios\",\"chave\":\"comunicacaoProfissional.signatarios\"},{\"namespace\":\"comunicacaoProfissional\",\"campo\":\"telefoneContato\",\"chave\":\"comunicacaoProfissional.telefoneContato\"}]");
    var permissoes_r_comunicacao_profissional = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_comunicacao-profissional_f43c5a97-5278-4a49-b8dc-d84417edfb3b",
      "codigo": "comunicacao-profissional",
      "nome": "Comunicação ao Profissional",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_comunicacao_profissional,
      "componentes": componentes_r_comunicacao_profissional,
      "placeholders": placeholders_r_comunicacao_profissional,
      "permissoes": permissoes_r_comunicacao_profissional,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.241Z",
      "atualizado_em": "2026-07-15T03:24:43.242Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_comunicacao_profissional = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"comunicacao-profissional\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{comunicacaoProfissional.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{comunicacaoProfissional.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{comunicacaoProfissional.profissionalFuncao}}\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A coordenação da {{comunicacaoProfissional.empresaNomeFantasia}} comunica as seguintes informações referentes à sua escala/atendimento:\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"info\",\"conteudo\":\"Assunto: {{comunicacaoProfissional.assunto}}. {{comunicacaoProfissional.conteudo}}\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Ação Necessária\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{comunicacaoProfissional.acaoNecessaria}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Prazo para Confirmação\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Solicitamos confirmação de recebimento e ação até: {{comunicacaoProfissional.prazoConfirmacao}}.\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"atencao\",\"conteudo\":\"A não confirmação neste prazo poderá resultar em remanejamento da escala e aplicação das penalidades previstas no contrato de prestação.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Dúvidas: {{comunicacaoProfissional.telefoneContato}}.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{comunicacaoProfissional.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.241Z\"}]");
    for (var i = 0; i < historico_r_comunicacao_profissional.length; i++) {
      var h = historico_r_comunicacao_profissional[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "comunicacao-profissional" + " criado. registry_id=" + registro.id);
  })();

  // ── contrato-prestador ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "contrato-prestador"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "contrato-prestador" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_contrato_prestador = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"contrato-prestador\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"CONTRATANTE: {{empresa.razaoSocial}}, CNPJ n.º {{empresa.cnpj}}, doravante denominada CONTRATANTE.\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"titulo\":\"Contratado(a)\",\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Prestador(a)\",\"valor\":\"{{contratoPrestador.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"CPF\",\"valor\":\"{{contratoPrestador.profissionalCpf}}\",\"tipoDado\":\"cpfCnpj\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{contratoPrestador.profissionalFuncao}}\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"I. Do Objeto\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O(A) PRESTADOR(A) compromete-se a prestar serviços de {{contratoPrestador.profissionalFuncao}} de forma autônoma, nas residências dos pacientes indicados pela {{empresa.nome}}, conforme escalas programadas.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"II. Da Natureza da Relação\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Fica expressamente estabelecido que a relação entre as partes é de natureza civil, sem qualquer vínculo empregatício, subordinação hierárquica permanente ou exclusividade. O(A) PRESTADOR(A) é profissional autônomo(a) e poderá prestar serviços para outros clientes, desde que não haja conflito de interesse ou quebra de confidencialidade.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"III. Das Obrigações do Prestador\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":true,\"itens\":[\"Comparecer nos locais e horários determinados nas ordens de serviço\",\"Portar seus documentos pessoais e comprovante de habilitação profissional\",\"Seguir rigorosamente o Plano Assistencial de cada paciente\",\"Comunicar imediatamente qualquer intercorrência à coordenação\",\"Manter sigilo absoluto sobre informações dos pacientes e famílias\",\"Comunicar com antecedência mínima de 24h qualquer impossibilidade de cumprimento da escala\",\"Manter postura ética, profissional e respeitosa com pacientes e familiares\"]}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"IV. Da Remuneração\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O valor de cada plantão será informado na ordem de serviço correspondente. O pagamento será realizado conforme calendário de pagamentos da {{empresa.nome}}, mediante registro de ponto e comprovação de cumprimento.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"V. Da Vigência\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O presente contrato é firmado por prazo indeterminado, podendo ser encerrado por qualquer das partes mediante comunicação prévia de 15 (quinze) dias.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Ribeirão Preto/SP, {{contratoPrestador.dataEmissao}}.\",\"alinhamento\":\"centro\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{contratoPrestador.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_contrato_prestador = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"ListBlock\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_contrato_prestador = JSON.parse("[{\"namespace\":\"contratoPrestador\",\"campo\":\"dataEmissao\",\"chave\":\"contratoPrestador.dataEmissao\"},{\"namespace\":\"contratoPrestador\",\"campo\":\"profissionalCpf\",\"chave\":\"contratoPrestador.profissionalCpf\"},{\"namespace\":\"contratoPrestador\",\"campo\":\"profissionalFuncao\",\"chave\":\"contratoPrestador.profissionalFuncao\"},{\"namespace\":\"contratoPrestador\",\"campo\":\"profissionalNome\",\"chave\":\"contratoPrestador.profissionalNome\"},{\"namespace\":\"contratoPrestador\",\"campo\":\"signatarios\",\"chave\":\"contratoPrestador.signatarios\"},{\"namespace\":\"empresa\",\"campo\":\"cnpj\",\"chave\":\"empresa.cnpj\"},{\"namespace\":\"empresa\",\"campo\":\"nome\",\"chave\":\"empresa.nome\"},{\"namespace\":\"empresa\",\"campo\":\"razaoSocial\",\"chave\":\"empresa.razaoSocial\"}]");
    var permissoes_r_contrato_prestador = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_contrato-prestador_ee9f1f62-02ed-4782-b917-e1c0ec3b2f43",
      "codigo": "contrato-prestador",
      "nome": "Contrato do Prestador",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_contrato_prestador,
      "componentes": componentes_r_contrato_prestador,
      "placeholders": placeholders_r_contrato_prestador,
      "permissoes": permissoes_r_contrato_prestador,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.242Z",
      "atualizado_em": "2026-07-15T03:24:43.242Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_contrato_prestador = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"contrato-prestador\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"CONTRATANTE: {{empresa.razaoSocial}}, CNPJ n.º {{empresa.cnpj}}, doravante denominada CONTRATANTE.\"}},{\"tipo\":\"FieldGroup\",\"props\":{\"titulo\":\"Contratado(a)\",\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Prestador(a)\",\"valor\":\"{{contratoPrestador.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"CPF\",\"valor\":\"{{contratoPrestador.profissionalCpf}}\",\"tipoDado\":\"cpfCnpj\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{contratoPrestador.profissionalFuncao}}\",\"obrigatorio\":true}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"I. Do Objeto\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O(A) PRESTADOR(A) compromete-se a prestar serviços de {{contratoPrestador.profissionalFuncao}} de forma autônoma, nas residências dos pacientes indicados pela {{empresa.nome}}, conforme escalas programadas.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"II. Da Natureza da Relação\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Fica expressamente estabelecido que a relação entre as partes é de natureza civil, sem qualquer vínculo empregatício, subordinação hierárquica permanente ou exclusividade. O(A) PRESTADOR(A) é profissional autônomo(a) e poderá prestar serviços para outros clientes, desde que não haja conflito de interesse ou quebra de confidencialidade.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"III. Das Obrigações do Prestador\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":true,\"itens\":[\"Comparecer nos locais e horários determinados nas ordens de serviço\",\"Portar seus documentos pessoais e comprovante de habilitação profissional\",\"Seguir rigorosamente o Plano Assistencial de cada paciente\",\"Comunicar imediatamente qualquer intercorrência à coordenação\",\"Manter sigilo absoluto sobre informações dos pacientes e famílias\",\"Comunicar com antecedência mínima de 24h qualquer impossibilidade de cumprimento da escala\",\"Manter postura ética, profissional e respeitosa com pacientes e familiares\"]}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"IV. Da Remuneração\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O valor de cada plantão será informado na ordem de serviço correspondente. O pagamento será realizado conforme calendário de pagamentos da {{empresa.nome}}, mediante registro de ponto e comprovação de cumprimento.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"V. Da Vigência\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O presente contrato é firmado por prazo indeterminado, podendo ser encerrado por qualquer das partes mediante comunicação prévia de 15 (quinze) dias.\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Ribeirão Preto/SP, {{contratoPrestador.dataEmissao}}.\",\"alinhamento\":\"centro\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{contratoPrestador.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.242Z\"}]");
    for (var i = 0; i < historico_r_contrato_prestador.length; i++) {
      var h = historico_r_contrato_prestador[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "contrato-prestador" + " criado. registry_id=" + registro.id);
  })();

  // ── registro-ocorrencia ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "registro-ocorrencia"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "registro-ocorrencia" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_registro_ocorrencia = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"registro-ocorrencia\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"RO N.º\",\"valor\":\"{{registroOcorrencia.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data/Hora\",\"valor\":\"{{registroOcorrencia.dataHora}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{registroOcorrencia.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Profissional Envolvido\",\"valor\":\"{{registroOcorrencia.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Familiar Presente\",\"valor\":\"{{registroOcorrencia.responsavelNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Registrado por\",\"valor\":\"{{registroOcorrencia.registradoPor}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Tipo de Ocorrência\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{registroOcorrencia.tipoOcorrencia}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Descrição da Ocorrência\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{registroOcorrencia.descricao}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Testemunhas\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"nome\",\"rotulo\":\"Nome\"},{\"chave\":\"vinculo\",\"rotulo\":\"Vínculo\"},{\"chave\":\"contato\",\"rotulo\":\"Contato\"}],\"linhas\":\"{{registroOcorrencia.testemunhas}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Providências Imediatas\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{registroOcorrencia.providencias}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Encaminhamento\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{registroOcorrencia.encaminhamento}}\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{registroOcorrencia.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_registro_ocorrencia = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"},{\"nome\":\"Table\",\"versao\":\"1.0\"}]");
    var placeholders_r_registro_ocorrencia = JSON.parse("[{\"namespace\":\"registroOcorrencia\",\"campo\":\"dataHora\",\"chave\":\"registroOcorrencia.dataHora\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"descricao\",\"chave\":\"registroOcorrencia.descricao\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"encaminhamento\",\"chave\":\"registroOcorrencia.encaminhamento\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"numero\",\"chave\":\"registroOcorrencia.numero\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"pacienteNome\",\"chave\":\"registroOcorrencia.pacienteNome\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"profissionalNome\",\"chave\":\"registroOcorrencia.profissionalNome\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"providencias\",\"chave\":\"registroOcorrencia.providencias\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"registradoPor\",\"chave\":\"registroOcorrencia.registradoPor\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"responsavelNome\",\"chave\":\"registroOcorrencia.responsavelNome\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"signatarios\",\"chave\":\"registroOcorrencia.signatarios\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"testemunhas\",\"chave\":\"registroOcorrencia.testemunhas\"},{\"namespace\":\"registroOcorrencia\",\"campo\":\"tipoOcorrencia\",\"chave\":\"registroOcorrencia.tipoOcorrencia\"}]");
    var permissoes_r_registro_ocorrencia = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_registro-ocorrencia_8581f37b-d3dc-4093-8015-e2d876ded22d",
      "codigo": "registro-ocorrencia",
      "nome": "Registro de Ocorrência",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_registro_ocorrencia,
      "componentes": componentes_r_registro_ocorrencia,
      "placeholders": placeholders_r_registro_ocorrencia,
      "permissoes": permissoes_r_registro_ocorrencia,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.243Z",
      "atualizado_em": "2026-07-15T03:24:43.243Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_registro_ocorrencia = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"registro-ocorrencia\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"RO N.º\",\"valor\":\"{{registroOcorrencia.numero}}\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Identificação\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data/Hora\",\"valor\":\"{{registroOcorrencia.dataHora}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{registroOcorrencia.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Profissional Envolvido\",\"valor\":\"{{registroOcorrencia.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Familiar Presente\",\"valor\":\"{{registroOcorrencia.responsavelNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Registrado por\",\"valor\":\"{{registroOcorrencia.registradoPor}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Tipo de Ocorrência\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{registroOcorrencia.tipoOcorrencia}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Descrição da Ocorrência\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{registroOcorrencia.descricao}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Testemunhas\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"nome\",\"rotulo\":\"Nome\"},{\"chave\":\"vinculo\",\"rotulo\":\"Vínculo\"},{\"chave\":\"contato\",\"rotulo\":\"Contato\"}],\"linhas\":\"{{registroOcorrencia.testemunhas}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Providências Imediatas\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{registroOcorrencia.providencias}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Encaminhamento\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{registroOcorrencia.encaminhamento}}\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{registroOcorrencia.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.243Z\"}]");
    for (var i = 0; i < historico_r_registro_ocorrencia.length; i++) {
      var h = historico_r_registro_ocorrencia[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "registro-ocorrencia" + " criado. registry_id=" + registro.id);
  })();

  // ── registro-visita-domiciliar ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "registro-visita-domiciliar"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "registro-visita-domiciliar" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_registro_visita_domiciliar = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"registro-visita-domiciliar\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{registroVisitaDomiciliar.dataHoraEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Dados da Visita\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{registroVisitaDomiciliar.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Endereço\",\"valor\":\"{{registroVisitaDomiciliar.pacienteEndereco}}\",\"tipoDado\":\"endereco\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Familiar Presente\",\"valor\":\"{{registroVisitaDomiciliar.responsavelNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Visitante (Empresa)\",\"valor\":\"{{registroVisitaDomiciliar.visitanteEmpresa}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data / Hora\",\"valor\":\"{{registroVisitaDomiciliar.dataHoraVisita}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Objetivo da Visita\",\"valor\":\"{{registroVisitaDomiciliar.objetivoVisita}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Pontos Abordados\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"assunto\",\"rotulo\":\"Assunto\"},{\"chave\":\"status\",\"rotulo\":\"Status\"}],\"linhas\":\"{{registroVisitaDomiciliar.pontosAbordados}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Demandas e Resolutivas\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{registroVisitaDomiciliar.demandas}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Próximos Passos\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"acao\",\"rotulo\":\"Ação\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"},{\"chave\":\"prazo\",\"rotulo\":\"Prazo\"}],\"linhas\":\"{{registroVisitaDomiciliar.proximosPassos}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{registroVisitaDomiciliar.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_registro_visita_domiciliar = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"},{\"nome\":\"Table\",\"versao\":\"1.0\"}]");
    var placeholders_r_registro_visita_domiciliar = JSON.parse("[{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"dataHoraEmissao\",\"chave\":\"registroVisitaDomiciliar.dataHoraEmissao\"},{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"dataHoraVisita\",\"chave\":\"registroVisitaDomiciliar.dataHoraVisita\"},{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"demandas\",\"chave\":\"registroVisitaDomiciliar.demandas\"},{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"objetivoVisita\",\"chave\":\"registroVisitaDomiciliar.objetivoVisita\"},{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"pacienteEndereco\",\"chave\":\"registroVisitaDomiciliar.pacienteEndereco\"},{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"pacienteNome\",\"chave\":\"registroVisitaDomiciliar.pacienteNome\"},{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"pontosAbordados\",\"chave\":\"registroVisitaDomiciliar.pontosAbordados\"},{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"proximosPassos\",\"chave\":\"registroVisitaDomiciliar.proximosPassos\"},{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"responsavelNome\",\"chave\":\"registroVisitaDomiciliar.responsavelNome\"},{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"signatarios\",\"chave\":\"registroVisitaDomiciliar.signatarios\"},{\"namespace\":\"registroVisitaDomiciliar\",\"campo\":\"visitanteEmpresa\",\"chave\":\"registroVisitaDomiciliar.visitanteEmpresa\"}]");
    var permissoes_r_registro_visita_domiciliar = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_registro-visita-domiciliar_51b8dcc1-1fa2-4c1e-88af-965877d15495",
      "codigo": "registro-visita-domiciliar",
      "nome": "Registro de Visita Domiciliar",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_registro_visita_domiciliar,
      "componentes": componentes_r_registro_visita_domiciliar,
      "placeholders": placeholders_r_registro_visita_domiciliar,
      "permissoes": permissoes_r_registro_visita_domiciliar,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.244Z",
      "atualizado_em": "2026-07-15T03:24:43.244Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_registro_visita_domiciliar = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"registro-visita-domiciliar\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{registroVisitaDomiciliar.dataHoraEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Dados da Visita\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{registroVisitaDomiciliar.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Endereço\",\"valor\":\"{{registroVisitaDomiciliar.pacienteEndereco}}\",\"tipoDado\":\"endereco\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Familiar Presente\",\"valor\":\"{{registroVisitaDomiciliar.responsavelNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Visitante (Empresa)\",\"valor\":\"{{registroVisitaDomiciliar.visitanteEmpresa}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data / Hora\",\"valor\":\"{{registroVisitaDomiciliar.dataHoraVisita}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Objetivo da Visita\",\"valor\":\"{{registroVisitaDomiciliar.objetivoVisita}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Pontos Abordados\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"assunto\",\"rotulo\":\"Assunto\"},{\"chave\":\"status\",\"rotulo\":\"Status\"}],\"linhas\":\"{{registroVisitaDomiciliar.pontosAbordados}}\",\"variante\":\"zebrada\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Demandas e Resolutivas\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{registroVisitaDomiciliar.demandas}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Próximos Passos\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Table\",\"props\":{\"colunas\":[{\"chave\":\"acao\",\"rotulo\":\"Ação\"},{\"chave\":\"responsavel\",\"rotulo\":\"Responsável\"},{\"chave\":\"prazo\",\"rotulo\":\"Prazo\"}],\"linhas\":\"{{registroVisitaDomiciliar.proximosPassos}}\",\"variante\":\"zebrada\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{registroVisitaDomiciliar.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.244Z\"}]");
    for (var i = 0; i < historico_r_registro_visita_domiciliar.length; i++) {
      var h = historico_r_registro_visita_domiciliar[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "registro-visita-domiciliar" + " criado. registry_id=" + registro.id);
  })();

  // ── solicitacao-cobertura ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "solicitacao-cobertura"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "solicitacao-cobertura" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_solicitacao_cobertura = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"solicitacao-cobertura\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{solicitacaoCobertura.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"atencao\",\"conteudo\":\"Urgência: {{solicitacaoCobertura.urgencia}}\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Dados do Plantão\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{solicitacaoCobertura.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Endereço\",\"valor\":\"{{solicitacaoCobertura.pacienteEndereco}}\",\"tipoDado\":\"endereco\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Profissional Ausente\",\"valor\":\"{{solicitacaoCobertura.profissionalAusente}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Turno\",\"valor\":\"{{solicitacaoCobertura.turno}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data/Hora da Cobertura\",\"valor\":\"{{solicitacaoCobertura.dataHoraCobertura}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Duração\",\"valor\":\"{{solicitacaoCobertura.duracao}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Motivo da Ausência\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{solicitacaoCobertura.motivoAusencia}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Perfil do Profissional para Cobertura\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função Necessária\",\"valor\":\"{{solicitacaoCobertura.funcaoNecessaria}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Experiência Mínima\",\"valor\":\"{{solicitacaoCobertura.experienciaMinima}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Requisitos Especiais\",\"valor\":\"{{solicitacaoCobertura.requisitosEspeciais}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Informações para o Profissional de Cobertura\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":false,\"itens\":[\"Plano Assistencial disponível na residência\",\"Medicamentos organizados no armário de medicamentos\"]}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Familiar Responsável\",\"valor\":\"{{solicitacaoCobertura.responsavelNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Telefone do Familiar\",\"valor\":\"{{solicitacaoCobertura.responsavelTelefone}}\",\"tipoDado\":\"telefone\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Coordenação\",\"valor\":\"{{solicitacaoCobertura.telefoneCoordenacao}}\",\"tipoDado\":\"telefone\"}}]},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{solicitacaoCobertura.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_solicitacao_cobertura = JSON.parse("[{\"nome\":\"Callout\",\"versao\":\"1.0\"},{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"FieldGroup\",\"versao\":\"1.0\"},{\"nome\":\"ListBlock\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_solicitacao_cobertura = JSON.parse("[{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"dataEmissao\",\"chave\":\"solicitacaoCobertura.dataEmissao\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"dataHoraCobertura\",\"chave\":\"solicitacaoCobertura.dataHoraCobertura\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"duracao\",\"chave\":\"solicitacaoCobertura.duracao\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"experienciaMinima\",\"chave\":\"solicitacaoCobertura.experienciaMinima\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"funcaoNecessaria\",\"chave\":\"solicitacaoCobertura.funcaoNecessaria\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"motivoAusencia\",\"chave\":\"solicitacaoCobertura.motivoAusencia\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"pacienteEndereco\",\"chave\":\"solicitacaoCobertura.pacienteEndereco\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"pacienteNome\",\"chave\":\"solicitacaoCobertura.pacienteNome\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"profissionalAusente\",\"chave\":\"solicitacaoCobertura.profissionalAusente\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"requisitosEspeciais\",\"chave\":\"solicitacaoCobertura.requisitosEspeciais\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"responsavelNome\",\"chave\":\"solicitacaoCobertura.responsavelNome\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"responsavelTelefone\",\"chave\":\"solicitacaoCobertura.responsavelTelefone\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"signatarios\",\"chave\":\"solicitacaoCobertura.signatarios\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"telefoneCoordenacao\",\"chave\":\"solicitacaoCobertura.telefoneCoordenacao\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"turno\",\"chave\":\"solicitacaoCobertura.turno\"},{\"namespace\":\"solicitacaoCobertura\",\"campo\":\"urgencia\",\"chave\":\"solicitacaoCobertura.urgencia\"}]");
    var permissoes_r_solicitacao_cobertura = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_solicitacao-cobertura_6ca72336-8c08-41ab-aca2-05c5acaf0a43",
      "codigo": "solicitacao-cobertura",
      "nome": "Solicitação de Cobertura",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_solicitacao_cobertura,
      "componentes": componentes_r_solicitacao_cobertura,
      "placeholders": placeholders_r_solicitacao_cobertura,
      "permissoes": permissoes_r_solicitacao_cobertura,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.245Z",
      "atualizado_em": "2026-07-15T03:24:43.245Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_solicitacao_cobertura = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"solicitacao-cobertura\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{solicitacaoCobertura.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"atencao\",\"conteudo\":\"Urgência: {{solicitacaoCobertura.urgencia}}\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Dados do Plantão\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Paciente\",\"valor\":\"{{solicitacaoCobertura.pacienteNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Endereço\",\"valor\":\"{{solicitacaoCobertura.pacienteEndereco}}\",\"tipoDado\":\"endereco\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Profissional Ausente\",\"valor\":\"{{solicitacaoCobertura.profissionalAusente}}\",\"tipoDado\":\"nomeCompleto\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Turno\",\"valor\":\"{{solicitacaoCobertura.turno}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data/Hora da Cobertura\",\"valor\":\"{{solicitacaoCobertura.dataHoraCobertura}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Duração\",\"valor\":\"{{solicitacaoCobertura.duracao}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Motivo da Ausência\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{solicitacaoCobertura.motivoAusencia}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Perfil do Profissional para Cobertura\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função Necessária\",\"valor\":\"{{solicitacaoCobertura.funcaoNecessaria}}\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Experiência Mínima\",\"valor\":\"{{solicitacaoCobertura.experienciaMinima}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Requisitos Especiais\",\"valor\":\"{{solicitacaoCobertura.requisitosEspeciais}}\"}}]}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Informações para o Profissional de Cobertura\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":false,\"itens\":[\"Plano Assistencial disponível na residência\",\"Medicamentos organizados no armário de medicamentos\"]}},{\"tipo\":\"FieldGroup\",\"props\":{\"colunas\":1},\"filhos\":[{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Familiar Responsável\",\"valor\":\"{{solicitacaoCobertura.responsavelNome}}\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Telefone do Familiar\",\"valor\":\"{{solicitacaoCobertura.responsavelTelefone}}\",\"tipoDado\":\"telefone\"}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Coordenação\",\"valor\":\"{{solicitacaoCobertura.telefoneCoordenacao}}\",\"tipoDado\":\"telefone\"}}]},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{solicitacaoCobertura.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.245Z\"}]");
    for (var i = 0; i < historico_r_solicitacao_cobertura.length; i++) {
      var h = historico_r_solicitacao_cobertura[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "solicitacao-cobertura" + " criado. registry_id=" + registro.id);
  })();

  // ── suspensao-prestador ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "suspensao-prestador"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "suspensao-prestador" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_suspensao_prestador = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"suspensao-prestador\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{suspensaoPrestador.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{suspensaoPrestador.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{suspensaoPrestador.profissionalFuncao}}\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A coordenação da {{suspensaoPrestador.empresaNomeFantasia}} comunica formalmente a suspensão temporária das escalas do(a) profissional acima identificado(a), pelo período de {{suspensaoPrestador.periodoDias}} dias, a contar de {{suspensaoPrestador.dataEmissao}}.\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Motivo\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{suspensaoPrestador.motivo}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Condições da Suspensão\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":false,\"itens\":[\"Não haverá prestação de serviços e, consequentemente, não haverá pagamento durante o período\",\"Esta suspensão é registrada no histórico do profissional na empresa\"]}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O retorno às escalas está condicionado a: {{suspensaoPrestador.condicaoRetorno}}.\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"atencao\",\"conteudo\":\"A reincidência de situações que motivaram esta suspensão poderá resultar no encerramento definitivo do contrato de prestação de serviços.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{suspensaoPrestador.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_suspensao_prestador = JSON.parse("[{\"nome\":\"Callout\",\"versao\":\"1.0\"},{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"ListBlock\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_suspensao_prestador = JSON.parse("[{\"namespace\":\"suspensaoPrestador\",\"campo\":\"condicaoRetorno\",\"chave\":\"suspensaoPrestador.condicaoRetorno\"},{\"namespace\":\"suspensaoPrestador\",\"campo\":\"dataEmissao\",\"chave\":\"suspensaoPrestador.dataEmissao\"},{\"namespace\":\"suspensaoPrestador\",\"campo\":\"empresaNomeFantasia\",\"chave\":\"suspensaoPrestador.empresaNomeFantasia\"},{\"namespace\":\"suspensaoPrestador\",\"campo\":\"motivo\",\"chave\":\"suspensaoPrestador.motivo\"},{\"namespace\":\"suspensaoPrestador\",\"campo\":\"periodoDias\",\"chave\":\"suspensaoPrestador.periodoDias\"},{\"namespace\":\"suspensaoPrestador\",\"campo\":\"profissionalFuncao\",\"chave\":\"suspensaoPrestador.profissionalFuncao\"},{\"namespace\":\"suspensaoPrestador\",\"campo\":\"profissionalNome\",\"chave\":\"suspensaoPrestador.profissionalNome\"},{\"namespace\":\"suspensaoPrestador\",\"campo\":\"signatarios\",\"chave\":\"suspensaoPrestador.signatarios\"}]");
    var permissoes_r_suspensao_prestador = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_suspensao-prestador_182ce34c-a6ce-48b6-9739-bfec28908c2f",
      "codigo": "suspensao-prestador",
      "nome": "Suspensão de Prestador",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_suspensao_prestador,
      "componentes": componentes_r_suspensao_prestador,
      "placeholders": placeholders_r_suspensao_prestador,
      "permissoes": permissoes_r_suspensao_prestador,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.246Z",
      "atualizado_em": "2026-07-15T03:24:43.246Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_suspensao_prestador = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"suspensao-prestador\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{suspensaoPrestador.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Para\",\"valor\":\"{{suspensaoPrestador.profissionalNome}}\",\"tipoDado\":\"nomeCompleto\",\"obrigatorio\":true}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Função\",\"valor\":\"{{suspensaoPrestador.profissionalFuncao}}\"}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A coordenação da {{suspensaoPrestador.empresaNomeFantasia}} comunica formalmente a suspensão temporária das escalas do(a) profissional acima identificado(a), pelo período de {{suspensaoPrestador.periodoDias}} dias, a contar de {{suspensaoPrestador.dataEmissao}}.\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Motivo\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"{{suspensaoPrestador.motivo}}\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Condições da Suspensão\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":false,\"itens\":[\"Não haverá prestação de serviços e, consequentemente, não haverá pagamento durante o período\",\"Esta suspensão é registrada no histórico do profissional na empresa\"]}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O retorno às escalas está condicionado a: {{suspensaoPrestador.condicaoRetorno}}.\"}},{\"tipo\":\"Callout\",\"props\":{\"tipo\":\"atencao\",\"conteudo\":\"A reincidência de situações que motivaram esta suspensão poderá resultar no encerramento definitivo do contrato de prestação de serviços.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{suspensaoPrestador.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.246Z\"}]");
    for (var i = 0; i < historico_r_suspensao_prestador.length; i++) {
      var h = historico_r_suspensao_prestador[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "suspensao-prestador" + " criado. registry_id=" + registro.id);
  })();

  // ── termo-confidencialidade ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "termo-confidencialidade"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "termo-confidencialidade" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_termo_confidencialidade = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"termo-confidencialidade\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{termoConfidencialidade.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Eu, {{termoConfidencialidade.profissionalNome}}, CPF n.º {{termoConfidencialidade.profissionalCpf}}, na qualidade de prestador(a) de serviços à {{termoConfidencialidade.empresaRazaoSocial}}, assumo os seguintes compromissos:\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"I. Das Informações Confidenciais\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Compreendo que, no exercício de minhas atividades, terei acesso a informações sigilosas de natureza:\"}},{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":false,\"itens\":[\"Pessoal e familiar: dados, rotinas, histórico e situação familiar dos pacientes atendidos\",\"Clínica e de saúde: diagnósticos, medicamentos, prontuários, condições médicas\",\"Financeira: valores contratuais, situação econômica dos clientes\",\"Institucional: processos internos, estratégias, dados de clientes e colaboradores da empresa\"]}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"II. Das Obrigações\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":true,\"itens\":[\"Não divulgar, sob nenhuma hipótese, quaisquer informações confidenciais a terceiros\",\"Não utilizar tais informações para proveito próprio ou de terceiros\",\"Não fotografar ou filmar pacientes, residências ou documentos sem expressa autorização\",\"Não comentar sobre os pacientes em redes sociais, aplicativos ou qualquer meio de comunicação\",\"Comunicar imediatamente à coordenação qualquer suspeita de violação de sigilo\"]}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"III. Da Vigência\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O presente termo tem validade pelo período em que mantiver vínculo com {{termoConfidencialidade.empresaRazaoSocial}} e por prazo indeterminado após o encerramento, sendo os segredos industriais e dados de saúde protegidos permanentemente.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"IV. Das Penalidades\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O descumprimento deste termo sujeitará o(a) signatário(a) às sanções cíveis e criminais previstas na legislação vigente, incluindo a Lei n.º 13.709/2018 (LGPD) e o Código Penal Brasileiro.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{termoConfidencialidade.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_termo_confidencialidade = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"ListBlock\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_termo_confidencialidade = JSON.parse("[{\"namespace\":\"termoConfidencialidade\",\"campo\":\"dataEmissao\",\"chave\":\"termoConfidencialidade.dataEmissao\"},{\"namespace\":\"termoConfidencialidade\",\"campo\":\"empresaRazaoSocial\",\"chave\":\"termoConfidencialidade.empresaRazaoSocial\"},{\"namespace\":\"termoConfidencialidade\",\"campo\":\"profissionalCpf\",\"chave\":\"termoConfidencialidade.profissionalCpf\"},{\"namespace\":\"termoConfidencialidade\",\"campo\":\"profissionalNome\",\"chave\":\"termoConfidencialidade.profissionalNome\"},{\"namespace\":\"termoConfidencialidade\",\"campo\":\"signatarios\",\"chave\":\"termoConfidencialidade.signatarios\"}]");
    var permissoes_r_termo_confidencialidade = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_termo-confidencialidade_845e0a7a-ef10-4ec6-92ca-b0f33dc9259e",
      "codigo": "termo-confidencialidade",
      "nome": "Termo de Confidencialidade",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_termo_confidencialidade,
      "componentes": componentes_r_termo_confidencialidade,
      "placeholders": placeholders_r_termo_confidencialidade,
      "permissoes": permissoes_r_termo_confidencialidade,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.246Z",
      "atualizado_em": "2026-07-15T03:24:43.246Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_termo_confidencialidade = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"termo-confidencialidade\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{termoConfidencialidade.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Eu, {{termoConfidencialidade.profissionalNome}}, CPF n.º {{termoConfidencialidade.profissionalCpf}}, na qualidade de prestador(a) de serviços à {{termoConfidencialidade.empresaRazaoSocial}}, assumo os seguintes compromissos:\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"I. Das Informações Confidenciais\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Compreendo que, no exercício de minhas atividades, terei acesso a informações sigilosas de natureza:\"}},{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":false,\"itens\":[\"Pessoal e familiar: dados, rotinas, histórico e situação familiar dos pacientes atendidos\",\"Clínica e de saúde: diagnósticos, medicamentos, prontuários, condições médicas\",\"Financeira: valores contratuais, situação econômica dos clientes\",\"Institucional: processos internos, estratégias, dados de clientes e colaboradores da empresa\"]}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"II. Das Obrigações\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":true,\"itens\":[\"Não divulgar, sob nenhuma hipótese, quaisquer informações confidenciais a terceiros\",\"Não utilizar tais informações para proveito próprio ou de terceiros\",\"Não fotografar ou filmar pacientes, residências ou documentos sem expressa autorização\",\"Não comentar sobre os pacientes em redes sociais, aplicativos ou qualquer meio de comunicação\",\"Comunicar imediatamente à coordenação qualquer suspeita de violação de sigilo\"]}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"III. Da Vigência\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O presente termo tem validade pelo período em que mantiver vínculo com {{termoConfidencialidade.empresaRazaoSocial}} e por prazo indeterminado após o encerramento, sendo os segredos industriais e dados de saúde protegidos permanentemente.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"IV. Das Penalidades\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O descumprimento deste termo sujeitará o(a) signatário(a) às sanções cíveis e criminais previstas na legislação vigente, incluindo a Lei n.º 13.709/2018 (LGPD) e o Código Penal Brasileiro.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{termoConfidencialidade.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.246Z\"}]");
    for (var i = 0; i < historico_r_termo_confidencialidade.length; i++) {
      var h = historico_r_termo_confidencialidade[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "termo-confidencialidade" + " criado. registry_id=" + registro.id);
  })();

  // ── termo-lgpd ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "termo-lgpd"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch4] " + "termo-lgpd" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_termo_lgpd = JSON.parse("{\"tipo\":\"Document\",\"meta\":{\"template\":\"termo-lgpd\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{termoLgpd.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Eu, {{termoLgpd.profissionalNome}}, CPF n.º {{termoLgpd.profissionalCpf}}, declaro ter sido informado(a) e consinto com o tratamento dos meus dados pessoais pela {{termoLgpd.empresaRazaoSocial}} (CNPJ: {{termoLgpd.empresaCnpj}}), conforme os termos abaixo:\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"1. Dados Coletados\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A empresa coletará os seguintes dados pessoais:\"}},{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":false,\"itens\":[\"Dados de identificação: nome, RG, CPF, data de nascimento, filiação\",\"Dados de contato: endereço, telefone, e-mail\",\"Dados profissionais: formação, certificações, registros profissionais (COREN, CREFITO, etc.)\",\"Dados bancários para pagamento\",\"Dados de saúde (quando obrigatório por lei ou segurança)\"]}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"2. Finalidade do Tratamento\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":false,\"itens\":[\"Gestão do relacionamento contratual e pagamentos\",\"Controle de escalas e agenda de atendimento\",\"Cumprimento de obrigações legais e fiscais\",\"Gestão da segurança dos atendimentos domiciliares\",\"Comunicações relacionadas ao serviço prestado\"]}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"3. Armazenamento e Segurança\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Os dados serão armazenados em sistema seguro, com acesso restrito, pelo período necessário ao cumprimento das finalidades acima e às obrigações legais aplicáveis.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"4. Compartilhamento\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Os dados poderão ser compartilhados apenas com órgãos públicos quando exigido por lei. Não serão vendidos ou cedidos a terceiros para fins comerciais.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"5. Direitos do Titular\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O(A) signatário(a) poderá, a qualquer momento: acessar seus dados, solicitar correção, portabilidade ou exclusão, além de revogar este consentimento mediante solicitação formal à empresa.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{termoLgpd.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]}");
    var componentes_r_termo_lgpd = JSON.parse("[{\"nome\":\"DocFooter\",\"versao\":\"1.0\"},{\"nome\":\"DocHeader\",\"versao\":\"1.0\"},{\"nome\":\"Field\",\"versao\":\"1.0\"},{\"nome\":\"ListBlock\",\"versao\":\"1.0\"},{\"nome\":\"Paragraph\",\"versao\":\"1.0\"},{\"nome\":\"RevisionHistory\",\"versao\":\"1.0\"},{\"nome\":\"Section\",\"versao\":\"1.0\"},{\"nome\":\"SignatureBlock\",\"versao\":\"1.0\"}]");
    var placeholders_r_termo_lgpd = JSON.parse("[{\"namespace\":\"termoLgpd\",\"campo\":\"dataEmissao\",\"chave\":\"termoLgpd.dataEmissao\"},{\"namespace\":\"termoLgpd\",\"campo\":\"empresaCnpj\",\"chave\":\"termoLgpd.empresaCnpj\"},{\"namespace\":\"termoLgpd\",\"campo\":\"empresaRazaoSocial\",\"chave\":\"termoLgpd.empresaRazaoSocial\"},{\"namespace\":\"termoLgpd\",\"campo\":\"profissionalCpf\",\"chave\":\"termoLgpd.profissionalCpf\"},{\"namespace\":\"termoLgpd\",\"campo\":\"profissionalNome\",\"chave\":\"termoLgpd.profissionalNome\"},{\"namespace\":\"termoLgpd\",\"campo\":\"signatarios\",\"chave\":\"termoLgpd.signatarios\"}]");
    var permissoes_r_termo_lgpd = JSON.parse("{\"visualizar\":[],\"editar\":[],\"gerar\":[],\"publicar\":[]}");

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_termo-lgpd_b2f3ca89-d675-4837-967a-0f3385ceed78",
      "codigo": "termo-lgpd",
      "nome": "Termo LGPD",
      "categoria": "outro",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_termo_lgpd,
      "componentes": componentes_r_termo_lgpd,
      "placeholders": placeholders_r_termo_lgpd,
      "permissoes": permissoes_r_termo_lgpd,
      "autor": "migracao-b13-fase3-batch4",
      "criado_em": "2026-07-15T03:24:43.247Z",
      "atualizado_em": "2026-07-15T03:24:43.247Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_termo_lgpd = JSON.parse("[{\"versao\":1,\"arvore\":{\"tipo\":\"Document\",\"meta\":{\"template\":\"termo-lgpd\",\"categoria\":\"outro\",\"versaoDDS\":\"1.0\"},\"filhos\":[{\"tipo\":\"DocHeader\",\"props\":{\"variante\":\"padrao\",\"mostrarSlogan\":false}},{\"tipo\":\"Field\",\"props\":{\"rotulo\":\"Data\",\"valor\":\"{{termoLgpd.dataEmissao}}\",\"tipoDado\":\"data\",\"obrigatorio\":true}},{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Eu, {{termoLgpd.profissionalNome}}, CPF n.º {{termoLgpd.profissionalCpf}}, declaro ter sido informado(a) e consinto com o tratamento dos meus dados pessoais pela {{termoLgpd.empresaRazaoSocial}} (CNPJ: {{termoLgpd.empresaCnpj}}), conforme os termos abaixo:\"}},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"1. Dados Coletados\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"A empresa coletará os seguintes dados pessoais:\"}},{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":false,\"itens\":[\"Dados de identificação: nome, RG, CPF, data de nascimento, filiação\",\"Dados de contato: endereço, telefone, e-mail\",\"Dados profissionais: formação, certificações, registros profissionais (COREN, CREFITO, etc.)\",\"Dados bancários para pagamento\",\"Dados de saúde (quando obrigatório por lei ou segurança)\"]}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"2. Finalidade do Tratamento\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"ListBlock\",\"props\":{\"ordenada\":false,\"itens\":[\"Gestão do relacionamento contratual e pagamentos\",\"Controle de escalas e agenda de atendimento\",\"Cumprimento de obrigações legais e fiscais\",\"Gestão da segurança dos atendimentos domiciliares\",\"Comunicações relacionadas ao serviço prestado\"]}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"3. Armazenamento e Segurança\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Os dados serão armazenados em sistema seguro, com acesso restrito, pelo período necessário ao cumprimento das finalidades acima e às obrigações legais aplicáveis.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"4. Compartilhamento\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"Os dados poderão ser compartilhados apenas com órgãos públicos quando exigido por lei. Não serão vendidos ou cedidos a terceiros para fins comerciais.\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"5. Direitos do Titular\",\"nivel\":1,\"numerada\":false,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"Paragraph\",\"props\":{\"conteudo\":\"O(A) signatário(a) poderá, a qualquer momento: acessar seus dados, solicitar correção, portabilidade ou exclusão, além de revogar este consentimento mediante solicitação formal à empresa.\"}},{\"tipo\":\"SignatureBlock\",\"props\":{\"signatarios\":\"{{termoLgpd.signatarios}}\",\"layoutGrupo\":\"lado-a-lado\"}}]},{\"tipo\":\"Section\",\"props\":{\"titulo\":\"Histórico de Revisões\",\"nivel\":1,\"numerada\":true,\"quebra\":\"auto\"},\"filhos\":[{\"tipo\":\"RevisionHistory\",\"props\":{}}]},{\"tipo\":\"DocFooter\",\"props\":{\"mostrarPaginacao\":true,\"mostrarDadosLegais\":true}}]},\"motivo\":\"registro inicial\",\"autor\":\"migracao-b13-fase3-batch4\",\"data\":\"2026-07-15T03:24:43.247Z\"}]");
    for (var i = 0; i < historico_r_termo_lgpd.length; i++) {
      var h = historico_r_termo_lgpd[i];
      var versaoRec = new Record(versoesCollection, {
        "template": registro.id,
        "versao": h.versao,
        "arvore": h.arvore,
        "motivo": h.motivo,
        "autor": h.autor,
        "data": h.data
      });
      app.save(versaoRec);
    }
    console.log("[B13-fase3-batch4] " + "termo-lgpd" + " criado. registry_id=" + registro.id);
  })();

}, (app) => {
  var codigos = [
    "cobranca",
    "demonstrativo-financeiro",
    "fatura-servicos",
    "nota-debito",
    "prestacao-contas",
    "recibo-pagamento-prestador",
    "reembolso",
    "comunicacao-interna",
    "declaracao-funcao",
    "memorando",
    "oficio",
    "ata-reuniao-corporativa",
    "advertencia",
    "avaliacao-profissional",
    "checklist-implantacao",
    "comunicacao-cliente",
    "comunicacao-profissional",
    "contrato-prestador",
    "registro-ocorrencia",
    "registro-visita-domiciliar",
    "solicitacao-cobertura",
    "suspensao-prestador",
    "termo-confidencialidade",
    "termo-lgpd",
  ];
  for (var i = 0; i < codigos.length; i++) {
    var codigo = codigos[i];
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "' + codigo + '"', "", 1, 0);
    if (!existentes || existentes.length === 0) continue;
    var registro = existentes[0];
    var versoes = app.findRecordsByFilter("pbc_sdp_tpl_versoes", 'template = "' + registro.id + '"', "", 500, 0);
    for (var j = 0; j < versoes.length; j++) app.delete(versoes[j]);
    app.delete(registro);
    console.log("[B13-fase3-batch4] " + codigo + " removido (down).");
  }
});
