/// <reference path="../pb_data/types.d.ts" />
// Sprint Document Studio — Migration 067
// Collection: placeholder_catalog — Catálogo Central de Variáveis do sistema documental
// Cada placeholder possui: namespace, nome, descrição, tipo, origem no DB, exemplo, categorias aplicáveis
migrate((app) => {

  // ─── 1. Criar collection placeholder_catalog ─────────────────────────────
  const collection = new Collection({
    "id": "pbc_ph_catalog",
    "name": "placeholder_catalog",
    "type": "base",
    "system": false,
    "createRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "deleteRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ph_chave` ON `placeholder_catalog` (`chave`)",
      "CREATE INDEX `idx_ph_namespace` ON `placeholder_catalog` (`namespace`)",
      "CREATE INDEX `idx_ph_ativo` ON `placeholder_catalog` (`ativo`)"
    ],
    "fields": [
      { "id": "text_ph_id", "name": "id", "type": "text", "primaryKey": true, "system": true, "required": true, "autogeneratePattern": "[a-z0-9]{15}", "min": 15, "max": 15, "pattern": "^[a-z0-9]+$", "hidden": false, "presentable": false },
      // Chave completa: "EMPRESA.CNPJ", "PACIENTE.NOME", etc.
      { "id": "text_ph_chave", "name": "chave", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "min": 0, "max": 100, "pattern": "", "hidden": false },
      // Grupo de variáveis: EMPRESA, PACIENTE, RESPONSAVEL, CONTRATO, etc.
      { "id": "text_ph_namespace", "name": "namespace", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 50, "pattern": "", "hidden": false },
      // Nome amigável: "Nome Completo", "CPF do Paciente"
      { "id": "text_ph_nome", "name": "nome", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 150, "pattern": "", "hidden": false },
      { "id": "text_ph_descricao", "name": "descricao", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 0, "pattern": "", "hidden": false },
      // Tipo: texto, numero, data, moeda, booleano
      { "id": "select_ph_tipo", "name": "tipo", "type": "select", "required": true, "presentable": false, "system": false, "maxSelect": 1, "values": ["texto", "numero", "data", "moeda", "booleano", "lista"] },
      // Campo de origem no banco: "pacientes.nome", "contratos.valor_mensal"
      { "id": "text_ph_origem", "name": "origem", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 150, "pattern": "", "hidden": false },
      // Valor de exemplo para preview
      { "id": "text_ph_exemplo", "name": "exemplo", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "min": 0, "max": 200, "pattern": "", "hidden": false },
      // JSON array com slugs das categorias onde este placeholder está disponível
      // Ex: ["comercial","contratual","assistencial"]  — vazio = disponível em todos
      { "id": "json_ph_categorias", "name": "categorias_aplicaveis", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000 },
      { "id": "bool_ph_ativo", "name": "ativo", "type": "bool", "required": false, "presentable": false, "system": false, "hidden": false },
      { "id": "autodate_ph_created", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "hidden": false },
      { "id": "autodate_ph_updated", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "hidden": false }
    ]
  });

  try {
    app.save(collection);
  } catch (e) {
    if (e.message && e.message.includes("must be unique")) {
      console.log("[067] placeholder_catalog já existe.");
    } else { throw e; }
  }

  // ─── 2. Seed — Biblioteca completa de placeholders ───────────────────────
  // Formato: [chave, namespace, nome, descricao, tipo, origem, exemplo, categorias]
  // categorias: [] = disponível em todos
  const PLACEHOLDERS = [
    // ── EMPRESA ──────────────────────────────────────────────────────────────
    ["EMPRESA.RAZAO_SOCIAL",    "EMPRESA", "Razão Social",          "Razão social da empresa prestadora",       "texto",  "organization_settings.razao_social",    "Doce Cuidado Home Care LTDA",       []],
    ["EMPRESA.NOME_FANTASIA",   "EMPRESA", "Nome Fantasia",         "Nome fantasia da empresa",                 "texto",  "organization_settings.nome_fantasia",   "Doce Cuidado",                      []],
    ["EMPRESA.CNPJ",            "EMPRESA", "CNPJ",                  "CNPJ formatado da empresa",                "texto",  "organization_settings.cnpj",            "12.345.678/0001-90",                []],
    ["EMPRESA.ENDERECO",        "EMPRESA", "Endereço",              "Endereço completo da empresa",             "texto",  "organization_settings.endereco",        "Rua das Flores, 123, São Paulo/SP", []],
    ["EMPRESA.TELEFONE",        "EMPRESA", "Telefone",              "Telefone principal da empresa",            "texto",  "organization_settings.telefone",        "(11) 99999-0000",                   []],
    ["EMPRESA.EMAIL",           "EMPRESA", "E-mail",                "E-mail institucional da empresa",          "texto",  "organization_settings.email",           "contato@docecuidado.com.br",        []],
    ["EMPRESA.SITE",            "EMPRESA", "Site",                  "Site da empresa",                          "texto",  "organization_settings.site",            "www.docecuidado.com.br",            []],
    ["EMPRESA.RESPONSAVEL",     "EMPRESA", "Responsável Legal",     "Nome do responsável legal pela empresa",   "texto",  "organization_settings.responsavel",     "Ana Maria Silva",                   []],
    ["EMPRESA.CPF_RESPONSAVEL", "EMPRESA", "CPF do Responsável",   "CPF do responsável legal",                 "texto",  "organization_settings.cpf_responsavel", "000.000.000-00",                   []],

    // ── PACIENTE ─────────────────────────────────────────────────────────────
    ["PACIENTE.NOME",           "PACIENTE", "Nome Completo",        "Nome completo do paciente",                "texto",  "pacientes.nome",                       "Maria Aparecida Souza",             []],
    ["PACIENTE.CPF",            "PACIENTE", "CPF",                  "CPF formatado do paciente",                "texto",  "pacientes.cpf",                        "123.456.789-00",                    []],
    ["PACIENTE.RG",             "PACIENTE", "RG",                   "RG do paciente",                           "texto",  "pacientes.rg",                         "12.345.678-9",                      []],
    ["PACIENTE.DATA_NASCIMENTO","PACIENTE", "Data de Nascimento",   "Data de nascimento formatada",             "data",   "pacientes.data_nascimento",            "15/03/1945",                        []],
    ["PACIENTE.IDADE",          "PACIENTE", "Idade",                "Idade calculada em anos",                  "numero", "pacientes.data_nascimento",            "79 anos",                           []],
    ["PACIENTE.SEXO",           "PACIENTE", "Sexo",                 "Sexo do paciente",                         "texto",  "pacientes.sexo",                       "Feminino",                          []],
    ["PACIENTE.ENDERECO",       "PACIENTE", "Endereço",             "Endereço completo do paciente",            "texto",  "pacientes.endereco",                   "Rua das Palmeiras, 45, Apto 32",    []],
    ["PACIENTE.BAIRRO",         "PACIENTE", "Bairro",               "Bairro do paciente",                       "texto",  "pacientes.bairro",                     "Jardim Europa",                     []],
    ["PACIENTE.CIDADE",         "PACIENTE", "Cidade",               "Cidade do paciente",                       "texto",  "pacientes.cidade",                     "São Paulo",                         []],
    ["PACIENTE.CEP",            "PACIENTE", "CEP",                  "CEP do paciente",                          "texto",  "pacientes.cep",                        "01234-567",                         []],
    ["PACIENTE.DIAGNOSTICO",    "PACIENTE", "Diagnóstico",          "Diagnóstico principal do paciente",        "texto",  "pacientes.diagnostico",                "Alzheimer moderado",                ["assistencial"]],
    ["PACIENTE.PLANO_SAUDE",    "PACIENTE", "Plano de Saúde",       "Plano de saúde do paciente",               "texto",  "pacientes.plano_saude",                "Unimed",                            []],

    // ── RESPONSAVEL ──────────────────────────────────────────────────────────
    ["RESPONSAVEL.NOME",        "RESPONSAVEL", "Nome Completo",     "Nome completo do responsável",             "texto",  "pacientes.responsavel_nome",           "Carlos Alberto Souza",              []],
    ["RESPONSAVEL.CPF",         "RESPONSAVEL", "CPF",               "CPF do responsável",                       "texto",  "pacientes.responsavel_cpf",            "987.654.321-00",                    []],
    ["RESPONSAVEL.RG",          "RESPONSAVEL", "RG",                "RG do responsável",                        "texto",  "pacientes.responsavel_rg",             "98.765.432-1",                      []],
    ["RESPONSAVEL.TELEFONE",    "RESPONSAVEL", "Telefone",          "Telefone do responsável",                  "texto",  "pacientes.responsavel_telefone",       "(11) 98888-0000",                   []],
    ["RESPONSAVEL.EMAIL",       "RESPONSAVEL", "E-mail",            "E-mail do responsável",                    "texto",  "pacientes.responsavel_email",          "carlos.souza@email.com",            []],
    ["RESPONSAVEL.PARENTESCO",  "RESPONSAVEL", "Parentesco",        "Grau de parentesco com o paciente",        "texto",  "pacientes.responsavel_parentesco",     "Filho",                             []],
    ["RESPONSAVEL.ENDERECO",    "RESPONSAVEL", "Endereço",          "Endereço do responsável",                  "texto",  "pacientes.responsavel_endereco",       "Rua dos Ipês, 200, São Paulo/SP",   []],

    // ── RESP. FINANCEIRO ─────────────────────────────────────────────────────
    ["RESP_FINANCEIRO.NOME",    "RESP_FINANCEIRO", "Nome",          "Nome do responsável financeiro",           "texto",  "contratos.responsavel_financeiro",     "Carlos Alberto Souza",              ["contratual","financeiro"]],
    ["RESP_FINANCEIRO.CPF",     "RESP_FINANCEIRO", "CPF",           "CPF do responsável financeiro",            "texto",  "contratos.cpf_responsavel_financeiro", "987.654.321-00",                   ["contratual","financeiro"]],

    // ── CONTRATO ─────────────────────────────────────────────────────────────
    ["CONTRATO.NUMERO",         "CONTRATO", "Número",               "Número sequencial do contrato",            "texto",  "contratos.numero",                     "CTR-2026-00015",                    ["contratual"]],
    ["CONTRATO.DATA_INICIO",    "CONTRATO", "Data de Início",       "Data de início do contrato",               "data",   "contratos.data_inicio",                "01/07/2026",                        ["contratual"]],
    ["CONTRATO.DATA_FIM",       "CONTRATO", "Data de Fim",          "Data de término do contrato",              "data",   "contratos.data_fim",                   "01/07/2027",                        ["contratual"]],
    ["CONTRATO.VALOR_MENSAL",   "CONTRATO", "Valor Mensal",         "Valor mensal do contrato formatado em R$", "moeda",  "contratos.valor_mensal",               "R$ 8.500,00",                       ["contratual","financeiro"]],
    ["CONTRATO.VALOR_DIARIO",   "CONTRATO", "Valor Diário",         "Valor diário do contrato formatado em R$", "moeda",  "contratos.valor_diario",               "R$ 283,33",                         ["contratual","financeiro"]],
    ["CONTRATO.FORMA_COBRANCA", "CONTRATO", "Forma de Cobrança",    "Forma de cobrança (mensal, quinzenal…)",   "texto",  "contratos.forma_cobranca",             "Mensal",                            ["contratual","financeiro"]],
    ["CONTRATO.DIA_VENCIMENTO", "CONTRATO", "Dia de Vencimento",    "Dia do mês do vencimento",                 "numero", "contratos.dia_vencimento",             "10",                                ["contratual","financeiro"]],
    ["CONTRATO.TIPO_SERVICO",   "CONTRATO", "Tipo de Serviço",      "Tipo do serviço contratado",               "texto",  "contratos.tipo_servico",               "Cuidados 12 horas diurno",          ["contratual"]],
    ["CONTRATO.CARGA_HORARIA",  "CONTRATO", "Carga Horária",        "Carga horária do atendimento",             "texto",  "contratos.carga_horaria",              "12 horas/dia",                      ["contratual","assistencial"]],
    ["CONTRATO.PLANTOES_MES",   "CONTRATO", "Plantões por Mês",     "Quantidade de plantões mensais",           "numero", "contratos.plantoes_mes",               "30",                                ["contratual","financeiro"]],
    ["CONTRATO.STATUS",         "CONTRATO", "Status",               "Status atual do contrato",                 "texto",  "contratos.status",                     "Ativo",                             ["contratual"]],

    // ── PROPOSTA ─────────────────────────────────────────────────────────────
    ["PROPOSTA.NUMERO",         "PROPOSTA", "Número",               "Número da proposta",                       "texto",  "propostas.numero",                     "PRP-2026-00108",                    ["comercial"]],
    ["PROPOSTA.DATA",           "PROPOSTA", "Data da Proposta",     "Data de emissão da proposta",              "data",   "propostas.created",                    "01/07/2026",                        ["comercial"]],
    ["PROPOSTA.VALIDADE",       "PROPOSTA", "Validade",             "Data de validade da proposta",             "data",   "propostas.validade",                   "31/07/2026",                        ["comercial"]],
    ["PROPOSTA.VALOR_TOTAL",    "PROPOSTA", "Valor Total",          "Valor total da proposta",                  "moeda",  "propostas.valor_total",                "R$ 8.500,00",                       ["comercial"]],

    // ── PROFISSIONAL ─────────────────────────────────────────────────────────
    ["PROFISSIONAL.NOME",       "PROFISSIONAL", "Nome",             "Nome completo do profissional",            "texto",  "cuidadoras.nome",                      "Joana da Silva Santos",             ["assistencial","rh"]],
    ["PROFISSIONAL.CPF",        "PROFISSIONAL", "CPF",              "CPF do profissional",                      "texto",  "cuidadoras.cpf",                       "111.222.333-44",                    ["rh"]],
    ["PROFISSIONAL.COREN",      "PROFISSIONAL", "COREN",            "Número do COREN (enfermeiros)",            "texto",  "cuidadoras.coren",                     "COREN-SP 123456",                   ["assistencial"]],
    ["PROFISSIONAL.FUNCAO",     "PROFISSIONAL", "Função",           "Função/cargo do profissional",             "texto",  "cuidadoras.funcao",                    "Técnico em Enfermagem",             ["assistencial","rh"]],
    ["PROFISSIONAL.TELEFONE",   "PROFISSIONAL", "Telefone",         "Telefone do profissional",                 "texto",  "cuidadoras.telefone",                  "(11) 97777-0000",                   ["rh"]],

    // ── ENFERMEIRO RESPONSAVEL ───────────────────────────────────────────────
    ["ENFERMEIRO.NOME",         "ENFERMEIRO", "Nome do Enfermeiro", "Nome do enfermeiro responsável técnico",   "texto",  "organization_settings.enfermeiro_resp", "Dra. Beatriz Lima",                ["assistencial","contratual"]],
    ["ENFERMEIRO.COREN",        "ENFERMEIRO", "COREN Responsável",  "COREN do enfermeiro responsável",         "texto",  "organization_settings.coren_resp",      "COREN-SP 654321",                  ["assistencial","contratual"]],

    // ── DOCUMENTO ────────────────────────────────────────────────────────────
    ["DOCUMENTO.NUMERO",        "DOCUMENTO", "Número do Documento", "Número sequencial do documento gerado",   "texto",  "documentos_gerados.numero",            "DOC-2026-00452",                    []],
    ["DOCUMENTO.DATA_EMISSAO",  "DOCUMENTO", "Data de Emissão",     "Data de emissão do documento",            "data",   "documentos_gerados.created",           "10/07/2026",                        []],
    ["DOCUMENTO.VERSAO",        "DOCUMENTO", "Versão",              "Versão do documento",                      "texto",  "documentos_gerados.versao",            "1.0",                               []],
    ["DOCUMENTO.STATUS",        "DOCUMENTO", "Status",              "Status atual do documento",                "texto",  "documentos_gerados.status",            "Emitido",                           []],

    // ── DATA / TEMPO ─────────────────────────────────────────────────────────
    ["DATA.HOJE",               "DATA", "Data de Hoje",            "Data atual no momento da geração",          "data",   "_computed",                            "10/07/2026",                        []],
    ["DATA.HOJE_EXTENSO",       "DATA", "Data por Extenso",        "Data atual por extenso",                    "texto",  "_computed",                            "dez de julho de dois mil e vinte e seis", []],
    ["DATA.MES_ANO",            "DATA", "Mês e Ano",               "Mês e ano atuais",                          "texto",  "_computed",                            "Julho/2026",                        []],
    ["DATA.ANO",                "DATA", "Ano",                     "Ano atual",                                 "numero", "_computed",                            "2026",                              []],
  ];

  const col = app.findCollectionByNameOrId("pbc_ph_catalog");
  let criados = 0;

  for (const [chave, namespace, nome, descricao, tipo, origem, exemplo, categorias] of PLACEHOLDERS) {
    try {
      const existentes = app.findRecordsByFilter("pbc_ph_catalog", `chave = "${chave}"`, "", 1, 0);
      if (existentes && existentes.length > 0) { continue; }
      const r = new Record(col);
      r.set("chave",                chave);
      r.set("namespace",            namespace);
      r.set("nome",                 nome);
      r.set("descricao",            descricao);
      r.set("tipo",                 tipo);
      r.set("origem",               origem);
      r.set("exemplo",              exemplo);
      r.set("categorias_aplicaveis", JSON.stringify(categorias));
      r.set("ativo",                true);
      app.save(r);
      criados++;
    } catch (e) { console.error(`[067] Erro '${chave}':`, e.message); }
  }

  console.log(`[067] Concluída — ${criados} placeholders criados no catálogo.`);

}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("pbc_ph_catalog")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
