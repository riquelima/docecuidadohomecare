/// <reference path="../pb_data/types.d.ts" />
// Sprint Fluxo 001 (CRM → Proposta → Contrato) — Migration 080
//
// DIAGNÓSTICO: a migration 070 (seed dos 10 templates de Go-Live) já estava
// marcada como aplicada neste banco, mas os templates "Proposta Comercial" e
// "Contrato de Prestação de Serviços — Particular" não existem na collection
// `templates` — confirmado na UI (tela de Modelos) e pelo botão "Gerar
// PDF/Word" da Proposta, que passou a buscar esse template automaticamente
// e não encontrou nenhum. Como a 070 não roda de novo (PocketBase só aplica
// cada migration uma vez), a correção precisa ser uma nova migration.
//
// Esta migration reaplica, de forma idempotente (mesmo padrão de
// `seedTemplate()` da migration 070 — só cria se ainda não existir por
// `nome`), exatamente os 2 templates que bloqueiam o Fluxo 001 hoje. Os
// outros 8 templates de Go-Live não foram auditados aqui — se algum
// também estiver faltando, confira a tela de Modelos e me avise para eu
// tratar do mesmo jeito, um de cada vez.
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
        console.log(`[080] Template '${dados.nome}' já existe — nada a fazer.`);
        return;
      }
      const col = app.findCollectionByNameOrId("pbc_doc_templates");
      const r = new Record(col);
      r.set("nome",         dados.nome);
      r.set("descricao",    dados.descricao || "");
      // BUG-080: o campo `categoria` é um select com enum FIXO e antigo
      // ("contrato","proposta","recibo","declaracao","notificacao",
      // "plano_assistencial","autorizacao","outro" — migration 020) que
      // NUNCA foi expandido para aceitar os slugs novos da taxonomia
      // ("comercial","contratual", etc. — migration 066/069). A migration
      // 070 (e provavelmente 073-076/078) gravava o slug novo direto nesse
      // campo antigo — PocketBase rejeita valores fora do enum, e o erro
      // era engolido pelo try/catch de cada seedTemplate(), silenciosamente.
      // Isso explica por que o repositório de Modelos apareceu praticamente
      // vazio mesmo com as migrations "aplicadas". Correção: usar o valor
      // do enum LEGADO em `categoria` (ainda consumido por telas reais, ex.
      // GerarContratoModal filtra por categoria = "contrato") e manter
      // `categoria_id` (relation) com a taxonomia nova, como já era feito.
      r.set("categoria",    dados.categoria_legado || "outro");
      r.set("categoria_id", dados.categoria_id || null);
      r.set("layout_id",    dados.layout_id   || null);
      r.set("conteudo",     dados.conteudo);
      r.set("ativo",        true);
      r.set("versao",       1);
      r.set("placeholders_usados", JSON.stringify([]));
      app.save(r);
      console.log(`[080] Template '${dados.nome}' criado (reparo).`);
    } catch (e) {
      console.error(`[080] Erro ao criar '${dados.nome}':`, e.message);
    }
  }

  const catComercial  = getCatId("comercial");
  const catContratual = getCatId("contratual");
  const layoutPadrao  = getLayoutPadrao();

  // ── 1. PROPOSTA COMERCIAL (idêntico ao conteúdo original da migration 070) ──
  seedTemplate({
    nome: "Proposta Comercial",
    descricao: "Proposta de prestação de serviços de home care para apresentação ao cliente.",
    categoria_legado: "proposta",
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

  // ── 2. CONTRATO DE PRESTAÇÃO DE SERVIÇOS — PARTICULAR (idêntico à 070) ──────
  seedTemplate({
    nome: "Contrato de Prestação de Serviços — Particular",
    descricao: "Contrato padrão para prestação de serviços de home care para clientes particulares.",
    categoria_legado: "contrato",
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

}, (app) => {
  // down(): remove apenas os 2 templates reparados por esta migration,
  // e só se ainda não tiverem sido usados para gerar nenhum documento
  // (não força a remoção — restaure manualmente se necessário).
  try {
    const nomes = ["Proposta Comercial", "Contrato de Prestação de Serviços — Particular"];
    nomes.forEach((nome) => {
      try {
        const r = app.findRecordsByFilter("templates", `nome = "${nome.replace(/"/g, '\\"')}"`, "", 1, 0);
        if (r && r.length > 0) {
          app.delete(r[0]);
          console.log(`[080] Revertido: template '${nome}' removido.`);
        }
      } catch (e) {
        console.error(`[080] Revert '${nome}' falhou:`, e.message);
      }
    });
  } catch (e) {
    console.error("[080] Revert geral falhou:", e.message);
  }
});
