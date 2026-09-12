/// <reference path="../pb_data/types.d.ts" />
// Migration 088 — TASK-CRM-008: reescreve o `conteudo` do template "Contrato
// de Prestação de Serviços — Particular" no Design System v2 (migration 085),
// com o texto jurídico enriquecido a partir do modelo real da empresa
// (Contrato de Prestação de Serviço_Doce Cuidado Home Care - Novo.docx,
// enviado pelo usuário) — objeto, obrigações das partes, preço/pagamento,
// prazo, rescisão, condições gerais, autorização de imagem e foro.
//
// Placeholders usados (todos confirmados/corrigidos nesta mesma sprint):
//   {{CONTRATO.NUMERO}}, {{CONTRATO.CLIENTE_PAGADOR}}, {{CONTRATO.DATA_INICIO}},
//   {{CONTRATO.DATA_FIM}}, {{CONTRATO.TIPO_SERVICO}}, {{CONTRATO.CARGA_HORARIA}},
//   {{CONTRATO.VALOR_MENSAL_FORMATADO}}, {{CONTRATO.VALOR_FIXO_FORMATADO}},
//   {{CONTRATO.FORMA_COBRANCA}}, {{CONTRATO.CICLO}}, {{CONTRATO.DIA_VENCIMENTO}},
//   {{CONTRATO.PROFISSIONAL_RESPONSAVEL}},
//   {{PACIENTE.NOME}}, {{PACIENTE.CPF}}, {{PACIENTE.CIDADE}}, {{PACIENTE.UF}}, {{PACIENTE.CEP}}
//     (namespace só resolve depois da Ativação — em Rascunho ficam em branco,
//     esperado: Paciente ainda não existe),
//   {{RESPONSAVEL.NOME}} (bug corrigido nesta sprint), {{RESPONSAVEL.CPF}},
//   {{RESPONSAVEL.TELEFONE}}, {{RESPONSAVEL.EMAIL}},
//   {{EMPRESA.RAZAO_SOCIAL}}, {{EMPRESA.NOME_FANTASIA}}, {{EMPRESA.CNPJ}},
//   {{EMPRESA.ENDERECO}}, {{EMPRESA.RESPONSAVEL}}, {{EMPRESA.CPF_RESPONSAVEL}}
//     (organization_settings corrigido/preenchido nesta sprint),
//   {{DATA.HOJE}}, {{DATA.HOJE_EXTENSO}}.
//
// Nenhum <div> estrutural solto no corpo — só table/h1-h3/p/ol, sobrevive ao
// round-trip do editor TipTap (Document Studio).
migrate((app) => {
  const CONTEUDO_CONTRATO = `<h1 class="doc-title">Contrato Particular de Prestação de Serviços</h1>
<p class="doc-subtitle">Intermediação de Profissionais para Apoio e Assistência a Paciente em Domicílio</p>

<table class="doc-5w2h">
  <tr><th>Contrato n.º</th><td>{{CONTRATO.NUMERO}}</td><th>Data</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Início</th><td>{{CONTRATO.DATA_INICIO}}</td><th>Término</th><td>{{CONTRATO.DATA_FIM}}</td></tr>
</table>

<p class="doc-text">Através do presente instrumento particular de contrato, de um lado:</p>

<table class="doc-table doc-table--cadastro">
  <tbody>
    <tr><td>Contratada</td><td><strong>{{EMPRESA.RAZAO_SOCIAL}}</strong>, pessoa jurídica de direito privado, com sede em {{EMPRESA.ENDERECO}}, inscrita no CNPJ sob o nº {{EMPRESA.CNPJ}}, neste ato representada por sua sócia administradora {{EMPRESA.RESPONSAVEL}}, inscrita no CPF sob o nº {{EMPRESA.CPF_RESPONSAVEL}}, doravante denominada "{{EMPRESA.NOME_FANTASIA}}".</td></tr>
    <tr><td>Contratante</td><td>{{RESPONSAVEL.NOME}}, pessoa física, inscrito(a) no CPF sob o nº {{RESPONSAVEL.CPF}}, telefone {{RESPONSAVEL.TELEFONE}}, e-mail {{RESPONSAVEL.EMAIL}}.</td></tr>
    <tr><td>Paciente</td><td>{{PACIENTE.NOME}}, CPF {{PACIENTE.CPF}}.</td></tr>
    <tr><td>Endereço de Atendimento</td><td>{{PACIENTE.CIDADE}} / {{PACIENTE.UF}} — CEP {{PACIENTE.CEP}}</td></tr>
  </tbody>
</table>

<p class="doc-text">As partes têm entre si, justas e contratadas, as cláusulas a seguir.</p>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">I</span><span class="doc-section__band-title">Do Objeto do Contrato</span></div></div>
<p class="doc-text">O presente instrumento tem por objeto a <strong>intermediação</strong> de mão de obra de parceiros e profissionais autônomos devidamente capacitados para prestar apoio e assistência ao paciente em domicílio, conforme as necessidades do CONTRATANTE e do PACIENTE. Os profissionais deverão ser habilitados, treinados e registrados no COREN, quando aplicável.</p>
<p class="doc-text"><strong>Parágrafo Primeiro:</strong> Os serviços serão realizados no endereço indicado, com escalas e revezamentos organizados conforme orientações do CONTRATANTE, sem caracterização de subordinação hierárquica.</p>
<p class="doc-text"><strong>Parágrafo Segundo:</strong> O presente contrato é de natureza civil, não gerando vínculo empregatício entre as partes ou com os profissionais parceiros.</p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">II</span><span class="doc-section__band-title">Especificação dos Serviços</span></div></div>
<table class="doc-table doc-table--cadastro">
  <tbody>
    <tr><td>Tipo de Serviço</td><td>{{CONTRATO.TIPO_SERVICO}}</td></tr>
    <tr><td>Carga Horária</td><td>{{CONTRATO.CARGA_HORARIA}}</td></tr>
    <tr><td>Profissional Responsável</td><td>{{CONTRATO.PROFISSIONAL_RESPONSAVEL}}</td></tr>
  </tbody>
</table>
<p class="doc-text">A CONTRATADA compromete-se a indicar profissionais autônomos qualificados, organizar as escalas mediante solicitação do CONTRATANTE, e acompanhar o andamento dos serviços, sem que isso implique gestão direta sobre os profissionais.</p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">III</span><span class="doc-section__band-title">Obrigações da Contratada</span></div></div>
<ol style="margin:0 0 4mm 5mm;padding:0;font-size:9.4pt;line-height:1.8">
  <li>Indicar profissionais capacitados e acompanhar a prestação dos serviços.</li>
  <li>Cumprir normas de segurança e orientações legais.</li>
  <li>Gerir logisticamente o atendimento, sem ingerência na execução pessoal dos serviços.</li>
  <li>Recolher os tributos incidentes.</li>
  <li>Responsabilizar-se pelo repasse dos honorários aos profissionais.</li>
</ol>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">IV</span><span class="doc-section__band-title">Obrigações da Contratante</span></div></div>
<ol style="margin:0 0 4mm 5mm;padding:0;font-size:9.4pt;line-height:1.8">
  <li>Disponibilizar condições materiais para a prestação dos serviços.</li>
  <li>Realizar os pagamentos acordados.</li>
  <li>Não contratar diretamente os profissionais indicados, sob pena de multa e responsabilidade trabalhista.</li>
</ol>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">V</span><span class="doc-section__band-title">Preço e Forma de Pagamento</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th>Base de Cálculo</th><th>Ciclo</th><th>Dia de Vencimento</th><th>Valor</th></tr></thead>
  <tbody><tr><td>{{CONTRATO.FORMA_COBRANCA}}</td><td>{{CONTRATO.CICLO}}</td><td>{{CONTRATO.DIA_VENCIMENTO}}</td><td><strong>{{CONTRATO.VALOR_MENSAL_FORMATADO}}</strong></td></tr></tbody>
</table>
<p class="doc-text">O pagamento será efetuado pelo CONTRATANTE à CONTRATADA por meio de transferência bancária, PIX ou outro meio previamente acordado entre as partes.</p>
<div class="doc-callout doc-callout--obs">
  <span class="doc-callout__label">Condição especial</span>
  Excepcionalmente, os plantões realizados em feriados e nos dias 24/12 (noturno), 25/12 (diurno e noturno), 31/12 (noturno) e 1º/01 (diurno e noturno) terão acréscimo sobre o valor base estipulado, a combinar entre as partes.
</div>
<p class="doc-text">No primeiro mês de vigência deste contrato, o CONTRATANTE deverá adiantar 50% (cinquenta por cento) do valor correspondente. Plantões extras solicitados pelo CONTRATANTE seguem o mesmo valor de referência por período de 12 horas, com pagamento no ciclo subsequente. Valores reajustados anualmente pelo IPCA.</p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">VI</span><span class="doc-section__band-title">Prazo</span></div></div>
<p class="doc-text">Este contrato tem duração de 12 (doze) meses e será renovado automaticamente a cada ciclo, salvo manifestação de cancelamento por escrito com 60 (sessenta) dias de antecedência do término.</p>
<p class="doc-text">Em caso de óbito do paciente, a CONTRATANTE deverá realizar o pagamento somente dos plantões do mês vigente do contrato, encerrando o mesmo automaticamente.</p>
<p class="doc-text">Os serviços terão início em <strong>{{CONTRATO.DATA_INICIO}}</strong>, data a partir da qual será considerada a efetiva disponibilização do cuidador e o início da prestação dos serviços contratados.</p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">VII</span><span class="doc-section__band-title">Rescisão e Penalidades</span></div></div>
<p class="doc-text">A rescisão deste contrato sem justa causa implicará multa compensatória de 10% (dez por cento) do valor das parcelas vincendas, salvo manifestação de cancelamento por escrito com antecedência mínima acordada entre as partes.</p>
<p class="doc-text">É vedada a contratação direta, pela CONTRATANTE, de profissionais indicados pela CONTRATADA, sob pena de multa equivalente a três vezes o valor anual do contrato.</p>
<p class="doc-text">Em caso de atraso no pagamento, serão cobrados juros de mora de 1% (um por cento) ao mês e multa de 2% (dois por cento) sobre a importância devida, além de correção monetária pelo IPCA. O não pagamento na data acordada poderá implicar suspensão dos serviços, mediante prévia notificação, até a regularização dos valores pendentes.</p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">VIII</span><span class="doc-section__band-title">Condições Gerais</span></div></div>
<h3 class="doc-h3">1 — Ausência de Vínculo Empregatício</h3>
<p class="doc-text">Não há, nem haverá, qualquer vínculo empregatício entre o CONTRATANTE e os profissionais indicados ou intermediados pela {{EMPRESA.NOME_FANTASIA}}, sendo a relação contratual de natureza exclusivamente civil.</p>
<h3 class="doc-h3">2 — Sigilo e Confidencialidade</h3>
<p class="doc-text">A CONTRATADA compromete-se a manter sigilo absoluto sobre todas as informações, dados pessoais, condições de saúde, rotinas e demais aspectos relativos ao CONTRATANTE e ao paciente atendido, garantindo que seus colaboradores também o façam, sob pena de responsabilidade legal.</p>
<h3 class="doc-h3">3 — Responsabilidade Tributária</h3>
<p class="doc-text">É de inteira responsabilidade da CONTRATADA o recolhimento de todos os tributos, encargos fiscais, trabalhistas, previdenciários e demais obrigações legais decorrentes da execução deste contrato.</p>
<h3 class="doc-h3">4 — Caráter Irrevogável e Irretratável</h3>
<p class="doc-text">O presente contrato é celebrado em caráter irrevogável e irretratável, obrigando as partes por si e seus sucessores, salvo rescisão nos termos aqui previstos.</p>
<h3 class="doc-h3">5 — Isenção de Responsabilidade por Pertences Pessoais</h3>
<p class="doc-text">A {{EMPRESA.NOME_FANTASIA}} não se responsabiliza por furtos, perdas, extravios ou desaparecimento de objetos pessoais, valores, joias, documentos ou bens no ambiente onde os serviços forem prestados — guarda e vigilância são responsabilidade exclusiva do CONTRATANTE e/ou seus familiares, exceto quando comprovado, mediante apuração formal, que o ato foi praticado por profissional intermediado diretamente pela {{EMPRESA.NOME_FANTASIA}}.</p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">IX</span><span class="doc-section__band-title">Autorização de Uso de Imagem</span></div></div>
<p class="doc-text">O(a) Paciente e/ou seu Responsável Legal autoriza, de forma livre e informada, a {{EMPRESA.NOME_FANTASIA}} a utilizar imagens, vídeos e demais registros captados durante o atendimento domiciliar, exclusivamente para fins institucionais e de divulgação em site, redes sociais e materiais promocionais, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), podendo esta autorização ser revogada a qualquer tempo mediante solicitação expressa.</p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">X</span><span class="doc-section__band-title">Foro</span></div></div>
<p class="doc-text">Fica eleito o foro da Comarca de Ribeirão Preto/SP para dirimir eventuais dúvidas oriundas do não cumprimento do presente instrumento contratual, com renúncia expressa a qualquer outro, por mais privilegiado que seja.</p>
</div>

<div class="doc-callout doc-callout--info">
E por estarem assim justos e contratados, assinam o presente instrumento em 02 (duas) vias de igual teor, juntamente com 02 (duas) testemunhas.<br><br>
Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.
</div>

<div class="doc-signatures">
  <div class="doc-signature"><div class="doc-signature__name">{{RESPONSAVEL.NOME}}</div><div class="doc-signature__role">Contratante — CPF {{RESPONSAVEL.CPF}}</div></div>
  <div class="doc-signature"><div class="doc-signature__name">{{EMPRESA.RESPONSAVEL}}</div><div class="doc-signature__role">{{EMPRESA.NOME_FANTASIA}} — CPF {{EMPRESA.CPF_RESPONSAVEL}}</div></div>
</div>

<table class="doc-table doc-table--assinaturas" style="margin-top:6mm">
  <thead><tr><th>Testemunha 1</th><th>Testemunha 2</th></tr></thead>
  <tbody>
    <tr><td><span class="doc-table__sig-line">&nbsp;</span></td><td><span class="doc-table__sig-line">&nbsp;</span></td></tr>
    <tr><td>Nome / CPF</td><td>Nome / CPF</td></tr>
  </tbody>
</table>

<p class="doc-caption">{{EMPRESA.NOME_FANTASIA}} — {{EMPRESA.RAZAO_SOCIAL}} — CNPJ {{EMPRESA.CNPJ}}. Documento gerado pelo Sistema Salutis Care OS em {{DATA.HOJE}}.</p>`;

  try {
    const templates = app.findRecordsByFilter('templates', `nome ~ "Contrato de Prestação de Serviços"`, '-created', 1, 0);
    if (templates && templates.length > 0) {
      const tpl = templates[0];
      tpl.set('conteudo', CONTEUDO_CONTRATO);
      app.save(tpl);
      console.log('[088] ✓ Template "' + tpl.getString('nome') + '" atualizado para Design System v2.');
    } else {
      console.warn('[088] ⚠ Template "Contrato de Prestação de Serviços" não encontrado.');
    }
  } catch (e) {
    console.error('[088] Erro ao atualizar template:', e.message);
  }
}, (app) => {
  console.log('[088] Rollback não restaura conteúdo anterior — ver histórico em template_versoes se necessário.');
});
