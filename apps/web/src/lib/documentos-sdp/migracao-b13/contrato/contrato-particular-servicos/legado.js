/**
 * B13 · Fase 3 (Batch 1 — Contrato) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `contrato`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `sebuf72dszvcg7c`, nome "Contrato Particular de Prestação
 * de Serviços") — usado SOMENTE para comparação estrutural (nunca importado
 * pelo template SDP em si, que é 100% `DocumentBuilder`).
 *
 * ATENÇÃO — distinto do template já piloto/homologado na Fase 2
 * (`piloto-b13/contrato-particular`, banco vivo id `gdvwuobqvu9jrag`, nome
 * "Contrato de Prestação de Serviços — Particular"): mesmo nome muito
 * parecido, registro DIFERENTE, com HTML e estrutura próprios — tratado
 * aqui como migração nova e independente, não reaproveitamento do piloto.
 *
 * Achado do lote (a corrigir na re-autoria): este registro legado tem a
 * razão social, CNPJ e dados do representante da CONTRATADA GRAVADOS
 * LITERALMENTE no HTML (não como placeholder `{{EMPRESA.*}}`) — exatamente
 * o antipadrão que a SDP resolve (SC-FUND-02/CT-03: dado institucional só
 * via namespace `empresa`, nunca hardcoded). Preservado aqui verbatim (é o
 * registro real), mas a re-autoria em `template.js` usa `{{empresa.*}}`.
 */
export const LEGADO_ID = 'sebuf72dszvcg7c';
export const LEGADO_NOME = 'Contrato Particular de Prestação de Serviços';
export const LEGADO_CATEGORIA = 'contrato';

export const LEGADO_HTML = `<h1 style="text-align:center; font-size:14pt; line-height:1.4; margin-bottom:6pt;">Contrato Particular de Prestação de Serviços de Intermediação de Profissionais para Apoio e Assistência a Paciente em Domicílio</h1>



<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Contrato Particular de Prestação de Serviços</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center; margin-bottom:16pt;"><strong>Contrato n.º {{CONTRATO.NUMERO}}/{{DATA.ANO}}</strong></p>

<p style="margin-bottom:16pt;">Através do presente instrumento particular de contrato, de um lado:</p>

<p style="margin-bottom:12pt;"><strong>CONTRATADA: GWF INTERMEDIAÇÃO E GESTÃO DE CUIDADORES LTDA,</strong> pessoa jurídica de direito privado, com sede na Rua Abrão Caixe, nº 430, Jardim Irajá, Ribeirão Preto/SP, CEP 14020-630, inscrita no CNPJ sob o nº 65.800.822/0001-00, neste ato representada na forma de seu contrato social por sua sócia administradora, <strong>Fernanda Eulália Pimentel Mansur,</strong> inscrita no CPF sob o nº 036.417.196-07, doravante denominada <strong>"DOCE CUIDADO HOME CARE".</strong></p>

<p style="margin-bottom:12pt;"><strong>CONTRATANTE:</strong> {{RESPONSAVEL.NOME}}, pessoa física, residente a {{RESPONSAVEL.ENDERECO}}, inscrito no CPF {{RESPONSAVEL.CPF}} e RG sob o n.º {{RESPONSAVEL.RG}}.</p>

<p style="margin-bottom:16pt;"><strong>Endereço de atendimento:</strong> {{PACIENTE.ENDERECO}}</p>

<p style="margin-bottom:16pt;">As partes têm entre si, justas e contratadas, o seguinte:</p>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>I. DO OBJETO DO CONTRATO</strong></h2>

<p style="margin-bottom:12pt;">O presente instrumento tem por objeto a <strong>intermediação</strong> de mão de obra de parceiros e profissionais autônomos devidamente capacitados para prestar apoio e assistência a paciente Sr(a). <strong>{{PACIENTE.NOME}}</strong> em domicílio, conforme as necessidades do CONTRATANTE e do PACIENTE. Os profissionais deverão ser habilitados, treinados e registrados no COREN, quando aplicável.</p>

<p style="margin-bottom:12pt;"><strong>Parágrafo Primeiro:</strong> Os serviços serão realizados no endereço indicado, com escalas e revezamentos organizados conforme orientações do CONTRATANTE, sem caracterização de subordinação hierárquica.</p>

<p style="margin-bottom:12pt;"><strong>Parágrafo Segundo:</strong> O presente contrato é de natureza civil, não gerando vínculo empregatício entre as partes ou com os profissionais parceiros.</p>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>II. ESPECIFICAÇÃO DOS SERVIÇOS</strong></h2>

<p style="margin-bottom:16pt;">A CONTRATADA compromete-se a indicar profissionais autônomos qualificados, organizar as escalas mediante solicitação do CONTRATANTE, e acompanhar o andamento dos serviços, sem que isso implique gestão direta sobre os profissionais.</p>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>III. OBRIGAÇÕES DA CONTRATADA</strong></h2>

<ol style="margin-left:24pt; margin-bottom:16pt;"><li style="margin-bottom:6pt;">Indicar profissionais capacitados e acompanhar a prestação dos serviços.</li><li style="margin-bottom:6pt;">Cumprir normas de segurança e orientações legais.</li><li style="margin-bottom:6pt;">Gerir logisticamente o atendimento, sem ingerência na execução pessoal dos serviços.</li><li style="margin-bottom:6pt;">Recolher os tributos incidentes.</li><li style="margin-bottom:6pt;">Responsabilizar-se pelo repasse dos honorários aos profissionais.</li></ol>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>IV. OBRIGAÇÕES DA CONTRATANTE</strong></h2>

<ol style="margin-left:24pt; margin-bottom:16pt;"><li style="margin-bottom:6pt;">Disponibilizar condições materiais para a prestação dos serviços.</li><li style="margin-bottom:6pt;">Realizar os pagamentos acordados.</li><li style="margin-bottom:6pt;">Não contratar diretamente os profissionais indicados, sob pena de multa e responsabilidade trabalhista.</li></ol>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>V. PREÇO E FORMA DE PAGAMENTO</strong></h2>

<p style="margin-bottom:12pt;">O valor dos serviços de cuidados domiciliares, prestados em regime contratado de <strong>{{CONTRATO.CARGA_HORARIA}} horas diárias</strong>, será de <strong>R$ {{CONTRATO.VALOR_MENSAL}}</strong>, conforme condições previamente acordadas entre as partes.</p>

<p style="margin-bottom:12pt;">O pagamento será efetuado pelo <strong>CONTRATANTE</strong> à <strong>CONTRATADA</strong>, de acordo com as condições e periodicidade estabelecidas neste contrato, por meio de {{CONTRATO.FORMA_COBRANCA}}.</p>

<p style="margin-bottom:12pt;">Excepcionalmente, os plantões realizados em <strong>feriados</strong> e nos dias <strong>24 de dezembro (noturno), 25 de dezembro (diurno e noturno), 31 de dezembro (noturno)</strong> e <strong>1º de janeiro (diurno e noturno)</strong> terão um <strong>acréscimo de R$ {{CONTRATO.VALOR_DIARIO}}</strong> por plantão, além do valor base estipulado.</p>

<p style="margin-bottom:12pt;">No primeiro mês de vigência deste contrato, o CONTRATANTE deverá adiantar 50% (cinquenta por cento) do valor correspondente. Em caso de necessidade de plantões extras, solicitados pelo CONTRATANTE, o mesmo valor de <strong>R$ {{CONTRATO.VALOR_DIARIO}}</strong> por período de 12 horas será aplicado, com o pagamento ocorrendo no ciclo subsequente.</p>

<p style="margin-bottom:16pt;">Valores reajustados anualmente pelo IPCA.</p>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>VI. PRAZO</strong></h2>

<p style="margin-bottom:12pt;">Este contrato tem duração de 12 meses e será renovado automaticamente a cada ciclo, salvo manifestação de cancelamento por escrito com 60 (sessenta) dias de antecedência do término.</p>

<p style="margin-bottom:12pt;">Em caso de óbito do paciente, a CONTRATANTE deverá realizar o pagamento somente dos plantões do mês vigente do contrato encerrando o mesmo automaticamente.</p>

<p style="margin-bottom:16pt;">Os serviços terão início em <strong>{{CONTRATO.DATA_INICIO}}</strong>, data a partir da qual será considerada a efetiva disponibilização do cuidador e início da prestação dos serviços contratados.</p>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>VII. RESCISÃO E PENALIDADES</strong></h2>

<p style="margin-bottom:12pt;">A rescisão deste contrato sem justa causa implicará multa compensatória de 10% (dez por cento) do valor das parcelas vincendas, salvo manifestação de cancelamento por escrito com antecedência mínima acordada entre as partes.</p>

<p style="margin-bottom:12pt;">É vedada a contratação direta, pela parte contratante, de profissionais indicados pela contratada, sob pena de multa equivalente a três vezes o valor anual do contrato.</p>

<p style="margin-bottom:12pt;">Em caso de atraso no pagamento contratado na Cláusula V e encargos convencionais, serão cobrados juros de mora de 1% (um por cento) ao mês e multa de 2% (dois por cento) sobre a importância devida, além de correção monetária com base no índice IPCA (Índice Nacional de Preços ao Consumidor Amplo).</p>

<p style="margin-bottom:16pt;">O não pagamento na data acordada poderá implicar na suspensão dos serviços, mediante prévia notificação, até a regularização dos valores pendentes.</p>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>VIII. CONDIÇÕES GERAIS</strong></h2>

<p style="margin-bottom:10pt;"><strong>1 - Ausência de Vínculo Empregatício</strong></p>
<p style="margin-bottom:12pt;">Fica expressamente estabelecido que não há, nem haverá, qualquer vínculo empregatício entre o CONTRATANTE e os profissionais indicados ou intermediados pela <strong>Doce Cuidado Home Care</strong>, sendo a relação contratual firmada de natureza exclusivamente civil.</p>

<p style="margin-bottom:10pt;"><strong>2 - Sigilo e Confidencialidade</strong></p>
<p style="margin-bottom:12pt;">A CONTRATADA compromete-se a manter sigilo absoluto sobre todas as informações, dados pessoais, condições de saúde, rotinas e demais aspectos relativos ao CONTRATANTE e ao paciente atendido, obrigando-se a garantir que seus colaboradores e profissionais também o façam, sob pena de responsabilidade legal.</p>

<p style="margin-bottom:10pt;"><strong>3 - Responsabilidade Tributária</strong></p>
<p style="margin-bottom:12pt;">É de inteira responsabilidade da CONTRATADA o recolhimento de todos os tributos, encargos fiscais, trabalhistas, previdenciários e demais obrigações legais decorrentes da execução do presente contrato, não podendo ser imputado ao CONTRATANTE qualquer ônus nesse sentido.</p>

<p style="margin-bottom:10pt;"><strong>4 - Caráter Irrevogável e Irretratável</strong></p>
<p style="margin-bottom:12pt;">O presente contrato é celebrado em caráter irrevogável e irretratável, obrigando as partes por si e seus sucessores, salvo por rescisão nos termos aqui previstos.</p>

<p style="margin-bottom:10pt;"><strong>5 - Isenção de Responsabilidade por Pertences Pessoais</strong></p>
<p style="margin-bottom:8pt;">A <strong>Doce Cuidado Home Care</strong> não se responsabiliza por furtos, perdas, extravios ou qualquer tipo de desaparecimento de objetos pessoais, valores, joias, documentos ou bens localizados no ambiente onde os serviços forem prestados. A guarda e vigilância dos pertences são de responsabilidade exclusiva do CONTRATANTE e/ou de seus familiares.</p>
<p style="margin-bottom:16pt;"><strong>Excetua-se desta isenção a hipótese em que ficar comprovado, mediante apuração formal e evidências inequívocas, que o ato foi praticado por profissional vinculado e intermediado diretamente pela Doce Cuidado Home Care.</strong></p>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>IX – Autorização de Uso de Imagem</strong></h2>

<p style="margin-bottom:16pt;">O(a) Paciente e/ou seu Responsável Legal autoriza, de forma livre e informada, a empresa <strong>Doce Cuidado Home Care</strong> a utilizar imagens, vídeos e demais registros captados durante o atendimento domiciliar, exclusivamente para fins institucionais e de divulgação em seu site, redes sociais e materiais promocionais. A utilização será realizada em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), podendo esta autorização ser revogada a qualquer tempo mediante solicitação expressa.</p>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>X. FORO</strong></h2>

<p style="margin-bottom:16pt;">Fica eleito o foro da Comarca de Ribeirão Preto/SP, para dirimir as eventuais dúvidas oriundas do não cumprimento do presente instrumento contratual, com renúncia expressa por qualquer outro, por mais privilegiado que seja.</p>

<h2 style="font-size:11pt; margin-top:20pt; margin-bottom:10pt;"><strong>XI. FECHAMENTO</strong></h2>

<p style="margin-bottom:16pt;">E por estarem assim justos e contratados, assinam o presente instrumento em 02 (duas) vias de igual teor, juntamente com 02 (duas) testemunhas.</p>

<p style="text-align:center; margin-bottom:24pt;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<table style="width:100%; border-collapse:collapse; margin-bottom:16pt;"><tr><td style="width:50%; padding:8pt 16pt 8pt 0; vertical-align:top;"><p style="border-top:1px solid #000; padding-top:6pt; margin:0;"><strong>Contratante:</strong></p><p style="margin:4pt 0 0 0;">Nome: {{RESPONSAVEL.NOME}}</p><p style="margin:4pt 0 0 0;">CPF: {{RESPONSAVEL.CPF}}</p><p style="margin:4pt 0 0 0;">RG: {{RESPONSAVEL.RG}}</p></td><td style="width:50%; padding:8pt 0 8pt 16pt; vertical-align:top;"><p style="border-top:1px solid #000; padding-top:6pt; margin:0;"><strong>Contratada:</strong></p><p style="margin:4pt 0 0 0;">Nome: Fernanda Eulália Pimentel Mansur</p><p style="margin:4pt 0 0 0;">CPF: 036.417.196-07</p><p style="margin:4pt 0 0 0;">RG: 53.220.051-2</p></td></tr></table>

<table style="width:100%; border-collapse:collapse; margin-top:24pt;"><tr><td colspan="2" style="padding:8pt 0 4pt 0;"><p style="border-top:1px solid #000; padding-top:6pt; margin:0;"><strong>Testemunhas:</strong></p></td></tr><tr><td style="width:50%; padding:4pt 16pt 4pt 0; vertical-align:top;"><p style="margin:4pt 0 0 0;">Nome: _________________________________</p><p style="margin:4pt 0 0 0;">CPF: _________________________________</p><p style="margin:4pt 0 0 0;">RG: _________________________________</p></td><td style="width:50%; padding:4pt 0 4pt 16pt; vertical-align:top;"><p style="margin:4pt 0 0 0;">Nome: William Galeno Mansur</p><p style="margin:4pt 0 0 0;">CPF: 972.987.786-68</p><p style="margin:4pt 0 0 0;">RG: 7-476.837</p></td></tr></table>
<div class="doc-section" data-ds3="revisoes">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">✦</span><span class="doc-section__band-title">Histórico de Revisões</span></div></div>
<table class="doc-table doc-table--revisoes">
  <thead><tr><th style="width:12%">Versão</th><th style="width:20%">Data</th><th style="width:28%">Responsável</th><th>Alteração</th></tr></thead>
  <tbody>
    <tr><td>1.0</td><td>{{DATA.HOJE}}</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>Emissão inicial</td></tr>
  </tbody>
</table>
</div>`;

/** Placeholders legados referenciados no HTML acima (para conferência de cobertura no lote). */
export const LEGADO_PLACEHOLDERS = [
  'CONTRATO.CARGA_HORARIA', 'CONTRATO.DATA_INICIO', 'CONTRATO.FORMA_COBRANCA', 'CONTRATO.NUMERO', 'CONTRATO.VALOR_DIARIO', 'CONTRATO.VALOR_MENSAL',
  'DATA.ANO', 'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'PACIENTE.ENDERECO', 'PACIENTE.NOME',
  'RESPONSAVEL.CPF', 'RESPONSAVEL.ENDERECO', 'RESPONSAVEL.NOME', 'RESPONSAVEL.RG', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das cláusulas (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = [
  'I. DO OBJETO DO CONTRATO', 'II. ESPECIFICAÇÃO DOS SERVIÇOS', 'III. OBRIGAÇÕES DA CONTRATADA', 'IV. OBRIGAÇÕES DA CONTRATANTE',
  'V. PREÇO E FORMA DE PAGAMENTO', 'VI. PRAZO', 'VII. RESCISÃO E PENALIDADES', 'VIII. CONDIÇÕES GERAIS',
  'IX – Autorização de Uso de Imagem', 'X. FORO', 'XI. FECHAMENTO',
];
