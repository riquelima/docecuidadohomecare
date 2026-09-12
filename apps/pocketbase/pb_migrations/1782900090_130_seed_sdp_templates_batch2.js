/// <reference path="../pb_data/types.d.ts" />
// DDS-1 · B13 — Fase 3, Batch 2: registra no Template Registry persistente
// os 7 templates restantes da categoria `proposta` (o piloto ja foi
// registrado no Batch 0 — `piloto-proposta-comercial`).
//
// Dados EMBUTIDOS SAO PRE-COMPUTADOS: arvore/componentes/placeholders de cada
// registro foram gerados executando a MESMA logica de negocio real
// (SDP.registerTemplate + SDP.publishTemplate, apps/web/src/lib/sdp) contra
// os templates de apps/web/src/lib/documentos-sdp/migracao-b13/proposta/*,
// e capturados via dump automatizado (nenhum dado aqui foi editado a mao).
// A logica de validacao/versionamento em si NAO roda de novo aqui (o JS
// runtime do PocketBase nao importa codigo Node/SDP) — esta migration so
// materializa o resultado ja validado e testado (67/67 testes, ver
// B13_FASE3_BATCH2.md).
//
// ACHADO DE BATCH (nao corrigido aqui, fora de escopo): Table.linhas
// literal com placeholder embutido em celula NAO e resolvido pelo
// Placeholder Engine — afeta o piloto ja homologado
// `piloto-proposta-comercial` (Batch 0). Ver B13_FASE3_BATCH2.md §1. Os 7
// templates deste lote evitam o padrao (usam Field/FieldGroup em vez de
// Table para dado dinamico por instancia).
//
// IDEMPOTENTE: cada bloco confere por `codigo` antes de criar; se o registro
// ja existir, pula com log e nao duplica. Seguro rodar mais de uma vez.
//
// down() remove os 7 registros por `codigo` (e seu historico via filtro
// `template`).
migrate((app) => {

  // ── simulacao-financeira ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "simulacao-financeira"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch2] " + "simulacao-financeira" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_simulacao_financeira = JSON.parse('{"tipo":"Document","meta":{"template":"simulacao-financeira","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Callout","props":{"tipo":"info","conteudo":"Este documento é uma simulação estimada. Os valores apresentados podem variar conforme necessidades identificadas na avaliação, escala de cuidados contratada e eventuais ajustes de serviço."}},{"tipo":"Section","props":{"titulo":"1. Dados do Paciente e Responsável","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Paciente","valor":"{{simulacaoFinanceira.pacienteNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Responsável Financeiro","valor":"{{simulacaoFinanceira.responsavelNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Regime de Cuidados","valor":"{{simulacaoFinanceira.cargaHoraria}}"}},{"tipo":"Field","props":{"rotulo":"Plantões / Mês","valor":"{{simulacaoFinanceira.plantoesMes}}"}}]},{"tipo":"Section","props":{"titulo":"2. Investimento Mensal Estimado","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Serviço","valor":"Cuidado domiciliar"}},{"tipo":"Field","props":{"rotulo":"Valor Mensal Total","valor":"{{simulacaoFinanceira.valorMensal}}","tipoDado":"moeda","obrigatorio":true}}]},{"tipo":"Section","props":{"titulo":"3. Projeção por Período","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"O investimento mensal estimado é de {{simulacaoFinanceira.valorMensal}}. Projeções trimestral/semestral/anual serão formalizadas junto ao Contrato de Prestação de Serviços, sujeitas a reajuste anual pelo IPCA."}}]},{"tipo":"Section","props":{"titulo":"4. Plantões Especiais","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Feriados e datas especiais (24/12 noturno, 25/12, 31/12 noturno, 01/01) possuem acréscimo sobre o valor base estipulado."}},{"tipo":"Field","props":{"rotulo":"Acréscimo por Plantão Especial","valor":"{{simulacaoFinanceira.valorDiario}}","tipoDado":"moeda"}}]},{"tipo":"Section","props":{"titulo":"5. Formas de Pagamento","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["PIX / Transferência bancária","Boleto bancário","Cartão de crédito (consultar disponibilidade)"]}},{"tipo":"Field","props":{"rotulo":"Vencimento","valor":"{{simulacaoFinanceira.diaVencimento}}"}}]},{"tipo":"Section","props":{"titulo":"6. O que está incluso","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Intermediação e gestão de profissionais de home care qualificados","Coordenação das escalas e coberturas","Acompanhamento operacional 24h","Suporte à família e orientações","Relatórios mensais de acompanhamento"]}},{"tipo":"Callout","props":{"tipo":"atencao","conteudo":"Esta simulação não constitui contrato. Os valores serão formalizados no Contrato de Prestação de Serviços após avaliação presencial e definição do escopo final."}}]},{"tipo":"Section","props":{"titulo":"Assinaturas","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"SignatureBlock","props":{"signatarios":"{{simulacaoFinanceira.signatarios}}","layoutGrupo":"lado-a-lado"}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]}');
    var componentes_r_simulacao_financeira = JSON.parse('[{"nome":"Callout","versao":"1.0"},{"nome":"DocFooter","versao":"1.0"},{"nome":"DocHeader","versao":"1.0"},{"nome":"Field","versao":"1.0"},{"nome":"ListBlock","versao":"1.0"},{"nome":"Paragraph","versao":"1.0"},{"nome":"RevisionHistory","versao":"1.0"},{"nome":"Section","versao":"1.0"},{"nome":"SignatureBlock","versao":"1.0"}]');
    var placeholders_r_simulacao_financeira = JSON.parse('[{"namespace":"simulacaoFinanceira","campo":"cargaHoraria","chave":"simulacaoFinanceira.cargaHoraria"},{"namespace":"simulacaoFinanceira","campo":"diaVencimento","chave":"simulacaoFinanceira.diaVencimento"},{"namespace":"simulacaoFinanceira","campo":"pacienteNome","chave":"simulacaoFinanceira.pacienteNome"},{"namespace":"simulacaoFinanceira","campo":"plantoesMes","chave":"simulacaoFinanceira.plantoesMes"},{"namespace":"simulacaoFinanceira","campo":"responsavelNome","chave":"simulacaoFinanceira.responsavelNome"},{"namespace":"simulacaoFinanceira","campo":"signatarios","chave":"simulacaoFinanceira.signatarios"},{"namespace":"simulacaoFinanceira","campo":"valorDiario","chave":"simulacaoFinanceira.valorDiario"},{"namespace":"simulacaoFinanceira","campo":"valorMensal","chave":"simulacaoFinanceira.valorMensal"}]');
    var permissoes_r_simulacao_financeira = JSON.parse('{"visualizar":[],"editar":[],"gerar":[],"publicar":[]}');

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_simulacao-financeira_c90795b7-d2e2-4c2f-a186-04e95486c753",
      "codigo": "simulacao-financeira",
      "nome": "Simulação Financeira",
      "categoria": "proposta",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_simulacao_financeira,
      "componentes": componentes_r_simulacao_financeira,
      "placeholders": placeholders_r_simulacao_financeira,
      "permissoes": permissoes_r_simulacao_financeira,
      "autor": "migracao-b13-fase3-batch2",
      "criado_em": "2026-07-15T01:19:40.884Z",
      "atualizado_em": "2026-07-15T01:19:40.886Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_simulacao_financeira = JSON.parse('[{"versao":1,"arvore":{"tipo":"Document","meta":{"template":"simulacao-financeira","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Callout","props":{"tipo":"info","conteudo":"Este documento é uma simulação estimada. Os valores apresentados podem variar conforme necessidades identificadas na avaliação, escala de cuidados contratada e eventuais ajustes de serviço."}},{"tipo":"Section","props":{"titulo":"1. Dados do Paciente e Responsável","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Paciente","valor":"{{simulacaoFinanceira.pacienteNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Responsável Financeiro","valor":"{{simulacaoFinanceira.responsavelNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Regime de Cuidados","valor":"{{simulacaoFinanceira.cargaHoraria}}"}},{"tipo":"Field","props":{"rotulo":"Plantões / Mês","valor":"{{simulacaoFinanceira.plantoesMes}}"}}]},{"tipo":"Section","props":{"titulo":"2. Investimento Mensal Estimado","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Serviço","valor":"Cuidado domiciliar"}},{"tipo":"Field","props":{"rotulo":"Valor Mensal Total","valor":"{{simulacaoFinanceira.valorMensal}}","tipoDado":"moeda","obrigatorio":true}}]},{"tipo":"Section","props":{"titulo":"3. Projeção por Período","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"O investimento mensal estimado é de {{simulacaoFinanceira.valorMensal}}. Projeções trimestral/semestral/anual serão formalizadas junto ao Contrato de Prestação de Serviços, sujeitas a reajuste anual pelo IPCA."}}]},{"tipo":"Section","props":{"titulo":"4. Plantões Especiais","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Feriados e datas especiais (24/12 noturno, 25/12, 31/12 noturno, 01/01) possuem acréscimo sobre o valor base estipulado."}},{"tipo":"Field","props":{"rotulo":"Acréscimo por Plantão Especial","valor":"{{simulacaoFinanceira.valorDiario}}","tipoDado":"moeda"}}]},{"tipo":"Section","props":{"titulo":"5. Formas de Pagamento","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["PIX / Transferência bancária","Boleto bancário","Cartão de crédito (consultar disponibilidade)"]}},{"tipo":"Field","props":{"rotulo":"Vencimento","valor":"{{simulacaoFinanceira.diaVencimento}}"}}]},{"tipo":"Section","props":{"titulo":"6. O que está incluso","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Intermediação e gestão de profissionais de home care qualificados","Coordenação das escalas e coberturas","Acompanhamento operacional 24h","Suporte à família e orientações","Relatórios mensais de acompanhamento"]}},{"tipo":"Callout","props":{"tipo":"atencao","conteudo":"Esta simulação não constitui contrato. Os valores serão formalizados no Contrato de Prestação de Serviços após avaliação presencial e definição do escopo final."}}]},{"tipo":"Section","props":{"titulo":"Assinaturas","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"SignatureBlock","props":{"signatarios":"{{simulacaoFinanceira.signatarios}}","layoutGrupo":"lado-a-lado"}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]},"motivo":"registro inicial","autor":"migracao-b13-fase3-batch2","data":"2026-07-15T01:19:40.884Z"}]');
    for (var i = 0; i < historico_r_simulacao_financeira.length; i++) {
      var h = historico_r_simulacao_financeira[i];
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
    console.log("[B13-fase3-batch2] " + "simulacao-financeira" + " criado. registry_id=" + registro.id);
  })();


  // ── orcamento-simplificado ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "orcamento-simplificado"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch2] " + "orcamento-simplificado" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_orcamento_simplificado = JSON.parse('{"tipo":"Document","meta":{"template":"orcamento-simplificado","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Field","props":{"rotulo":"Paciente","valor":"{{orcamentoSimplificado.pacienteNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Responsável","valor":"{{orcamentoSimplificado.responsavelNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Válido até","valor":"{{orcamentoSimplificado.validade}}","tipoDado":"data","obrigatorio":true}},{"tipo":"Section","props":{"titulo":"Serviço Solicitado","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Descrição","valor":"Cuidados de Home Care"}},{"tipo":"Field","props":{"rotulo":"Regime","valor":"{{orcamentoSimplificado.cargaHoraria}}"}},{"tipo":"Field","props":{"rotulo":"Qtd/Mês","valor":"{{orcamentoSimplificado.plantoesMes}}"}},{"tipo":"Field","props":{"rotulo":"Valor Mensal Total","valor":"{{orcamentoSimplificado.valorMensal}}","tipoDado":"moeda","obrigatorio":true}},{"tipo":"Callout","props":{"tipo":"info","conteudo":["Incluído: gestão de escalas, cobertura em ausências, plano assistencial, relatório mensal e suporte à família.","Feriados: acréscimo por plantão especial (ver valor abaixo)."]}},{"tipo":"Field","props":{"rotulo":"Acréscimo por Plantão em Feriado","valor":"{{orcamentoSimplificado.valorDiario}}","tipoDado":"moeda"}},{"tipo":"Field","props":{"rotulo":"Contato para Dúvidas","valor":"{{orcamentoSimplificado.telefoneContato}}","tipoDado":"telefone"}},{"tipo":"Paragraph","props":{"conteudo":"Orçamento sujeito a confirmação após avaliação inicial. Reajuste anual pelo IPCA."}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]}');
    var componentes_r_orcamento_simplificado = JSON.parse('[{"nome":"Callout","versao":"1.0"},{"nome":"DocFooter","versao":"1.0"},{"nome":"DocHeader","versao":"1.0"},{"nome":"Field","versao":"1.0"},{"nome":"Paragraph","versao":"1.0"},{"nome":"RevisionHistory","versao":"1.0"},{"nome":"Section","versao":"1.0"}]');
    var placeholders_r_orcamento_simplificado = JSON.parse('[{"namespace":"orcamentoSimplificado","campo":"cargaHoraria","chave":"orcamentoSimplificado.cargaHoraria"},{"namespace":"orcamentoSimplificado","campo":"pacienteNome","chave":"orcamentoSimplificado.pacienteNome"},{"namespace":"orcamentoSimplificado","campo":"plantoesMes","chave":"orcamentoSimplificado.plantoesMes"},{"namespace":"orcamentoSimplificado","campo":"responsavelNome","chave":"orcamentoSimplificado.responsavelNome"},{"namespace":"orcamentoSimplificado","campo":"telefoneContato","chave":"orcamentoSimplificado.telefoneContato"},{"namespace":"orcamentoSimplificado","campo":"validade","chave":"orcamentoSimplificado.validade"},{"namespace":"orcamentoSimplificado","campo":"valorDiario","chave":"orcamentoSimplificado.valorDiario"},{"namespace":"orcamentoSimplificado","campo":"valorMensal","chave":"orcamentoSimplificado.valorMensal"}]');
    var permissoes_r_orcamento_simplificado = JSON.parse('{"visualizar":[],"editar":[],"gerar":[],"publicar":[]}');

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_orcamento-simplificado_5847a4ce-cfc1-4f8e-b03e-d04972ecb499",
      "codigo": "orcamento-simplificado",
      "nome": "Orçamento Simplificado",
      "categoria": "proposta",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_orcamento_simplificado,
      "componentes": componentes_r_orcamento_simplificado,
      "placeholders": placeholders_r_orcamento_simplificado,
      "permissoes": permissoes_r_orcamento_simplificado,
      "autor": "migracao-b13-fase3-batch2",
      "criado_em": "2026-07-15T01:19:40.887Z",
      "atualizado_em": "2026-07-15T01:19:40.888Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_orcamento_simplificado = JSON.parse('[{"versao":1,"arvore":{"tipo":"Document","meta":{"template":"orcamento-simplificado","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Field","props":{"rotulo":"Paciente","valor":"{{orcamentoSimplificado.pacienteNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Responsável","valor":"{{orcamentoSimplificado.responsavelNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Válido até","valor":"{{orcamentoSimplificado.validade}}","tipoDado":"data","obrigatorio":true}},{"tipo":"Section","props":{"titulo":"Serviço Solicitado","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Descrição","valor":"Cuidados de Home Care"}},{"tipo":"Field","props":{"rotulo":"Regime","valor":"{{orcamentoSimplificado.cargaHoraria}}"}},{"tipo":"Field","props":{"rotulo":"Qtd/Mês","valor":"{{orcamentoSimplificado.plantoesMes}}"}},{"tipo":"Field","props":{"rotulo":"Valor Mensal Total","valor":"{{orcamentoSimplificado.valorMensal}}","tipoDado":"moeda","obrigatorio":true}},{"tipo":"Callout","props":{"tipo":"info","conteudo":["Incluído: gestão de escalas, cobertura em ausências, plano assistencial, relatório mensal e suporte à família.","Feriados: acréscimo por plantão especial (ver valor abaixo)."]}},{"tipo":"Field","props":{"rotulo":"Acréscimo por Plantão em Feriado","valor":"{{orcamentoSimplificado.valorDiario}}","tipoDado":"moeda"}},{"tipo":"Field","props":{"rotulo":"Contato para Dúvidas","valor":"{{orcamentoSimplificado.telefoneContato}}","tipoDado":"telefone"}},{"tipo":"Paragraph","props":{"conteudo":"Orçamento sujeito a confirmação após avaliação inicial. Reajuste anual pelo IPCA."}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]},"motivo":"registro inicial","autor":"migracao-b13-fase3-batch2","data":"2026-07-15T01:19:40.887Z"}]');
    for (var i = 0; i < historico_r_orcamento_simplificado.length; i++) {
      var h = historico_r_orcamento_simplificado[i];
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
    console.log("[B13-fase3-batch2] " + "orcamento-simplificado" + " criado. registry_id=" + registro.id);
  })();


  // ── estudo-comercial ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "estudo-comercial"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch2] " + "estudo-comercial" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_estudo_comercial = JSON.parse('{"tipo":"Document","meta":{"template":"estudo-comercial","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Section","props":{"titulo":"1. Dados do Paciente","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Paciente","valor":"{{estudoComercial.pacienteNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Idade","valor":"{{estudoComercial.pacienteIdade}}"}},{"tipo":"Field","props":{"rotulo":"Diagnóstico","valor":"{{estudoComercial.pacienteDiagnostico}}"}},{"tipo":"Field","props":{"rotulo":"Plano de Saúde","valor":"{{estudoComercial.pacientePlanoSaude}}"}},{"tipo":"Field","props":{"rotulo":"Endereço de Atendimento","valor":"{{estudoComercial.pacienteEndereco}}","tipoDado":"endereco"}}]},{"tipo":"Section","props":{"titulo":"2. Avaliação das Necessidades","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Com base nas informações coletadas durante a avaliação inicial, identificamos as seguintes necessidades de cuidado:"}},{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Cuidados básicos de higiene pessoal e conforto","Acompanhamento e suporte à mobilidade","Controle e administração de medicamentos conforme prescrição médica","Monitoramento de sinais vitais","Suporte à alimentação e hidratação"]}}]},{"tipo":"Section","props":{"titulo":"3. Opções de Atendimento","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"12h Diurno","valor":"A consultar — cuidadora das 07h às 19h, 30 plantões/mês"}},{"tipo":"Field","props":{"rotulo":"12h Noturno","valor":"A consultar — cuidadora das 19h às 07h, 30 plantões/mês"}},{"tipo":"Field","props":{"rotulo":"24h Contínuo","valor":"{{estudoComercial.valorMensal}}","tipoDado":"moeda"}}]},{"tipo":"Section","props":{"titulo":"4. Simulação Financeira — Opção Recomendada","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Modalidade Recomendada","valor":"{{estudoComercial.modalidadeRecomendada}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Carga Horária","valor":"{{estudoComercial.cargaHoraria}}"}},{"tipo":"Field","props":{"rotulo":"Valor Mensal","valor":"{{estudoComercial.valorMensal}}","tipoDado":"moeda","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Valor Diário","valor":"{{estudoComercial.valorDiario}}","tipoDado":"moeda"}},{"tipo":"Field","props":{"rotulo":"Plantões/Mês","valor":"{{estudoComercial.plantoesMes}}"}},{"tipo":"Field","props":{"rotulo":"Forma de Pagamento","valor":"{{estudoComercial.formaCobranca}}"}},{"tipo":"Field","props":{"rotulo":"Dia de Vencimento","valor":"{{estudoComercial.diaVencimento}}"}}]},{"tipo":"Section","props":{"titulo":"5. Equipe Técnica","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"O atendimento será supervisionado pela nossa coordenação de enfermagem:"}},{"tipo":"Field","props":{"rotulo":"Enfermeiro(a) Responsável","valor":"{{estudoComercial.enfermeiroNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Registro COREN","valor":"{{estudoComercial.enfermeiroCoren}}"}},{"tipo":"Callout","props":{"tipo":"info","conteudo":"Nosso compromisso: todo paciente da {{empresa.nome}} recebe Plano Assistencial individualizado e supervisão periódica de enfermagem, garantindo qualidade e segurança no cuidado domiciliar."}},{"tipo":"Paragraph","props":{"conteudo":"Estudo elaborado por: {{estudoComercial.elaboradoPor}} · Contato: {{estudoComercial.telefoneContato}}","alinhamento":"inicio"}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]}');
    var componentes_r_estudo_comercial = JSON.parse('[{"nome":"Callout","versao":"1.0"},{"nome":"DocFooter","versao":"1.0"},{"nome":"DocHeader","versao":"1.0"},{"nome":"Field","versao":"1.0"},{"nome":"ListBlock","versao":"1.0"},{"nome":"Paragraph","versao":"1.0"},{"nome":"RevisionHistory","versao":"1.0"},{"nome":"Section","versao":"1.0"}]');
    var placeholders_r_estudo_comercial = JSON.parse('[{"namespace":"empresa","campo":"nome","chave":"empresa.nome"},{"namespace":"estudoComercial","campo":"cargaHoraria","chave":"estudoComercial.cargaHoraria"},{"namespace":"estudoComercial","campo":"diaVencimento","chave":"estudoComercial.diaVencimento"},{"namespace":"estudoComercial","campo":"elaboradoPor","chave":"estudoComercial.elaboradoPor"},{"namespace":"estudoComercial","campo":"enfermeiroCoren","chave":"estudoComercial.enfermeiroCoren"},{"namespace":"estudoComercial","campo":"enfermeiroNome","chave":"estudoComercial.enfermeiroNome"},{"namespace":"estudoComercial","campo":"formaCobranca","chave":"estudoComercial.formaCobranca"},{"namespace":"estudoComercial","campo":"modalidadeRecomendada","chave":"estudoComercial.modalidadeRecomendada"},{"namespace":"estudoComercial","campo":"pacienteDiagnostico","chave":"estudoComercial.pacienteDiagnostico"},{"namespace":"estudoComercial","campo":"pacienteEndereco","chave":"estudoComercial.pacienteEndereco"},{"namespace":"estudoComercial","campo":"pacienteIdade","chave":"estudoComercial.pacienteIdade"},{"namespace":"estudoComercial","campo":"pacienteNome","chave":"estudoComercial.pacienteNome"},{"namespace":"estudoComercial","campo":"pacientePlanoSaude","chave":"estudoComercial.pacientePlanoSaude"},{"namespace":"estudoComercial","campo":"plantoesMes","chave":"estudoComercial.plantoesMes"},{"namespace":"estudoComercial","campo":"telefoneContato","chave":"estudoComercial.telefoneContato"},{"namespace":"estudoComercial","campo":"valorDiario","chave":"estudoComercial.valorDiario"},{"namespace":"estudoComercial","campo":"valorMensal","chave":"estudoComercial.valorMensal"}]');
    var permissoes_r_estudo_comercial = JSON.parse('{"visualizar":[],"editar":[],"gerar":[],"publicar":[]}');

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_estudo-comercial_44e59caa-d15a-483f-8220-6e66b1607cd3",
      "codigo": "estudo-comercial",
      "nome": "Estudo Comercial",
      "categoria": "proposta",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_estudo_comercial,
      "componentes": componentes_r_estudo_comercial,
      "placeholders": placeholders_r_estudo_comercial,
      "permissoes": permissoes_r_estudo_comercial,
      "autor": "migracao-b13-fase3-batch2",
      "criado_em": "2026-07-15T01:19:40.890Z",
      "atualizado_em": "2026-07-15T01:19:40.891Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_estudo_comercial = JSON.parse('[{"versao":1,"arvore":{"tipo":"Document","meta":{"template":"estudo-comercial","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Section","props":{"titulo":"1. Dados do Paciente","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Paciente","valor":"{{estudoComercial.pacienteNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Idade","valor":"{{estudoComercial.pacienteIdade}}"}},{"tipo":"Field","props":{"rotulo":"Diagnóstico","valor":"{{estudoComercial.pacienteDiagnostico}}"}},{"tipo":"Field","props":{"rotulo":"Plano de Saúde","valor":"{{estudoComercial.pacientePlanoSaude}}"}},{"tipo":"Field","props":{"rotulo":"Endereço de Atendimento","valor":"{{estudoComercial.pacienteEndereco}}","tipoDado":"endereco"}}]},{"tipo":"Section","props":{"titulo":"2. Avaliação das Necessidades","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Com base nas informações coletadas durante a avaliação inicial, identificamos as seguintes necessidades de cuidado:"}},{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Cuidados básicos de higiene pessoal e conforto","Acompanhamento e suporte à mobilidade","Controle e administração de medicamentos conforme prescrição médica","Monitoramento de sinais vitais","Suporte à alimentação e hidratação"]}}]},{"tipo":"Section","props":{"titulo":"3. Opções de Atendimento","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"12h Diurno","valor":"A consultar — cuidadora das 07h às 19h, 30 plantões/mês"}},{"tipo":"Field","props":{"rotulo":"12h Noturno","valor":"A consultar — cuidadora das 19h às 07h, 30 plantões/mês"}},{"tipo":"Field","props":{"rotulo":"24h Contínuo","valor":"{{estudoComercial.valorMensal}}","tipoDado":"moeda"}}]},{"tipo":"Section","props":{"titulo":"4. Simulação Financeira — Opção Recomendada","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Modalidade Recomendada","valor":"{{estudoComercial.modalidadeRecomendada}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Carga Horária","valor":"{{estudoComercial.cargaHoraria}}"}},{"tipo":"Field","props":{"rotulo":"Valor Mensal","valor":"{{estudoComercial.valorMensal}}","tipoDado":"moeda","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Valor Diário","valor":"{{estudoComercial.valorDiario}}","tipoDado":"moeda"}},{"tipo":"Field","props":{"rotulo":"Plantões/Mês","valor":"{{estudoComercial.plantoesMes}}"}},{"tipo":"Field","props":{"rotulo":"Forma de Pagamento","valor":"{{estudoComercial.formaCobranca}}"}},{"tipo":"Field","props":{"rotulo":"Dia de Vencimento","valor":"{{estudoComercial.diaVencimento}}"}}]},{"tipo":"Section","props":{"titulo":"5. Equipe Técnica","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"O atendimento será supervisionado pela nossa coordenação de enfermagem:"}},{"tipo":"Field","props":{"rotulo":"Enfermeiro(a) Responsável","valor":"{{estudoComercial.enfermeiroNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Registro COREN","valor":"{{estudoComercial.enfermeiroCoren}}"}},{"tipo":"Callout","props":{"tipo":"info","conteudo":"Nosso compromisso: todo paciente da {{empresa.nome}} recebe Plano Assistencial individualizado e supervisão periódica de enfermagem, garantindo qualidade e segurança no cuidado domiciliar."}},{"tipo":"Paragraph","props":{"conteudo":"Estudo elaborado por: {{estudoComercial.elaboradoPor}} · Contato: {{estudoComercial.telefoneContato}}","alinhamento":"inicio"}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]},"motivo":"registro inicial","autor":"migracao-b13-fase3-batch2","data":"2026-07-15T01:19:40.890Z"}]');
    for (var i = 0; i < historico_r_estudo_comercial.length; i++) {
      var h = historico_r_estudo_comercial[i];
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
    console.log("[B13-fase3-batch2] " + "estudo-comercial" + " criado. registry_id=" + registro.id);
  })();


  // ── carta-apresentacao ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "carta-apresentacao"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch2] " + "carta-apresentacao" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_carta_apresentacao = JSON.parse('{"tipo":"Document","meta":{"template":"carta-apresentacao","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Field","props":{"rotulo":"Destinatário","valor":"{{cartaApresentacao.responsavelNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Responsável pelo(a) paciente","valor":"{{cartaApresentacao.pacienteNome}}","obrigatorio":true}},{"tipo":"Paragraph","props":{"conteudo":"Carta de Apresentação","alinhamento":"centro"}},{"tipo":"Paragraph","props":{"conteudo":"É com muito prazer que nos apresentamos. A {{empresa.nome}} é uma empresa especializada em Home Care, dedicada à prestação de serviços de cuidados domiciliares de alta qualidade, com foco na dignidade, conforto e bem-estar do paciente e da família."}},{"tipo":"Paragraph","props":{"conteudo":"Atuamos com uma equipe multidisciplinar de profissionais qualificados — técnicos em enfermagem, auxiliares de cuidador, enfermeiros e gestores de caso — todos devidamente registrados e capacitados para atendimento humanizado."}},{"tipo":"Section","props":{"titulo":"Nossos Diferenciais","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Profissionais selecionados e treinados com rigoroso processo de contratação","Gestão de escalas e coberturas garantindo continuidade do atendimento 24/7","Coordenação de enfermagem com acompanhamento técnico especializado","Relatórios mensais de evolução do paciente para a família","Suporte permanente à família via WhatsApp e telefone","Plano Assistencial individualizado desenvolvido por enfermeira responsável"]}}]},{"tipo":"Section","props":{"titulo":"Nossa Missão","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Proporcionar ao paciente o melhor cuidado possível no conforto do lar, enquanto oferecemos à família a tranquilidade de saber que seu familiar está sendo atendido com carinho, competência e responsabilidade."}}]},{"tipo":"Section","props":{"titulo":"Próximos Passos","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Estamos à disposição para agendar uma visita de avaliação sem custo, na qual nossa enfermeira responsável conhecerá o paciente, avaliará as necessidades e elaborará um Plano Assistencial personalizado com a melhor proposta de atendimento."}},{"tipo":"Paragraph","props":{"conteudo":"Contamos com a sua confiança e aguardamos o contato."}}]},{"tipo":"Section","props":{"titulo":"Assinaturas","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"SignatureBlock","props":{"signatarios":"{{cartaApresentacao.signatarios}}","layoutGrupo":"empilhado"}}]},{"tipo":"Section","props":{"titulo":"Contato","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Telefone","valor":"{{cartaApresentacao.telefoneContato}}","tipoDado":"telefone"}},{"tipo":"Field","props":{"rotulo":"E-mail","valor":"{{cartaApresentacao.emailContato}}"}},{"tipo":"Field","props":{"rotulo":"Site","valor":"{{cartaApresentacao.siteContato}}"}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]}');
    var componentes_r_carta_apresentacao = JSON.parse('[{"nome":"DocFooter","versao":"1.0"},{"nome":"DocHeader","versao":"1.0"},{"nome":"Field","versao":"1.0"},{"nome":"ListBlock","versao":"1.0"},{"nome":"Paragraph","versao":"1.0"},{"nome":"RevisionHistory","versao":"1.0"},{"nome":"Section","versao":"1.0"},{"nome":"SignatureBlock","versao":"1.0"}]');
    var placeholders_r_carta_apresentacao = JSON.parse('[{"namespace":"cartaApresentacao","campo":"emailContato","chave":"cartaApresentacao.emailContato"},{"namespace":"cartaApresentacao","campo":"pacienteNome","chave":"cartaApresentacao.pacienteNome"},{"namespace":"cartaApresentacao","campo":"responsavelNome","chave":"cartaApresentacao.responsavelNome"},{"namespace":"cartaApresentacao","campo":"signatarios","chave":"cartaApresentacao.signatarios"},{"namespace":"cartaApresentacao","campo":"siteContato","chave":"cartaApresentacao.siteContato"},{"namespace":"cartaApresentacao","campo":"telefoneContato","chave":"cartaApresentacao.telefoneContato"},{"namespace":"empresa","campo":"nome","chave":"empresa.nome"}]');
    var permissoes_r_carta_apresentacao = JSON.parse('{"visualizar":[],"editar":[],"gerar":[],"publicar":[]}');

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_carta-apresentacao_881dd0bc-8e9f-47d7-94a7-ea1e2342f9e4",
      "codigo": "carta-apresentacao",
      "nome": "Carta de Apresentação",
      "categoria": "proposta",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_carta_apresentacao,
      "componentes": componentes_r_carta_apresentacao,
      "placeholders": placeholders_r_carta_apresentacao,
      "permissoes": permissoes_r_carta_apresentacao,
      "autor": "migracao-b13-fase3-batch2",
      "criado_em": "2026-07-15T01:19:40.892Z",
      "atualizado_em": "2026-07-15T01:19:40.893Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_carta_apresentacao = JSON.parse('[{"versao":1,"arvore":{"tipo":"Document","meta":{"template":"carta-apresentacao","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Field","props":{"rotulo":"Destinatário","valor":"{{cartaApresentacao.responsavelNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Responsável pelo(a) paciente","valor":"{{cartaApresentacao.pacienteNome}}","obrigatorio":true}},{"tipo":"Paragraph","props":{"conteudo":"Carta de Apresentação","alinhamento":"centro"}},{"tipo":"Paragraph","props":{"conteudo":"É com muito prazer que nos apresentamos. A {{empresa.nome}} é uma empresa especializada em Home Care, dedicada à prestação de serviços de cuidados domiciliares de alta qualidade, com foco na dignidade, conforto e bem-estar do paciente e da família."}},{"tipo":"Paragraph","props":{"conteudo":"Atuamos com uma equipe multidisciplinar de profissionais qualificados — técnicos em enfermagem, auxiliares de cuidador, enfermeiros e gestores de caso — todos devidamente registrados e capacitados para atendimento humanizado."}},{"tipo":"Section","props":{"titulo":"Nossos Diferenciais","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Profissionais selecionados e treinados com rigoroso processo de contratação","Gestão de escalas e coberturas garantindo continuidade do atendimento 24/7","Coordenação de enfermagem com acompanhamento técnico especializado","Relatórios mensais de evolução do paciente para a família","Suporte permanente à família via WhatsApp e telefone","Plano Assistencial individualizado desenvolvido por enfermeira responsável"]}}]},{"tipo":"Section","props":{"titulo":"Nossa Missão","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Proporcionar ao paciente o melhor cuidado possível no conforto do lar, enquanto oferecemos à família a tranquilidade de saber que seu familiar está sendo atendido com carinho, competência e responsabilidade."}}]},{"tipo":"Section","props":{"titulo":"Próximos Passos","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Estamos à disposição para agendar uma visita de avaliação sem custo, na qual nossa enfermeira responsável conhecerá o paciente, avaliará as necessidades e elaborará um Plano Assistencial personalizado com a melhor proposta de atendimento."}},{"tipo":"Paragraph","props":{"conteudo":"Contamos com a sua confiança e aguardamos o contato."}}]},{"tipo":"Section","props":{"titulo":"Assinaturas","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"SignatureBlock","props":{"signatarios":"{{cartaApresentacao.signatarios}}","layoutGrupo":"empilhado"}}]},{"tipo":"Section","props":{"titulo":"Contato","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Telefone","valor":"{{cartaApresentacao.telefoneContato}}","tipoDado":"telefone"}},{"tipo":"Field","props":{"rotulo":"E-mail","valor":"{{cartaApresentacao.emailContato}}"}},{"tipo":"Field","props":{"rotulo":"Site","valor":"{{cartaApresentacao.siteContato}}"}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]},"motivo":"registro inicial","autor":"migracao-b13-fase3-batch2","data":"2026-07-15T01:19:40.892Z"}]');
    for (var i = 0; i < historico_r_carta_apresentacao.length; i++) {
      var h = historico_r_carta_apresentacao[i];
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
    console.log("[B13-fase3-batch2] " + "carta-apresentacao" + " criado. registry_id=" + registro.id);
  })();


  // ── escopo-atendimento ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "escopo-atendimento"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch2] " + "escopo-atendimento" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_escopo_atendimento = JSON.parse('{"tipo":"Document","meta":{"template":"escopo-atendimento","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Section","props":{"titulo":"1. Identificação","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Paciente","valor":"{{escopoAtendimento.pacienteNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Diagnóstico Principal","valor":"{{escopoAtendimento.pacienteDiagnostico}}"}},{"tipo":"Field","props":{"rotulo":"Responsável","valor":"{{escopoAtendimento.responsavelNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Regime de Atendimento","valor":"{{escopoAtendimento.cargaHoraria}}"}},{"tipo":"Field","props":{"rotulo":"Início do Atendimento","valor":"{{escopoAtendimento.dataInicio}}","tipoDado":"data"}},{"tipo":"Field","props":{"rotulo":"Responsável Técnico","valor":"{{escopoAtendimento.enfermeiroNome}}","obrigatorio":true}}]},{"tipo":"Section","props":{"titulo":"2. Atividades de Cuidado Básico","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Higiene corporal completa: banho, higiene oral, higiene íntima","Troca de fraldas e controle de eliminações","Posicionamento e mudança de decúbito (conforme prescrição)","Auxílio na alimentação e hidratação","Mobilização passiva e ativa assistida","Curativo simples e prevenção de lesões por pressão","Controle de sinais vitais (PA, FC, FR, Temp, SatO2)","Administração de medicamentos prescritos (via oral / tópica)"]}}]},{"tipo":"Section","props":{"titulo":"3. Atividades de Apoio","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Preparação de refeições e dietas orientadas","Organização e limpeza do quarto do paciente","Controle de estoque de materiais e medicamentos","Registro de intercorrências e evoluções","Acompanhamento em consultas e exames (quando incluso no contrato)","Comunicação contínua com a família sobre o estado do paciente"]}}]},{"tipo":"Section","props":{"titulo":"4. O que NÃO está incluso neste escopo","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Callout","props":{"tipo":"atencao","conteudo":["Procedimentos exclusivos de médicos (prescrições, sutura, etc.)","Fisioterapia, fonoaudiologia, terapia ocupacional","Transporte do paciente para consultas (salvo se acordado em contrato)","Compra de medicamentos e materiais com recursos próprios","Serviços domésticos gerais não relacionados ao paciente"]}}]},{"tipo":"Section","props":{"titulo":"5. Responsabilidades da Família","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Disponibilizar local seguro e adequado para o atendimento","Fornecer materiais e medicamentos prescritos","Manter comunicação ativa com a equipe coordenadora","Informar imediatamente qualquer intercorrência ou alteração no estado do paciente","Realizar os pagamentos na data acordada"]}}]},{"tipo":"Section","props":{"titulo":"6. Vigência do Escopo","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Este escopo é válido a partir de {{escopoAtendimento.dataInicio}} e poderá ser revisado a qualquer momento mediante solicitação de qualquer das partes, preferencialmente após avaliação de enfermagem."}}]},{"tipo":"Section","props":{"titulo":"Assinaturas","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"SignatureBlock","props":{"signatarios":"{{escopoAtendimento.signatarios}}","layoutGrupo":"lado-a-lado"}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]}');
    var componentes_r_escopo_atendimento = JSON.parse('[{"nome":"Callout","versao":"1.0"},{"nome":"DocFooter","versao":"1.0"},{"nome":"DocHeader","versao":"1.0"},{"nome":"Field","versao":"1.0"},{"nome":"ListBlock","versao":"1.0"},{"nome":"Paragraph","versao":"1.0"},{"nome":"RevisionHistory","versao":"1.0"},{"nome":"Section","versao":"1.0"},{"nome":"SignatureBlock","versao":"1.0"}]');
    var placeholders_r_escopo_atendimento = JSON.parse('[{"namespace":"escopoAtendimento","campo":"cargaHoraria","chave":"escopoAtendimento.cargaHoraria"},{"namespace":"escopoAtendimento","campo":"dataInicio","chave":"escopoAtendimento.dataInicio"},{"namespace":"escopoAtendimento","campo":"enfermeiroNome","chave":"escopoAtendimento.enfermeiroNome"},{"namespace":"escopoAtendimento","campo":"pacienteDiagnostico","chave":"escopoAtendimento.pacienteDiagnostico"},{"namespace":"escopoAtendimento","campo":"pacienteNome","chave":"escopoAtendimento.pacienteNome"},{"namespace":"escopoAtendimento","campo":"responsavelNome","chave":"escopoAtendimento.responsavelNome"},{"namespace":"escopoAtendimento","campo":"signatarios","chave":"escopoAtendimento.signatarios"}]');
    var permissoes_r_escopo_atendimento = JSON.parse('{"visualizar":[],"editar":[],"gerar":[],"publicar":[]}');

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_escopo-atendimento_ed1c8076-7e30-4e7c-84f5-54c67d3f9fc7",
      "codigo": "escopo-atendimento",
      "nome": "Escopo de Atendimento",
      "categoria": "proposta",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_escopo_atendimento,
      "componentes": componentes_r_escopo_atendimento,
      "placeholders": placeholders_r_escopo_atendimento,
      "permissoes": permissoes_r_escopo_atendimento,
      "autor": "migracao-b13-fase3-batch2",
      "criado_em": "2026-07-15T01:19:40.894Z",
      "atualizado_em": "2026-07-15T01:19:40.895Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_escopo_atendimento = JSON.parse('[{"versao":1,"arvore":{"tipo":"Document","meta":{"template":"escopo-atendimento","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Section","props":{"titulo":"1. Identificação","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Paciente","valor":"{{escopoAtendimento.pacienteNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Diagnóstico Principal","valor":"{{escopoAtendimento.pacienteDiagnostico}}"}},{"tipo":"Field","props":{"rotulo":"Responsável","valor":"{{escopoAtendimento.responsavelNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Regime de Atendimento","valor":"{{escopoAtendimento.cargaHoraria}}"}},{"tipo":"Field","props":{"rotulo":"Início do Atendimento","valor":"{{escopoAtendimento.dataInicio}}","tipoDado":"data"}},{"tipo":"Field","props":{"rotulo":"Responsável Técnico","valor":"{{escopoAtendimento.enfermeiroNome}}","obrigatorio":true}}]},{"tipo":"Section","props":{"titulo":"2. Atividades de Cuidado Básico","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Higiene corporal completa: banho, higiene oral, higiene íntima","Troca de fraldas e controle de eliminações","Posicionamento e mudança de decúbito (conforme prescrição)","Auxílio na alimentação e hidratação","Mobilização passiva e ativa assistida","Curativo simples e prevenção de lesões por pressão","Controle de sinais vitais (PA, FC, FR, Temp, SatO2)","Administração de medicamentos prescritos (via oral / tópica)"]}}]},{"tipo":"Section","props":{"titulo":"3. Atividades de Apoio","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Preparação de refeições e dietas orientadas","Organização e limpeza do quarto do paciente","Controle de estoque de materiais e medicamentos","Registro de intercorrências e evoluções","Acompanhamento em consultas e exames (quando incluso no contrato)","Comunicação contínua com a família sobre o estado do paciente"]}}]},{"tipo":"Section","props":{"titulo":"4. O que NÃO está incluso neste escopo","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Callout","props":{"tipo":"atencao","conteudo":["Procedimentos exclusivos de médicos (prescrições, sutura, etc.)","Fisioterapia, fonoaudiologia, terapia ocupacional","Transporte do paciente para consultas (salvo se acordado em contrato)","Compra de medicamentos e materiais com recursos próprios","Serviços domésticos gerais não relacionados ao paciente"]}}]},{"tipo":"Section","props":{"titulo":"5. Responsabilidades da Família","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Disponibilizar local seguro e adequado para o atendimento","Fornecer materiais e medicamentos prescritos","Manter comunicação ativa com a equipe coordenadora","Informar imediatamente qualquer intercorrência ou alteração no estado do paciente","Realizar os pagamentos na data acordada"]}}]},{"tipo":"Section","props":{"titulo":"6. Vigência do Escopo","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Este escopo é válido a partir de {{escopoAtendimento.dataInicio}} e poderá ser revisado a qualquer momento mediante solicitação de qualquer das partes, preferencialmente após avaliação de enfermagem."}}]},{"tipo":"Section","props":{"titulo":"Assinaturas","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"SignatureBlock","props":{"signatarios":"{{escopoAtendimento.signatarios}}","layoutGrupo":"lado-a-lado"}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]},"motivo":"registro inicial","autor":"migracao-b13-fase3-batch2","data":"2026-07-15T01:19:40.894Z"}]');
    for (var i = 0; i < historico_r_escopo_atendimento.length; i++) {
      var h = historico_r_escopo_atendimento[i];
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
    console.log("[B13-fase3-batch2] " + "escopo-atendimento" + " criado. registry_id=" + registro.id);
  })();


  // ── comparativo-planos ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "comparativo-planos"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch2] " + "comparativo-planos" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_comparativo_planos = JSON.parse('{"tipo":"Document","meta":{"template":"comparativo-planos","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Field","props":{"rotulo":"Paciente","valor":"{{comparativoPlanos.pacienteNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Responsável","valor":"{{comparativoPlanos.responsavelNome}}","obrigatorio":true}},{"tipo":"Paragraph","props":{"conteudo":"Elaboramos este comparativo de planos considerando as diferentes necessidades e orçamentos disponíveis."}},{"tipo":"Section","props":{"titulo":"1. Comparativo de Modalidades","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Table","props":{"colunas":[{"chave":"criterio","rotulo":"Modalidade"},{"chave":"basico","rotulo":"Básico (12h Diurno)","alinhamento":"centro"},{"chave":"intermediario","rotulo":"Intermediário (12h + Pernoite)","alinhamento":"centro"},{"chave":"integral","rotulo":"Integral (24h/dia)","alinhamento":"centro"}],"linhas":[{"criterio":"Cobertura","basico":"7h às 19h","intermediario":"7h às 19h + Pernoite","integral":"24 horas"},{"criterio":"Profissional em campo","basico":"1 cuidador","intermediario":"1 diurno + 1 noturno","integral":"Rodízio 12/12h"},{"criterio":"Gestão de escalas","basico":"✓","intermediario":"✓","integral":"✓"},{"criterio":"Cobertura em ausências","basico":"✓","intermediario":"✓","integral":"✓"},{"criterio":"Relatório mensal","basico":"✓","intermediario":"✓","integral":"✓"},{"criterio":"Supervisão de enfermagem","basico":"Quinzenal","intermediario":"Quinzenal","integral":"Semanal"},{"criterio":"Plano Assistencial","basico":"✓","intermediario":"✓","integral":"✓"},{"criterio":"Investimento Mensal","basico":"Consultar","intermediario":"Consultar","integral":"Consultar"}],"variante":"padrao"}}]},{"tipo":"Section","props":{"titulo":"2. Diferenciais Inclusos em Todos os Planos","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Seleção criteriosa dos profissionais de cuidado","Treinamento e capacitação contínua da equipe","Coordenação operacional e gestão de coberturas","Canal de comunicação direto com a família","Documentação clínica e registro de evoluções"]}}]},{"tipo":"Section","props":{"titulo":"3. Serviços Complementares","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Table","props":{"colunas":[{"chave":"servico","rotulo":"Serviço"},{"chave":"disponibilidade","rotulo":"Disponibilidade"}],"linhas":[{"servico":"Plantão extra / feriado","disponibilidade":"Sob demanda · valor adicional por plantão"},{"servico":"Acompanhamento em consultas","disponibilidade":"Sob demanda · hora adicional"},{"servico":"Supervisão adicional de enfermagem","disponibilidade":"Sob demanda"},{"servico":"Fisioterapia / fonoaudiologia (parceiros)","disponibilidade":"Sob demanda · orçamento separado"}],"variante":"padrao"}},{"tipo":"Callout","props":{"tipo":"info","conteudo":"Recomendação: após avaliação presencial, nossa enfermeira irá indicar o plano mais adequado às necessidades clínicas e operacionais do(a) paciente {{comparativoPlanos.pacienteNome}}."}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]}');
    var componentes_r_comparativo_planos = JSON.parse('[{"nome":"Callout","versao":"1.0"},{"nome":"DocFooter","versao":"1.0"},{"nome":"DocHeader","versao":"1.0"},{"nome":"Field","versao":"1.0"},{"nome":"ListBlock","versao":"1.0"},{"nome":"Paragraph","versao":"1.0"},{"nome":"RevisionHistory","versao":"1.0"},{"nome":"Section","versao":"1.0"},{"nome":"Table","versao":"1.0"}]');
    var placeholders_r_comparativo_planos = JSON.parse('[{"namespace":"comparativoPlanos","campo":"pacienteNome","chave":"comparativoPlanos.pacienteNome"},{"namespace":"comparativoPlanos","campo":"responsavelNome","chave":"comparativoPlanos.responsavelNome"}]');
    var permissoes_r_comparativo_planos = JSON.parse('{"visualizar":[],"editar":[],"gerar":[],"publicar":[]}');

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_comparativo-planos_5714953f-274f-4729-b29c-988b1b949973",
      "codigo": "comparativo-planos",
      "nome": "Comparativo de Planos",
      "categoria": "proposta",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_comparativo_planos,
      "componentes": componentes_r_comparativo_planos,
      "placeholders": placeholders_r_comparativo_planos,
      "permissoes": permissoes_r_comparativo_planos,
      "autor": "migracao-b13-fase3-batch2",
      "criado_em": "2026-07-15T01:19:40.897Z",
      "atualizado_em": "2026-07-15T01:19:40.900Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_comparativo_planos = JSON.parse('[{"versao":1,"arvore":{"tipo":"Document","meta":{"template":"comparativo-planos","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Field","props":{"rotulo":"Paciente","valor":"{{comparativoPlanos.pacienteNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Responsável","valor":"{{comparativoPlanos.responsavelNome}}","obrigatorio":true}},{"tipo":"Paragraph","props":{"conteudo":"Elaboramos este comparativo de planos considerando as diferentes necessidades e orçamentos disponíveis."}},{"tipo":"Section","props":{"titulo":"1. Comparativo de Modalidades","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Table","props":{"colunas":[{"chave":"criterio","rotulo":"Modalidade"},{"chave":"basico","rotulo":"Básico (12h Diurno)","alinhamento":"centro"},{"chave":"intermediario","rotulo":"Intermediário (12h + Pernoite)","alinhamento":"centro"},{"chave":"integral","rotulo":"Integral (24h/dia)","alinhamento":"centro"}],"linhas":[{"criterio":"Cobertura","basico":"7h às 19h","intermediario":"7h às 19h + Pernoite","integral":"24 horas"},{"criterio":"Profissional em campo","basico":"1 cuidador","intermediario":"1 diurno + 1 noturno","integral":"Rodízio 12/12h"},{"criterio":"Gestão de escalas","basico":"✓","intermediario":"✓","integral":"✓"},{"criterio":"Cobertura em ausências","basico":"✓","intermediario":"✓","integral":"✓"},{"criterio":"Relatório mensal","basico":"✓","intermediario":"✓","integral":"✓"},{"criterio":"Supervisão de enfermagem","basico":"Quinzenal","intermediario":"Quinzenal","integral":"Semanal"},{"criterio":"Plano Assistencial","basico":"✓","intermediario":"✓","integral":"✓"},{"criterio":"Investimento Mensal","basico":"Consultar","intermediario":"Consultar","integral":"Consultar"}],"variante":"padrao"}}]},{"tipo":"Section","props":{"titulo":"2. Diferenciais Inclusos em Todos os Planos","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"ListBlock","props":{"ordenada":false,"itens":["Seleção criteriosa dos profissionais de cuidado","Treinamento e capacitação contínua da equipe","Coordenação operacional e gestão de coberturas","Canal de comunicação direto com a família","Documentação clínica e registro de evoluções"]}}]},{"tipo":"Section","props":{"titulo":"3. Serviços Complementares","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Table","props":{"colunas":[{"chave":"servico","rotulo":"Serviço"},{"chave":"disponibilidade","rotulo":"Disponibilidade"}],"linhas":[{"servico":"Plantão extra / feriado","disponibilidade":"Sob demanda · valor adicional por plantão"},{"servico":"Acompanhamento em consultas","disponibilidade":"Sob demanda · hora adicional"},{"servico":"Supervisão adicional de enfermagem","disponibilidade":"Sob demanda"},{"servico":"Fisioterapia / fonoaudiologia (parceiros)","disponibilidade":"Sob demanda · orçamento separado"}],"variante":"padrao"}},{"tipo":"Callout","props":{"tipo":"info","conteudo":"Recomendação: após avaliação presencial, nossa enfermeira irá indicar o plano mais adequado às necessidades clínicas e operacionais do(a) paciente {{comparativoPlanos.pacienteNome}}."}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]},"motivo":"registro inicial","autor":"migracao-b13-fase3-batch2","data":"2026-07-15T01:19:40.897Z"}]');
    for (var i = 0; i < historico_r_comparativo_planos.length; i++) {
      var h = historico_r_comparativo_planos[i];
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
    console.log("[B13-fase3-batch2] " + "comparativo-planos" + " criado. registry_id=" + registro.id);
  })();


  // ── carta-negociacao ──────────────────────────────────────────────────────
  (function() {
    var existentes = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "carta-negociacao"', "", 1, 0);
    if (existentes && existentes.length > 0) {
      console.log("[B13-fase3-batch2] " + "carta-negociacao" + " ja existe, ignorando.");
      return;
    }
    var arvore_r_carta_negociacao = JSON.parse('{"tipo":"Document","meta":{"template":"carta-negociacao","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Field","props":{"rotulo":"Destinatário","valor":"{{cartaNegociacao.responsavelNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Responsável pelo(a) paciente","valor":"{{cartaNegociacao.pacienteNome}}","obrigatorio":true}},{"tipo":"Paragraph","props":{"conteudo":"Carta de Condições Especiais de Negociação","alinhamento":"centro"}},{"tipo":"Paragraph","props":{"conteudo":"Em atenção ao nosso entendimento sobre as necessidades do(a) paciente {{cartaNegociacao.pacienteNome}} e ao interesse da família em iniciar os serviços de home care com a {{empresa.nome}}, apresentamos formalmente as condições especiais acordadas:"}},{"tipo":"Section","props":{"titulo":"Condições Especiais Negociadas","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Valor Mensal Acordado","valor":"{{cartaNegociacao.valorMensal}}","tipoDado":"moeda","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Início do Atendimento","valor":"{{cartaNegociacao.dataInicio}}","tipoDado":"data","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Forma de Pagamento","valor":"{{cartaNegociacao.formaCobranca}}"}},{"tipo":"Field","props":{"rotulo":"Dia do Vencimento","valor":"{{cartaNegociacao.diaVencimento}}"}},{"tipo":"Field","props":{"rotulo":"Validade desta Proposta","valor":"30 dias a partir desta data"}}]},{"tipo":"Section","props":{"titulo":"Condições Gerais","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"As condições aqui apresentadas são válidas exclusivamente para a situação específica descrita neste documento e não constituem precedente para outros contratos. O valor acordado será reajustado anualmente pelo IPCA, independente de qualquer condição especial vigente."}}]},{"tipo":"Section","props":{"titulo":"Próximo Passo","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Para formalização, basta confirmar o aceite desta proposta e assinar o Contrato de Prestação de Serviços. Nossa equipe entrará em contato para agendar a implantação."}},{"tipo":"Paragraph","props":{"conteudo":"Agradecemos pela confiança e permanecemos à disposição."}}]},{"tipo":"Section","props":{"titulo":"Assinaturas","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"SignatureBlock","props":{"signatarios":"{{cartaNegociacao.signatarios}}","layoutGrupo":"lado-a-lado"}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]}');
    var componentes_r_carta_negociacao = JSON.parse('[{"nome":"DocFooter","versao":"1.0"},{"nome":"DocHeader","versao":"1.0"},{"nome":"Field","versao":"1.0"},{"nome":"Paragraph","versao":"1.0"},{"nome":"RevisionHistory","versao":"1.0"},{"nome":"Section","versao":"1.0"},{"nome":"SignatureBlock","versao":"1.0"}]');
    var placeholders_r_carta_negociacao = JSON.parse('[{"namespace":"cartaNegociacao","campo":"dataInicio","chave":"cartaNegociacao.dataInicio"},{"namespace":"cartaNegociacao","campo":"diaVencimento","chave":"cartaNegociacao.diaVencimento"},{"namespace":"cartaNegociacao","campo":"formaCobranca","chave":"cartaNegociacao.formaCobranca"},{"namespace":"cartaNegociacao","campo":"pacienteNome","chave":"cartaNegociacao.pacienteNome"},{"namespace":"cartaNegociacao","campo":"responsavelNome","chave":"cartaNegociacao.responsavelNome"},{"namespace":"cartaNegociacao","campo":"signatarios","chave":"cartaNegociacao.signatarios"},{"namespace":"cartaNegociacao","campo":"valorMensal","chave":"cartaNegociacao.valorMensal"},{"namespace":"empresa","campo":"nome","chave":"empresa.nome"}]');
    var permissoes_r_carta_negociacao = JSON.parse('{"visualizar":[],"editar":[],"gerar":[],"publicar":[]}');

    var tplCollection = app.findCollectionByNameOrId("pbc_sdp_templates");
    var registro = new Record(tplCollection, {
      "registry_id": "tpl_carta-negociacao_fc5b9d55-f04e-4ca0-8b42-1f0b9913040b",
      "codigo": "carta-negociacao",
      "nome": "Carta de Negociação",
      "categoria": "proposta",
      "estado": "publicado",
      "versao_atual": 1,
      "versao_dds": "1.0",
      "arvore": arvore_r_carta_negociacao,
      "componentes": componentes_r_carta_negociacao,
      "placeholders": placeholders_r_carta_negociacao,
      "permissoes": permissoes_r_carta_negociacao,
      "autor": "migracao-b13-fase3-batch2",
      "criado_em": "2026-07-15T01:19:40.900Z",
      "atualizado_em": "2026-07-15T01:19:40.901Z"
    });
    app.save(registro);

    var versoesCollection = app.findCollectionByNameOrId("pbc_sdp_tpl_versoes");
    var historico_r_carta_negociacao = JSON.parse('[{"versao":1,"arvore":{"tipo":"Document","meta":{"template":"carta-negociacao","categoria":"proposta","versaoDDS":"1.0"},"filhos":[{"tipo":"DocHeader","props":{"variante":"padrao","mostrarSlogan":false}},{"tipo":"Field","props":{"rotulo":"Destinatário","valor":"{{cartaNegociacao.responsavelNome}}","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Responsável pelo(a) paciente","valor":"{{cartaNegociacao.pacienteNome}}","obrigatorio":true}},{"tipo":"Paragraph","props":{"conteudo":"Carta de Condições Especiais de Negociação","alinhamento":"centro"}},{"tipo":"Paragraph","props":{"conteudo":"Em atenção ao nosso entendimento sobre as necessidades do(a) paciente {{cartaNegociacao.pacienteNome}} e ao interesse da família em iniciar os serviços de home care com a {{empresa.nome}}, apresentamos formalmente as condições especiais acordadas:"}},{"tipo":"Section","props":{"titulo":"Condições Especiais Negociadas","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Field","props":{"rotulo":"Valor Mensal Acordado","valor":"{{cartaNegociacao.valorMensal}}","tipoDado":"moeda","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Início do Atendimento","valor":"{{cartaNegociacao.dataInicio}}","tipoDado":"data","obrigatorio":true}},{"tipo":"Field","props":{"rotulo":"Forma de Pagamento","valor":"{{cartaNegociacao.formaCobranca}}"}},{"tipo":"Field","props":{"rotulo":"Dia do Vencimento","valor":"{{cartaNegociacao.diaVencimento}}"}},{"tipo":"Field","props":{"rotulo":"Validade desta Proposta","valor":"30 dias a partir desta data"}}]},{"tipo":"Section","props":{"titulo":"Condições Gerais","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"As condições aqui apresentadas são válidas exclusivamente para a situação específica descrita neste documento e não constituem precedente para outros contratos. O valor acordado será reajustado anualmente pelo IPCA, independente de qualquer condição especial vigente."}}]},{"tipo":"Section","props":{"titulo":"Próximo Passo","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"Paragraph","props":{"conteudo":"Para formalização, basta confirmar o aceite desta proposta e assinar o Contrato de Prestação de Serviços. Nossa equipe entrará em contato para agendar a implantação."}},{"tipo":"Paragraph","props":{"conteudo":"Agradecemos pela confiança e permanecemos à disposição."}}]},{"tipo":"Section","props":{"titulo":"Assinaturas","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"SignatureBlock","props":{"signatarios":"{{cartaNegociacao.signatarios}}","layoutGrupo":"lado-a-lado"}}]},{"tipo":"Section","props":{"titulo":"Histórico de Revisões","nivel":1,"numerada":false,"quebra":"auto"},"filhos":[{"tipo":"RevisionHistory","props":{}}]},{"tipo":"DocFooter","props":{"mostrarPaginacao":true,"mostrarDadosLegais":true}}]},"motivo":"registro inicial","autor":"migracao-b13-fase3-batch2","data":"2026-07-15T01:19:40.900Z"}]');
    for (var i = 0; i < historico_r_carta_negociacao.length; i++) {
      var h = historico_r_carta_negociacao[i];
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
    console.log("[B13-fase3-batch2] " + "carta-negociacao" + " criado. registry_id=" + registro.id);
  })();

}, (app) => {
  var codigos = ["simulacao-financeira", "orcamento-simplificado", "estudo-comercial", "carta-apresentacao", "escopo-atendimento", "comparativo-planos", "carta-negociacao"];
  for (var i = 0; i < codigos.length; i++) {
    try {
      var achados = app.findRecordsByFilter("pbc_sdp_templates", 'codigo = "' + codigos[i] + '"', "", 1, 0);
      if (achados && achados.length > 0) {
        var alvo = achados[0];
        var versoes = app.findRecordsByFilter("pbc_sdp_tpl_versoes", 'template = "' + alvo.id + '"', "", 200, 0);
        for (var j = 0; j < versoes.length; j++) app.delete(versoes[j]);
        app.delete(alvo);
        console.log("[B13-fase3-batch2] rollback: " + codigos[i] + " removido.");
      }
    } catch (e) {
      console.warn("[B13-fase3-batch2] rollback aviso (" + codigos[i] + "): " + e.message);
    }
  }
});
