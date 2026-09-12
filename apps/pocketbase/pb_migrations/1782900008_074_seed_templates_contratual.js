/// <reference path="../pb_data/types.d.ts" />
// Sprint Document Studio — Fase 2 — Migration 074
// Templates CONTRATUAL: Distrato, Renovação, Reajuste, Suspensão, Retorno, Termo Responsabilidade, Procuração
// (Contrato PSS, Aditivo já existem nas migrations 070 e 071)
migrate((app) => {

  function getCatId(slug) {
    try {
      const r = app.findRecordsByFilter("pbc_cat_documento", `slug = "${slug}"`, "", 1, 0);
      return r && r.length > 0 ? r[0].id : null;
    } catch { return null; }
  }

  function getLayoutPadrao() {
    try {
      const r = app.findRecordsByFilter("pbc_doc_layouts", `padrao = true`, "", 1, 0);
      return r && r.length > 0 ? r[0].id : null;
    } catch { return null; }
  }

  function seedTemplate(dados) {
    try {
      const existentes = app.findRecordsByFilter(
        "templates", `nome = "${dados.nome.replace(/"/g, '\\"')}"`, "", 1, 0
      );
      if (existentes && existentes.length > 0) {
        console.log(`[074] Template '${dados.nome}' já existe — ignorando.`);
        return;
      }
      const col = app.findCollectionByNameOrId("pbc_doc_templates");
      const r = new Record(col);
      r.set("nome",         dados.nome);
      r.set("descricao",    dados.descricao || "");
      r.set("categoria",    dados.cat_legado || "contrato");
      r.set("categoria_id", dados.categoria_id || null);
      r.set("layout_id",    dados.layout_id   || null);
      r.set("conteudo",     dados.conteudo);
      r.set("ativo",        true);
      r.set("versao",       1);
      r.set("placeholders_usados", JSON.stringify(dados.placeholders || []));
      app.save(r);
      console.log(`[074] ✓ '${dados.nome}'`);
    } catch (e) {
      console.error(`[074] Erro '${dados.nome}':`, e.message);
    }
  }

  const catContratual = getCatId("contratual");
  const layoutId      = getLayoutPadrao();

  // ══════════════════════════════════════════════════════════════════════════════
  // 1. DISTRATO
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Distrato Contratual",
    descricao: "Termo de distrato e encerramento de contrato de prestação de serviços de home care.",
    cat_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","RESPONSAVEL.CPF","PACIENTE.NOME","CONTRATO.NUMERO","CONTRATO.DATA_INICIO","EMPRESA.RAZAO_SOCIAL","EMPRESA.CNPJ","DATA.HOJE_EXTENSO","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">DISTRATO DE CONTRATO DE PRESTAÇÃO DE SERVIÇOS</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Referente ao Contrato n.º {{CONTRATO.NUMERO}}</p>

<p>Pelo presente instrumento particular, de um lado:</p>

<p><strong>PRESTADORA:</strong> {{EMPRESA.RAZAO_SOCIAL}}, CNPJ n.º {{EMPRESA.CNPJ}}, doravante denominada <strong>DOCE CUIDADO HOME CARE</strong>;</p>

<p><strong>CONTRATANTE:</strong> {{RESPONSAVEL.NOME}}, CPF n.º {{RESPONSAVEL.CPF}}, responsável pelo(a) paciente <strong>{{PACIENTE.NOME}}</strong>;</p>

<p>As partes acima identificadas têm entre si, justa e acordada, a rescisão amigável do Contrato de Prestação de Serviços n.º <strong>{{CONTRATO.NUMERO}}</strong>, firmado em <strong>{{CONTRATO.DATA_INICIO}}</strong>, nos termos a seguir:</p>

<h2>I. DO OBJETO</h2>
<p>As partes resolvem, de comum acordo e sem litigiosidade, rescindir o contrato supracitado, que tinha como objeto a intermediação de profissionais de home care para atendimento domiciliar do(a) paciente <strong>{{PACIENTE.NOME}}</strong>.</p>

<h2>II. DA DATA DE ENCERRAMENTO</h2>
<p>Fica estabelecido que os serviços serão encerrados na data de <strong>{{DATA.HOJE}}</strong>, a partir da qual cessam todos os direitos e obrigações decorrentes do referido contrato, exceto aquelas expressamente ressalvadas neste instrumento.</p>

<h2>III. DAS OBRIGAÇÕES PENDENTES</h2>
<p>A CONTRATANTE declara que todos os valores relativos aos serviços prestados até a presente data estão devidamente quitados, não restando qualquer débito pendente, salvo os expressamente descritos abaixo:</p>
<div class="info-box">Não há débitos pendentes entre as partes, declarando-se plena quitação mútua.</div>

<h2>IV. DA DEVOLUÇÃO DE MATERIAIS</h2>
<p>Eventuais materiais, equipamentos ou documentos de propriedade de qualquer das partes deverão ser devolvidos em até 5 (cinco) dias úteis contados desta data.</p>

<h2>V. DA DECLARAÇÃO DE QUITAÇÃO</h2>
<p>Rescindido o contrato nos termos acima, as partes declaram-se mutuamente quites e nada mais têm a reclamar uma da outra a qualquer título, seja no presente ou no futuro, dando-se plena, geral e irrevogável quitação.</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{RESPONSAVEL.CPF}}<br>Contratante</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Prestadora</span></div>
  </div>
</div>

<table style="width:100%;margin-top:32px;">
  <tr>
    <td style="width:50%;padding-right:16px;vertical-align:top;">
      <p style="border-top:1px solid #374151;padding-top:8px;margin:0;font-size:12px;">Testemunha 1:<br>Nome: ___________________________<br>CPF: ___________________________</p>
    </td>
    <td style="width:50%;padding-left:16px;vertical-align:top;">
      <p style="border-top:1px solid #374151;padding-top:8px;margin:0;font-size:12px;">Testemunha 2:<br>Nome: ___________________________<br>CPF: ___________________________</p>
    </td>
  </tr>
</table>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 2. RENOVAÇÃO CONTRATUAL
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Renovação Contratual",
    descricao: "Termo de renovação do contrato de prestação de serviços de home care.",
    cat_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","RESPONSAVEL.CPF","PACIENTE.NOME","CONTRATO.NUMERO","CONTRATO.DATA_INICIO","CONTRATO.DATA_FIM","CONTRATO.VALOR_MENSAL","EMPRESA.RAZAO_SOCIAL","EMPRESA.CNPJ","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO DE RENOVAÇÃO CONTRATUAL</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Referente ao Contrato n.º {{CONTRATO.NUMERO}}</p>

<p>Pelo presente instrumento particular, as partes abaixo qualificadas acordam a renovação do contrato original:</p>

<p><strong>PRESTADORA:</strong> {{EMPRESA.RAZAO_SOCIAL}}, CNPJ n.º {{EMPRESA.CNPJ}}, doravante denominada <strong>DOCE CUIDADO HOME CARE</strong>.</p>

<p><strong>CONTRATANTE:</strong> {{RESPONSAVEL.NOME}}, CPF n.º {{RESPONSAVEL.CPF}}, responsável pelo(a) paciente <strong>{{PACIENTE.NOME}}</strong>.</p>

<h2>I. DO CONTRATO ORIGINAL</h2>
<p>O contrato n.º <strong>{{CONTRATO.NUMERO}}</strong>, firmado em <strong>{{CONTRATO.DATA_INICIO}}</strong>, com vencimento em <strong>{{CONTRATO.DATA_FIM}}</strong>, é objeto da presente renovação.</p>

<h2>II. DA RENOVAÇÃO</h2>
<p>As partes resolvem renovar o contrato acima por mais <strong>12 (doze) meses</strong>, a partir de {{CONTRATO.DATA_FIM}}, mantendo-se todas as demais cláusulas e condições do contrato original, exceto as aqui expressamente alteradas.</p>

<h2>III. DOS VALORES RENOVADOS</h2>
<table>
  <tr><th style="width:50%">Item</th><th>Valor Atualizado</th></tr>
  <tr><td>Valor Mensal dos Serviços</td><td><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td></tr>
  <tr><td>Dia de Vencimento</td><td>Dia {{CONTRATO.DIA_VENCIMENTO}} de cada mês</td></tr>
  <tr><td>Forma de Cobrança</td><td>{{CONTRATO.FORMA_COBRANCA}}</td></tr>
</table>

<h2>IV. DO REAJUSTE</h2>
<p>O valor aqui estabelecido já contempla o reajuste anual pelo índice IPCA aplicado sobre o período anterior. A próxima atualização ocorrerá após 12 (doze) meses da data de renovação.</p>

<h2>V. DAS DEMAIS CONDIÇÕES</h2>
<p>Permanecem inalteradas todas as demais cláusulas e condições do Contrato de Prestação de Serviços original n.º {{CONTRATO.NUMERO}}, passando este Termo a fazer parte integrante do referido instrumento.</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{RESPONSAVEL.CPF}}<br>Contratante</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Prestadora</span></div>
  </div>
</div>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 3. REAJUSTE CONTRATUAL
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Reajuste Contratual",
    descricao: "Comunicado formal de reajuste de valores contratuais com base no IPCA.",
    cat_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","PACIENTE.NOME","CONTRATO.NUMERO","CONTRATO.VALOR_MENSAL","EMPRESA.NOME_FANTASIA","DATA.HOJE_EXTENSO"],
    conteudo: `<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<p style="margin-top:24px;"><strong>Sr(a). {{RESPONSAVEL.NOME}}</strong><br>Responsável pelo(a) paciente: <strong>{{PACIENTE.NOME}}</strong><br>Contrato n.º {{CONTRATO.NUMERO}}</p>

<h1 style="font-size:18px;font-weight:700;margin:32px 0 16px 0;">COMUNICADO DE REAJUSTE CONTRATUAL</h1>

<p>Prezado(a) {{RESPONSAVEL.NOME}},</p>

<p>Conforme previsto na Cláusula V do Contrato de Prestação de Serviços n.º <strong>{{CONTRATO.NUMERO}}</strong>, informamos que será aplicado o reajuste anual dos valores contratuais, baseado na variação do <strong>IPCA</strong> (Índice Nacional de Preços ao Consumidor Amplo) acumulada nos últimos 12 meses.</p>

<h2>Valores Atualizados</h2>
<table>
  <tr><th style="width:50%">Descrição</th><th style="text-align:center">Valor Atual</th><th style="text-align:center">Índice Aplicado</th><th style="text-align:right">Novo Valor</th></tr>
  <tr>
    <td>Mensalidade Home Care</td>
    <td style="text-align:center">—</td>
    <td style="text-align:center">IPCA Acum. 12m</td>
    <td style="text-align:right;font-weight:700;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
  </tr>
</table>

<h2>Vigência</h2>
<p>O novo valor será cobrado a partir da <strong>próxima fatura</strong>, com vencimento no dia <strong>{{CONTRATO.DIA_VENCIMENTO}}</strong> do mês subsequente ao recebimento deste comunicado.</p>

<h2>Base Legal</h2>
<p>O reajuste está previsto contratualmente e é calculado com base nos índices oficiais divulgados pelo IBGE, não constituindo alteração unilateral das condições contratuais.</p>

<div class="info-box">
  Em caso de dúvidas, nossa equipe está à disposição para esclarecimentos antes da próxima fatura.
</div>

<p style="margin-top:24px;">Agradecemos pela confiança depositada na <strong>{{EMPRESA.NOME_FANTASIA}}</strong> e nos colocamos à disposição.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Gestão de Contratos</span></div>
  </div>
</div>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 4. SUSPENSÃO DE ATENDIMENTO
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Suspensão de Atendimento",
    descricao: "Documento formal de suspensão temporária dos serviços de home care.",
    cat_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","RESPONSAVEL.CPF","PACIENTE.NOME","CONTRATO.NUMERO","EMPRESA.RAZAO_SOCIAL","EMPRESA.CNPJ","DATA.HOJE_EXTENSO","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO DE SUSPENSÃO TEMPORÁRIA DE ATENDIMENTO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Contrato n.º {{CONTRATO.NUMERO}}</p>

<p>Pelo presente instrumento, as partes abaixo identificadas acordam a suspensão temporária dos serviços de home care:</p>

<p><strong>PRESTADORA:</strong> {{EMPRESA.RAZAO_SOCIAL}}, CNPJ n.º {{EMPRESA.CNPJ}}.</p>
<p><strong>CONTRATANTE:</strong> {{RESPONSAVEL.NOME}}, CPF n.º {{RESPONSAVEL.CPF}}, responsável pelo(a) paciente <strong>{{PACIENTE.NOME}}</strong>.</p>

<h2>I. DA SUSPENSÃO</h2>
<p>Fica acordado entre as partes a suspensão temporária dos serviços contratados sob o contrato n.º <strong>{{CONTRATO.NUMERO}}</strong>, a partir de <strong>{{DATA.HOJE}}</strong>.</p>

<h2>II. DO MOTIVO</h2>
<p>A suspensão se dá por solicitação do CONTRATANTE, pelo seguinte motivo:</p>
<div class="info-box">_______________________________________________________________________________________________________</div>

<h2>III. DO PERÍODO</h2>
<p>A suspensão terá duração prevista de _____ dias/semanas, com retorno estimado para: <strong>___/___/______</strong>.</p>

<h2>IV. DAS CONDIÇÕES DURANTE A SUSPENSÃO</h2>
<ul>
  <li>O contrato permanece vigente durante o período de suspensão</li>
  <li>Não haverá cobrança de mensalidade pelos dias efetivamente suspensos</li>
  <li>A PRESTADORA manterá reserva da equipe para retorno imediato quando solicitado</li>
  <li>O CONTRATANTE deverá comunicar o retorno com mínimo de 48 horas de antecedência</li>
  <li>Em caso de suspensão superior a 30 dias, as partes deverão renegociar os termos do contrato</li>
</ul>

<div class="warning-box">
  <strong>Atenção:</strong> A suspensão não desobriga o pagamento de mensalidades caso já faturadas, mas suspende a geração de novas faturas pelo período acordado.
</div>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{RESPONSAVEL.CPF}}<br>Contratante</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Prestadora</span></div>
  </div>
</div>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 5. RETORNO CONTRATUAL
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Retorno Contratual",
    descricao: "Comunicado formal de retorno dos serviços após período de suspensão.",
    cat_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","PACIENTE.NOME","CONTRATO.NUMERO","CONTRATO.DATA_INICIO","CONTRATO.VALOR_MENSAL","EMPRESA.NOME_FANTASIA","DATA.HOJE_EXTENSO"],
    conteudo: `<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<p style="margin-top:24px;"><strong>Sr(a). {{RESPONSAVEL.NOME}}</strong><br>Responsável pelo(a) paciente: <strong>{{PACIENTE.NOME}}</strong></p>

<h1 style="font-size:18px;font-weight:700;margin:32px 0 16px 0;">COMUNICADO DE RETORNO DOS SERVIÇOS</h1>

<p>Prezado(a) Sr(a). <strong>{{RESPONSAVEL.NOME}}</strong>,</p>

<p>Conforme acordado entre as partes, comunicamos formalmente o <strong>retorno dos serviços de home care</strong> para o(a) paciente <strong>{{PACIENTE.NOME}}</strong>, anteriormente suspensos temporariamente.</p>

<h2>Condições de Retorno</h2>
<table>
  <tr><th style="width:45%">Item</th><th>Informação</th></tr>
  <tr><td>Data de Retorno dos Serviços</td><td><strong>{{CONTRATO.DATA_INICIO}}</strong></td></tr>
  <tr><td>Contrato de Referência</td><td>{{CONTRATO.NUMERO}}</td></tr>
  <tr><td>Valor Mensal Retomado</td><td><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td></tr>
  <tr><td>Dia de Vencimento</td><td>Dia {{CONTRATO.DIA_VENCIMENTO}} de cada mês</td></tr>
</table>

<h2>Confirmações</h2>
<ul>
  <li>A equipe de profissionais está confirmada para o retorno</li>
  <li>O Plano Assistencial será revisado pela enfermagem antes do retorno</li>
  <li>Todos os materiais e equipamentos necessários estão providenciados</li>
  <li>A fatura será retomada a partir da data de retorno acima indicada</li>
</ul>

<p style="margin-top:24px;">Estamos felizes em retomar o atendimento e contamos com sua parceria.</p>
<p>Qualquer dúvida, estamos à disposição.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Coordenação de Operações</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável — Ciente do Retorno</span></div>
  </div>
</div>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 6. TERMO DE RESPONSABILIDADE
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Termo de Responsabilidade",
    descricao: "Termo declarando responsabilidades da família/responsável pelo paciente e pelo ambiente de atendimento.",
    cat_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","RESPONSAVEL.CPF","RESPONSAVEL.RG","RESPONSAVEL.PARENTESCO","PACIENTE.NOME","EMPRESA.NOME_FANTASIA","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO DE RESPONSABILIDADE</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Serviços de Home Care — Doce Cuidado</p>

<p>Eu, <strong>{{RESPONSAVEL.NOME}}</strong>, portador(a) do CPF n.º <strong>{{RESPONSAVEL.CPF}}</strong>, RG n.º <strong>{{RESPONSAVEL.RG}}</strong>, na qualidade de <strong>{{RESPONSAVEL.PARENTESCO}}</strong> do(a) paciente <strong>{{PACIENTE.NOME}}</strong>, declaro e assumo as seguintes responsabilidades perante a <strong>{{EMPRESA.NOME_FANTASIA}}</strong>:</p>

<h2>I. Responsabilidades do Declarante</h2>
<ol>
  <li style="margin-bottom:8px;">Fornecer informações verdadeiras e completas sobre o estado de saúde, histórico médico, medicamentos em uso e condições gerais do paciente;</li>
  <li style="margin-bottom:8px;">Disponibilizar ambiente adequado, seguro e com as condições mínimas necessárias para a prestação dos cuidados domiciliares;</li>
  <li style="margin-bottom:8px;">Assegurar o fornecimento de materiais, equipamentos e medicamentos prescritos para o atendimento do paciente;</li>
  <li style="margin-bottom:8px;">Informar imediatamente a equipe coordenadora sobre quaisquer intercorrências, alterações no estado de saúde ou mudanças relevantes;</li>
  <li style="margin-bottom:8px;">Tratar com respeito e cordialidade todos os profissionais escalados para o atendimento do paciente;</li>
  <li style="margin-bottom:8px;">Não solicitar aos profissionais de cuidado a realização de tarefas alheias ao escopo contratado;</li>
  <li style="margin-bottom:8px;">Realizar os pagamentos nas datas acordadas em contrato;</li>
  <li style="margin-bottom:8px;">Comunicar com antecedência mínima de 48 horas sobre ausências, viagens ou alterações na rotina que impactem o atendimento.</li>
</ol>

<h2>II. Ciência sobre os Profissionais</h2>
<p>Declaro estar ciente de que os profissionais indicados pela <strong>{{EMPRESA.NOME_FANTASIA}}</strong> são trabalhadores autônomos/parceiros, não existindo vínculo empregatício entre estes e a família, bem como que a contratação direta de qualquer profissional indicado constitui infração contratual sujeita às penalidades previstas.</p>

<h2>III. Autorização para Emergências</h2>
<p>Em caso de emergência médica e na impossibilidade de contato imediato com o responsável, autorizo os profissionais de cuidado a acionar o SAMU (192) ou Corpo de Bombeiros (193) e a tomar as providências de primeiros socorros necessárias.</p>

<h2>IV. Autorização de Imagem</h2>
<p>Autorizo o uso de imagens e vídeos do(a) paciente para fins exclusivamente institucionais da <strong>{{EMPRESA.NOME_FANTASIA}}</strong>, conforme política de privacidade da empresa e em conformidade com a LGPD (Lei n.º 13.709/2018).</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{RESPONSAVEL.CPF}} · {{RESPONSAVEL.PARENTESCO}}<br>Declarante / Responsável</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Testemunha Institucional</span></div>
  </div>
</div>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 7. PROCURAÇÃO
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Procuração",
    descricao: "Procuração outorgada pelo responsável para gestão dos serviços e representação junto à empresa.",
    cat_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","RESPONSAVEL.CPF","RESPONSAVEL.RG","RESPONSAVEL.ENDERECO","PACIENTE.NOME","EMPRESA.NOME_FANTASIA","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">PROCURAÇÃO PARTICULAR</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Serviços de Home Care — Doce Cuidado</p>

<p><strong>OUTORGANTE:</strong> {{RESPONSAVEL.NOME}}, portador(a) do RG n.º <strong>{{RESPONSAVEL.RG}}</strong> e CPF n.º <strong>{{RESPONSAVEL.CPF}}</strong>, residente em {{RESPONSAVEL.ENDERECO}}, responsável pelo(a) paciente <strong>{{PACIENTE.NOME}}</strong>.</p>

<p><strong>OUTORGADA:</strong> <strong>{{EMPRESA.NOME_FANTASIA}}</strong>, em relação aos serviços de home care contratados.</p>

<h2>Poderes Conferidos</h2>
<p>Pelo presente instrumento, o OUTORGANTE confere à OUTORGADA os seguintes poderes, em relação ao atendimento domiciliar do(a) paciente <strong>{{PACIENTE.NOME}}</strong>:</p>

<ol>
  <li style="margin-bottom:8px;"><strong>Gestão de escalas:</strong> organizar, substituir e alterar a escala de profissionais de cuidado conforme necessidade operacional e clínica;</li>
  <li style="margin-bottom:8px;"><strong>Comunicações médicas:</strong> manter comunicação com a equipe médica que assiste o paciente para fins de coordenação do cuidado;</li>
  <li style="margin-bottom:8px;"><strong>Contratação de profissionais:</strong> selecionar e alocar profissionais habilitados para o atendimento;</li>
  <li style="margin-bottom:8px;"><strong>Tomada de decisões emergenciais:</strong> na impossibilidade de contato com o OUTORGANTE, tomar decisões relacionadas ao acionamento de socorro e primeiros cuidados;</li>
  <li style="margin-bottom:8px;"><strong>Acesso às dependências:</strong> permitir o acesso controlado dos profissionais escalados ao local de atendimento do paciente.</li>
</ol>

<h2>Vedações Expressas</h2>
<p>Esta procuração não outorga à OUTORGADA poderes para:</p>
<ul>
  <li>Representar o OUTORGANTE perante órgãos públicos, cartórios ou instituições financeiras;</li>
  <li>Tomar decisões médicas que requeiram autorização familiar;</li>
  <li>Movimentar bens, valores ou patrimônio do OUTORGANTE ou do paciente;</li>
  <li>Firmar contratos em nome do OUTORGANTE.</li>
</ul>

<h2>Vigência</h2>
<p>A presente procuração tem validade pelo prazo de vigência do contrato de prestação de serviços firmado entre as partes, podendo ser revogada a qualquer tempo por instrumento escrito.</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{RESPONSAVEL.CPF}}<br>Outorgante</span></div>
  </div>
</div>

<table style="width:100%;margin-top:32px;">
  <tr>
    <td style="width:50%;padding-right:16px;vertical-align:top;">
      <p style="border-top:1px solid #374151;padding-top:8px;margin:0;font-size:12px;">Testemunha 1:<br>Nome: ___________________________<br>CPF: ___________________________</p>
    </td>
    <td style="width:50%;padding-left:16px;vertical-align:top;">
      <p style="border-top:1px solid #374151;padding-top:8px;margin:0;font-size:12px;">Testemunha 2:<br>Nome: ___________________________<br>CPF: ___________________________</p>
    </td>
  </tr>
</table>`
  });

  console.log("[074] Sprint Fase 2 — Templates CONTRATUAL concluídos.");

}, (app) => {
  console.log("[074] Rollback — nenhuma ação estrutural para desfazer.");
});
