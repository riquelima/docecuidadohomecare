/// <reference path="../pb_data/types.d.ts" />
// Migration 107 — Reparo consolidado: recriação de TODOS os templates de
// documento após reset manual do banco ("zerar o sistema", 2026-07-13).
//
// CONTEXTO: o usuário confirmou ter zerado manualmente o sistema (dados
// operacionais/transacionais apagados: pacientes, cuidadoras, contratos,
// leads, propostas, documentos_gerados, componentes_documentais,
// centros_custo). As tabelas de configuração/taxonomia sobreviveram
// (categorias_documento=7, layouts_documento=1 com padrao=true,
// competencias, users). A collection `templates`, apesar de ser dado de
// SEED (não transacional), também foi apagada — e diferente de
// pacientes/leads/propostas (dados vivos, sem fonte de reconstrução), os
// templates têm conteúdo 100% recriável a partir das migrations originais
// (070/071/073/074/075/076/081) porque nunca foram editados pelo usuário
// fora do fluxo de seed. Esta migration reconstrói os 56 templates únicos
// dessas 7 migrations em UM único arquivo novo, pois as migrations
// originais já estão marcadas como aplicadas em `_migrations` e não
// rodam de novo mesmo com a tabela vazia (mesma causa raiz documentada
// nas migrations 080/081).
//
// IMPORTANTE — correção herdada da migration 081: o campo `categoria` é
// um enum FIXO e antigo (migration 020: "contrato","proposta","recibo",
// "declaracao","notificacao","plano_assistencial","autorizacao","outro").
// A migration 070 originalmente gravou valores de slug novo ("comercial",
// "contratual", etc.) nesse campo — isso só não quebrou да primeira vez
// porque o enum ainda não estava restringido. Hoje esse valor é REJEITADO
// ("Invalid value comercial"), então todo template de origem 070 abaixo
// usa o valor LEGADO correto (ex.: "proposta" em vez de "comercial"),
// exatamente como a 081 já corrigiu para 2 desses 10 templates.
//
// Conteúdo mais recente: os templates "Proposta Comercial", "Contrato de
// Prestação de Serviços — Particular" e "Ata de Reunião" foram
// reescritos para o Design System v2 pelas migrations 087, 088 e 086
// (respectivamente) DEPOIS de terem sido criados por 070/076. Como essas
// 3 migrations fazem UPDATE (não CREATE) e não encontrarão o registro
// (tabela vazia), esta migration já cria essas 3 direto com o conteúdo
// v2 final — não com o conteúdo v1 original de 070/076 — para não
// regredir visualmente o que já estava congelado (ADR de Design System).
//
// Idempotente: cada template só é criado se não existir um com o mesmo
// nome (mesmo padrão de 070/071/073/074/075/076/080/081). Segura para
// rodar mesmo que parte dos templates já tenha sido restaurada por outro
// meio.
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
        console.log(`[107] Template '${dados.nome}' já existe — ignorando.`);
        return;
      }
      const col = app.findCollectionByNameOrId("pbc_doc_templates");
      const r = new Record(col);
      r.set("nome",         dados.nome);
      r.set("descricao",    dados.descricao || "");
      r.set("categoria",    dados.categoria_legado || "outro"); // enum legado válido
      r.set("categoria_id", dados.categoria_id || null);
      r.set("layout_id",    dados.layout_id   || null);
      r.set("conteudo",     dados.conteudo);
      r.set("ativo",        true);
      r.set("versao",       1);
      r.set("placeholders_usados", JSON.stringify(dados.placeholders || []));
      app.save(r);
      console.log(`[107] ✓ '${dados.nome}'`);
    } catch (e) {
      console.error(`[107] ERRO ao criar '${dados.nome}':`, e.message);
    }
  }

  const catComercial    = getCatId("comercial");
  const catContratual   = getCatId("contratual");
  const catAssistencial = getCatId("assistencial");
  const catFinanceiro   = getCatId("financeiro");
  const catAdm          = getCatId("administrativo");
  const catRH           = getCatId("rh");
  const catOp           = getCatId("operacional");
  const layoutId        = getLayoutPadrao();

  // ══════════════════════════════════════════════════════════════════════════
  // ORIGEM: migration 070 (Go-Live) — conteúdo v1, exceto Proposta Comercial e
  // Contrato de Prestação de Serviços — Particular, que usam o conteúdo v2
  // final (migrations 087/088).
  // ══════════════════════════════════════════════════════════════════════════

  seedTemplate({
    nome: "Proposta Comercial",
    descricao: "Proposta de prestação de serviços de home care para apresentação ao cliente.",
    categoria_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
    conteudo: `<h1 class="doc-title">Proposta Comercial</h1>
<p class="doc-subtitle">Atendimento domiciliar individualizado — {{PROPOSTA.NUMERO}}</p>

<table class="doc-5w2h">
  <tr><th>Número</th><td>{{PROPOSTA.NUMERO}}</td><th>Emissão</th><td>{{PROPOSTA.DATA_EMISSAO}}</td></tr>
  <tr><th>Validade</th><td>{{PROPOSTA.VALIDADE}}</td><th>Início Previsto</th><td>{{PROPOSTA.INICIO_PREVISTO_ATENDIMENTO}}</td></tr>
</table>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">1</span><span class="doc-section__band-title">Sobre a Doce Cuidado Home Care</span></div></div>
<p class="doc-text">Na <strong>Doce Cuidado Home Care</strong>, oferecemos atendimento domiciliar com dedicação e acolhimento, por meio de equipe especializada e disponível 24 horas por dia. Nossos serviços são planejados de forma individualizada, considerando as particularidades, rotinas e necessidades de cada paciente e de seus familiares.</p>
<p class="doc-text">Selecionamos cuidadosamente nossos profissionais, de acordo com o perfil e as expectativas da família. Todos são treinados, capacitados e devidamente registrados, garantindo um cuidado seguro e humanizado no dia a dia. O acompanhamento contínuo é feito por nossa equipe de enfermagem, que supervisiona as atividades dos cuidadores e monitora de perto o estado de saúde dos pacientes.</p>
<p class="doc-text" style="margin-bottom:1.4mm"><strong>Entre os principais cuidados prestados, estão:</strong></p>
<ul style="margin:0 0 4mm 5mm;padding:0;font-size:9.4pt;line-height:1.7">
  <li>Gerenciamento e administração correta de medicamentos</li>
  <li>Presença constante e companhia afetuosa</li>
  <li>Cuidados com a higiene pessoal e bem-estar</li>
  <li>Manutenção e organização do espaço do paciente</li>
  <li>Acompanhamento em exames, consultas médicas e internações</li>
  <li>Suporte à locomoção e mudanças de posição</li>
  <li>Apoio e orientação aos familiares</li>
  <li>Promoção de atividades recreativas e sociais</li>
</ul>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">2</span><span class="doc-section__band-title">Dados do Cliente</span></div></div>
<table class="doc-table doc-table--cadastro">
  <tbody>
    <tr><td>Cliente</td><td>{{PROPOSTA.CLIENTE}}</td></tr>
    <tr><td>Paciente</td><td>{{PROPOSTA.PACIENTE}}</td></tr>
    <tr><td>Responsável Financeiro</td><td>{{PROPOSTA.RESPONSAVEL_FINANCEIRO}}</td></tr>
    <tr><td>Telefone</td><td>{{PROPOSTA.TELEFONE_FINANCEIRO}}</td></tr>
    <tr><td>E-mail</td><td>{{PROPOSTA.EMAIL_FINANCEIRO}}</td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">3</span><span class="doc-section__band-title">Serviço e Precificação</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th>Descrição</th><th style="width:20%">Periodicidade</th><th style="width:16%">Plantões</th><th style="width:22%">Valor Mensal</th></tr></thead>
  <tbody>
    <tr><td>Atendimento domiciliar — {{PROPOSTA.TIPO_ATENDIMENTO}}</td><td>{{PROPOSTA.PERIODICIDADE}}</td><td>{{PROPOSTA.QUANTIDADE_PLANTOES}}</td><td><strong>{{PROPOSTA.VALOR_MENSAL_FORMATADO}}</strong></td></tr>
  </tbody>
</table>
<div class="doc-callout doc-callout--obs">
  <span class="doc-callout__label">Valor Total da Proposta</span>
  <strong style="font-size:11pt">{{PROPOSTA.VALOR_TOTAL_FORMATADO}}</strong>
</div>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">4</span><span class="doc-section__band-title">Condições Comerciais</span></div></div>
<table class="doc-table doc-table--cadastro">
  <tbody>
    <tr><td>Proposta válida até</td><td>{{PROPOSTA.VALIDADE}}</td></tr>
    <tr><td>Forma de pagamento</td><td>Transferência bancária, PIX ou outro meio previamente acordado</td></tr>
    <tr><td>Adiantamento</td><td>50% (cinquenta por cento) do valor no primeiro mês de atendimento</td></tr>
  </tbody>
</table>
<p class="doc-caption">Observações adicionais: {{PROPOSTA.OBSERVACOES}}</p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">5</span><span class="doc-section__band-title">Aceite</span></div></div>
<div class="doc-signatures">
  <div class="doc-signature"><div class="doc-signature__name">{{PROPOSTA.RESPONSAVEL_FINANCEIRO}}</div><div class="doc-signature__role">Cliente / Responsável Financeiro</div></div>
  <div class="doc-signature"><div class="doc-signature__name">{{EMPRESA.RESPONSAVEL}}</div><div class="doc-signature__role">{{EMPRESA.NOME_FANTASIA}}</div></div>
</div>
</div>

<p class="doc-caption">{{EMPRESA.NOME_FANTASIA}} — Proposta gerada em {{DATA.HOJE}} pelo Sistema Salutis Care OS. CNPJ {{EMPRESA.CNPJ}}.</p>`
  });

  seedTemplate({
    nome: "Estudo Comercial",
    descricao: "Estudo detalhado com simulação financeira e comparativo de opções de atendimento.",
    categoria_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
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

  seedTemplate({
    nome: "Contrato de Prestação de Serviços — Particular",
    descricao: "Contrato padrão para prestação de serviços de home care para clientes particulares.",
    categoria_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
    conteudo: `<h1 class="doc-title">Contrato Particular de Prestação de Serviços</h1>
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

<p class="doc-caption">{{EMPRESA.NOME_FANTASIA}} — {{EMPRESA.RAZAO_SOCIAL}} — CNPJ {{EMPRESA.CNPJ}}. Documento gerado pelo Sistema Salutis Care OS em {{DATA.HOJE}}.</p>`
  });

  seedTemplate({
    nome: "Aditivo Contratual",
    descricao: "Termo aditivo para alteração de condições do contrato de prestação de serviços.",
    categoria_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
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

  seedTemplate({
    nome: "Plano Assistencial de Home Care",
    descricao: "Plano assistencial individualizado para paciente em atendimento domiciliar.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  seedTemplate({
    nome: "Avaliação Inicial de Enfermagem",
    descricao: "Instrumento de avaliação inicial do paciente realizada pelo enfermeiro responsável.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  seedTemplate({
    nome: "Evolução de Enfermagem",
    descricao: "Registro de evolução do paciente realizado pelo enfermeiro ou técnico de enfermagem.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  seedTemplate({
    nome: "Relatório Mensal de Acompanhamento",
    descricao: "Relatório mensal de evolução do paciente para envio ao responsável.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  seedTemplate({
    nome: "Recibo de Pagamento",
    descricao: "Recibo de pagamento de serviços de home care.",
    categoria_legado: "recibo", categoria_id: catFinanceiro, layout_id: layoutId,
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

  seedTemplate({
    nome: "Declaração de Prestação de Serviços",
    descricao: "Declaração formal de prestação de serviços de home care para fins gerais.",
    categoria_legado: "declaracao", categoria_id: catAdm, layout_id: layoutId,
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

  // ══════════════════════════════════════════════════════════════════════════
  // ORIGEM: migration 071 — Contrato Particular real (documento distinto do
  // "Contrato de Prestação de Serviços — Particular" acima).
  // ══════════════════════════════════════════════════════════════════════════

  seedTemplate({
    nome: "Contrato Particular de Prestação de Serviços",
    descricao: "Contrato oficial de prestação de serviços de intermediação para cuidados domiciliares. Preenche automaticamente dados do responsável, paciente, contrato e datas.",
    categoria_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
    placeholders: ["CONTRATO.NUMERO", "DATA.ANO", "RESPONSAVEL.NOME", "RESPONSAVEL.ENDERECO", "RESPONSAVEL.CPF", "RESPONSAVEL.RG", "PACIENTE.ENDERECO", "PACIENTE.NOME", "CONTRATO.CARGA_HORARIA", "CONTRATO.VALOR_MENSAL", "CONTRATO.FORMA_COBRANCA", "CONTRATO.VALOR_DIARIO", "CONTRATO.DATA_INICIO", "DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center; font-size:14pt; line-height:1.4; margin-bottom:6pt;">Contrato Particular de Prestação de Serviços de Intermediação de Profissionais para Apoio e Assistência a Paciente em Domicílio</h1>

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

<table style="width:100%; border-collapse:collapse; margin-top:24pt;"><tr><td colspan="2" style="padding:8pt 0 4pt 0;"><p style="border-top:1px solid #000; padding-top:6pt; margin:0;"><strong>Testemunhas:</strong></p></td></tr><tr><td style="width:50%; padding:4pt 16pt 4pt 0; vertical-align:top;"><p style="margin:4pt 0 0 0;">Nome: _________________________________</p><p style="margin:4pt 0 0 0;">CPF: _________________________________</p><p style="margin:4pt 0 0 0;">RG: _________________________________</p></td><td style="width:50%; padding:4pt 0 4pt 16pt; vertical-align:top;"><p style="margin:4pt 0 0 0;">Nome: William Galeno Mansur</p><p style="margin:4pt 0 0 0;">CPF: 972.987.786-68</p><p style="margin:4pt 0 0 0;">RG: 7-476.837</p></td></tr></table>`
  });

  console.log("[107] Bloco 070+071 concluído.");

  // ══════════════════════════════════════════════════════════════════════════
  // ORIGEM: migration 073 — Templates COMERCIAL
  // ══════════════════════════════════════════════════════════════════════════

  seedTemplate({
    nome: "Simulação Financeira",
    descricao: "Simulação financeira detalhada para apresentação ao cliente/responsável, com projeções de investimento por período.",
    categoria_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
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

  seedTemplate({
    nome: "Carta de Apresentação",
    descricao: "Carta formal de apresentação da empresa Doce Cuidado ao responsável pelo paciente.",
    categoria_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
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

  seedTemplate({
    nome: "Comparativo de Planos",
    descricao: "Tabela comparativa entre os diferentes planos de atendimento disponíveis para o cliente.",
    categoria_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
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

  seedTemplate({
    nome: "Escopo de Atendimento",
    descricao: "Documento formal descrevendo o escopo completo de serviços a serem prestados ao paciente.",
    categoria_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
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

  seedTemplate({
    nome: "Carta de Negociação",
    descricao: "Carta formaliza condições especiais, descontos negociados ou ajustes de proposta ao cliente.",
    categoria_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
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

  seedTemplate({
    nome: "Orçamento Simplificado",
    descricao: "Orçamento rápido e direto para envio ao cliente via WhatsApp ou e-mail.",
    categoria_legado: "proposta", categoria_id: catComercial, layout_id: layoutId,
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

  console.log("[107] Bloco 073 (COMERCIAL) concluído.");

  // ══════════════════════════════════════════════════════════════════════════
  // ORIGEM: migration 074 — Templates CONTRATUAL
  // ══════════════════════════════════════════════════════════════════════════

  seedTemplate({
    nome: "Distrato Contratual",
    descricao: "Termo de distrato e encerramento de contrato de prestação de serviços de home care.",
    categoria_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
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

  seedTemplate({
    nome: "Renovação Contratual",
    descricao: "Termo de renovação do contrato de prestação de serviços de home care.",
    categoria_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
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

  seedTemplate({
    nome: "Reajuste Contratual",
    descricao: "Comunicado formal de reajuste de valores contratuais com base no IPCA.",
    categoria_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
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

  seedTemplate({
    nome: "Suspensão de Atendimento",
    descricao: "Documento formal de suspensão temporária dos serviços de home care.",
    categoria_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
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

  seedTemplate({
    nome: "Retorno Contratual",
    descricao: "Comunicado formal de retorno dos serviços após período de suspensão.",
    categoria_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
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

  seedTemplate({
    nome: "Termo de Responsabilidade",
    descricao: "Termo declarando responsabilidades da família/responsável pelo paciente e pelo ambiente de atendimento.",
    categoria_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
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

  seedTemplate({
    nome: "Procuração",
    descricao: "Procuração outorgada pelo responsável para gestão dos serviços e representação junto à empresa.",
    categoria_legado: "contrato", categoria_id: catContratual, layout_id: layoutId,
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

  console.log("[107] Bloco 074 (CONTRATUAL) concluído.");

  // ══════════════════════════════════════════════════════════════════════════
  // ORIGEM: migration 075 — Templates ASSISTENCIAL
  // ══════════════════════════════════════════════════════════════════════════

  seedTemplate({
    nome: "Avaliação de Enfermagem",
    descricao: "Avaliação periódica de enfermagem para acompanhamento clínico do paciente em home care.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PACIENTE.DIAGNOSTICO","PROFISSIONAL.NOME","PROFISSIONAL.COREN","ENFERMEIRO.NOME","ENFERMEIRO.COREN","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">AVALIAÇÃO DE ENFERMAGEM</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Avaliação Periódica · {{DATA.HOJE}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Data da Avaliação</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Enfermeiro(a) Avaliador</th><td>{{ENFERMEIRO.NOME}} · {{ENFERMEIRO.COREN}}</td></tr>
  <tr><th>Cuidador(a) Responsável</th><td>{{PROFISSIONAL.NOME}}</td></tr>
</table>

<h2>2. Avaliação Clínica</h2>
<h3>2.1 Sinais Vitais</h3>
<table>
  <tr><th style="width:35%">Parâmetro</th><th>Valor</th><th>Referência</th><th>Status</th></tr>
  <tr><td>Pressão Arterial</td><td>_______</td><td>120/80 mmHg</td><td>☐ Normal ☐ Alterada</td></tr>
  <tr><td>Frequência Cardíaca</td><td>_______</td><td>60–100 bpm</td><td>☐ Normal ☐ Alterada</td></tr>
  <tr><td>Frequência Respiratória</td><td>_______</td><td>12–20 irpm</td><td>☐ Normal ☐ Alterada</td></tr>
  <tr><td>Temperatura</td><td>_______</td><td>36–37.5 °C</td><td>☐ Normal ☐ Alterada</td></tr>
  <tr><td>Saturação O₂</td><td>_______</td><td>≥ 95%</td><td>☐ Normal ☐ Alterada</td></tr>
  <tr><td>Peso</td><td>_______</td><td>—</td><td>☐ Estável ☐ Alterado</td></tr>
</table>

<h3>2.2 Estado Geral</h3>
<table>
  <tr><th style="width:35%">Item</th><th>Avaliação</th></tr>
  <tr><td>Nível de consciência</td><td>☐ Alerta ☐ Confuso ☐ Sonolento ☐ Torporoso</td></tr>
  <tr><td>Comunicação</td><td>☐ Preservada ☐ Parcial ☐ Ausente</td></tr>
  <tr><td>Mobilidade</td><td>☐ Independente ☐ Assistida ☐ Dependente total</td></tr>
  <tr><td>Deglutição</td><td>☐ Preservada ☐ Disfagia leve ☐ Disfagia grave</td></tr>
  <tr><td>Controle esfincteriano</td><td>☐ Preservado ☐ Incontinência urinária ☐ Incontinência fecal ☐ Ambos</td></tr>
  <tr><td>Humor / comportamento</td><td>☐ Calmo ☐ Agitado ☐ Deprimido ☐ Ansioso</td></tr>
</table>

<h3>2.3 Integridade da Pele</h3>
<table>
  <tr><th style="width:35%">Item</th><th>Avaliação</th></tr>
  <tr><td>Estado geral da pele</td><td>☐ Íntegra ☐ Ressecada ☐ Edemaciada ☐ Alterada</td></tr>
  <tr><td>Lesão por pressão</td><td>☐ Ausente ☐ Grau I ☐ Grau II ☐ Grau III ☐ Grau IV</td></tr>
  <tr><td>Localização (se presente)</td><td>_______________________</td></tr>
  <tr><td>Outros ferimentos/curativos</td><td>_______________________</td></tr>
</table>

<h3>2.4 Nutrição e Hidratação</h3>
<table>
  <tr><th style="width:35%">Item</th><th>Avaliação</th></tr>
  <tr><td>Via de alimentação</td><td>☐ Oral ☐ SNE ☐ Gastrostomia ☐ Parenteral</td></tr>
  <tr><td>Aceitação alimentar</td><td>☐ Boa ☐ Regular ☐ Ruim ☐ Recusa</td></tr>
  <tr><td>Hidratação</td><td>☐ Adequada ☐ Insuficiente</td></tr>
</table>

<h2>3. Medicamentos em Uso</h2>
<table>
  <tr><th>Medicamento</th><th>Dose</th><th>Horário</th><th>Via</th><th>Observações</th></tr>
  <tr><td>_______________</td><td>_______</td><td>_______</td><td>_______</td><td>_______</td></tr>
  <tr><td>_______________</td><td>_______</td><td>_______</td><td>_______</td><td>_______</td></tr>
  <tr><td>_______________</td><td>_______</td><td>_______</td><td>_______</td><td>_______</td></tr>
</table>

<h2>4. Intercorrências desde a Última Avaliação</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h2>5. Conduta e Orientações</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h2>6. Próxima Avaliação</h2>
<p>Data prevista para próxima avaliação de enfermagem: <strong>___/___/______</strong></p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">{{ENFERMEIRO.COREN}}<br>Enfermeiro(a) Responsável</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Relatório de Alta",
    descricao: "Relatório formal emitido no encerramento do atendimento de home care, com resumo da evolução do paciente.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PACIENTE.DIAGNOSTICO","RESPONSAVEL.NOME","CONTRATO.DATA_INICIO","ENFERMEIRO.NOME","ENFERMEIRO.COREN","DATA.HOJE","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">RELATÓRIO DE ALTA DE HOME CARE</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Encerramento do Atendimento · {{DATA.HOJE}}</p>

<h2>1. Identificação do Paciente</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Início do Atendimento</th><td>{{CONTRATO.DATA_INICIO}}</td></tr>
  <tr><th>Data da Alta</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Duração do Atendimento</th><td>_______</td></tr>
</table>

<h2>2. Motivo da Alta</h2>
<p>☐ Melhora clínica e independência do paciente<br>☐ Transferência para instituição de longa permanência<br>☐ Hospitalização<br>☐ Óbito<br>☐ Solicitação da família<br>☐ Outro: _________________________</p>

<h2>3. Resumo do Atendimento</h2>
<h3>3.1 Estado na admissão</h3>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h3>3.2 Evolução clínica durante o atendimento</h3>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h3>3.3 Principais intercorrências</h3>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h3>3.4 Estado na alta</h3>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h2>4. Conduta na Alta</h2>
<h3>4.1 Orientações ao responsável</h3>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h3>4.2 Medicamentos prescritos na alta</h3>
<table>
  <tr><th>Medicamento</th><th>Dose</th><th>Horário</th><th>Via</th></tr>
  <tr><td>_______________</td><td>_______</td><td>_______</td><td>_______</td></tr>
  <tr><td>_______________</td><td>_______</td><td>_______</td><td>_______</td></tr>
</table>

<h3>4.3 Encaminhamentos</h3>
<ul>
  <li>☐ Consulta médica — Especialidade: _________________________</li>
  <li>☐ Exames de controle: _________________________</li>
  <li>☐ Fisioterapia / fonoaudiologia / outros</li>
  <li>☐ Retorno ao home care se necessário</li>
</ul>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">{{ENFERMEIRO.COREN}}<br>Enfermeiro(a) Responsável</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável pelo Paciente<br>Ciente das Orientações de Alta</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Comunicado de Reinternação",
    descricao: "Comunicado formal sobre hospitalização/reinternação do paciente durante o atendimento de home care.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","RESPONSAVEL.NOME","PROFISSIONAL.NOME","ENFERMEIRO.NOME","DATA.HOJE","EMPRESA.NOME_FANTASIA"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">COMUNICADO DE REINTERNAÇÃO HOSPITALAR</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Registro de Intercorrência · {{DATA.HOJE}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Data da Ocorrência</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Horário</th><td>_______h</td></tr>
  <tr><th>Cuidador(a) presente</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Notificado por</th><td>{{ENFERMEIRO.NOME}}</td></tr>
</table>

<h2>2. Motivo da Reinternação</h2>
<p>Descreva o motivo que levou à necessidade de hospitalização:</p>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h2>3. Sinais e Sintomas Observados</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h2>4. Providências Tomadas</h2>
<table>
  <tr><th style="width:35%">Ação</th><th>Responsável</th><th>Horário</th></tr>
  <tr><td>☐ SAMU acionado</td><td>___________</td><td>______h</td></tr>
  <tr><td>☐ Família comunicada</td><td>___________</td><td>______h</td></tr>
  <tr><td>☐ Empresa comunicada</td><td>___________</td><td>______h</td></tr>
  <tr><td>☐ Paciente transportado</td><td>___________</td><td>______h</td></tr>
  <tr><td>☐ Prontuário enviado</td><td>___________</td><td>______h</td></tr>
</table>

<h2>5. Hospital de Destino</h2>
<table>
  <tr><th style="width:35%">Hospital</th><td>_________________________</td></tr>
  <tr><th>Endereço</th><td>_________________________</td></tr>
  <tr><th>Contato</th><td>_________________________</td></tr>
  <tr><th>Médico responsável</th><td>_________________________</td></tr>
</table>

<h2>6. Status do Contrato durante a Internação</h2>
<div class="info-box">
  O contrato de home care fica <strong>suspenso</strong> durante o período de internação hospitalar. A escala de profissionais será mantida em reserva para retorno imediato após a alta hospitalar.
</div>

<h2>7. Observações Adicionais</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Cuidador(a) presente na ocorrência</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">Enfermeiro(a) — Notificação</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Registro de Visita Técnica",
    descricao: "Registro de visita técnica de enfermagem ao domicílio do paciente.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PACIENTE.ENDERECO","RESPONSAVEL.NOME","PROFISSIONAL.NOME","ENFERMEIRO.NOME","ENFERMEIRO.COREN","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">REGISTRO DE VISITA TÉCNICA DE ENFERMAGEM</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{DATA.HOJE}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Endereço</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Responsável presente</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Cuidador(a) escalado</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Enfermeiro(a) visitante</th><td>{{ENFERMEIRO.NOME}} · {{ENFERMEIRO.COREN}}</td></tr>
  <tr><th>Data / Hora</th><td>{{DATA.HOJE}} · ______h às ______h</td></tr>
  <tr><th>Tipo de visita</th><td>☐ Rotina ☐ Avaliação ☐ Urgência ☐ Supervisão</td></tr>
</table>

<h2>2. Estado do Paciente</h2>
<table>
  <tr><th style="width:35%">PA</th><td>_______</td><th style="width:20%">FC</th><td>_______</td></tr>
  <tr><th>FR</th><td>_______</td><th>Temp</th><td>_______</td></tr>
  <tr><th>SatO₂</th><td>_______</td><th>Glicemia</th><td>_______</td></tr>
  <tr><th>Peso</th><td>_______</td><th>Nível consciência</th><td>_______</td></tr>
</table>

<h2>3. Avaliação do Ambiente</h2>
<table>
  <tr><th style="width:50%">Item</th><th>Status</th><th>Observações</th></tr>
  <tr><td>Organização e limpeza do quarto</td><td>☐ Adequado ☐ Inadequado</td><td></td></tr>
  <tr><td>Ventilação e iluminação</td><td>☐ Adequado ☐ Inadequado</td><td></td></tr>
  <tr><td>Segurança do ambiente</td><td>☐ Adequado ☐ Inadequado</td><td></td></tr>
  <tr><td>Equipamentos em ordem</td><td>☐ Adequado ☐ Inadequado</td><td></td></tr>
  <tr><td>Estoque de materiais</td><td>☐ Adequado ☐ Reposição necessária</td><td></td></tr>
  <tr><td>Medicamentos organizados</td><td>☐ Adequado ☐ Inadequado</td><td></td></tr>
</table>

<h2>4. Avaliação do Cuidador em Campo</h2>
<table>
  <tr><th style="width:50%">Critério</th><th>Status</th></tr>
  <tr><td>Conhecimento das rotinas do paciente</td><td>☐ Satisfatório ☐ Necessita orientação</td></tr>
  <tr><td>Técnica de higienização</td><td>☐ Correta ☐ Necessita correção</td></tr>
  <tr><td>Administração de medicamentos</td><td>☐ Correta ☐ Necessita treinamento</td></tr>
  <tr><td>Registro de evoluções</td><td>☐ Atualizado ☐ Desatualizado</td></tr>
  <tr><td>Relacionamento com o paciente</td><td>☐ Adequado ☐ Necessita melhoria</td></tr>
</table>

<h2>5. Condutas e Orientações</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h2>6. Próxima Visita Programada</h2>
<p><strong>___/___/______</strong> · Tipo: ☐ Rotina ☐ Retorno ☐ Urgência</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">{{ENFERMEIRO.COREN}}<br>Enfermeiro(a) Visitante</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável — Ciente da Visita</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Registro de Intercorrência",
    descricao: "Registro formal de intercorrência clínica ou operacional durante o atendimento de home care.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PROFISSIONAL.NOME","ENFERMEIRO.NOME","DATA.HOJE","EMPRESA.NOME_FANTASIA"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">REGISTRO DE INTERCORRÊNCIA</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Home Care · {{EMPRESA.NOME_FANTASIA}}</p>

<h2>1. Identificação da Ocorrência</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Cuidador(a) presente</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Data</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Horário da ocorrência</th><td>______h</td></tr>
  <tr><th>Horário do registro</th><td>______h</td></tr>
  <tr><th>Turno</th><td>☐ Diurno ☐ Noturno</td></tr>
</table>

<h2>2. Classificação da Intercorrência</h2>
<table>
  <tr>
    <td style="width:50%">
      <strong>Clínica:</strong><br>
      ☐ Queda<br>☐ Alteração de nível de consciência<br>☐ Dificuldade respiratória<br>
      ☐ Convulsão<br>☐ Dor intensa<br>☐ Sangramento<br>☐ Alteração de sinais vitais<br>☐ Reação medicamentosa<br>☐ Outra: ___________
    </td>
    <td style="width:50%">
      <strong>Operacional:</strong><br>
      ☐ Falta/ausência do cuidador<br>☐ Conflito com a família<br>☐ Falta de material/medicamento<br>
      ☐ Problema com equipamento<br>☐ Solicitação de cobertura emergencial<br>☐ Outra: ___________
    </td>
  </tr>
</table>

<h2>3. Descrição Detalhada</h2>
<p style="min-height:100px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h2>4. Conduta Imediata</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<h2>5. Encaminhamentos</h2>
<table>
  <tr><th style="width:50%">Ação</th><th>Realizada?</th><th>Por quem</th></tr>
  <tr><td>Família comunicada</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
  <tr><td>Enfermagem comunicada</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
  <tr><td>Empresa comunicada</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
  <tr><td>Médico acionado</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
  <tr><td>SAMU acionado</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
  <tr><td>Hospitalização</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
</table>

<h2>6. Avaliação do Enfermeiro</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Cuidador(a) — Relato da Ocorrência</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">Enfermeiro(a) — Avaliação e Conduta</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Checklist Assistencial",
    descricao: "Checklist diário de cuidados assistenciais a ser preenchido pelo cuidador a cada turno.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PROFISSIONAL.NOME","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">CHECKLIST ASSISTENCIAL DIÁRIO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:20px;">Paciente: {{PACIENTE.NOME}} · Profissional: {{PROFISSIONAL.NOME}} · Data: {{DATA.HOJE}}</p>

<p><strong>Turno:</strong> ☐ Diurno (7h–19h) &nbsp; ☐ Noturno (19h–7h) &nbsp;&nbsp; <strong>Horário de entrada:</strong> ______h &nbsp; <strong>Saída:</strong> ______h</p>

<h2>1. Higiene e Conforto</h2>
<table>
  <thead><tr><th style="width:60%">Atividade</th><th style="text-align:center">Realizado</th><th>Horário</th><th>Obs.</th></tr></thead>
  <tbody>
    <tr><td>Banho (leito / banheiro)</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
    <tr><td>Higiene oral</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
    <tr><td>Higiene íntima</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
    <tr><td>Troca de fraldas</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
    <tr><td>Troca de roupas de cama</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
    <tr><td>Hidratação da pele</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
  </tbody>
</table>

<h2>2. Alimentação e Medicação</h2>
<table>
  <thead><tr><th style="width:45%">Item</th><th>Horário 1</th><th>Horário 2</th><th>Horário 3</th><th>Obs.</th></tr></thead>
  <tbody>
    <tr><td>Café da manhã / refeição</td><td>______h</td><td>—</td><td>—</td><td></td></tr>
    <tr><td>Almoço / jantar</td><td>______h</td><td>—</td><td>—</td><td></td></tr>
    <tr><td>Lanche intermediário</td><td>______h</td><td>______h</td><td>—</td><td></td></tr>
    <tr><td>Hidratação (água/sucos)</td><td>______h</td><td>______h</td><td>______h</td><td></td></tr>
    <tr><td>Medicamentos (via oral)</td><td>______h</td><td>______h</td><td>______h</td><td></td></tr>
  </tbody>
</table>

<h2>3. Mobilização e Posicionamento</h2>
<table>
  <thead><tr><th style="width:60%">Atividade</th><th style="text-align:center">Realizado</th><th>Horário</th></tr></thead>
  <tbody>
    <tr><td>Mudança de decúbito (a cada 2h)</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h / ______h</td></tr>
    <tr><td>Mobilização passiva membros</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td></tr>
    <tr><td>Deambulação assistida</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td></tr>
    <tr><td>Sentar à poltrona / cadeira</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td></tr>
  </tbody>
</table>

<h2>4. Sinais Vitais</h2>
<table>
  <thead><tr><th>Parâmetro</th><th>Manhã</th><th>Tarde</th><th>Noite</th></tr></thead>
  <tbody>
    <tr><td>Pressão Arterial</td><td>_______</td><td>_______</td><td>_______</td></tr>
    <tr><td>FC / Pulso</td><td>_______</td><td>_______</td><td>_______</td></tr>
    <tr><td>Temperatura</td><td>_______</td><td>_______</td><td>_______</td></tr>
    <tr><td>SatO₂</td><td>_______</td><td>_______</td><td>_______</td></tr>
    <tr><td>Glicemia</td><td>_______</td><td>_______</td><td>_______</td></tr>
  </tbody>
</table>

<h2>5. Eliminações</h2>
<p>Diurese: ☐ Presente ☐ Ausente &nbsp;|&nbsp; Evacuação: ☐ Presente ☐ Ausente · Consistência: ☐ Normal ☐ Pastosa ☐ Líquida</p>

<h2>6. Ocorrências e Observações do Turno</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>

<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Cuidador(a) — Assinatura do Turno</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Plano Terapêutico",
    descricao: "Plano terapêutico multidisciplinar com metas, intervenções e cronograma de acompanhamento.",
    categoria_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PACIENTE.DIAGNOSTICO","PACIENTE.IDADE","RESPONSAVEL.NOME","ENFERMEIRO.NOME","ENFERMEIRO.COREN","CONTRATO.DATA_INICIO","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">PLANO TERAPÊUTICO INDIVIDUAL</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Home Care · {{DATA.HOJE}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Idade</th><td>{{PACIENTE.IDADE}}</td></tr>
  <tr><th>Diagnóstico Principal</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Início do Atendimento</th><td>{{CONTRATO.DATA_INICIO}}</td></tr>
  <tr><th>Elaborado por</th><td>{{ENFERMEIRO.NOME}} · {{ENFERMEIRO.COREN}}</td></tr>
</table>

<h2>2. Diagnósticos e Comorbidades</h2>
<table>
  <tr><th>#</th><th>Diagnóstico / Condição</th><th>Status</th></tr>
  <tr><td>1</td><td>{{PACIENTE.DIAGNOSTICO}}</td><td>Principal</td></tr>
  <tr><td>2</td><td>___________________________</td><td>Comorbidade</td></tr>
  <tr><td>3</td><td>___________________________</td><td>Comorbidade</td></tr>
</table>

<h2>3. Metas Terapêuticas</h2>
<table>
  <tr><th style="width:40%">Meta</th><th>Prazo</th><th>Indicador</th></tr>
  <tr><td>Manutenção da integridade da pele sem lesão por pressão</td><td>Contínuo</td><td>Ausência de LPP</td></tr>
  <tr><td>Controle dos sinais vitais dentro dos parâmetros normais</td><td>Diário</td><td>PA, FC, SatO₂</td></tr>
  <tr><td>Nutrição e hidratação adequadas</td><td>Diário</td><td>Ingesta registrada</td></tr>
  <tr><td>Mobilização e prevenção de complicações por imobilismo</td><td>Diário</td><td>Protocolo de mobilização</td></tr>
  <tr><td>___________________________</td><td>___________</td><td>___________</td></tr>
</table>

<h2>4. Intervenções por Área</h2>
<h3>4.1 Enfermagem</h3>
<ul>
  <li>Avaliação clínica periódica (quinzenal ou conforme necessidade)</li>
  <li>Supervisão de curativos e cuidados com a pele</li>
  <li>Controle e revisão da prescrição medicamentosa</li>
  <li>Orientação e capacitação contínua do cuidador</li>
</ul>

<h3>4.2 Cuidados Diários</h3>
<ul>
  <li>Higiene completa diária</li>
  <li>Mudança de decúbito a cada 2 horas</li>
  <li>Administração de medicamentos conforme prescrição</li>
  <li>Registro de sinais vitais e eliminações</li>
  <li>Estímulo à comunicação e interação social</li>
</ul>

<h3>4.3 Nutrição</h3>
<ul>
  <li>Dieta: _________________________ (prescrição médica/nutricional)</li>
  <li>Via de administração: ☐ Oral ☐ SNE ☐ Gastrostomia</li>
  <li>Consistência: ☐ Normal ☐ Pastosa ☐ Líquida ☐ Hipercalórica</li>
  <li>Restrições: _________________________</li>
</ul>

<h3>4.4 Reabilitação e Estimulação</h3>
<ul>
  <li>Fisioterapia: ☐ Prescrita ☐ Não indicada · Frequência: _______________</li>
  <li>Fonoaudiologia: ☐ Prescrita ☐ Não indicada</li>
  <li>Estimulação cognitiva: ☐ Sim ☐ Não · Tipo: _______________</li>
  <li>Terapia ocupacional: ☐ Prescrita ☐ Não indicada</li>
</ul>

<h2>5. Medicamentos Prescritos</h2>
<table>
  <tr><th>Medicamento</th><th>Dose</th><th>Horário</th><th>Via</th><th>Prescritor</th></tr>
  <tr><td>___________</td><td>_____</td><td>_____</td><td>_____</td><td>___________</td></tr>
  <tr><td>___________</td><td>_____</td><td>_____</td><td>_____</td><td>___________</td></tr>
  <tr><td>___________</td><td>_____</td><td>_____</td><td>_____</td><td>___________</td></tr>
</table>

<h2>6. Alertas e Contraindicações</h2>
<div class="warning-box">
  <strong>Alergias:</strong> ___________________________<br>
  <strong>Contraindicações:</strong> ___________________________<br>
  <strong>Sinais de alerta para acionar o SAMU:</strong> ___________________________
</div>

<h2>7. Cronograma de Revisão do Plano</h2>
<table>
  <tr><th>Data</th><th>Tipo de Revisão</th><th>Responsável</th></tr>
  <tr><td>___/___/______</td><td>Revisão quinzenal</td><td>{{ENFERMEIRO.NOME}}</td></tr>
  <tr><td>___/___/______</td><td>Revisão mensal</td><td>{{ENFERMEIRO.NOME}}</td></tr>
</table>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">{{ENFERMEIRO.COREN}}<br>Enfermeiro(a) Responsável</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável — Ciente do Plano</span></div>
  </div>
</div>`
  });

  console.log("[107] Bloco 075 (ASSISTENCIAL) concluído.");

  // ══════════════════════════════════════════════════════════════════════════
  // ORIGEM: migration 076 — OPERACIONAL (7) + RH (8) + FINANCEIRO (6) +
  // ADMINISTRATIVO (4, sendo "Ata de Reunião" já criada abaixo com o
  // conteúdo v2 final da migration 086, não o v1 desta 076).
  // ══════════════════════════════════════════════════════════════════════════

  seedTemplate({
    nome: "Ordem de Serviço",
    descricao: "Ordem de serviço emitida para profissionais com as instruções do atendimento.",
    categoria_legado: "outro", categoria_id: catOp, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PACIENTE.ENDERECO","PROFISSIONAL.NOME","PROFISSIONAL.FUNCAO","CONTRATO.CARGA_HORARIA","DATA.HOJE","EMPRESA.NOME_FANTASIA"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">ORDEM DE SERVIÇO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">OS n.º {{DOCUMENTO.NUMERO}} · {{DATA.HOJE}}</p>

<h2>1. Dados do Profissional</h2>
<table>
  <tr><th style="width:35%">Profissional</th><td><strong>{{PROFISSIONAL.NOME}}</strong></td></tr>
  <tr><th>Função</th><td>{{PROFISSIONAL.FUNCAO}}</td></tr>
  <tr><th>Telefone</th><td>{{PROFISSIONAL.TELEFONE}}</td></tr>
</table>

<h2>2. Local de Atendimento</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td><strong>{{PACIENTE.NOME}}</strong></td></tr>
  <tr><th>Endereço</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Bairro</th><td>{{PACIENTE.BAIRRO}} — {{PACIENTE.CIDADE}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
</table>

<h2>3. Escala</h2>
<table>
  <tr><th style="width:35%">Regime</th><td>{{CONTRATO.CARGA_HORARIA}} por dia</td></tr>
  <tr><th>Turno</th><td>☐ Diurno (7h–19h) &nbsp; ☐ Noturno (19h–7h) &nbsp; ☐ 24h</td></tr>
  <tr><th>Data de Início</th><td>{{CONTRATO.DATA_INICIO}}</td></tr>
  <tr><th>Responsável familiar</th><td>{{RESPONSAVEL.NOME}} · {{RESPONSAVEL.TELEFONE}}</td></tr>
</table>

<h2>4. Atividades e Responsabilidades</h2>
<ul>
  <li>Seguir rigorosamente o Plano Assistencial aprovado pela enfermagem</li>
  <li>Realizar higiene corporal, alimentação e medicação conforme orientações</li>
  <li>Preencher o Checklist Assistencial a cada turno</li>
  <li>Registrar qualquer intercorrência imediatamente via WhatsApp/telefone</li>
  <li>Não deixar o paciente desassistido em nenhum momento</li>
  <li>Não receber visitantes no domicílio sem autorização da família</li>
</ul>

<h2>5. Contatos de Urgência</h2>
<table>
  <tr><th style="width:40%">Coordenação Operacional</th><td>{{EMPRESA.TELEFONE}}</td></tr>
  <tr><th>Responsável familiar</th><td>{{RESPONSAVEL.TELEFONE}}</td></tr>
  <tr><th>SAMU</th><td>192</td></tr>
  <tr><th>Bombeiros</th><td>193</td></tr>
</table>

<div class="warning-box" style="margin-top:16px;">
  <strong>Importante:</strong> Em caso de dúvidas sobre medicamentos, alterações clínicas ou qualquer intercorrência, entre em contato imediatamente com a coordenação. Não tome decisões médicas sem orientação.
</div>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente da Ordem de Serviço</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Coordenação Operacional</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Solicitação de Cobertura",
    descricao: "Formulário de solicitação de cobertura de plantão por ausência ou necessidade emergencial.",
    categoria_legado: "outro", categoria_id: catOp, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PROFISSIONAL.NOME","EMPRESA.NOME_FANTASIA","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">SOLICITAÇÃO DE COBERTURA DE PLANTÃO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · {{DATA.HOJE}}</p>

<div class="warning-box">
  <strong>URGÊNCIA:</strong> ☐ Alta (responder em até 2h) &nbsp; ☐ Média (até 6h) &nbsp; ☐ Baixa (até 24h)
</div>

<h2>1. Dados do Plantão</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Endereço</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Profissional ausente</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Turno</th><td>☐ Diurno (7h–19h) ☐ Noturno (19h–7h) ☐ 24h</td></tr>
  <tr><th>Data/hora da cobertura</th><td>___/___/______ às ______h</td></tr>
  <tr><th>Duração</th><td>______ horas</td></tr>
</table>

<h2>2. Motivo da Ausência</h2>
<p>☐ Doença (atestado pendente) &nbsp; ☐ Emergência familiar &nbsp; ☐ Falta injustificada &nbsp; ☐ Férias/folga &nbsp; ☐ Outro: ___________</p>

<h2>3. Perfil do Profissional para Cobertura</h2>
<table>
  <tr><th style="width:35%">Função necessária</th><td>{{PROFISSIONAL.FUNCAO}}</td></tr>
  <tr><th>Experiência mínima</th><td>☐ Home care ☐ Idosos ☐ Acamados ☐ Alzheimer ☐ Cuidados paliativos</td></tr>
  <tr><th>Requisitos especiais</th><td>___________________________</td></tr>
</table>

<h2>4. Informações para o Profissional de Cobertura</h2>
<ul>
  <li>Plano Assistencial disponível na residência</li>
  <li>Medicamentos organizados no armário de medicamentos</li>
  <li>Familiar responsável: {{RESPONSAVEL.NOME}} · {{RESPONSAVEL.TELEFONE}}</li>
  <li>Coordenação: {{EMPRESA.TELEFONE}}</li>
</ul>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">Solicitante<br><span style="font-size:11px;color:#6b7280;">Nome e assinatura</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Coordenação Operacional<br><span style="font-size:11px;color:#6b7280;">{{EMPRESA.NOME_FANTASIA}}</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Comunicação ao Cliente",
    descricao: "Comunicado formal da empresa ao cliente/responsável sobre informações operacionais, mudanças ou avisos.",
    categoria_legado: "outro", categoria_id: catOp, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","PACIENTE.NOME","EMPRESA.NOME_FANTASIA","DATA.HOJE_EXTENSO"],
    conteudo: `<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<p style="margin-top:24px;"><strong>Sr(a). {{RESPONSAVEL.NOME}}</strong><br>Responsável pelo(a) paciente: <strong>{{PACIENTE.NOME}}</strong></p>

<h1 style="font-size:18px;font-weight:700;margin:32px 0 16px 0;">COMUNICADO OPERACIONAL</h1>

<p>Prezado(a) Sr(a). <strong>{{RESPONSAVEL.NOME}}</strong>,</p>

<p>A equipe da <strong>{{EMPRESA.NOME_FANTASIA}}</strong> entra em contato para comunicar a seguinte informação operacional referente ao atendimento do(a) paciente <strong>{{PACIENTE.NOME}}</strong>:</p>

<div class="info-box" style="min-height:80px;">
  <p><strong>Assunto:</strong> ___________________________</p>
  <p>_______________________________________________________________________________________________________________________________</p>
</div>

<h2>Ações Necessárias da Família</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>Prazo</h2>
<p>Solicitamos sua resposta ou ação até: <strong>___/___/______</strong></p>

<p style="margin-top:24px;">Para esclarecimentos, entre em contato pelo telefone <strong>{{EMPRESA.TELEFONE}}</strong> ou WhatsApp.</p>
<p>Atenciosamente,</p>

<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Coordenação Operacional</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Comunicação ao Profissional",
    descricao: "Comunicado formal da empresa ao profissional/cuidador sobre informações operacionais, mudanças de escala ou orientações.",
    categoria_legado: "outro", categoria_id: catOp, layout_id: layoutId,
    placeholders: ["PROFISSIONAL.NOME","PACIENTE.NOME","EMPRESA.NOME_FANTASIA","DATA.HOJE_EXTENSO"],
    conteudo: `<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<p style="margin-top:24px;">Para: <strong>{{PROFISSIONAL.NOME}}</strong><br>Função: <strong>{{PROFISSIONAL.FUNCAO}}</strong></p>

<h1 style="font-size:18px;font-weight:700;margin:32px 0 16px 0;">COMUNICADO AO PROFISSIONAL</h1>

<p>A coordenação da <strong>{{EMPRESA.NOME_FANTASIA}}</strong> comunica as seguintes informações referentes à sua escala/atendimento:</p>

<div class="info-box" style="min-height:80px;">
  <p><strong>Assunto:</strong> ___________________________</p>
  <p>_______________________________________________________________________________________________________________________________</p>
</div>

<h2>Ação Necessária</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>Prazo para Confirmação</h2>
<p>Solicitamos confirmação de recebimento e ação até: <strong>___/___/______</strong></p>

<div class="warning-box">
  A não confirmação neste prazo poderá resultar em remanejamento da escala e aplicação das penalidades previstas no contrato de prestação.
</div>

<p style="margin-top:24px;">Dúvidas: <strong>{{EMPRESA.TELEFONE}}</strong></p>

<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Coordenação Operacional</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente — Assinatura do Profissional</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Registro de Ocorrência",
    descricao: "Registro formal de ocorrência operacional ou disciplinar durante o atendimento.",
    categoria_legado: "outro", categoria_id: catOp, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PROFISSIONAL.NOME","RESPONSAVEL.NOME","EMPRESA.NOME_FANTASIA","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">REGISTRO DE OCORRÊNCIA</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">RO n.º {{DOCUMENTO.NUMERO}} · {{DATA.HOJE}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Data/Hora</th><td>{{DATA.HOJE}} · ______h</td></tr>
  <tr><th>Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Profissional envolvido</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Familiar presente</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Registrado por</th><td>___________________________</td></tr>
</table>

<h2>2. Tipo de Ocorrência</h2>
<p>
  ☐ Comportamental / Disciplinar &nbsp; ☐ Clínica / Assistencial &nbsp; ☐ Dano ao patrimônio<br>
  ☐ Conflito interpessoal &nbsp; ☐ Não comparecimento &nbsp; ☐ Outra: ___________
</p>

<h2>3. Descrição da Ocorrência</h2>
<p style="min-height:100px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>4. Testemunhas</h2>
<table>
  <tr><th style="width:40%">Nome</th><th>Vínculo</th><th>Contato</th></tr>
  <tr><td>___________________</td><td>___________</td><td>___________</td></tr>
  <tr><td>___________________</td><td>___________</td><td>___________</td></tr>
</table>

<h2>5. Providências Imediatas</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>6. Encaminhamento</h2>
<p>
  ☐ Advertência verbal &nbsp; ☐ Advertência escrita &nbsp; ☐ Suspensão<br>
  ☐ Comunicado à família &nbsp; ☐ Remanejamento de escala &nbsp; ☐ Rescisão<br>
  ☐ Outro: ___________
</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente da Ocorrência</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Coordenação — Responsável pelo Registro</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Registro de Visita Domiciliar",
    descricao: "Registro operacional de visita domiciliar de coordenação ou supervisão.",
    categoria_legado: "outro", categoria_id: catOp, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","PACIENTE.ENDERECO","RESPONSAVEL.NOME","EMPRESA.NOME_FANTASIA","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">REGISTRO DE VISITA DOMICILIAR</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · {{DATA.HOJE}}</p>

<h2>1. Dados da Visita</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Endereço</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Familiar presente</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Visitante (empresa)</th><td>___________________________</td></tr>
  <tr><th>Data / Hora</th><td>{{DATA.HOJE}} · ______h às ______h</td></tr>
  <tr><th>Objetivo da visita</th><td>☐ Rotina ☐ Resolução de problema ☐ Avaliação ☐ Implantação</td></tr>
</table>

<h2>2. Pontos Abordados</h2>
<table>
  <tr><th style="width:50%">Assunto</th><th>Status</th></tr>
  <tr><td>Satisfação da família com o serviço</td><td>☐ Ótimo ☐ Bom ☐ Regular ☐ Insatisfatório</td></tr>
  <tr><td>Desempenho do cuidador em campo</td><td>☐ Ótimo ☐ Bom ☐ Regular ☐ Insatisfatório</td></tr>
  <tr><td>Condições do ambiente de atendimento</td><td>☐ Adequado ☐ Necessita ajustes</td></tr>
  <tr><td>Materiais e medicamentos disponíveis</td><td>☐ Adequado ☐ Necessita reposição</td></tr>
  <tr><td>Documentação atualizada</td><td>☐ Sim ☐ Não</td></tr>
</table>

<h2>3. Demandas e Resolutivas</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>4. Próximos Passos</h2>
<table>
  <tr><th>Ação</th><th>Responsável</th><th>Prazo</th></tr>
  <tr><td>___________________________</td><td>___________</td><td>___/___/______</td></tr>
  <tr><td>___________________________</td><td>___________</td><td>___/___/______</td></tr>
</table>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Familiar Presente — Ciente</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Representante da Empresa</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Checklist de Implantação",
    descricao: "Checklist de verificação para implantação de novo atendimento de home care.",
    categoria_legado: "outro", categoria_id: catOp, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","RESPONSAVEL.NOME","PROFISSIONAL.NOME","ENFERMEIRO.NOME","CONTRATO.DATA_INICIO","EMPRESA.NOME_FANTASIA"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">CHECKLIST DE IMPLANTAÇÃO DE ATENDIMENTO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · Data de início: {{CONTRATO.DATA_INICIO}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Cuidador(a) escalado</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Enfermeiro Responsável</th><td>{{ENFERMEIRO.NOME}}</td></tr>
</table>

<h2>2. Documentação — Paciente</h2>
<table>
  <tr><th style="width:60%">Item</th><th style="text-align:center">OK</th><th>Responsável</th></tr>
  <tr><td>Contrato de prestação de serviços assinado</td><td style="text-align:center">☐</td><td>Comercial</td></tr>
  <tr><td>Termo de Responsabilidade assinado</td><td style="text-align:center">☐</td><td>Comercial</td></tr>
  <tr><td>Cópia do documento de identidade do responsável</td><td style="text-align:center">☐</td><td>Comercial</td></tr>
  <tr><td>Laudos e receitas médicas atualizadas</td><td style="text-align:center">☐</td><td>Família</td></tr>
  <tr><td>Plano Assistencial elaborado e assinado</td><td style="text-align:center">☐</td><td>Enfermagem</td></tr>
  <tr><td>Lista de medicamentos atualizada</td><td style="text-align:center">☐</td><td>Enfermagem</td></tr>
</table>

<h2>3. Documentação — Profissional</h2>
<table>
  <tr><th style="width:60%">Item</th><th style="text-align:center">OK</th></tr>
  <tr><td>Contrato do prestador assinado</td><td style="text-align:center">☐</td></tr>
  <tr><td>Termo de Confidencialidade assinado</td><td style="text-align:center">☐</td></tr>
  <tr><td>Termo LGPD assinado</td><td style="text-align:center">☐</td></tr>
  <tr><td>Documentos pessoais recebidos (RG, CPF, registro)</td><td style="text-align:center">☐</td></tr>
  <tr><td>Ordem de Serviço emitida e entregue</td><td style="text-align:center">☐</td></tr>
</table>

<h2>4. Ambiente e Materiais</h2>
<table>
  <tr><th style="width:60%">Item</th><th style="text-align:center">OK</th><th>Observações</th></tr>
  <tr><td>Quarto/leito adequado e seguro</td><td style="text-align:center">☐</td><td></td></tr>
  <tr><td>Iluminação e ventilação adequadas</td><td style="text-align:center">☐</td><td></td></tr>
  <tr><td>Fraldas e materiais de higiene disponíveis</td><td style="text-align:center">☐</td><td></td></tr>
  <tr><td>Medicamentos organizados e identificados</td><td style="text-align:center">☐</td><td></td></tr>
  <tr><td>Equipamentos necessários disponíveis (cama, cadeira, etc.)</td><td style="text-align:center">☐</td><td></td></tr>
  <tr><td>Contatos de emergência fixados no local</td><td style="text-align:center">☐</td><td></td></tr>
</table>

<h2>5. Orientações à Família</h2>
<table>
  <tr><th style="width:60%">Item</th><th style="text-align:center">Realizado</th></tr>
  <tr><td>Apresentação da equipe e forma de contato</td><td style="text-align:center">☐</td></tr>
  <tr><td>Explicação do Plano Assistencial</td><td style="text-align:center">☐</td></tr>
  <tr><td>Orientações sobre medicamentos</td><td style="text-align:center">☐</td></tr>
  <tr><td>Processo de comunicação de intercorrências</td><td style="text-align:center">☐</td></tr>
  <tr><td>Forma de pagamento e faturamento</td><td style="text-align:center">☐</td></tr>
</table>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Familiar — Implantação concluída</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">Enfermeiro(a) — Implantação concluída</span></div>
  </div>
</div>`
  });

  console.log("[107] Bloco 076 — OPERACIONAL concluído.");

  seedTemplate({
    nome: "Contrato do Prestador",
    descricao: "Contrato de prestação de serviços entre a empresa e o profissional autônomo (cuidador/técnico).",
    categoria_legado: "outro", categoria_id: catRH, layout_id: layoutId,
    placeholders: ["PROFISSIONAL.NOME","PROFISSIONAL.CPF","PROFISSIONAL.FUNCAO","EMPRESA.RAZAO_SOCIAL","EMPRESA.CNPJ","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">CONTRATO DE PRESTAÇÃO DE SERVIÇOS AUTÔNOMOS</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Profissional Parceiro</p>

<p><strong>CONTRATANTE:</strong> {{EMPRESA.RAZAO_SOCIAL}}, CNPJ n.º {{EMPRESA.CNPJ}}, doravante denominada <strong>DOCE CUIDADO</strong>.</p>
<p><strong>CONTRATADO(A):</strong> {{PROFISSIONAL.NOME}}, CPF n.º {{PROFISSIONAL.CPF}}, função: <strong>{{PROFISSIONAL.FUNCAO}}</strong>, doravante denominado(a) <strong>PRESTADOR(A)</strong>.</p>

<h2>I. Do Objeto</h2>
<p>O(A) PRESTADOR(A) compromete-se a prestar serviços de <strong>{{PROFISSIONAL.FUNCAO}}</strong> de forma autônoma, nas residências dos pacientes indicados pela DOCE CUIDADO, conforme escalas programadas.</p>

<h2>II. Da Natureza da Relação</h2>
<p>Fica expressamente estabelecido que a relação entre as partes é de natureza civil, sem qualquer vínculo empregatício, subordinação hierárquica permanente ou exclusividade. O(A) PRESTADOR(A) é profissional autônomo(a) e poderá prestar serviços para outros clientes, desde que não haja conflito de interesse ou quebra de confidencialidade.</p>

<h2>III. Das Obrigações do Prestador</h2>
<ol>
  <li>Comparecer nos locais e horários determinados nas ordens de serviço;</li>
  <li>Portar seus documentos pessoais e comprovante de habilitação profissional;</li>
  <li>Seguir rigorosamente o Plano Assistencial de cada paciente;</li>
  <li>Comunicar imediatamente qualquer intercorrência à coordenação;</li>
  <li>Manter sigilo absoluto sobre informações dos pacientes e famílias;</li>
  <li>Comunicar com antecedência mínima de 24h qualquer impossibilidade de cumprimento da escala;</li>
  <li>Manter postura ética, profissional e respeitosa com pacientes e familiares.</li>
</ol>

<h2>IV. Da Remuneração</h2>
<p>O valor de cada plantão será informado na ordem de serviço correspondente. O pagamento será realizado conforme calendário de pagamentos da DOCE CUIDADO, mediante registro de ponto e comprovação de cumprimento.</p>

<h2>V. Da Vigência</h2>
<p>O presente contrato é firmado por prazo indeterminado, podendo ser encerrado por qualquer das partes mediante comunicação prévia de 15 (quinze) dias.</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{PROFISSIONAL.CPF}}<br>Prestador(a)</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Contratante</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Termo de Confidencialidade",
    descricao: "Termo de sigilo e confidencialidade assinado por profissionais e colaboradores.",
    categoria_legado: "outro", categoria_id: catRH, layout_id: layoutId,
    placeholders: ["PROFISSIONAL.NOME","PROFISSIONAL.CPF","EMPRESA.RAZAO_SOCIAL","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO DE CONFIDENCIALIDADE E SIGILO PROFISSIONAL</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">{{EMPRESA.RAZAO_SOCIAL}}</p>

<p>Eu, <strong>{{PROFISSIONAL.NOME}}</strong>, CPF n.º <strong>{{PROFISSIONAL.CPF}}</strong>, na qualidade de prestador(a) de serviços à <strong>{{EMPRESA.RAZAO_SOCIAL}}</strong> (DOCE CUIDADO HOME CARE), assumo os seguintes compromissos:</p>

<h2>I. Das Informações Confidenciais</h2>
<p>Compreendo que, no exercício de minhas atividades, terei acesso a informações sigilosas de natureza:</p>
<ul>
  <li><strong>Pessoal e familiar:</strong> dados, rotinas, histórico e situação familiar dos pacientes atendidos;</li>
  <li><strong>Clínica e de saúde:</strong> diagnósticos, medicamentos, prontuários, condições médicas;</li>
  <li><strong>Financeira:</strong> valores contratuais, situação econômica dos clientes;</li>
  <li><strong>Institucional:</strong> processos internos, estratégias, dados de clientes e colaboradores da empresa.</li>
</ul>

<h2>II. Das Obrigações</h2>
<ol>
  <li>Não divulgar, sob nenhuma hipótese, quaisquer informações confidenciais a terceiros;</li>
  <li>Não utilizar tais informações para proveito próprio ou de terceiros;</li>
  <li>Não fotografar ou filmar pacientes, residências ou documentos sem expressa autorização;</li>
  <li>Não comentar sobre os pacientes em redes sociais, aplicativos ou qualquer meio de comunicação;</li>
  <li>Comunicar imediatamente à coordenação qualquer suspeita de violação de sigilo.</li>
</ol>

<h2>III. Da Vigência</h2>
<p>O presente termo tem validade pelo período em que mantiver vínculo com a DOCE CUIDADO e por prazo indeterminado após o encerramento, sendo os segredos industriais e dados de saúde protegidos permanentemente.</p>

<h2>IV. Das Penalidades</h2>
<p>O descumprimento deste termo sujeitará o(a) signatário(a) às sanções cíveis e criminais previstas na legislação vigente, incluindo a Lei n.º 13.709/2018 (LGPD) e o Código Penal Brasileiro.</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{PROFISSIONAL.CPF}}</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">Testemunha Institucional</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Termo LGPD",
    descricao: "Termo de consentimento e ciência sobre tratamento de dados pessoais conforme a LGPD.",
    categoria_legado: "outro", categoria_id: catRH, layout_id: layoutId,
    placeholders: ["PROFISSIONAL.NOME","PROFISSIONAL.CPF","EMPRESA.RAZAO_SOCIAL","EMPRESA.CNPJ","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO DE CONSENTIMENTO — LGPD</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Lei Geral de Proteção de Dados — Lei n.º 13.709/2018</p>

<p>Eu, <strong>{{PROFISSIONAL.NOME}}</strong>, CPF n.º <strong>{{PROFISSIONAL.CPF}}</strong>, declaro ter sido informado(a) e consinto com o tratamento dos meus dados pessoais pela <strong>{{EMPRESA.RAZAO_SOCIAL}}</strong> (CNPJ: {{EMPRESA.CNPJ}}), conforme os termos abaixo:</p>

<h2>1. Dados Coletados</h2>
<p>A empresa coletará os seguintes dados pessoais:</p>
<ul>
  <li>Dados de identificação: nome, RG, CPF, data de nascimento, filiação;</li>
  <li>Dados de contato: endereço, telefone, e-mail;</li>
  <li>Dados profissionais: formação, certificações, registros profissionais (COREN, CREFITO, etc.);</li>
  <li>Dados bancários para pagamento;</li>
  <li>Dados de saúde (quando obrigatório por lei ou segurança).</li>
</ul>

<h2>2. Finalidade do Tratamento</h2>
<ul>
  <li>Gestão do relacionamento contratual e pagamentos;</li>
  <li>Controle de escalas e agenda de atendimento;</li>
  <li>Cumprimento de obrigações legais e fiscais;</li>
  <li>Gestão da segurança dos atendimentos domiciliares;</li>
  <li>Comunicações relacionadas ao serviço prestado.</li>
</ul>

<h2>3. Armazenamento e Segurança</h2>
<p>Os dados serão armazenados em sistema seguro, com acesso restrito, pelo período necessário ao cumprimento das finalidades acima e às obrigações legais aplicáveis.</p>

<h2>4. Compartilhamento</h2>
<p>Os dados poderão ser compartilhados apenas com órgãos públicos quando exigido por lei. Não serão vendidos ou cedidos a terceiros para fins comerciais.</p>

<h2>5. Direitos do Titular</h2>
<p>O(A) signatário(a) poderá, a qualquer momento: acessar seus dados, solicitar correção, portabilidade ou exclusão, além de revogar este consentimento mediante solicitação formal à empresa.</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{PROFISSIONAL.CPF}}<br>Titular dos Dados</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">Controladora dos Dados</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Advertência",
    descricao: "Carta de advertência formal ao profissional por descumprimento de normas ou conduta inadequada.",
    categoria_legado: "outro", categoria_id: catRH, layout_id: layoutId,
    placeholders: ["PROFISSIONAL.NOME","PROFISSIONAL.FUNCAO","EMPRESA.NOME_FANTASIA","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">CARTA DE ADVERTÊNCIA</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Documento Confidencial — RH</p>

<p style="text-align:right;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<p style="margin-top:16px;">Para: <strong>{{PROFISSIONAL.NOME}}</strong><br>Função: {{PROFISSIONAL.FUNCAO}}</p>

<h1 style="font-size:16px;font-weight:700;margin:24px 0 16px 0;">ADVERTÊNCIA</h1>

<p>A <strong>{{EMPRESA.NOME_FANTASIA}}</strong> vem, por meio desta, formalizar advertência ao(à) profissional <strong>{{PROFISSIONAL.NOME}}</strong>, em função dos seguintes fatos ocorridos:</p>

<h2>Motivo da Advertência</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>Data(s) da Ocorrência</h2>
<p>___/___/______ · ___/___/______</p>

<h2>Base Legal e Contratual</h2>
<p>A conduta acima descrita contraria:</p>
<ul>
  <li>☐ Cláusulas do Contrato de Prestação de Serviços</li>
  <li>☐ Termo de Confidencialidade assinado</li>
  <li>☐ Código de Conduta Profissional</li>
  <li>☐ Orientações da coordenação</li>
  <li>☐ Outras: ___________________________</li>
</ul>

<h2>Consequências e Expectativas</h2>
<p>A reincidência de condutas semelhantes poderá acarretar em <strong>suspensão</strong> ou <strong>rescisão</strong> do contrato de prestação de serviços, sem prejuízo das responsabilidades civis ou criminais eventualmente cabíveis.</p>

<div class="info-box">
  O(A) profissional declara ter lido e compreendido o teor desta advertência e reconhece os fatos acima descritos.
</div>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente e de acordo — ou em desacordo (registrar)</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Coordenação / RH</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Declaração de Função",
    descricao: "Declaração emitida pela empresa atestando a função e período de prestação de serviços do profissional.",
    categoria_legado: "declaracao", categoria_id: catRH, layout_id: layoutId,
    placeholders: ["PROFISSIONAL.NOME","PROFISSIONAL.CPF","PROFISSIONAL.FUNCAO","EMPRESA.RAZAO_SOCIAL","EMPRESA.CNPJ","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">DECLARAÇÃO DE FUNÇÃO E PRESTAÇÃO DE SERVIÇOS</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">{{EMPRESA.RAZAO_SOCIAL}}</p>

<p><strong>{{EMPRESA.RAZAO_SOCIAL}}</strong>, inscrita no CNPJ sob o n.º <strong>{{EMPRESA.CNPJ}}</strong>, por meio de sua representante legal, <strong>DECLARA</strong> para os devidos fins que:</p>

<p style="text-align:center;font-size:14px;margin:32px 0;line-height:2;">
  O(A) profissional <strong>{{PROFISSIONAL.NOME}}</strong>,<br>
  portador(a) do CPF n.º <strong>{{PROFISSIONAL.CPF}}</strong>,<br>
  presta serviços autônomos à esta empresa na função de<br>
  <strong>{{PROFISSIONAL.FUNCAO}}</strong>,<br>
  desde ___/___/______.
</p>

<p>Os serviços são prestados de forma autônoma, sem vínculo empregatício, conforme contrato de prestação de serviços firmado entre as partes.</p>

<p>A presente declaração é fornecida a pedido do(a) interessado(a), para fins de <strong>___________________________</strong>, e não implica reconhecimento de qualquer relação trabalhista.</p>

<p style="text-align:center;margin-top:40px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.RAZAO_SOCIAL}}<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Representante Legal</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Avaliação do Profissional",
    descricao: "Formulário de avaliação de desempenho do profissional cuidador pela coordenação.",
    categoria_legado: "outro", categoria_id: catRH, layout_id: layoutId,
    placeholders: ["PROFISSIONAL.NOME","PROFISSIONAL.FUNCAO","PACIENTE.NOME","EMPRESA.NOME_FANTASIA","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">AVALIAÇÃO DE DESEMPENHO DO PROFISSIONAL</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · {{DATA.HOJE}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Profissional</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Função</th><td>{{PROFISSIONAL.FUNCAO}}</td></tr>
  <tr><th>Paciente atendido</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Período avaliado</th><td>___/___/______ a ___/___/______</td></tr>
  <tr><th>Avaliado por</th><td>___________________________</td></tr>
  <tr><th>Cargo do avaliador</th><td>___________________________</td></tr>
</table>

<h2>2. Critérios de Avaliação</h2>
<p><em>Pontuação: 1 = Insatisfatório · 2 = Regular · 3 = Bom · 4 = Muito Bom · 5 = Excelente</em></p>
<table>
  <tr><th style="width:55%">Critério</th><th style="text-align:center">Nota</th><th>Observações</th></tr>
  <tr><td>Pontualidade e assiduidade</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Apresentação pessoal e higiene</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Técnica nos cuidados prestados</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Relacionamento com o paciente</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Relacionamento com a família</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Comunicação com a coordenação</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Registro de evoluções e checklists</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Seguimento do Plano Assistencial</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Proatividade e iniciativa</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Ética e sigilo profissional</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td colspan="1"><strong>MÉDIA GERAL</strong></td><td style="text-align:center;font-weight:700;">___</td><td></td></tr>
</table>

<h2>3. Pontos Fortes</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>4. Pontos de Melhoria</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>5. Recomendação</h2>
<p>☐ Manter nas escalas &nbsp; ☐ Manter com acompanhamento &nbsp; ☐ Treinamento recomendado &nbsp; ☐ Desligamento recomendado</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente da Avaliação</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">___________________________<br><span style="font-size:11px;color:#6b7280;">Coordenação / Avaliador</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Recibo de Pagamento ao Prestador",
    descricao: "Recibo de pagamento de honorários ao profissional autônomo/prestador de serviços.",
    categoria_legado: "recibo", categoria_id: catRH, layout_id: layoutId,
    placeholders: ["PROFISSIONAL.NOME","PROFISSIONAL.CPF","PACIENTE.NOME","EMPRESA.RAZAO_SOCIAL","EMPRESA.CNPJ","DATA.HOJE_EXTENSO","DATA.MES_ANO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">RECIBO DE PAGAMENTO — PRESTADOR AUTÔNOMO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Competência: {{DATA.MES_ANO}}</p>

<div style="border:2px solid #1a1a1a;border-radius:4px;padding:20px;margin:20px 0;">
  <p style="margin:0 0 8px 0;font-size:13px;"><strong>RECEBEMOS DE:</strong> {{EMPRESA.RAZAO_SOCIAL}} (CNPJ: {{EMPRESA.CNPJ}})</p>
  <p style="margin:0 0 8px 0;font-size:13px;"><strong>REFERENTE A:</strong> Honorários pelos serviços de {{PROFISSIONAL.FUNCAO}} prestados no mês de {{DATA.MES_ANO}}, para atendimento do(a) paciente {{PACIENTE.NOME}}.</p>
  <p style="margin:0 0 8px 0;font-size:13px;"><strong>PERÍODO:</strong> ___/___/______ a ___/___/______</p>
  <p style="margin:0 0 8px 0;font-size:13px;"><strong>QUANTIDADE DE PLANTÕES:</strong> ______</p>
  <p style="text-align:center;font-size:24px;font-weight:700;color:#065f46;margin:16px 0;">R$ _____________,___</p>
  <p style="margin:0;font-size:12px;color:#6b7280;text-align:center;">Valor por extenso: ______________________________________________</p>
</div>

<table>
  <tr><th style="width:35%">Prestador(a)</th><td><strong>{{PROFISSIONAL.NOME}}</strong></td></tr>
  <tr><th>CPF</th><td>{{PROFISSIONAL.CPF}}</td></tr>
  <tr><th>Chave PIX / Dados bancários</th><td>___________________________</td></tr>
  <tr><th>Data do pagamento</th><td>{{DATA.HOJE_EXTENSO}}</td></tr>
</table>

<p style="margin-top:24px;font-size:12px;color:#6b7280;">Declaro, para todos os fins de direito, que recebi o valor acima discriminado, dando plena quitação pelo período especificado. Por ser verdade, firmo o presente recibo.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{PROFISSIONAL.CPF}}<br>Prestador(a) — Recibente</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Suspensão de Prestador",
    descricao: "Comunicado de suspensão temporária de escalas ao profissional prestador de serviços.",
    categoria_legado: "outro", categoria_id: catRH, layout_id: layoutId,
    placeholders: ["PROFISSIONAL.NOME","PROFISSIONAL.FUNCAO","EMPRESA.NOME_FANTASIA","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">COMUNICADO DE SUSPENSÃO DE ESCALAS</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Documento Confidencial — RH</p>

<p style="text-align:right;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<p style="margin-top:16px;">Para: <strong>{{PROFISSIONAL.NOME}}</strong><br>Função: {{PROFISSIONAL.FUNCAO}}</p>

<h1 style="font-size:16px;font-weight:700;margin:24px 0 16px 0;">SUSPENSÃO TEMPORÁRIA DE ESCALAS</h1>

<p>A coordenação da <strong>{{EMPRESA.NOME_FANTASIA}}</strong> comunica formalmente a <strong>suspensão temporária</strong> das escalas do(a) profissional acima identificado(a), pelo período de _____ dias, a contar de {{DATA.HOJE_EXTENSO}}.</p>

<h2>Motivo</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>Condições da Suspensão</h2>
<ul>
  <li>Não haverá prestação de serviços e, consequentemente, não haverá pagamento durante o período</li>
  <li>O retorno às escalas está condicionado a: ___________________________</li>
  <li>Esta suspensão é registrada no histórico do profissional na empresa</li>
</ul>

<div class="warning-box">
  A reincidência de situações que motivaram esta suspensão poderá resultar no encerramento definitivo do contrato de prestação de serviços.
</div>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente — ou em desacordo (registrar motivo)</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Coordenação / RH</span></div>
  </div>
</div>`
  });

  console.log("[107] Bloco 076 — RH concluído.");

  seedTemplate({
    nome: "Demonstrativo Financeiro",
    descricao: "Demonstrativo mensal de receitas, custos e resultado financeiro do atendimento.",
    categoria_legado: "recibo", categoria_id: catFinanceiro, layout_id: layoutId,
    placeholders: ["PACIENTE.NOME","RESPONSAVEL.NOME","CONTRATO.NUMERO","CONTRATO.VALOR_MENSAL","DATA.MES_ANO","EMPRESA.NOME_FANTASIA"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">DEMONSTRATIVO FINANCEIRO MENSAL</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{DATA.MES_ANO}} · Contrato n.º {{CONTRATO.NUMERO}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Contrato</th><td>{{CONTRATO.NUMERO}}</td></tr>
  <tr><th>Competência</th><td>{{DATA.MES_ANO}}</td></tr>
</table>

<h2>2. Serviços Prestados</h2>
<table>
  <thead><tr><th>Serviço</th><th style="text-align:center">Qtd</th><th style="text-align:right">Valor Unit.</th><th style="text-align:right">Total</th></tr></thead>
  <tbody>
    <tr><td>Plantões regulares ({{CONTRATO.CARGA_HORARIA}})</td><td style="text-align:center">__</td><td style="text-align:right">{{CONTRATO.VALOR_DIARIO}}</td><td style="text-align:right">__________</td></tr>
    <tr><td>Plantões em feriados</td><td style="text-align:center">__</td><td style="text-align:right">{{CONTRATO.VALOR_DIARIO}}</td><td style="text-align:right">__________</td></tr>
    <tr><td>Plantões extras</td><td style="text-align:center">__</td><td style="text-align:right">__________</td><td style="text-align:right">__________</td></tr>
    <tr><td>Outros serviços</td><td style="text-align:center">—</td><td style="text-align:right">—</td><td style="text-align:right">__________</td></tr>
  </tbody>
  <tfoot>
    <tr>
      <td colspan="3" style="text-align:right;font-weight:700;">TOTAL DO MÊS</td>
      <td style="text-align:right;font-weight:700;font-size:16px;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tfoot>
</table>

<h2>3. Situação do Pagamento</h2>
<table>
  <tr><th style="width:35%">Valor Faturado</th><td>{{CONTRATO.VALOR_MENSAL}}</td></tr>
  <tr><th>Valor Pago</th><td>R$ ___________</td></tr>
  <tr><th>Saldo</th><td>R$ ___________</td></tr>
  <tr><th>Situação</th><td>☐ Pago ☐ Parcial ☐ Em aberto ☐ Vencido</td></tr>
  <tr><th>Data do pagamento</th><td>___/___/______</td></tr>
</table>

<h2>4. Observações</h2>
<p style="min-height:40px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente do Demonstrativo</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Financeiro</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Prestação de Contas",
    descricao: "Prestação de contas formal ao responsável sobre valores cobrados, pagos e saldos.",
    categoria_legado: "recibo", categoria_id: catFinanceiro, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","PACIENTE.NOME","CONTRATO.NUMERO","EMPRESA.NOME_FANTASIA","DATA.MES_ANO","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">PRESTAÇÃO DE CONTAS</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{DATA.MES_ANO}} · Paciente: {{PACIENTE.NOME}}</p>

<p>Prezado(a) <strong>{{RESPONSAVEL.NOME}}</strong>, segue abaixo a prestação de contas referente aos serviços de home care prestados à <strong>{{PACIENTE.NOME}}</strong>, contrato n.º <strong>{{CONTRATO.NUMERO}}</strong>.</p>

<h2>Histórico de Pagamentos — Últimos 3 meses</h2>
<table>
  <thead><tr><th>Mês</th><th style="text-align:right">Faturado</th><th style="text-align:right">Pago</th><th>Data Pgto</th><th>Status</th></tr></thead>
  <tbody>
    <tr><td>___________</td><td style="text-align:right">__________</td><td style="text-align:right">__________</td><td>___/___/______</td><td>☐ Ok</td></tr>
    <tr><td>___________</td><td style="text-align:right">__________</td><td style="text-align:right">__________</td><td>___/___/______</td><td>☐ Ok</td></tr>
    <tr><td>{{DATA.MES_ANO}}</td><td style="text-align:right">{{CONTRATO.VALOR_MENSAL}}</td><td style="text-align:right">__________</td><td>___/___/______</td><td>☐ Pendente</td></tr>
  </tbody>
  <tfoot>
    <tr><td><strong>SALDO EM ABERTO</strong></td><td colspan="3"></td><td style="font-weight:700;color:#dc2626;">R$ ___________</td></tr>
  </tfoot>
</table>

<h2>Observações</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<div class="info-box">
  Em caso de divergências, favor entrar em contato com o financeiro em até 5 dias úteis da emissão deste documento.
</div>

<p style="text-align:center;margin-top:24px;font-size:12px;color:#6b7280;">Emitido em {{DATA.HOJE}} por {{EMPRESA.NOME_FANTASIA}}</p>`
  });

  seedTemplate({
    nome: "Cobrança",
    descricao: "Carta de cobrança de valores em aberto ao responsável financeiro.",
    categoria_legado: "recibo", categoria_id: catFinanceiro, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","PACIENTE.NOME","CONTRATO.NUMERO","CONTRATO.VALOR_MENSAL","EMPRESA.NOME_FANTASIA","EMPRESA.TELEFONE","DATA.HOJE_EXTENSO"],
    conteudo: `<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<p style="margin-top:24px;"><strong>Sr(a). {{RESPONSAVEL.NOME}}</strong><br>Responsável: <strong>{{PACIENTE.NOME}}</strong> · Contrato n.º {{CONTRATO.NUMERO}}</p>

<h1 style="font-size:18px;font-weight:700;margin:32px 0 16px 0;">AVISO DE COBRANÇA</h1>

<p>Prezado(a) Sr(a). <strong>{{RESPONSAVEL.NOME}}</strong>,</p>

<p>Verificamos que existe(m) valor(es) em aberto referente(s) ao contrato n.º <strong>{{CONTRATO.NUMERO}}</strong> de prestação de serviços de home care para o(a) paciente <strong>{{PACIENTE.NOME}}</strong>.</p>

<h2>Valores em Aberto</h2>
<table>
  <thead><tr><th>Referência</th><th>Vencimento</th><th style="text-align:right">Valor Original</th><th style="text-align:right">Correção/Juros</th><th style="text-align:right">Total Atualizado</th></tr></thead>
  <tbody>
    <tr><td>___________</td><td>___/___/______</td><td style="text-align:right">__________</td><td style="text-align:right">__________</td><td style="text-align:right;font-weight:700;">__________</td></tr>
  </tbody>
  <tfoot>
    <tr><td colspan="4" style="text-align:right;font-weight:700;">TOTAL A PAGAR</td><td style="text-align:right;font-weight:700;color:#dc2626;font-size:16px;">R$ ___________</td></tr>
  </tfoot>
</table>

<div class="warning-box">
  <strong>Atenção:</strong> Sobre valores em atraso incidem juros de 1% ao mês e multa de 2%, conforme cláusula V do contrato. O não pagamento poderá resultar na <strong>suspensão dos serviços</strong>.
</div>

<h2>Como Regularizar</h2>
<p>Entre em contato conosco pelo telefone <strong>{{EMPRESA.TELEFONE}}</strong> para negociar um parcelamento ou obter os dados bancários para pagamento.</p>

<p style="margin-top:24px;">Caso já tenha efetuado o pagamento, desconsidere esta mensagem e nos envie o comprovante.</p>
<p>Atenciosamente,</p>

<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Financeiro</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Nota de Débito",
    descricao: "Nota formal de débito por serviços extras, acréscimos ou ajustes financeiros ao cliente.",
    categoria_legado: "recibo", categoria_id: catFinanceiro, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","PACIENTE.NOME","CONTRATO.NUMERO","EMPRESA.NOME_FANTASIA","DATA.HOJE","DATA.MES_ANO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">NOTA DE DÉBITO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">ND n.º {{DOCUMENTO.NUMERO}} · {{DATA.HOJE}}</p>

<table>
  <tr><th style="width:35%">Para</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Contrato</th><td>{{CONTRATO.NUMERO}}</td></tr>
  <tr><th>Competência</th><td>{{DATA.MES_ANO}}</td></tr>
</table>

<h2>Itens da Nota de Débito</h2>
<table>
  <thead><tr><th>Descrição</th><th style="text-align:center">Qtd</th><th style="text-align:right">Valor Unit.</th><th style="text-align:right">Total</th></tr></thead>
  <tbody>
    <tr><td>Plantão em feriado — ___/___/______</td><td style="text-align:center">1</td><td style="text-align:right">{{CONTRATO.VALOR_DIARIO}}</td><td style="text-align:right">{{CONTRATO.VALOR_DIARIO}}</td></tr>
    <tr><td>Plantão extra — ___/___/______</td><td style="text-align:center">1</td><td style="text-align:right">__________</td><td style="text-align:right">__________</td></tr>
    <tr><td>Outros: ___________________________</td><td style="text-align:center">—</td><td style="text-align:right">—</td><td style="text-align:right">__________</td></tr>
  </tbody>
  <tfoot>
    <tr><td colspan="3" style="text-align:right;font-weight:700;">TOTAL</td><td style="text-align:right;font-weight:700;color:#065f46;font-size:16px;">R$ ___________</td></tr>
  </tfoot>
</table>

<h2>Vencimento</h2>
<p>Este débito será incluído na próxima fatura com vencimento em ___/___/______.</p>

<p style="margin-top:24px;font-size:12px;color:#6b7280;">Emitida por {{EMPRESA.NOME_FANTASIA}} em {{DATA.HOJE}}</p>`
  });

  seedTemplate({
    nome: "Reembolso",
    descricao: "Solicitação ou comprovante de reembolso de despesas ao responsável ou profissional.",
    categoria_legado: "recibo", categoria_id: catFinanceiro, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","PACIENTE.NOME","EMPRESA.NOME_FANTASIA","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">SOLICITAÇÃO / COMPROVANTE DE REEMBOLSO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{DATA.HOJE}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Solicitante</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Tipo</th><td>☐ Reembolso ao cliente ☐ Reembolso ao profissional</td></tr>
</table>

<h2>2. Despesas para Reembolso</h2>
<table>
  <thead><tr><th>Data</th><th>Descrição</th><th>Nota/Recibo</th><th style="text-align:right">Valor</th></tr></thead>
  <tbody>
    <tr><td>___/___/______</td><td>___________________________</td><td>☐ Sim ☐ Não</td><td style="text-align:right">R$ ___________</td></tr>
    <tr><td>___/___/______</td><td>___________________________</td><td>☐ Sim ☐ Não</td><td style="text-align:right">R$ ___________</td></tr>
    <tr><td>___/___/______</td><td>___________________________</td><td>☐ Sim ☐ Não</td><td style="text-align:right">R$ ___________</td></tr>
  </tbody>
  <tfoot>
    <tr><td colspan="3" style="text-align:right;font-weight:700;">TOTAL REEMBOLSO</td><td style="text-align:right;font-weight:700;color:#065f46;">R$ ___________</td></tr>
  </tfoot>
</table>

<h2>3. Forma de Devolução</h2>
<table>
  <tr><th style="width:35%">Forma</th><td>☐ PIX ☐ Desconto em fatura ☐ Transferência</td></tr>
  <tr><th>Chave PIX / Dados</th><td>___________________________</td></tr>
</table>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Solicitante</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Financeiro — Aprovação</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Fatura de Serviços",
    descricao: "Fatura mensal dos serviços de home care prestados ao cliente.",
    categoria_legado: "recibo", categoria_id: catFinanceiro, layout_id: layoutId,
    placeholders: ["RESPONSAVEL.NOME","PACIENTE.NOME","CONTRATO.NUMERO","CONTRATO.VALOR_MENSAL","CONTRATO.DIA_VENCIMENTO","EMPRESA.RAZAO_SOCIAL","EMPRESA.CNPJ","DATA.MES_ANO","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">FATURA DE SERVIÇOS</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Fatura n.º {{DOCUMENTO.NUMERO}} · Competência: {{DATA.MES_ANO}}</p>

<table>
  <tr><th style="width:35%">Emitente</th><td>{{EMPRESA.RAZAO_SOCIAL}} · CNPJ: {{EMPRESA.CNPJ}}</td></tr>
  <tr><th>Destinatário</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Contrato</th><td>{{CONTRATO.NUMERO}}</td></tr>
  <tr><th>Emissão</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Vencimento</th><td>Dia {{CONTRATO.DIA_VENCIMENTO}} do mês corrente</td></tr>
</table>

<h2>Itens Faturados</h2>
<table>
  <thead><tr><th>Descrição</th><th style="text-align:center">Qtd</th><th style="text-align:right">Valor</th></tr></thead>
  <tbody>
    <tr>
      <td><strong>Serviços de Home Care — {{CONTRATO.CARGA_HORARIA}}/dia</strong><br><span style="font-size:11px;color:#6b7280;">Competência {{DATA.MES_ANO}} · {{CONTRATO.PLANTOES_MES}} plantões</span></td>
      <td style="text-align:center">{{CONTRATO.PLANTOES_MES}}</td>
      <td style="text-align:right">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <td colspan="2" style="text-align:right;font-weight:700;font-size:14px;">TOTAL DA FATURA</td>
      <td style="text-align:right;font-weight:700;font-size:18px;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tfoot>
</table>

<h2>Dados para Pagamento</h2>
<table>
  <tr><th style="width:35%">PIX</th><td>{{EMPRESA.TELEFONE}} (celular)</td></tr>
  <tr><th>Banco</th><td>___________________________</td></tr>
  <tr><th>Agência / Conta</th><td>___________________________</td></tr>
</table>

<div class="info-box">
  Após o pagamento, envie o comprovante pelo WhatsApp para {{EMPRESA.TELEFONE}}. Atraso gera juros de 1% a.m. e multa de 2%.
</div>`
  });

  console.log("[107] Bloco 076 — FINANCEIRO concluído.");

  seedTemplate({
    nome: "Ofício",
    descricao: "Ofício institucional para comunicação formal com órgãos, parceiros e entidades externas.",
    categoria_legado: "declaracao", categoria_id: catAdm, layout_id: layoutId,
    placeholders: ["EMPRESA.RAZAO_SOCIAL","EMPRESA.CNPJ","EMPRESA.ENDERECO","EMPRESA.TELEFONE","EMPRESA.EMAIL","DATA.HOJE_EXTENSO","DATA.ANO"],
    conteudo: `<p style="text-align:right;font-size:12px;color:#6b7280;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<p style="font-size:12px;color:#6b7280;">Ofício n.º ___/{{DATA.ANO}} — {{EMPRESA.RAZAO_SOCIAL}}</p>

<p style="margin-top:24px;">
  A: ___________________________<br>
  Cargo/Setor: ___________________________<br>
  Instituição: ___________________________
</p>

<h1 style="font-size:16px;font-weight:700;margin:32px 0 16px 0;">OFÍCIO</h1>

<p>Senhor(a) ___________________________,</p>

<p>A <strong>{{EMPRESA.RAZAO_SOCIAL}}</strong>, inscrita no CNPJ sob o n.º {{EMPRESA.CNPJ}}, com sede em {{EMPRESA.ENDERECO}}, vem mui respeitosamente à presença de Vossa Senhoria para:</p>

<p style="min-height:100px;border:1px dashed #e5e7eb;padding:12px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<p>Certos do atendimento, desde já agradecemos.</p>

<p>Atenciosamente,</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.RAZAO_SOCIAL}}<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Representante Legal</span></div>
  </div>
</div>

<p style="margin-top:24px;font-size:11px;color:#9ca3af;">
  {{EMPRESA.ENDERECO}}<br>
  Tel: {{EMPRESA.TELEFONE}} · E-mail: {{EMPRESA.EMAIL}}
</p>`
  });

  seedTemplate({
    nome: "Memorando",
    descricao: "Memorando interno para comunicação formal entre setores ou colaboradores da empresa.",
    categoria_legado: "declaracao", categoria_id: catAdm, layout_id: layoutId,
    placeholders: ["EMPRESA.NOME_FANTASIA","DATA.HOJE","DATA.ANO"],
    conteudo: `<div style="border:1px solid #e5e7eb;border-radius:4px;padding:16px;margin-bottom:24px;">
  <table style="border:none;">
    <tr>
      <td style="border:none;width:15%;font-weight:600;padding:4px 8px 4px 0;">MEMORANDO</td>
      <td style="border:none;padding:4px 0;">n.º ___/{{DATA.ANO}}</td>
    </tr>
    <tr>
      <td style="border:none;font-weight:600;padding:4px 8px 4px 0;">DE</td>
      <td style="border:none;padding:4px 0;">___________________________</td>
    </tr>
    <tr>
      <td style="border:none;font-weight:600;padding:4px 8px 4px 0;">PARA</td>
      <td style="border:none;padding:4px 0;">___________________________</td>
    </tr>
    <tr>
      <td style="border:none;font-weight:600;padding:4px 8px 4px 0;">DATA</td>
      <td style="border:none;padding:4px 0;">{{DATA.HOJE}}</td>
    </tr>
    <tr>
      <td style="border:none;font-weight:600;padding:4px 8px 4px 0;">ASSUNTO</td>
      <td style="border:none;padding:4px 0;font-weight:600;">___________________________</td>
    </tr>
  </table>
</div>

<p style="min-height:150px;border:1px dashed #e5e7eb;padding:12px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">___________________________<br><span style="font-size:11px;color:#6b7280;">Remetente — Cargo / Setor</span></div>
  </div>
</div>`
  });

  seedTemplate({
    nome: "Comunicação Interna",
    descricao: "Comunicado interno da empresa para equipes, com informações operacionais, mudanças ou avisos.",
    categoria_legado: "declaracao", categoria_id: catAdm, layout_id: layoutId,
    placeholders: ["EMPRESA.NOME_FANTASIA","DATA.HOJE"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">COMUNICAÇÃO INTERNA</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">CI n.º ___ · {{DATA.HOJE}}</p>

<table>
  <tr><th style="width:25%">Para</th><td>☐ Toda a equipe &nbsp; ☐ Coordenação &nbsp; ☐ Cuidadores &nbsp; ☐ Financeiro &nbsp; ☐ Outro: ___________</td></tr>
  <tr><th>De</th><td>___________________________</td></tr>
  <tr><th>Assunto</th><td><strong>___________________________</strong></td></tr>
  <tr><th>Urgência</th><td>☐ Urgente &nbsp; ☐ Normal &nbsp; ☐ Para ciência</td></tr>
</table>

<h2>Conteúdo</h2>
<p style="min-height:150px;border:1px dashed #e5e7eb;padding:12px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>Ação Necessária</h2>
<p>
  ☐ Nenhuma ação — apenas para ciência<br>
  ☐ Confirmar recebimento até: ___/___/______<br>
  ☐ Tomar providência: ___________________________<br>
  ☐ Responder até: ___/___/______
</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Emitente — Data: {{DATA.HOJE}}</span></div>
  </div>
</div>`
  });

  // "Ata de Reunião": criada diretamente com o conteúdo v2 final (migration
  // 086), não o v1 original desta 076 — ver nota no cabeçalho do arquivo.
  seedTemplate({
    nome: "Ata de Reunião",
    descricao: "Ata formal de reunião interna ou com clientes/parceiros.",
    categoria_legado: "declaracao", categoria_id: catAdm, layout_id: layoutId,
    conteudo: `<h1 class="doc-title">Ata de Reunião</h1>
<p class="doc-subtitle">{{REUNIAO.TITULO}}</p>

<table class="doc-table doc-table--cadastro">
  <tbody>
    <tr><td>Código</td><td>DOC-ADM-001 · Rev 2.0</td></tr>
    <tr><td>Categoria</td><td>Administrativo — Uso Interno</td></tr>
    <tr><td>Responsável</td><td>{{SISTEMA.USUARIO_ATUAL}}</td></tr>
    <tr><td>Emissão</td><td>{{DATA.HOJE}}</td></tr>
  </tbody>
</table>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">1</span><span class="doc-section__band-title">Identificação da Reunião</span></div></div>
<table class="doc-5w2h">
  <tr><th>Número</th><td>{{REUNIAO.NUMERO}}</td><th>Tipo</th><td>{{REUNIAO.TIPO}}</td></tr>
  <tr><th>Data</th><td>{{REUNIAO.DATA}}</td><th>Status</th><td><span class="doc-badge doc-badge--success">{{REUNIAO.STATUS}}</span></td></tr>
  <tr><th>Início</th><td>{{REUNIAO.HORA_INICIO}}</td><th>Término</th><td>{{REUNIAO.HORA_FIM}}</td></tr>
  <tr><th>Duração</th><td>{{REUNIAO.DURACAO}}</td><th>Modalidade</th><td>{{REUNIAO.MODALIDADE}}</td></tr>
  <tr><th>Local</th><td>{{REUNIAO.LOCAL}}</td><th>Link</th><td>{{REUNIAO.LINK}}</td></tr>
  <tr><th>Facilitador</th><td>{{REUNIAO.FACILITADOR}}</td><th>Secretário</th><td>{{REUNIAO.SECRETARIO}}</td></tr>
  <tr><th>Solicitante</th><td>{{REUNIAO.SOLICITANTE}}</td><th>Departamento</th><td>{{REUNIAO.DEPARTAMENTO}}</td></tr>
  <tr><th>Projeto</th><td colspan="3">{{REUNIAO.PROJETO}}</td></tr>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">2</span><span class="doc-section__band-title">Participantes</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th style="width:8%">#</th><th>Nome Completo</th><th>Cargo / Função</th><th>Empresa / Setor</th><th>Contato</th><th style="width:16%">Presença</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--success">Presente</span></td></tr>
    <tr><td>2</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--success">Presente</span></td></tr>
    <tr><td>3</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--warning">Ausente</span></td></tr>
    <tr><td>4</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--navy">Convocado</span></td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">3</span><span class="doc-section__band-title">Objetivos da Reunião</span></div></div>
<div class="doc-callout doc-callout--info"><span class="doc-callout__label">Objetivo</span>{{REUNIAO.OBJETIVO}}</div>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">4</span><span class="doc-section__band-title">Pauta</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th style="width:8%">Item</th><th>Assunto / Descrição</th><th style="width:16%">Tempo Previsto</th><th style="width:20%">Responsável</th><th style="width:14%">Status</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--success">Concluído</span></td></tr>
    <tr><td>2</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--warning">Pendente</span></td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">5</span><span class="doc-section__band-title">Desenvolvimento</span></div></div>
<p class="doc-text"><em>Registre aqui o desenvolvimento da reunião — debates, contribuições dos participantes, esclarecimentos e deliberações intermediárias.</em></p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">6</span><span class="doc-section__band-title">Decisões Tomadas</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th style="width:10%">#</th><th>Decisão</th><th>Justificativa</th><th style="width:18%">Responsável</th><th style="width:18%">Resultado</th></tr></thead>
  <tbody>
    <tr><td>D-001</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>Aprovado por unanimidade</td></tr>
    <tr><td>D-002</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">7</span><span class="doc-section__band-title">Plano de Ação (5W2H)</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th style="width:9%">ID</th><th>Atividade</th><th style="width:16%">Responsável</th><th style="width:11%">Prazo</th><th style="width:11%">Prioridade</th><th style="width:11%">Status</th><th>Observações</th></tr></thead>
  <tbody>
    <tr><td>A-001</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--danger">Alta</span></td><td><span class="doc-badge doc-badge--warning">Pendente</span></td><td>&nbsp;</td></tr>
    <tr><td>A-002</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--gold">Média</span></td><td><span class="doc-badge doc-badge--warning">Pendente</span></td><td>&nbsp;</td></tr>
    <tr><td>A-003</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--success">Baixa</span></td><td><span class="doc-badge doc-badge--warning">Pendente</span></td><td>&nbsp;</td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">8</span><span class="doc-section__band-title">Pendências</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th style="width:10%">#</th><th>Pendência</th><th style="width:18%">Responsável</th><th style="width:12%">Prazo</th><th style="width:12%">Impacto</th></tr></thead>
  <tbody>
    <tr><td>P-001</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--danger">Alto</span></td></tr>
    <tr><td>P-002</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--gold">Médio</span></td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">9</span><span class="doc-section__band-title">Riscos Identificados</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th style="width:10%">#</th><th>Risco</th><th style="width:16%">Probabilidade</th><th style="width:12%">Impacto</th><th>Plano de Mitigação</th></tr></thead>
  <tbody>
    <tr><td>R-001</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--gold">Média</span></td><td><span class="doc-badge doc-badge--danger">Alto</span></td><td>&nbsp;</td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">10</span><span class="doc-section__band-title">Observações Gerais</span></div></div>
<p class="doc-text">Registre aqui informações complementares, contextos relevantes ou esclarecimentos adicionais que não se enquadrem nas seções anteriores.</p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">11</span><span class="doc-section__band-title">Próxima Reunião</span></div></div>
<table class="doc-5w2h">
  <tr><th>Data</th><td>{{PROXIMA_REUNIAO.DATA}}</td><th>Hora</th><td>{{PROXIMA_REUNIAO.HORA}}</td></tr>
  <tr><th>Local</th><td colspan="3">{{PROXIMA_REUNIAO.LOCAL}}</td></tr>
  <tr><th>Objetivo</th><td colspan="3">{{PROXIMA_REUNIAO.OBJETIVO}}</td></tr>
  <tr><th>Responsável</th><td colspan="3">{{PROXIMA_REUNIAO.RESPONSAVEL}}</td></tr>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">12</span><span class="doc-section__band-title">Encerramento</span></div></div>
<div class="doc-callout doc-callout--obs">
  Não havendo outros assuntos a tratar, encerrou-se a presente reunião às <strong>{{REUNIAO.HORA_FIM}}</strong>, sendo esta ata lavrada para registro dos fatos, decisões e encaminhamentos deliberados, passando a produzir seus efeitos administrativos após a ciência e assinatura dos participantes.
  <br><br>{{EMPRESA.ENDERECO}}, {{DATA.HOJE_EXTENSO}}.
</div>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">✓</span><span class="doc-section__band-title">Assinaturas e Validação</span></div></div>
<div class="doc-signatures">
  <div class="doc-signature"><div class="doc-signature__name">{{REUNIAO.FACILITADOR}}</div><div class="doc-signature__role">Facilitador</div></div>
  <div class="doc-signature"><div class="doc-signature__name">{{REUNIAO.SECRETARIO}}</div><div class="doc-signature__role">Secretário / Redator</div></div>
  <div class="doc-signature"><div class="doc-signature__name">Participante</div><div class="doc-signature__role">Cargo</div></div>
</div>
</div>

<p class="doc-caption"><strong>{{EMPRESA.NOME_FANTASIA}}</strong> — Documento de uso interno. Reprodução não autorizada. Gerenciado pelo Salutis Care OS — CNPJ {{EMPRESA.CNPJ}} — {{DATA.ANO}}.</p>`
  });

  console.log("[107] Bloco 076 — ADMINISTRATIVO concluído. Reparo consolidado finalizado.");

}, (app) => {
  console.log("[107] Rollback — reparo de dados não é revertido automaticamente (ver template_versoes/backup se necessário).");
});
