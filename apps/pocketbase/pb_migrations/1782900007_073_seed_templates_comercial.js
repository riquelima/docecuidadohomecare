/// <reference path="../pb_data/types.d.ts" />
// Sprint Document Studio — Fase 2 — Migration 073
// Templates COMERCIAL: Simulação Financeira, Carta de Apresentação, Comparativo de Planos,
//   Escopo de Atendimento, Carta de Negociação, Orçamento Simplificado
// (Proposta Comercial e Estudo Comercial já existem na migration 070)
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
        console.log(`[073] Template '${dados.nome}' já existe — ignorando.`);
        return;
      }
      const col = app.findCollectionByNameOrId("pbc_doc_templates");
      const r = new Record(col);
      r.set("nome",         dados.nome);
      r.set("descricao",    dados.descricao || "");
      r.set("categoria",    dados.cat_legado || "proposta");
      r.set("categoria_id", dados.categoria_id || null);
      r.set("layout_id",    dados.layout_id   || null);
      r.set("conteudo",     dados.conteudo);
      r.set("ativo",        true);
      r.set("versao",       1);
      r.set("placeholders_usados", JSON.stringify(dados.placeholders || []));
      app.save(r);
      console.log(`[073] ✓ '${dados.nome}'`);
    } catch (e) {
      console.error(`[073] Erro '${dados.nome}':`, e.message);
    }
  }

  const catComercial = getCatId("comercial");
  const layoutId     = getLayoutPadrao();

  // ══════════════════════════════════════════════════════════════════════════════
  // 1. SIMULAÇÃO FINANCEIRA
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Simulação Financeira",
    descricao: "Simulação financeira detalhada para apresentação ao cliente/responsável, com projeções de investimento por período.",
    cat_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","RESPONSAVEL.NOME","CONTRATO.CARGA_HORARIA","CONTRATO.VALOR_MENSAL","CONTRATO.VALOR_DIARIO","CONTRATO.PLANTOES_MES","DATA.HOJE","EMPRESA.NOME_FANTASIA"],
    conteudo: `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">SIMULAÇÃO FINANCEIRA</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Home Care · {{PACIENTE.NOME}} · {{DATA.HOJE}}</p>

<div class="info-box">
  <strong>Este documento é uma simulação estimada.</strong> Os valores apresentados podem variar conforme necessidades identificadas na avaliação, escala de cuidados contratada e eventuais ajustes de serviço.
</div>

<h2>1. Dados do Paciente e Responsável</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Responsável Financeiro</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Regime de Cuidados</th><td>{{CONTRATO.CARGA_HORARIA}} por dia</td></tr>
  <tr><th>Plantões / Mês</th><td>{{CONTRATO.PLANTOES_MES}} plantões</td></tr>
</table>

<h2>2. Investimento Mensal Estimado</h2>
<table>
  <tr><th style="width:55%">Serviço</th><th style="width:20%;text-align:right">Und.</th><th style="width:25%;text-align:right">Valor Mensal</th></tr>
  <tr>
    <td>Cuidado domiciliar — {{CONTRATO.CARGA_HORARIA}}/dia</td>
    <td style="text-align:right">{{CONTRATO.PLANTOES_MES}} plantões</td>
    <td style="text-align:right"><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td>
  </tr>
  <tr>
    <td colspan="2" style="text-align:right;font-weight:600;background:#f9fafb;">Total Mensal Estimado</td>
    <td style="text-align:right;font-weight:700;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
  </tr>
</table>

<h2>3. Projeção por Período</h2>
<table>
  <tr><th>Período</th><th style="text-align:right">Investimento Estimado</th></tr>
  <tr><td>Mensal</td><td style="text-align:right">{{CONTRATO.VALOR_MENSAL}}</td></tr>
  <tr><td>Trimestral (3 meses)</td><td style="text-align:right">—</td></tr>
  <tr><td>Semestral (6 meses)</td><td style="text-align:right">—</td></tr>
  <tr><td>Anual (12 meses)</td><td style="text-align:right">—</td></tr>
</table>
<p style="font-size:11px;color:#9ca3af;">* Projeções sujeitas a reajuste anual pelo IPCA.</p>

<h2>4. Plantões Especiais</h2>
<p>Feriados e datas especiais (24/12 noturno, 25/12, 31/12 noturno, 01/01) possuem acréscimo de <strong>{{CONTRATO.VALOR_DIARIO}}</strong> por plantão sobre o valor base.</p>

<h2>5. Formas de Pagamento</h2>
<ul>
  <li>PIX / Transferência bancária</li>
  <li>Boleto bancário</li>
  <li>Cartão de crédito (consultar disponibilidade)</li>
</ul>
<p>Vencimento em: <strong>dia {{CONTRATO.DIA_VENCIMENTO}}</strong> de cada mês.</p>

<h2>6. O que está incluso</h2>
<ul>
  <li>Intermediação e gestão de profissionais de home care qualificados</li>
  <li>Coordenação das escalas e coberturas</li>
  <li>Acompanhamento operacional 24h</li>
  <li>Suporte à família e orientações</li>
  <li>Relatórios mensais de acompanhamento</li>
</ul>

<div class="warning-box">
  <strong>Atenção:</strong> Esta simulação não constitui contrato. Os valores serão formalizados no Contrato de Prestação de Serviços após avaliação presencial e definição do escopo final.
</div>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável pelo Paciente</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Consultora Comercial</span></div>
  </div>
</div>
<p style="text-align:center;font-size:11px;color:#9ca3af;margin-top:8px;">Ribeirão Preto/SP, {{DATA.HOJE}}</p>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 2. CARTA DE APRESENTAÇÃO
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Carta de Apresentação",
    descricao: "Carta formal de apresentação da empresa Doce Cuidado ao responsável pelo paciente.",
    cat_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","PACIENTE.NOME","EMPRESA.NOME_FANTASIA","EMPRESA.TELEFONE","EMPRESA.EMAIL","EMPRESA.SITE","DATA.HOJE_EXTENSO"],
    conteudo: `<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<p style="margin-top:24px;"><strong>Ilmo(a). Sr(a). {{RESPONSAVEL.NOME}}</strong></p>
<p>Responsável pelo(a) paciente <strong>{{PACIENTE.NOME}}</strong></p>

<h1 style="font-size:18px;font-weight:700;margin-top:32px;margin-bottom:16px;">CARTA DE APRESENTAÇÃO</h1>

<p>É com muito prazer que nos apresentamos. A <strong>{{EMPRESA.NOME_FANTASIA}}</strong> é uma empresa especializada em Home Care, dedicada à prestação de serviços de cuidados domiciliares de alta qualidade, com foco na dignidade, conforto e bem-estar do paciente e da família.</p>

<p>Atuamos com uma equipe multidisciplinar de profissionais qualificados — técnicos em enfermagem, auxiliares de cuidador, enfermeiros e gestores de caso — todos devidamente registrados e capacitados para atendimento humanizado.</p>

<h2>Nossos Diferenciais</h2>
<ul>
  <li><strong>Profissionais selecionados e treinados</strong> com rigoroso processo de contratação</li>
  <li><strong>Gestão de escalas e coberturas</strong> garantindo continuidade do atendimento 24/7</li>
  <li><strong>Coordenação de enfermagem</strong> com acompanhamento técnico especializado</li>
  <li><strong>Relatórios mensais</strong> de evolução do paciente para a família</li>
  <li><strong>Suporte permanente</strong> à família via WhatsApp e telefone</li>
  <li><strong>Plano Assistencial individualizado</strong> desenvolvido por enfermeira responsável</li>
</ul>

<h2>Nossa Missão</h2>
<p>Proporcionar ao paciente o melhor cuidado possível no conforto do lar, enquanto oferecemos à família a tranquilidade de saber que seu familiar está sendo atendido com carinho, competência e responsabilidade.</p>

<h2>Próximos Passos</h2>
<p>Estamos à disposição para agendar uma visita de avaliação sem custo, na qual nossa enfermeira responsável conhecerá o paciente, avaliará as necessidades e elaborará um Plano Assistencial personalizado com a melhor proposta de atendimento.</p>

<p style="margin-top:32px;">Contamos com a sua confiança e aguardamos o contato.</p>

<div class="assinatura-block" style="margin-top:48px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Equipe Comercial</span></div>
  </div>
</div>

<p style="margin-top:32px;font-size:12px;color:#6b7280;">
  <strong>{{EMPRESA.TELEFONE}}</strong> · {{EMPRESA.EMAIL}} · {{EMPRESA.SITE}}
</p>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 3. COMPARATIVO DE PLANOS
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Comparativo de Planos",
    descricao: "Tabela comparativa entre os diferentes planos de atendimento disponíveis para o cliente.",
    cat_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","RESPONSAVEL.NOME","DATA.HOJE","EMPRESA.NOME_FANTASIA"],
    conteudo: `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">COMPARATIVO DE PLANOS DE ATENDIMENTO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · {{DATA.HOJE}}</p>

<p>Prezado(a) <strong>{{RESPONSAVEL.NOME}}</strong>, elaboramos este comparativo de planos para o(a) paciente <strong>{{PACIENTE.NOME}}</strong>, considerando as diferentes necessidades e orçamentos disponíveis.</p>

<h2>1. Comparativo de Modalidades</h2>
<table>
  <thead>
    <tr>
      <th style="width:28%">Modalidade</th>
      <th style="width:24%;text-align:center">Básico<br><span style="font-weight:400;font-size:11px">12h Diurno</span></th>
      <th style="width:24%;text-align:center">Intermediário<br><span style="font-weight:400;font-size:11px">12h + Pernoite</span></th>
      <th style="width:24%;text-align:center">Integral<br><span style="font-weight:400;font-size:11px">24h/dia</span></th>
    </tr>
  </thead>
  <tbody>
    <tr><td>Cobertura</td><td style="text-align:center">7h às 19h</td><td style="text-align:center">7h às 19h + Pernoite</td><td style="text-align:center">24 horas</td></tr>
    <tr><td>Profissional em campo</td><td style="text-align:center">1 cuidador</td><td style="text-align:center">1 diurno + 1 noturno</td><td style="text-align:center">Rodízio 12/12h</td></tr>
    <tr><td>Gestão de escalas</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td></tr>
    <tr><td>Cobertura em ausências</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td></tr>
    <tr><td>Relatório mensal</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td></tr>
    <tr><td>Supervisão de enfermagem</td><td style="text-align:center">Quinzenal</td><td style="text-align:center">Quinzenal</td><td style="text-align:center">Semanal</td></tr>
    <tr><td>Plano Assistencial</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td></tr>
    <tr>
      <td><strong>Investimento Mensal</strong></td>
      <td style="text-align:center;font-weight:700;color:#065f46;">Consultar</td>
      <td style="text-align:center;font-weight:700;color:#065f46;">Consultar</td>
      <td style="text-align:center;font-weight:700;color:#065f46;">Consultar</td>
    </tr>
  </tbody>
</table>

<h2>2. Diferenciais Inclusos em Todos os Planos</h2>
<ul>
  <li>Seleção criteriosa dos profissionais de cuidado</li>
  <li>Treinamento e capacitação contínua da equipe</li>
  <li>Coordenação operacional e gestão de coberturas</li>
  <li>Canal de comunicação direto com a família</li>
  <li>Documentação clínica e registro de evoluções</li>
</ul>

<h2>3. Serviços Complementares</h2>
<table>
  <tr><th style="width:50%">Serviço</th><th>Disponibilidade</th></tr>
  <tr><td>Plantão extra / feriado</td><td>Sob demanda · valor adicional por plantão</td></tr>
  <tr><td>Acompanhamento em consultas</td><td>Sob demanda · hora adicional</td></tr>
  <tr><td>Supervisão adicional de enfermagem</td><td>Sob demanda</td></tr>
  <tr><td>Fisioterapia / fonoaudiologia (parceiros)</td><td>Sob demanda · orçamento separado</td></tr>
</table>

<div class="info-box" style="margin-top:20px;">
  <strong>Recomendação:</strong> Após avaliação presencial, nossa enfermeira irá indicar o plano mais adequado às necessidades clínicas e operacionais do(a) paciente <strong>{{PACIENTE.NOME}}</strong>.
</div>

<p style="text-align:center;margin-top:32px;font-size:12px;color:#6b7280;">Documento gerado por {{EMPRESA.NOME_FANTASIA}} em {{DATA.HOJE}}</p>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 4. ESCOPO DE ATENDIMENTO
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Escopo de Atendimento",
    descricao: "Documento formal descrevendo o escopo completo de serviços a serem prestados ao paciente.",
    cat_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PACIENTE.DIAGNOSTICO","RESPONSAVEL.NOME","CONTRATO.CARGA_HORARIA","CONTRATO.DATA_INICIO","ENFERMEIRO.NOME","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">ESCOPO DE ATENDIMENTO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Definição de Serviços · {{DATA.HOJE}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Diagnóstico Principal</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Regime de Atendimento</th><td>{{CONTRATO.CARGA_HORARIA}} por dia</td></tr>
  <tr><th>Início do Atendimento</th><td>{{CONTRATO.DATA_INICIO}}</td></tr>
  <tr><th>Responsável Técnico</th><td>{{ENFERMEIRO.NOME}}</td></tr>
</table>

<h2>2. Atividades de Cuidado Básico</h2>
<ul>
  <li>Higiene corporal completa: banho, higiene oral, higiene íntima</li>
  <li>Troca de fraldas e controle de eliminações</li>
  <li>Posicionamento e mudança de decúbito (conforme prescrição)</li>
  <li>Auxílio na alimentação e hidratação</li>
  <li>Mobilização passiva e ativa assistida</li>
  <li>Curativo simples e prevenção de lesões por pressão</li>
  <li>Controle de sinais vitais (PA, FC, FR, Temp, SatO2)</li>
  <li>Administração de medicamentos prescritos (via oral / tópica)</li>
</ul>

<h2>3. Atividades de Apoio</h2>
<ul>
  <li>Preparação de refeições e dietas orientadas</li>
  <li>Organização e limpeza do quarto do paciente</li>
  <li>Controle de estoque de materiais e medicamentos</li>
  <li>Registro de intercorrências e evoluções</li>
  <li>Acompanhamento em consultas e exames (quando incluso no contrato)</li>
  <li>Comunicação contínua com a família sobre o estado do paciente</li>
</ul>

<h2>4. O que NÃO está incluso neste escopo</h2>
<div class="warning-box">
  <ul style="margin:0;padding-left:16px;">
    <li>Procedimentos exclusivos de médicos (prescrições, sutura, etc.)</li>
    <li>Fisioterapia, fonoaudiologia, terapia ocupacional</li>
    <li>Transporte do paciente para consultas (salvo se acordado em contrato)</li>
    <li>Compra de medicamentos e materiais com recursos próprios</li>
    <li>Serviços domésticos gerais não relacionados ao paciente</li>
  </ul>
</div>

<h2>5. Responsabilidades da Família</h2>
<ul>
  <li>Disponibilizar local seguro e adequado para o atendimento</li>
  <li>Fornecer materiais e medicamentos prescritos</li>
  <li>Manter comunicação ativa com a equipe coordenadora</li>
  <li>Informar imediatamente qualquer intercorrência ou alteração no estado do paciente</li>
  <li>Realizar os pagamentos na data acordada</li>
</ul>

<h2>6. Vigência do Escopo</h2>
<p>Este escopo é válido a partir de <strong>{{CONTRATO.DATA_INICIO}}</strong> e poderá ser revisado a qualquer momento mediante solicitação de qualquer das partes, preferencialmente após avaliação de enfermagem.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável pelo Paciente</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável Técnico</span></div>
  </div>
</div>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 5. CARTA DE NEGOCIAÇÃO
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Carta de Negociação",
    descricao: "Carta formaliza condições especiais, descontos negociados ou ajustes de proposta ao cliente.",
    cat_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","PACIENTE.NOME","CONTRATO.VALOR_MENSAL","CONTRATO.DATA_INICIO","EMPRESA.NOME_FANTASIA","DATA.HOJE_EXTENSO"],
    conteudo: `<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<p style="margin-top:24px;"><strong>Sr(a). {{RESPONSAVEL.NOME}}</strong><br>Responsável pelo(a) paciente: <strong>{{PACIENTE.NOME}}</strong></p>

<h1 style="font-size:18px;font-weight:700;margin:32px 0 16px 0;">CARTA DE CONDIÇÕES ESPECIAIS DE NEGOCIAÇÃO</h1>

<p>Em atenção ao nosso entendimento sobre as necessidades do(a) paciente <strong>{{PACIENTE.NOME}}</strong> e ao interesse da família em iniciar os serviços de home care com a <strong>{{EMPRESA.NOME_FANTASIA}}</strong>, apresentamos formalmente as condições especiais acordadas:</p>

<h2>Condições Especiais Negociadas</h2>
<table>
  <tr><th style="width:45%">Item</th><th>Condição</th></tr>
  <tr><td>Valor Mensal Acordado</td><td><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td></tr>
  <tr><td>Início do Atendimento</td><td>{{CONTRATO.DATA_INICIO}}</td></tr>
  <tr><td>Forma de Pagamento</td><td>{{CONTRATO.FORMA_COBRANCA}}</td></tr>
  <tr><td>Dia do Vencimento</td><td>Dia {{CONTRATO.DIA_VENCIMENTO}} de cada mês</td></tr>
  <tr><td>Validade desta proposta</td><td>30 dias a partir desta data</td></tr>
</table>

<h2>Condições Gerais</h2>
<p>As condições aqui apresentadas são válidas exclusivamente para a situação específica descrita neste documento e não constituem precedente para outros contratos. O valor acordado será reajustado anualmente pelo IPCA, independente de qualquer condição especial vigente.</p>

<h2>Próximo Passo</h2>
<p>Para formalização, basta confirmar o aceite desta proposta e assinar o Contrato de Prestação de Serviços. Nossa equipe entrará em contato para agendar a implantação.</p>

<p style="margin-top:32px;">Agradecemos pela confiança e permanecemos à disposição.</p>
<p>Atenciosamente,</p>

<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Equipe Comercial</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável — Aceite da Proposta</span></div>
  </div>
</div>`
  });

  // ══════════════════════════════════════════════════════════════════════════════
  // 6. ORÇAMENTO SIMPLIFICADO
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Orçamento Simplificado",
    descricao: "Orçamento rápido e direto para envio ao cliente via WhatsApp ou e-mail.",
    cat_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","RESPONSAVEL.NOME","CONTRATO.CARGA_HORARIA","CONTRATO.VALOR_MENSAL","CONTRATO.PLANTOES_MES","PROPOSTA.VALIDADE","DATA.HOJE","EMPRESA.TELEFONE"],
    conteudo: `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">ORÇAMENTO DE HOME CARE</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{DATA.HOJE}} · Válido até {{PROPOSTA.VALIDADE}}</p>

<table style="margin-bottom:24px;">
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
</table>

<h2>Serviço Solicitado</h2>
<table>
  <thead>
    <tr><th>Descrição</th><th style="text-align:center">Qtd/Mês</th><th style="text-align:right">Valor Mensal</th></tr>
  </thead>
  <tbody>
    <tr>
      <td>
        <strong>Cuidados de Home Care</strong><br>
        <span style="font-size:11px;color:#6b7280;">Regime de {{CONTRATO.CARGA_HORARIA}} por dia · Profissional qualificado</span>
      </td>
      <td style="text-align:center">{{CONTRATO.PLANTOES_MES}} plantões</td>
      <td style="text-align:right;font-weight:700;font-size:16px;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <td colspan="2" style="text-align:right;font-weight:600;font-size:14px;">TOTAL / MÊS</td>
      <td style="text-align:right;font-weight:700;font-size:18px;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tfoot>
</table>

<div class="info-box">
  <strong>Incluído:</strong> gestão de escalas, cobertura em ausências, plano assistencial, relatório mensal e suporte à família.<br>
  <strong>Feriados:</strong> acréscimo de {{CONTRATO.VALOR_DIARIO}} por plantão especial.
</div>

<p style="margin-top:20px;font-size:12px;color:#6b7280;">Para contratar ou tirar dúvidas: <strong>{{EMPRESA.TELEFONE}}</strong></p>
<p style="font-size:12px;color:#9ca3af;">* Orçamento sujeito a confirmação após avaliação inicial. Reajuste anual pelo IPCA.</p>`
  });

  console.log("[073] Sprint Fase 2 — Templates COMERCIAL concluídos.");

}, (app) => {
  console.log("[073] Rollback — nenhuma ação estrutural para desfazer.");
});
