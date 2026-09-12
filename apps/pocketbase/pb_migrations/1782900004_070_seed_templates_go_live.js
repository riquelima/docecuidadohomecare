/// <reference path="../pb_data/types.d.ts" />
// Sprint Document Studio — Migration 070
// Seed dos 10 templates de Go-Live da Doce Cuidado Home Care
// Todos os templates seguem o padrão institucional com placeholders {{NAMESPACE.CAMPO}}
migrate((app) => {

  // ── Helpers ─────────────────────────────────────────────────────────────────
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
        console.log(`[070] Template '${dados.nome}' já existe.`);
        return;
      }
      const col = app.findCollectionByNameOrId("pbc_doc_templates");
      const r = new Record(col);
      r.set("nome",         dados.nome);
      r.set("descricao",    dados.descricao || "");
      r.set("categoria",    dados.categoria_slug || "outro");
      r.set("categoria_id", dados.categoria_id || null);
      r.set("layout_id",    dados.layout_id   || null);
      r.set("conteudo",     dados.conteudo);
      r.set("ativo",        true);
      r.set("versao",       1);
      r.set("placeholders_usados", JSON.stringify([]));
      app.save(r);
      console.log(`[070] Template '${dados.nome}' criado.`);
    } catch (e) {
      console.error(`[070] Erro ao criar '${dados.nome}':`, e.message);
    }
  }

  // ── IDs base ─────────────────────────────────────────────────────────────────
  const catComercial    = getCatId("comercial");
  const catContratual   = getCatId("contratual");
  const catAssistencial = getCatId("assistencial");
  const catFinanceiro   = getCatId("financeiro");
  const catAdm          = getCatId("administrativo");
  const layoutPadrao    = getLayoutPadrao();

  // ════════════════════════════════════════════════════════════════════════════
  // 1. PROPOSTA COMERCIAL
  // ════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Proposta Comercial",
    descricao: "Proposta de prestação de serviços de home care para apresentação ao cliente.",
    categoria_slug: "comercial",
    categoria_id: catComercial,
    layout_id: layoutPadrao,
    conteudo: `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">PROPOSTA COMERCIAL</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">{{PROPOSTA.NUMERO}} · Válida até {{PROPOSTA.VALIDADE}}</p>

<h2>1. Apresentação</h2>
<p>A <strong>{{EMPRESA.NOME_FANTASIA}}</strong> tem a satisfação de apresentar esta proposta de prestação de serviços de home care para o(a) paciente <strong>{{PACIENTE.NOME}}</strong>, elaborada conforme as necessidades identificadas durante nossa avaliação inicial.</p>

<h2>2. Dados do Cliente</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td><strong>{{PACIENTE.NOME}}</strong></td></tr>
  <tr><th>Data de Nascimento</th><td>{{PACIENTE.DATA_NASCIMENTO}} ({{PACIENTE.IDADE}})</td></tr>
  <tr><th>Diagnóstico Principal</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Telefone</th><td>{{RESPONSAVEL.TELEFONE}}</td></tr>
  <tr><th>E-mail</th><td>{{RESPONSAVEL.EMAIL}}</td></tr>
</table>

<h2>3. Escopo dos Serviços</h2>
<p>Com base na avaliação realizada, propomos o seguinte escopo de atendimento:</p>
<table>
  <tr><th style="width:35%">Modalidade</th><td><strong>{{CONTRATO.TIPO_SERVICO}}</strong></td></tr>
  <tr><th>Carga Horária</th><td>{{CONTRATO.CARGA_HORARIA}}</td></tr>
  <tr><th>Tipo de Profissional</th><td>{{PROFISSIONAL.FUNCAO}}</td></tr>
  <tr><th>Início Proposto</th><td>{{CONTRATO.DATA_INICIO}}</td></tr>
</table>

<h2>4. Serviços Inclusos</h2>
<ul>
  <li>Cuidados pessoais de higiene e conforto do paciente</li>
  <li>Auxílio na alimentação e hidratação</li>
  <li>Controle de sinais vitais conforme prescrição</li>
  <li>Acompanhamento em consultas e exames</li>
  <li>Comunicação contínua com a família e equipe médica</li>
  <li>Supervisão de enfermagem pela coordenação técnica</li>
  <li>Cobertura em caso de falta ou impedimento do profissional titular</li>
</ul>

<h2>5. Investimento</h2>
<table>
  <tr><th style="width:35%">Valor Mensal</th><td><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td></tr>
  <tr><th>Valor Diário</th><td>{{CONTRATO.VALOR_DIARIO}}</td></tr>
  <tr><th>Forma de Cobrança</th><td>{{CONTRATO.FORMA_COBRANCA}}</td></tr>
  <tr><th>Vencimento</th><td>Todo dia {{CONTRATO.DIA_VENCIMENTO}} do mês</td></tr>
</table>

<div class="info-box">
  <strong>Nota:</strong> Os valores apresentados nesta proposta referem-se exclusivamente ao período contratado conforme especificado acima. Eventuais reajustes serão comunicados com 30 (trinta) dias de antecedência.
</div>

<h2>6. Diferenciais da {{EMPRESA.NOME_FANTASIA}}</h2>
<ul>
  <li>Equipe de profissionais qualificados e com registro ativo</li>
  <li>Coordenação técnica de enfermagem</li>
  <li>Plano Assistencial individualizado</li>
  <li>Sistema de gestão digital com relatórios periódicos</li>
  <li>Comunicação direta e transparente com a família</li>
  <li>Disponibilidade para coberturas emergenciais</li>
</ul>

<h2>7. Validade e Próximos Passos</h2>
<p>Esta proposta é válida até <strong>{{PROPOSTA.VALIDADE}}</strong>. Para prosseguir, solicitamos a confirmação do interesse e posterior assinatura do Contrato de Prestação de Serviços.</p>
<p>Ficamos à disposição para qualquer esclarecimento.</p>

<div class="assinatura-block" style="margin-top:48px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{EMPRESA.RESPONSAVEL}}</strong><br>
      {{EMPRESA.NOME_FANTASIA}}<br>
      CNPJ: {{EMPRESA.CNPJ}}
    </div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{RESPONSAVEL.NOME}}</strong><br>
      Responsável pelo Paciente<br>
      CPF: {{RESPONSAVEL.CPF}}
    </div>
  </div>
</div>

<p style="text-align:center;margin-top:32px;font-size:11px;color:#9ca3af;">{{EMPRESA.ENDERECO}} · Tel: {{EMPRESA.TELEFONE}} · {{EMPRESA.EMAIL}}</p>`
  });

  // ════════════════════════════════════════════════════════════════════════════
  // 2. ESTUDO COMERCIAL
  // ════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Estudo Comercial",
    descricao: "Estudo detalhado com simulação financeira e comparativo de opções de atendimento.",
    categoria_slug: "comercial",
    categoria_id: catComercial,
    layout_id: layoutPadrao,
    conteudo: `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">ESTUDO COMERCIAL</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Elaborado em {{DATA.HOJE}} · Referente ao paciente: {{PACIENTE.NOME}}</p>

<h2>1. Dados do Paciente</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td><strong>{{PACIENTE.NOME}}</strong></td></tr>
  <tr><th>Idade</th><td>{{PACIENTE.IDADE}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Plano de Saúde</th><td>{{PACIENTE.PLANO_SAUDE}}</td></tr>
  <tr><th>Endereço de Atendimento</th><td>{{PACIENTE.ENDERECO}}</td></tr>
</table>

<h2>2. Avaliação das Necessidades</h2>
<p>Com base nas informações coletadas durante a avaliação inicial, identificamos as seguintes necessidades de cuidado:</p>
<ul>
  <li>Cuidados básicos de higiene pessoal e conforto</li>
  <li>Acompanhamento e suporte à mobilidade</li>
  <li>Controle e administração de medicamentos conforme prescrição médica</li>
  <li>Monitoramento de sinais vitais</li>
  <li>Suporte à alimentação e hidratação</li>
</ul>

<h2>3. Opções de Atendimento</h2>
<table>
  <thead>
    <tr>
      <th>Modalidade</th>
      <th>Descrição</th>
      <th style="text-align:right;">Valor Mensal</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>12h Diurno</strong></td>
      <td>Cuidadora das 07h às 19h · 30 plantões/mês</td>
      <td style="text-align:right;">A consultar</td>
    </tr>
    <tr>
      <td><strong>12h Noturno</strong></td>
      <td>Cuidadora das 19h às 07h · 30 plantões/mês</td>
      <td style="text-align:right;">A consultar</td>
    </tr>
    <tr>
      <td><strong>24h Contínuo</strong></td>
      <td>Cuidadora em regime de escala 24h</td>
      <td style="text-align:right;">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tbody>
</table>

<h2>4. Simulação Financeira — Opção Recomendada</h2>
<table>
  <tr><th style="width:40%">Modalidade Recomendada</th><td><strong>{{CONTRATO.TIPO_SERVICO}}</strong></td></tr>
  <tr><th>Carga Horária</th><td>{{CONTRATO.CARGA_HORARIA}}</td></tr>
  <tr><th>Valor Mensal</th><td><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td></tr>
  <tr><th>Valor Diário</th><td>{{CONTRATO.VALOR_DIARIO}}</td></tr>
  <tr><th>Plantões/Mês</th><td>{{CONTRATO.PLANTOES_MES}}</td></tr>
  <tr><th>Forma de Pagamento</th><td>{{CONTRATO.FORMA_COBRANCA}} · vencimento dia {{CONTRATO.DIA_VENCIMENTO}}</td></tr>
</table>

<h2>5. Equipe Técnica</h2>
<p>O atendimento será supervisionado pela nossa coordenação de enfermagem:</p>
<table>
  <tr><th style="width:35%">Enfermeiro(a) Responsável</th><td>{{ENFERMEIRO.NOME}}</td></tr>
  <tr><th>Registro COREN</th><td>{{ENFERMEIRO.COREN}}</td></tr>
</table>

<div class="info-box">
  <strong>Nosso compromisso:</strong> Todo paciente da {{EMPRESA.NOME_FANTASIA}} recebe Plano Assistencial individualizado e supervisão periódica de enfermagem, garantindo qualidade e segurança no cuidado domiciliar.
</div>

<p style="text-align:right;margin-top:32px;font-size:12px;color:#6b7280;">
  Estudo elaborado por: {{EMPRESA.RESPONSAVEL}}<br>
  Data: {{DATA.HOJE}} · {{EMPRESA.TELEFONE}}
</p>`
  });

  // ════════════════════════════════════════════════════════════════════════════
  // 3. CONTRATO DE PRESTAÇÃO DE SERVIÇOS — PARTICULAR
  // ════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Contrato de Prestação de Serviços — Particular",
    descricao: "Contrato padrão para prestação de serviços de home care para clientes particulares.",
    categoria_slug: "contratual",
    categoria_id: catContratual,
    layout_id: layoutPadrao,
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE HOME CARE</h1>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">N.º {{CONTRATO.NUMERO}} · Versão {{DOCUMENTO.VERSAO}} · Emitido em {{DOCUMENTO.DATA_EMISSAO}}</p>

<p>Pelo presente instrumento particular, as partes abaixo qualificadas celebram o presente Contrato de Prestação de Serviços de Home Care, que se regerá pelas seguintes cláusulas e condições:</p>

<h2>PARTES</h2>
<table>
  <tr>
    <th colspan="2" style="background:#f0f9ff;color:#0369a1;">CONTRATADA (Prestadora de Serviços)</th>
  </tr>
  <tr><th style="width:30%">Razão Social</th><td><strong>{{EMPRESA.RAZAO_SOCIAL}}</strong></td></tr>
  <tr><th>CNPJ</th><td>{{EMPRESA.CNPJ}}</td></tr>
  <tr><th>Endereço</th><td>{{EMPRESA.ENDERECO}}</td></tr>
  <tr><th>Telefone</th><td>{{EMPRESA.TELEFONE}}</td></tr>
  <tr><th>E-mail</th><td>{{EMPRESA.EMAIL}}</td></tr>
  <tr><th>Representante</th><td>{{EMPRESA.RESPONSAVEL}}, CPF {{EMPRESA.CPF_RESPONSAVEL}}</td></tr>
</table>

<table style="margin-top:16px;">
  <tr>
    <th colspan="2" style="background:#f0fdf4;color:#15803d;">CONTRATANTE (Responsável pelo Paciente)</th>
  </tr>
  <tr><th style="width:30%">Nome</th><td><strong>{{RESPONSAVEL.NOME}}</strong></td></tr>
  <tr><th>CPF</th><td>{{RESPONSAVEL.CPF}}</td></tr>
  <tr><th>RG</th><td>{{RESPONSAVEL.RG}}</td></tr>
  <tr><th>Telefone</th><td>{{RESPONSAVEL.TELEFONE}}</td></tr>
  <tr><th>E-mail</th><td>{{RESPONSAVEL.EMAIL}}</td></tr>
  <tr><th>Parentesco</th><td>{{RESPONSAVEL.PARENTESCO}} do paciente</td></tr>
  <tr><th>Endereço</th><td>{{RESPONSAVEL.ENDERECO}}</td></tr>
</table>

<table style="margin-top:16px;">
  <tr>
    <th colspan="2" style="background:#fdf4ff;color:#7e22ce;">PACIENTE (Beneficiário dos Serviços)</th>
  </tr>
  <tr><th style="width:30%">Nome</th><td><strong>{{PACIENTE.NOME}}</strong></td></tr>
  <tr><th>CPF</th><td>{{PACIENTE.CPF}}</td></tr>
  <tr><th>Data de Nasc.</th><td>{{PACIENTE.DATA_NASCIMENTO}} ({{PACIENTE.IDADE}})</td></tr>
  <tr><th>Sexo</th><td>{{PACIENTE.SEXO}}</td></tr>
  <tr><th>Endereço de Atend.</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
</table>

<h2>CLÁUSULA 1ª — DO OBJETO</h2>
<p>O presente contrato tem por objeto a prestação de serviços de home care ao(à) paciente <strong>{{PACIENTE.NOME}}</strong>, na modalidade <strong>{{CONTRATO.TIPO_SERVICO}}</strong>, com carga horária de <strong>{{CONTRATO.CARGA_HORARIA}}</strong>, a ser executada no endereço: <strong>{{PACIENTE.ENDERECO}}</strong>.</p>

<h2>CLÁUSULA 2ª — DA VIGÊNCIA</h2>
<p>O presente contrato terá início em <strong>{{CONTRATO.DATA_INICIO}}</strong> e vigorará por prazo indeterminado, podendo ser rescindido por qualquer das partes mediante aviso prévio de <strong>30 (trinta) dias</strong>, por escrito.</p>

<h2>CLÁUSULA 3ª — DOS SERVIÇOS PRESTADOS</h2>
<p>A CONTRATADA se compromete a prestar os seguintes serviços:</p>
<ol>
  <li>Cuidados pessoais de higiene e conforto do paciente;</li>
  <li>Auxílio na alimentação e hidratação conforme orientação médica;</li>
  <li>Controle e anotação de sinais vitais, quando aplicável;</li>
  <li>Acompanhamento em consultas, exames e procedimentos médicos;</li>
  <li>Supervisão da administração de medicamentos conforme prescrição médica;</li>
  <li>Comunicação periódica com a família sobre a evolução do paciente;</li>
  <li>Elaboração de relatórios mensais de acompanhamento;</li>
  <li>Supervisão técnica de enfermagem pela coordenação da CONTRATADA.</li>
</ol>

<h2>CLÁUSULA 4ª — DO VALOR E FORMA DE PAGAMENTO</h2>
<p>Pelos serviços contratados, o CONTRATANTE pagará à CONTRATADA o valor mensal de <strong>{{CONTRATO.VALOR_MENSAL}}</strong> (correspondente a {{CONTRATO.PLANTOES_MES}} plantões mensais, ao valor unitário de {{CONTRATO.VALOR_DIARIO}} por plantão).</p>
<p>O pagamento será realizado <strong>{{CONTRATO.FORMA_COBRANCA}}</strong>, com vencimento no dia <strong>{{CONTRATO.DIA_VENCIMENTO}}</strong> de cada mês.</p>
<p>O não pagamento até o vencimento acarretará multa de 2% sobre o valor em atraso, acrescida de juros moratórios de 1% ao mês.</p>

<h2>CLÁUSULA 5ª — DO REAJUSTE</h2>
<p>O valor mensal dos serviços será reajustado anualmente, com base no INPC (Índice Nacional de Preços ao Consumidor) acumulado no período, ou outro índice que vier a substituí-lo, mediante notificação prévia de 30 (trinta) dias.</p>

<h2>CLÁUSULA 6ª — DAS OBRIGAÇÕES DA CONTRATADA</h2>
<p>A CONTRATADA se obriga a:</p>
<ol>
  <li>Prestar os serviços com qualidade, zelo e respeito à dignidade do paciente;</li>
  <li>Disponibilizar profissionais habilitados, treinados e com documentação em dia;</li>
  <li>Manter sigilo absoluto sobre as informações do paciente e da família;</li>
  <li>Comunicar previamente qualquer substituição de profissional, sempre que possível;</li>
  <li>Providenciar cobertura em caso de falta ou impedimento do profissional titular;</li>
  <li>Manter coordenação técnica de enfermagem disponível para supervisão e emergências.</li>
</ol>

<h2>CLÁUSULA 7ª — DAS OBRIGAÇÕES DO CONTRATANTE</h2>
<p>O CONTRATANTE se obriga a:</p>
<ol>
  <li>Efetuar os pagamentos nas datas convencionadas;</li>
  <li>Fornecer condições adequadas de trabalho para o(a) profissional designado(a);</li>
  <li>Informar imediatamente à CONTRATADA sobre alterações no estado de saúde do paciente;</li>
  <li>Comunicar a ausência do paciente do local de atendimento com antecedência mínima de 24 horas;</li>
  <li>Não solicitar ao(à) profissional a realização de atividades alheias ao escopo contratado.</li>
</ol>

<h2>CLÁUSULA 8ª — DA RESCISÃO</h2>
<p>O presente contrato poderá ser rescindido:</p>
<ol>
  <li>Por mútuo acordo entre as partes, formalizado por escrito;</li>
  <li>Por descumprimento de qualquer cláusula contratual, após notificação;</li>
  <li>Por qualquer das partes, mediante aviso prévio de 30 (trinta) dias.</li>
</ol>
<p>Em caso de rescisão sem aviso prévio pela parte que der causa, será devida indenização equivalente a 1 (um) mês de serviços.</p>

<h2>CLÁUSULA 9ª — DO FORO</h2>
<p>As partes elegem o foro da Comarca de <strong>{{PACIENTE.CIDADE}}</strong> para dirimir quaisquer dúvidas ou litígios decorrentes do presente contrato, renunciando a qualquer outro, por mais privilegiado que seja.</p>

<p>E por estarem justas e contratadas, as partes assinam o presente instrumento em 2 (duas) vias de igual teor.</p>
<p style="text-align:center;margin-top:8px;"><strong>{{PACIENTE.CIDADE}}, {{DATA.HOJE_EXTENSO}}.</strong></p>

<div class="assinatura-block">
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{EMPRESA.RESPONSAVEL}}</strong><br>
      {{EMPRESA.RAZAO_SOCIAL}}<br>
      CNPJ: {{EMPRESA.CNPJ}}
    </div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{RESPONSAVEL.NOME}}</strong><br>
      Contratante — CPF: {{RESPONSAVEL.CPF}}
    </div>
  </div>
</div>

<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">Testemunha 1<br><br>CPF:</div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Testemunha 2<br><br>CPF:</div>
  </div>
</div>`
  });

  // ════════════════════════════════════════════════════════════════════════════
  // 4. ADITIVO CONTRATUAL
  // ════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Aditivo Contratual",
    descricao: "Termo aditivo para alteração de condições do contrato de prestação de serviços.",
    categoria_slug: "contratual",
    categoria_id: catContratual,
    layout_id: layoutPadrao,
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO ADITIVO AO CONTRATO DE PRESTAÇÃO DE SERVIÇOS</h1>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">Aditivo ao Contrato N.º {{CONTRATO.NUMERO}} · Emitido em {{DOCUMENTO.DATA_EMISSAO}}</p>

<p>Pelo presente instrumento, as partes abaixo identificadas celebram o presente Termo Aditivo ao Contrato de Prestação de Serviços de Home Care firmado em {{CONTRATO.DATA_INICIO}}, conforme as condições seguintes:</p>

<h2>PARTES</h2>
<table>
  <tr><th style="width:35%">CONTRATADA</th><td><strong>{{EMPRESA.RAZAO_SOCIAL}}</strong>, CNPJ {{EMPRESA.CNPJ}}</td></tr>
  <tr><th>CONTRATANTE</th><td><strong>{{RESPONSAVEL.NOME}}</strong>, CPF {{RESPONSAVEL.CPF}}</td></tr>
  <tr><th>PACIENTE</th><td><strong>{{PACIENTE.NOME}}</strong>, CPF {{PACIENTE.CPF}}</td></tr>
  <tr><th>Contrato Original</th><td>N.º {{CONTRATO.NUMERO}}, celebrado em {{CONTRATO.DATA_INICIO}}</td></tr>
</table>

<h2>CLÁUSULA 1ª — DO OBJETO DO ADITIVO</h2>
<p>O presente Termo Aditivo tem por objeto alterar as seguintes condições do Contrato original, permanecendo inalteradas todas as demais cláusulas e condições não expressamente modificadas por este instrumento.</p>

<h2>CLÁUSULA 2ª — DAS ALTERAÇÕES</h2>
<div class="warning-box">
  <strong>Preencher as alterações específicas deste aditivo:</strong>
  <p>Exemplos de alterações comuns:</p>
  <ul>
    <li>Alteração de modalidade de atendimento</li>
    <li>Alteração de valor mensal</li>
    <li>Alteração de carga horária</li>
    <li>Inclusão ou exclusão de serviços</li>
    <li>Alteração de forma de pagamento</li>
  </ul>
</div>

<p>[Descrever aqui as alterações específicas deste aditivo]</p>

<h2>CLÁUSULA 3ª — DA VIGÊNCIA</h2>
<p>As alterações introduzidas por este Termo Aditivo entrarão em vigor na data de sua assinatura pelas partes.</p>

<h2>CLÁUSULA 4ª — DA RATIFICAÇÃO</h2>
<p>As demais cláusulas e condições do Contrato N.º {{CONTRATO.NUMERO}}, não expressamente alteradas pelo presente Termo Aditivo, permanecem em pleno vigor e são ratificadas pelas partes.</p>

<p>E por estarem justas e acordadas, as partes assinam o presente instrumento em 2 (duas) vias de igual teor.</p>
<p style="text-align:center;"><strong>{{PACIENTE.CIDADE}}, {{DATA.HOJE_EXTENSO}}.</strong></p>

<div class="assinatura-block">
  <div class="assinatura-item">
    <div class="assinatura-linha"><strong>{{EMPRESA.RESPONSAVEL}}</strong><br>{{EMPRESA.NOME_FANTASIA}}</div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha"><strong>{{RESPONSAVEL.NOME}}</strong><br>Contratante</div>
  </div>
</div>`
  });

  // ════════════════════════════════════════════════════════════════════════════
  // 5. PLANO ASSISTENCIAL
  // ════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Plano Assistencial de Home Care",
    descricao: "Plano assistencial individualizado para paciente em atendimento domiciliar.",
    categoria_slug: "assistencial",
    categoria_id: catAssistencial,
    layout_id: layoutPadrao,
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">PLANO ASSISTENCIAL DE HOME CARE</h1>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">Elaborado em {{DATA.HOJE}} · Enfermeiro(a): {{ENFERMEIRO.NOME}} · {{ENFERMEIRO.COREN}}</p>

<h2>1. Identificação do Paciente</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td><strong>{{PACIENTE.NOME}}</strong></td></tr>
  <tr><th>Data de Nascimento</th><td>{{PACIENTE.DATA_NASCIMENTO}} ({{PACIENTE.IDADE}})</td></tr>
  <tr><th>Sexo</th><td>{{PACIENTE.SEXO}}</td></tr>
  <tr><th>CPF</th><td>{{PACIENTE.CPF}}</td></tr>
  <tr><th>Endereço de Atendimento</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}} — {{RESPONSAVEL.TELEFONE}}</td></tr>
</table>

<h2>2. Diagnóstico e Condição Clínica</h2>
<table>
  <tr><th style="width:35%">Diagnóstico Principal</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Diagnósticos Secundários</th><td></td></tr>
  <tr><th>Estado Geral</th><td></td></tr>
  <tr><th>Grau de Dependência</th><td></td></tr>
  <tr><th>Médico Responsável</th><td></td></tr>
  <tr><th>Contato Médico</th><td></td></tr>
</table>

<h2>3. Equipe de Cuidados</h2>
<table>
  <tr><th style="width:35%">Enfermeiro(a) Responsável</th><td>{{ENFERMEIRO.NOME}} — {{ENFERMEIRO.COREN}}</td></tr>
  <tr><th>Cuidador(a) Titular</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Modalidade de Atendimento</th><td>{{CONTRATO.TIPO_SERVICO}}</td></tr>
  <tr><th>Carga Horária</th><td>{{CONTRATO.CARGA_HORARIA}}</td></tr>
</table>

<h2>4. Necessidades Identificadas</h2>
<table>
  <thead>
    <tr><th>Área</th><th>Necessidade</th><th>Prioridade</th></tr>
  </thead>
  <tbody>
    <tr><td>Higiene</td><td></td><td></td></tr>
    <tr><td>Alimentação</td><td></td><td></td></tr>
    <tr><td>Mobilidade</td><td></td><td></td></tr>
    <tr><td>Medicação</td><td></td><td></td></tr>
    <tr><td>Sinais Vitais</td><td></td><td></td></tr>
    <tr><td>Comunicação</td><td></td><td></td></tr>
    <tr><td>Segurança</td><td></td><td></td></tr>
    <tr><td>Emocional/Psicológico</td><td></td><td></td></tr>
  </tbody>
</table>

<h2>5. Intervenções Planejadas</h2>
<h3>5.1 Cuidados de Higiene e Conforto</h3>
<ul>
  <li>Banho de leito ou assistido conforme capacidade do paciente</li>
  <li>Higiene oral após refeições</li>
  <li>Troca de fraldas e cuidados perineais quando necessário</li>
  <li>Prevenção de lesões por pressão com mudança de decúbito a cada 2h</li>
  <li>Hidratação e cuidados com a pele</li>
</ul>
<h3>5.2 Alimentação e Hidratação</h3>
<ul>
  <li>Auxílio ou supervisão das refeições conforme orientação nutricional</li>
  <li>Controle de ingesta hídrica conforme prescrição</li>
  <li>Atenção à textura dos alimentos conforme necessidade</li>
</ul>
<h3>5.3 Mobilidade e Prevenção de Quedas</h3>
<ul>
  <li>Exercícios de mudança de decúbito e mobilização passiva</li>
  <li>Auxílio para deambulação e transferências</li>
  <li>Garantir ambiente seguro e sem obstáculos</li>
</ul>
<h3>5.4 Controle e Monitoramento</h3>
<ul>
  <li>Aferição de sinais vitais conforme prescrição</li>
  <li>Supervisão e registro da administração de medicamentos</li>
  <li>Observação e registro de alterações clínicas</li>
</ul>

<h2>6. Sinais de Alerta — Comunicar Imediatamente</h2>
<div class="warning-box">
  <ul>
    <li>Febre acima de 38°C</li>
    <li>Queda ou trauma</li>
    <li>Alteração de nível de consciência</li>
    <li>Dificuldade respiratória</li>
    <li>Dor intensa ou súbita</li>
    <li>Sangramento não habitual</li>
    <li>Recusa alimentar por mais de 24h</li>
    <li>Lesão de pele nova ou piora de lesão existente</li>
  </ul>
</div>

<h2>7. Comunicação com a Família</h2>
<p>Relatório mensal de evolução enviado até o dia 05 de cada mês. Contato de urgência disponível pelo telefone: <strong>{{EMPRESA.TELEFONE}}</strong>.</p>

<h2>8. Assinaturas</h2>
<div class="assinatura-block">
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{ENFERMEIRO.NOME}}</strong><br>
      Enfermeiro(a) Responsável<br>
      {{ENFERMEIRO.COREN}}
    </div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{RESPONSAVEL.NOME}}</strong><br>
      Responsável pelo Paciente<br>
      CPF: {{RESPONSAVEL.CPF}}
    </div>
  </div>
</div>`
  });

  // ════════════════════════════════════════════════════════════════════════════
  // 6. AVALIAÇÃO INICIAL DE ENFERMAGEM
  // ════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Avaliação Inicial de Enfermagem",
    descricao: "Instrumento de avaliação inicial do paciente realizada pelo enfermeiro responsável.",
    categoria_slug: "assistencial",
    categoria_id: catAssistencial,
    layout_id: layoutPadrao,
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">AVALIAÇÃO INICIAL DE ENFERMAGEM</h1>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">Data: {{DATA.HOJE}} · Enfermeiro(a): {{ENFERMEIRO.NOME}} · {{ENFERMEIRO.COREN}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Data de Nascimento</th><td>{{PACIENTE.DATA_NASCIMENTO}} ({{PACIENTE.IDADE}})</td></tr>
  <tr><th>Sexo</th><td>{{PACIENTE.SEXO}}</td></tr>
  <tr><th>Endereço</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}} — {{RESPONSAVEL.TELEFONE}}</td></tr>
</table>

<h2>2. Diagnóstico e Histórico</h2>
<table>
  <tr><th style="width:35%">Diagnóstico Principal</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Diagnósticos Associados</th><td></td></tr>
  <tr><th>Medicamentos em Uso</th><td></td></tr>
  <tr><th>Alergias</th><td></td></tr>
  <tr><th>Internações Anteriores</th><td></td></tr>
  <tr><th>Cirurgias</th><td></td></tr>
</table>

<h2>3. Avaliação Física</h2>
<table>
  <thead><tr><th>Parâmetro</th><th>Resultado</th><th>Observação</th></tr></thead>
  <tbody>
    <tr><td>Pressão Arterial</td><td></td><td></td></tr>
    <tr><td>Frequência Cardíaca</td><td></td><td></td></tr>
    <tr><td>Frequência Respiratória</td><td></td><td></td></tr>
    <tr><td>Temperatura</td><td></td><td></td></tr>
    <tr><td>Saturação O₂</td><td></td><td></td></tr>
    <tr><td>Glicemia (se aplicável)</td><td></td><td></td></tr>
    <tr><td>Peso</td><td></td><td></td></tr>
    <tr><td>Altura</td><td></td><td></td></tr>
    <tr><td>IMC</td><td></td><td></td></tr>
  </tbody>
</table>

<h2>4. Avaliação Funcional</h2>
<table>
  <thead><tr><th>Atividade</th><th>Independente</th><th>Assistido</th><th>Dependente</th></tr></thead>
  <tbody>
    <tr><td>Higiene pessoal</td><td></td><td></td><td></td></tr>
    <tr><td>Banho</td><td></td><td></td><td></td></tr>
    <tr><td>Vestuário</td><td></td><td></td><td></td></tr>
    <tr><td>Alimentação</td><td></td><td></td><td></td></tr>
    <tr><td>Deambulação</td><td></td><td></td><td></td></tr>
    <tr><td>Transferência</td><td></td><td></td><td></td></tr>
    <tr><td>Controle esfincteriano</td><td></td><td></td><td></td></tr>
    <tr><td>Comunicação</td><td></td><td></td><td></td></tr>
  </tbody>
</table>

<h2>5. Avaliação do Ambiente Domiciliar</h2>
<table>
  <tr><th style="width:35%">Condições do domicílio</th><td>( ) Adequado ( ) Necessita adaptação</td></tr>
  <tr><th>Risco de queda</th><td>( ) Baixo ( ) Moderado ( ) Alto</td></tr>
  <tr><th>Adaptações necessárias</th><td></td></tr>
  <tr><th>Cuidador familiar treinado</th><td>( ) Sim ( ) Não</td></tr>
</table>

<h2>6. Parecer de Enfermagem e Plano</h2>
<p>[Registrar parecer, orientações fornecidas à família e plano de cuidados proposto]</p>

<div class="assinatura-block" style="margin-top:48px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{ENFERMEIRO.NOME}}</strong><br>
      {{ENFERMEIRO.COREN}}
    </div>
  </div>
</div>`
  });

  // ════════════════════════════════════════════════════════════════════════════
  // 7. EVOLUÇÃO DE ENFERMAGEM
  // ════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Evolução de Enfermagem",
    descricao: "Registro de evolução do paciente realizado pelo enfermeiro ou técnico de enfermagem.",
    categoria_slug: "assistencial",
    categoria_id: catAssistencial,
    layout_id: layoutPadrao,
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">EVOLUÇÃO DE ENFERMAGEM</h1>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:24px;">Data: {{DATA.HOJE}} · Paciente: {{PACIENTE.NOME}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:30%">Paciente</th><td>{{PACIENTE.NOME}}</td><th style="width:20%">Data</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td><th>Profissional</th><td>{{PROFISSIONAL.NOME}}</td></tr>
</table>

<h2>2. Sinais Vitais</h2>
<table>
  <tr>
    <th>PA</th><th>FC</th><th>FR</th><th>Temp.</th><th>Sat. O₂</th><th>Glicemia</th>
  </tr>
  <tr>
    <td></td><td></td><td></td><td></td><td></td><td></td>
  </tr>
</table>

<h2>3. Evolução Clínica</h2>
<p><strong>Estado Geral:</strong></p>
<p>[Registrar estado geral do paciente, aparência, nível de consciência, humor]</p>

<p><strong>Intercorrências:</strong></p>
<p>[Registrar ocorrências do período — quedas, alterações, recusas, etc. Se nenhuma: "Sem intercorrências no período."]</p>

<p><strong>Alimentação e Hidratação:</strong></p>
<p>[Registrar aceitação alimentar e ingesta hídrica]</p>

<p><strong>Eliminações:</strong></p>
<p>[Registrar eliminações vesicais e intestinais]</p>

<p><strong>Mobilidade e Posicionamento:</strong></p>
<p>[Registrar mobilidade, mudanças de decúbito realizadas, deambulação]</p>

<p><strong>Medicação:</strong></p>
<p>[Registrar medicamentos administrados e intercorrências com medicação]</p>

<h2>4. Cuidados Realizados</h2>
<ul>
  <li>( ) Higiene corporal completa</li>
  <li>( ) Higiene oral</li>
  <li>( ) Curativo(s)</li>
  <li>( ) Mudança de decúbito</li>
  <li>( ) Exercícios passivos</li>
  <li>( ) Administração de medicamentos</li>
  <li>( ) Aferição de sinais vitais</li>
  <li>( ) Outros: ___________</li>
</ul>

<h2>5. Orientações à Família</h2>
<p>[Registrar orientações fornecidas ao familiar presente]</p>

<h2>6. Plano para o Próximo Período</h2>
<p>[Registrar intercorrências a observar e cuidados prioritários]</p>

<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{PROFISSIONAL.NOME}}</strong><br>
      {{PROFISSIONAL.FUNCAO}}<br>
      {{PROFISSIONAL.COREN}}
    </div>
  </div>
</div>`
  });

  // ════════════════════════════════════════════════════════════════════════════
  // 8. RELATÓRIO MENSAL
  // ════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Relatório Mensal de Acompanhamento",
    descricao: "Relatório mensal de evolução do paciente para envio ao responsável.",
    categoria_slug: "assistencial",
    categoria_id: catAssistencial,
    layout_id: layoutPadrao,
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">RELATÓRIO MENSAL DE ACOMPANHAMENTO</h1>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">Referência: {{DATA.MES_ANO}} · Paciente: {{PACIENTE.NOME}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td><strong>{{PACIENTE.NOME}}</strong></td></tr>
  <tr><th>Período</th><td>{{DATA.MES_ANO}}</td></tr>
  <tr><th>Modalidade</th><td>{{CONTRATO.TIPO_SERVICO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Enfermeiro(a)</th><td>{{ENFERMEIRO.NOME}} — {{ENFERMEIRO.COREN}}</td></tr>
  <tr><th>Cuidador(a)</th><td>{{PROFISSIONAL.NOME}}</td></tr>
</table>

<h2>2. Evolução Clínica no Período</h2>
<p>[Descrever a evolução geral do paciente no mês, comparando com o período anterior]</p>

<h2>3. Intercorrências</h2>
<p>[Registrar todas as intercorrências do mês — quedas, hospitalizações, alterações clínicas, etc. Se nenhuma: "Não foram registradas intercorrências no período."]</p>

<h2>4. Controle de Sinais Vitais — Médias do Período</h2>
<table>
  <thead><tr><th>Parâmetro</th><th>Média</th><th>Mínimo</th><th>Máximo</th><th>Observações</th></tr></thead>
  <tbody>
    <tr><td>Pressão Arterial</td><td></td><td></td><td></td><td></td></tr>
    <tr><td>Frequência Cardíaca</td><td></td><td></td><td></td><td></td></tr>
    <tr><td>Temperatura</td><td></td><td></td><td></td><td></td></tr>
    <tr><td>Saturação O₂</td><td></td><td></td><td></td><td></td></tr>
  </tbody>
</table>

<h2>5. Aderência ao Plano Assistencial</h2>
<table>
  <thead><tr><th>Item</th><th>Aderência</th><th>Observação</th></tr></thead>
  <tbody>
    <tr><td>Higiene e conforto</td><td>( ) Total ( ) Parcial</td><td></td></tr>
    <tr><td>Alimentação</td><td>( ) Total ( ) Parcial</td><td></td></tr>
    <tr><td>Medicação</td><td>( ) Total ( ) Parcial</td><td></td></tr>
    <tr><td>Exercícios/mobilidade</td><td>( ) Total ( ) Parcial</td><td></td></tr>
  </tbody>
</table>

<h2>6. Avaliação de Enfermagem</h2>
<p>[Parecer da coordenação de enfermagem sobre a evolução do paciente, qualidade do cuidado e recomendações]</p>

<h2>7. Recomendações para o Próximo Período</h2>
<p>[Orientações e metas para o mês seguinte]</p>

<div class="assinatura-block">
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{ENFERMEIRO.NOME}}</strong><br>
      Coordenação de Enfermagem<br>
      {{ENFERMEIRO.COREN}}
    </div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{RESPONSAVEL.NOME}}</strong><br>
      Responsável pelo Paciente<br>
      Data: ___/___/______
    </div>
  </div>
</div>`
  });

  // ════════════════════════════════════════════════════════════════════════════
  // 9. RECIBO
  // ════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Recibo de Pagamento",
    descricao: "Recibo de pagamento de serviços de home care.",
    categoria_slug: "financeiro",
    categoria_id: catFinanceiro,
    layout_id: layoutPadrao,
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">RECIBO DE PAGAMENTO</h1>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">{{DOCUMENTO.NUMERO}} · Emitido em {{DOCUMENTO.DATA_EMISSAO}}</p>

<p>Recebi de <strong>{{RESP_FINANCEIRO.NOME}}</strong>, CPF <strong>{{RESP_FINANCEIRO.CPF}}</strong>, a quantia de:</p>

<div style="text-align:center;font-size:22px;font-weight:700;color:#15803d;border:2px solid #bbf7d0;border-radius:8px;padding:16px 24px;margin:24px auto;max-width:400px;background:#f0fdf4;">
  {{CONTRATO.VALOR_MENSAL}}
</div>

<p style="text-align:center;font-size:13px;color:#6b7280;margin-top:-12px;margin-bottom:24px;">[Valor por extenso]</p>

<p>Referente à prestação de serviços de home care ao(à) paciente <strong>{{PACIENTE.NOME}}</strong>, contrato N.º <strong>{{CONTRATO.NUMERO}}</strong>, competência: <strong>{{DATA.MES_ANO}}</strong>.</p>

<table style="margin:24px 0;">
  <tr><th style="width:35%">Prestador</th><td><strong>{{EMPRESA.RAZAO_SOCIAL}}</strong></td></tr>
  <tr><th>CNPJ</th><td>{{EMPRESA.CNPJ}}</td></tr>
  <tr><th>Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Contrato</th><td>{{CONTRATO.NUMERO}}</td></tr>
  <tr><th>Competência</th><td>{{DATA.MES_ANO}}</td></tr>
  <tr><th>Valor</th><td><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td></tr>
  <tr><th>Forma de Pagamento</th><td>{{CONTRATO.FORMA_COBRANCA}}</td></tr>
</table>

<p>Por ser verdade, firmo o presente recibo para que produza seus devidos efeitos legais.</p>
<p style="text-align:center;"><strong>{{PACIENTE.CIDADE}}, {{DATA.HOJE_EXTENSO}}.</strong></p>

<div class="assinatura-block" style="margin-top:48px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{EMPRESA.RESPONSAVEL}}</strong><br>
      {{EMPRESA.RAZAO_SOCIAL}}<br>
      CNPJ: {{EMPRESA.CNPJ}}
    </div>
  </div>
</div>`
  });

  // ════════════════════════════════════════════════════════════════════════════
  // 10. DECLARAÇÃO
  // ════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Declaração de Prestação de Serviços",
    descricao: "Declaração formal de prestação de serviços de home care para fins gerais.",
    categoria_slug: "administrativo",
    categoria_id: catAdm,
    layout_id: layoutPadrao,
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">DECLARAÇÃO DE PRESTAÇÃO DE SERVIÇOS</h1>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:40px;">{{DOCUMENTO.NUMERO}} · {{DOCUMENTO.DATA_EMISSAO}}</p>

<p>A <strong>{{EMPRESA.RAZAO_SOCIAL}}</strong>, pessoa jurídica de direito privado, inscrita no CNPJ sob o n.º <strong>{{EMPRESA.CNPJ}}</strong>, com sede em <strong>{{EMPRESA.ENDERECO}}</strong>, por meio de seu representante legal abaixo assinado, vem por meio desta <strong>DECLARAR</strong> que:</p>

<p>Presta e/ou prestou serviços de home care ao(à) paciente <strong>{{PACIENTE.NOME}}</strong>, CPF <strong>{{PACIENTE.CPF}}</strong>, residente em <strong>{{PACIENTE.ENDERECO}}</strong>, na modalidade <strong>{{CONTRATO.TIPO_SERVICO}}</strong>, com carga horária de <strong>{{CONTRATO.CARGA_HORARIA}}</strong>, conforme Contrato de Prestação de Serviços N.º <strong>{{CONTRATO.NUMERO}}</strong>, vigente no período de <strong>{{CONTRATO.DATA_INICIO}}</strong> a <strong>{{CONTRATO.DATA_FIM}}</strong>.</p>

<p>O valor mensal dos serviços prestados corresponde a <strong>{{CONTRATO.VALOR_MENSAL}}</strong>.</p>

<p>A presente declaração é emitida para os fins que se fizerem necessários, não havendo quaisquer outros propósitos além dos aqui explicitados.</p>

<p style="text-align:center;margin-top:48px;"><strong>{{PACIENTE.CIDADE}}, {{DATA.HOJE_EXTENSO}}.</strong></p>

<div class="assinatura-block" style="margin-top:48px;">
  <div class="assinatura-item" style="max-width:320px;margin:0 auto;">
    <div class="assinatura-linha">
      <strong>{{EMPRESA.RESPONSAVEL}}</strong><br>
      {{EMPRESA.RAZAO_SOCIAL}}<br>
      CNPJ: {{EMPRESA.CNPJ}}
    </div>
  </div>
</div>`
  });

  console.log("[070] Concluída — 10 templates Go-Live criados.");

}, (app) => {
  // Rollback: remover templates seedados
  const NOMES = [
    "Proposta Comercial", "Estudo Comercial",
    "Contrato de Prestação de Serviços — Particular", "Aditivo Contratual",
    "Plano Assistencial de Home Care", "Avaliação Inicial de Enfermagem",
    "Evolução de Enfermagem", "Relatório Mensal de Acompanhamento",
    "Recibo de Pagamento", "Declaração de Prestação de Serviços",
  ];
  for (const nome of NOMES) {
    try {
      const r = app.findRecordsByFilter("templates", `nome = "${nome}"`, "", 1, 0);
      if (r && r.length > 0) app.delete(r[0]);
    } catch {}
  }
});
