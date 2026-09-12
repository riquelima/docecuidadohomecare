/// <reference path="../pb_data/types.d.ts" />
// Sprint 9 — Seed do Template Oficial de Contrato
//
// Cria o template padrão de Contrato de Prestação de Serviços de Home Care
// na collection 'templates'. Idempotente — não cria se já existir.
//
// Placeholders cobertos:
//   empresa.*          — dados da empresa contratada
//   paciente.*         — dados do paciente
//   responsavel.*      — responsável pelo paciente (derivado do cadastro)
//   responsavel_financeiro.* — responsável financeiro (cliente_pagador)
//   contrato.*         — dados do contrato (numero, vigencia, tipo_servico, etc.)
//   valores.*          — valores formatados em BRL (derivado do contrato)
//   data.*             — data de geração do documento
migrate((app) => {
  const NOME_TEMPLATE = "Contrato de Prestação de Serviços — Padrão";

  // ── Idempotência — não criar se já existir ────────────────────────────────
  // O limite do campo conteudo é corrigido na migration 1782211000 (executada antes desta).
  try {
    const templates = app.findCollectionByNameOrId("pbc_doc_templates");
    const existentes = app.findRecordsByFilter(
      "pbc_doc_templates",
      `nome = "${NOME_TEMPLATE}"`,
      "",  // sort
      1,   // limit
      0    // offset
    );
    if (existentes && existentes.length > 0) {
      console.log("[022-seed-template] Template oficial já existe. Ignorando.");
      return;
    }
  } catch (e) {
    // collection pode não existir ainda se migrations rodam fora de ordem
    console.warn("[022-seed-template] Erro ao verificar existência do template:", e.message);
  }

  const conteudo = `<div style="font-family: 'Arial', sans-serif; max-width: 820px; margin: 0 auto; padding: 48px 40px; color: #1a1a1a; line-height: 1.6;">

  <!-- CABEÇALHO -->
  <div style="text-align: center; margin-bottom: 36px; padding-bottom: 16px; border-bottom: 3px double #333;">
    <h1 style="font-size: 22px; font-weight: bold; margin: 0 0 4px 0; letter-spacing: 1px;">{{empresa.nome}}</h1>
    <p style="color: #555; margin: 2px 0; font-size: 13px;">CNPJ: {{empresa.cnpj}}</p>
    <p style="color: #555; margin: 2px 0; font-size: 13px;">{{empresa.endereco}}</p>
    <p style="color: #555; margin: 2px 0; font-size: 13px;">Tel: {{empresa.telefone}} | E-mail: {{empresa.email}}</p>
  </div>

  <!-- TÍTULO DO DOCUMENTO -->
  <div style="text-align: center; margin-bottom: 28px;">
    <h2 style="font-size: 17px; font-weight: bold; letter-spacing: 2px; text-transform: uppercase; margin: 0 0 6px 0;">
      CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE HOME CARE
    </h2>
    <p style="color: #666; font-size: 13px; margin: 0;">
      Contrato N.º <strong>{{contrato.numero}}</strong> &nbsp;|&nbsp; Emitido em <strong>{{data.hoje}}</strong>
    </p>
  </div>

  <p style="margin-bottom: 20px;">
    As partes abaixo identificadas celebram o presente <strong>Contrato de Prestação de Serviços de Home Care</strong>,
    regido pelas cláusulas e condições a seguir estabelecidas, que reciprocamente aceitam e se obrigam a cumprir.
  </p>

  <!-- PARTES -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">IDENTIFICAÇÃO DAS PARTES</h3>

  <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px;">
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; width: 38%;">CONTRATADA</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{empresa.nome}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">CNPJ</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{empresa.cnpj}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">CONTRATANTE</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;"><strong>{{responsavel.nome}}</strong></td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">CPF do Contratante</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{responsavel.cpf}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Telefone / WhatsApp</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{responsavel.telefone}} &nbsp;/&nbsp; {{responsavel.whatsapp}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">E-mail</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{responsavel.email}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Parentesco com o Paciente</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{responsavel.parentesco}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f9ebe8; font-weight: bold;">RESPONSÁVEL FINANCEIRO</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;"><strong>{{responsavel_financeiro.nome}}</strong></td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f9ebe8; font-weight: bold;">CPF do Responsável Financeiro</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{responsavel_financeiro.cpf}}</td>
    </tr>
  </table>

  <!-- DADOS DO PACIENTE -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">DADOS DO PACIENTE</h3>

  <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px;">
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; width: 38%;">Nome Completo</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;"><strong>{{paciente.nome}}</strong></td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Data de Nascimento</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{paciente.data_nascimento}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">CPF</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{paciente.cpf}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Diagnóstico / CID</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{paciente.diagnostico}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Modalidade de Atendimento</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{paciente.tipo_atendimento}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Endereço do Atendimento</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{paciente.endereco}}</td>
    </tr>
  </table>

  <!-- CLÁUSULA 1 — OBJETO -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">CLÁUSULA 1ª — OBJETO DO CONTRATO</h3>
  <p style="font-size: 13px;">
    O presente contrato tem por objeto a prestação de serviços de <strong>{{contrato.tipo_servico}}</strong>,
    nas condições especificadas a seguir:
  </p>
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px;">
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; width: 38%;">Carga Horária</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{contrato.carga_horaria}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Plantões por Mês</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{contrato.plantoes_mes}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Profissional Responsável</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{contrato.profissional_responsavel}}</td>
    </tr>
  </table>

  <!-- CLÁUSULA 2 — VIGÊNCIA -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">CLÁUSULA 2ª — VIGÊNCIA</h3>
  <p style="font-size: 13px;">
    O presente contrato terá vigência de <strong>{{contrato.vigencia_inicio}}</strong> a <strong>{{contrato.vigencia_fim}}</strong>,
    podendo ser renovado mediante acordo entre as partes.
  </p>

  <!-- CLÁUSULA 3 — VALORES -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">CLÁUSULA 3ª — VALORES E FORMA DE PAGAMENTO</h3>
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px;">
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold; width: 38%;">Valor Mensal</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd; font-size: 15px;"><strong>{{valores.mensal_formatado}}</strong></td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Valor Diário Equivalente</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{valores.diario_formatado}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Forma de Cobrança</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">{{valores.forma_cobranca_label}}</td>
    </tr>
    <tr>
      <td style="padding: 7px 10px; border: 1px solid #ddd; background: #f8f8f8; font-weight: bold;">Dia de Vencimento</td>
      <td style="padding: 7px 10px; border: 1px solid #ddd;">Todo dia <strong>{{valores.dia_vencimento}}</strong> de cada mês</td>
    </tr>
  </table>
  <p style="font-size: 13px;">
    O pagamento deverá ser efetuado por transferência bancária, boleto ou outro meio previamente acordado entre as partes.
    O atraso superior a 5 (cinco) dias úteis sujeitará ao pagamento de multa de 2% e juros de 1% ao mês.
  </p>

  <!-- CLÁUSULA 4 — OBRIGAÇÕES DA CONTRATADA -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">CLÁUSULA 4ª — OBRIGAÇÕES DA CONTRATADA</h3>
  <p style="font-size: 13px;">A <strong>{{empresa.nome}}</strong> se compromete a:</p>
  <ol style="font-size: 13px; padding-left: 20px;">
    <li>Prestar os serviços de home care com qualidade, segurança e respeito à dignidade do paciente;</li>
    <li>Disponibilizar profissionais habilitados, treinados e devidamente documentados;</li>
    <li>Manter sigilo absoluto sobre as informações do paciente, da família e do domicílio;</li>
    <li>Comunicar previamente qualquer substituição de profissional, sempre que possível;</li>
    <li>Garantir cobertura para o horário contratado, mesmo em casos de ausência da cuidadora titular;</li>
    <li>Manter canal de comunicação ativo para atendimento de urgências e solicitações da família.</li>
  </ol>

  <!-- CLÁUSULA 5 — OBRIGAÇÕES DO CONTRATANTE -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">CLÁUSULA 5ª — OBRIGAÇÕES DO CONTRATANTE</h3>
  <ol style="font-size: 13px; padding-left: 20px;">
    <li>Efetuar os pagamentos nos prazos e formas estabelecidos neste contrato;</li>
    <li>Garantir condições adequadas, seguras e dignas de trabalho para o profissional;</li>
    <li>Informar previamente sobre viagens, internações ou qualquer alteração de rotina;</li>
    <li>Comunicar cancelamentos com antecedência mínima de 48 (quarenta e oito) horas;</li>
    <li>Não solicitar ao profissional tarefas alheias ao escopo contratado;</li>
    <li>Manter o ambiente do atendimento em condições de higiene e segurança.</li>
  </ol>

  <!-- CLÁUSULA 6 — SUBSTITUIÇÕES -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">CLÁUSULA 6ª — SUBSTITUIÇÕES E COBERTURAS</h3>
  <p style="font-size: 13px;">
    A <strong>{{empresa.nome}}</strong> se compromete a providenciar profissional substituto em caso de falta, doença ou
    impedimento da cuidadora titular, garantindo a continuidade do atendimento. Cancelamentos sem aviso prévio de 48h
    pelo CONTRATANTE implicarão cobrança do valor proporcional do plantão.
  </p>

  <!-- CLÁUSULA 7 — RESCISÃO -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">CLÁUSULA 7ª — RESCISÃO CONTRATUAL</h3>
  <p style="font-size: 13px;">
    O presente contrato poderá ser rescindido por qualquer das partes mediante comunicação por escrito com antecedência
    mínima de 30 (trinta) dias. Em caso de inadimplência superior a 15 (quinze) dias, a CONTRATADA poderá rescindir
    imediatamente, sem ônus. A rescisão imotivada antes do término da vigência pelo CONTRATANTE implicará multa
    rescisória equivalente a 30% do valor do mês vigente.
  </p>

  <!-- CLÁUSULA 8 — LGPD -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">CLÁUSULA 8ª — PROTEÇÃO DE DADOS (LGPD)</h3>
  <p style="font-size: 13px;">
    Em conformidade com a Lei nº 13.709/2018 (LGPD), os dados pessoais do paciente e do contratante serão tratados
    exclusivamente para fins de prestação dos serviços contratados, não sendo compartilhados com terceiros sem
    consentimento expresso.
  </p>

  <!-- CLÁUSULA 9 — FORO -->
  <h3 style="font-size: 15px; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin-top: 28px;">CLÁUSULA 9ª — FORO E DISPOSIÇÕES GERAIS</h3>
  <p style="font-size: 13px;">
    As partes elegem o foro desta cidade como competente para dirimir quaisquer questões oriundas deste contrato,
    com renúncia a qualquer outro, por mais privilegiado que seja. Os casos omissos serão regidos pelo Código Civil
    Brasileiro.
  </p>

  <!-- ASSINATURAS -->
  <p style="font-size: 13px; margin-top: 28px;">
    E, por estarem de pleno acordo com os termos acima, as partes assinam o presente instrumento em 2 (duas) vias de
    igual teor e forma, na data abaixo indicada.
  </p>

  <p style="font-size: 13px; margin-top: 16px;">
    <strong>Local e Data:</strong> _________________________________, {{data.hoje_extenso}}.
  </p>

  <div style="display: flex; justify-content: space-between; margin-top: 64px; gap: 40px;">
    <div style="text-align: center; flex: 1;">
      <div style="border-top: 1px solid #333; padding-top: 8px; margin-top: 48px;">
        <p style="margin: 0; font-weight: bold; font-size: 13px;">{{empresa.nome}}</p>
        <p style="margin: 2px 0; color: #555; font-size: 12px;">CONTRATADA</p>
      </div>
    </div>
    <div style="text-align: center; flex: 1;">
      <div style="border-top: 1px solid #333; padding-top: 8px; margin-top: 48px;">
        <p style="margin: 0; font-weight: bold; font-size: 13px;">{{responsavel.nome}}</p>
        <p style="margin: 2px 0; color: #555; font-size: 12px;">CPF: {{responsavel.cpf}}</p>
        <p style="margin: 2px 0; color: #555; font-size: 12px;">CONTRATANTE</p>
      </div>
    </div>
    <div style="text-align: center; flex: 1;">
      <div style="border-top: 1px solid #333; padding-top: 8px; margin-top: 48px;">
        <p style="margin: 0; font-weight: bold; font-size: 13px;">{{responsavel_financeiro.nome}}</p>
        <p style="margin: 2px 0; color: #555; font-size: 12px;">CPF: {{responsavel_financeiro.cpf}}</p>
        <p style="margin: 2px 0; color: #555; font-size: 12px;">RESPONSÁVEL FINANCEIRO</p>
      </div>
    </div>
  </div>

  <!-- TESTEMUNHAS -->
  <div style="display: flex; justify-content: space-between; margin-top: 56px; gap: 40px;">
    <div style="text-align: center; flex: 1;">
      <div style="border-top: 1px solid #999; padding-top: 8px; margin-top: 48px;">
        <p style="margin: 0; color: #555; font-size: 12px;">Testemunha 1</p>
        <p style="margin: 2px 0; color: #555; font-size: 12px;">CPF: ___________________</p>
      </div>
    </div>
    <div style="text-align: center; flex: 1;">
      <div style="border-top: 1px solid #999; padding-top: 8px; margin-top: 48px;">
        <p style="margin: 0; color: #555; font-size: 12px;">Testemunha 2</p>
        <p style="margin: 2px 0; color: #555; font-size: 12px;">CPF: ___________________</p>
      </div>
    </div>
  </div>

  <!-- RODAPÉ -->
  <p style="margin-top: 40px; font-size: 10px; color: #aaa; text-align: center; border-top: 1px solid #eee; padding-top: 12px;">
    Documento gerado em {{data.hoje}} pelo sistema {{empresa.nome}} &nbsp;|&nbsp; Contrato N.º {{contrato.numero}} &nbsp;|&nbsp; Versão {{data.iso}}
  </p>

</div>`;

  const placeholders = [
    "empresa.nome", "empresa.cnpj", "empresa.endereco", "empresa.telefone", "empresa.email",
    "paciente.nome", "paciente.data_nascimento", "paciente.cpf", "paciente.diagnostico",
    "paciente.tipo_atendimento", "paciente.endereco",
    "responsavel.nome", "responsavel.cpf", "responsavel.telefone", "responsavel.whatsapp",
    "responsavel.email", "responsavel.parentesco",
    "responsavel_financeiro.nome", "responsavel_financeiro.cpf",
    "contrato.numero", "contrato.vigencia_inicio", "contrato.vigencia_fim",
    "contrato.tipo_servico", "contrato.carga_horaria", "contrato.plantoes_mes",
    "contrato.profissional_responsavel",
    "valores.mensal_formatado", "valores.diario_formatado",
    "valores.forma_cobranca_label", "valores.dia_vencimento",
    "data.hoje", "data.hoje_extenso", "data.iso"
  ];

  // ── Log de diagnóstico antes do save ─────────────────────────────────────
  const templateLength = conteudo.length;
  console.log("[022-seed-template] Template length: " + templateLength + " caracteres.");

  try {
    const colLog = app.findCollectionByNameOrId("pbc_doc_templates");
    const campoLog = colLog.fields.getByName("conteudo");
    if (campoLog) {
      console.log("[022-seed-template] Campo 'conteudo' schema antes do save:");
      console.log("  type:     " + campoLog.type());
      console.log("  required: " + campoLog.required);
      console.log("  min:      " + campoLog.min);
      console.log("  max:      " + campoLog.max + " (0 = PocketBase aplica default 5000)");
    }
  } catch (e) {
    console.warn("[022-seed-template] Aviso ao inspecionar schema:", e.message);
  }

  const record = new Record(app.findCollectionByNameOrId("pbc_doc_templates"), {
    "nome":              NOME_TEMPLATE,
    "descricao":         "Template oficial de contrato de prestação de serviços de home care. Inclui cláusulas completas: objeto, vigência, valores, obrigações, substituições, rescisão, LGPD e assinaturas.",
    "categoria":         "contrato",
    "conteudo":          conteudo,
    "placeholders_usados": JSON.stringify(placeholders),
    "ativo":             true,
    "versao":            1
  });

  try {
    app.save(record);
    console.log("[022-seed-template] Template \"" + NOME_TEMPLATE + "\" criado com sucesso. ID: " + record.id);
  } catch (e) {
    console.error("[022-seed-template] Erro ao criar template:", e.message);
    throw e;
  }

}, (app) => {
  // Rollback: remover o template criado por este seed
  const NOME_TEMPLATE_RB = "Contrato de Presta\u00e7\u00e3o de Servi\u00e7os \u2014 Padr\u00e3o";
  try {
    const existentes = app.findRecordsByFilter(
      "pbc_doc_templates",
      "nome = \"" + NOME_TEMPLATE_RB + "\"",
      "",
      1,
      0
    );
    if (existentes && existentes.length > 0) {
      app.delete(existentes[0]);
      console.log("[022-seed-template] Rollback: template removido.");
    }
  } catch (e) {
    console.warn("[022-seed-template] Rollback: aviso:", e.message);
  }
});
