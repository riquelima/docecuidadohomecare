/// <reference path="../pb_data/types.d.ts" />
// Sprint Document Studio — Fase 2 — Migration 076
// Templates: OPERACIONAL (7) + RH (8) + FINANCEIRO (6) + ADMINISTRATIVO (4)
// Também semeia a categoria "operacional" caso não exista.
migrate((app) => {

  // ── Seed categoria OPERACIONAL se não existir ────────────────────────────────
  try {
    const catOp = app.findRecordsByFilter("pbc_cat_documento", `slug = "operacional"`, "", 1, 0);
    if (!catOp || catOp.length === 0) {
      const catCol = app.findCollectionByNameOrId("pbc_cat_documento");
      const catR = new Record(catCol);
      catR.set("slug",     "operacional");
      catR.set("nome",     "Operacional");
      catR.set("descricao","Ordens de serviço, coberturas, registros e comunicados operacionais.");
      catR.set("icone",    "ClipboardList");
      catR.set("cor",      "#0EA5E9");
      catR.set("ordem",    7);
      app.save(catR);
      console.log("[076] Categoria 'operacional' criada.");
    }
  } catch (e) { console.error("[076] Erro ao criar categoria operacional:", e.message); }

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
        console.log(`[076] Template '${dados.nome}' já existe — ignorando.`);
        return;
      }
      const col = app.findCollectionByNameOrId("pbc_doc_templates");
      const r = new Record(col);
      r.set("nome",         dados.nome);
      r.set("descricao",    dados.descricao || "");
      r.set("categoria",    dados.cat_legado || "outro");
      r.set("categoria_id", dados.categoria_id || null);
      r.set("layout_id",    dados.layout_id   || null);
      r.set("conteudo",     dados.conteudo);
      r.set("ativo",        true);
      r.set("versao",       1);
      r.set("placeholders_usados", JSON.stringify(dados.placeholders || []));
      app.save(r);
      console.log(`[076] ✓ '${dados.nome}'`);
    } catch (e) {
      console.error(`[076] Erro '${dados.nome}':`, e.message);
    }
  }

  const catOp    = getCatId("operacional");
  const catRH    = getCatId("rh");
  const catFin   = getCatId("financeiro");
  const catAdm   = getCatId("administrativo");
  const layoutId = getLayoutPadrao();

  // ════════════════════════════════════════════════════════════════════════════
  // OPERACIONAL (7 templates)
  // ════════════════════════════════════════════════════════════════════════════

  seedTemplate({
    nome: "Ordem de Serviço",
    descricao: "Ordem de serviço emitida para profissionais com as instruções do atendimento.",
    cat_legado: "outro", categoria_id: catOp, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catOp, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catOp, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catOp, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catOp, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catOp, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catOp, layout_id: layoutId,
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

  // ════════════════════════════════════════════════════════════════════════════
  // RH (8 templates)
  // ════════════════════════════════════════════════════════════════════════════

  seedTemplate({
    nome: "Contrato do Prestador",
    descricao: "Contrato de prestação de serviços entre a empresa e o profissional autônomo (cuidador/técnico).",
    cat_legado: "outro", categoria_id: catRH, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catRH, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catRH, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catRH, layout_id: layoutId,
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
    cat_legado: "declaracao", categoria_id: catRH, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catRH, layout_id: layoutId,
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
    cat_legado: "recibo", categoria_id: catRH, layout_id: layoutId,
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
    cat_legado: "outro", categoria_id: catRH, layout_id: layoutId,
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

  // ════════════════════════════════════════════════════════════════════════════
  // FINANCEIRO (6 templates — Recibo de Pagamento já existe em 070)
  // ════════════════════════════════════════════════════════════════════════════

  seedTemplate({
    nome: "Demonstrativo Financeiro",
    descricao: "Demonstrativo mensal de receitas, custos e resultado financeiro do atendimento.",
    cat_legado: "recibo", categoria_id: catFin, layout_id: layoutId,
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
    cat_legado: "recibo", categoria_id: catFin, layout_id: layoutId,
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
    cat_legado: "recibo", categoria_id: catFin, layout_id: layoutId,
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
    cat_legado: "recibo", categoria_id: catFin, layout_id: layoutId,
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
    cat_legado: "recibo", categoria_id: catFin, layout_id: layoutId,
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
    cat_legado: "recibo", categoria_id: catFin, layout_id: layoutId,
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

  // ════════════════════════════════════════════════════════════════════════════
  // ADMINISTRATIVO (4 templates — Declaração já existe em 070)
  // ════════════════════════════════════════════════════════════════════════════

  seedTemplate({
    nome: "Ofício",
    descricao: "Ofício institucional para comunicação formal com órgãos, parceiros e entidades externas.",
    cat_legado: "declaracao", categoria_id: catAdm, layout_id: layoutId,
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
    cat_legado: "declaracao", categoria_id: catAdm, layout_id: layoutId,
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
    cat_legado: "declaracao", categoria_id: catAdm, layout_id: layoutId,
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

  seedTemplate({
    nome: "Ata de Reunião",
    descricao: "Ata formal de reunião interna ou com clientes/parceiros.",
    cat_legado: "declaracao", categoria_id: catAdm, layout_id: layoutId,
    placeholders: ["EMPRESA.NOME_FANTASIA","DATA.HOJE","DATA.HOJE_EXTENSO"],
    conteudo: `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">ATA DE REUNIÃO</h1>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · {{DATA.HOJE}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Data</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Horário</th><td>______h às ______h</td></tr>
  <tr><th>Local</th><td>___________________________</td></tr>
  <tr><th>Tipo</th><td>☐ Interna ☐ Com clientes ☐ Com parceiros ☐ Outra</td></tr>
  <tr><th>Facilitador</th><td>___________________________</td></tr>
  <tr><th>Secretário(a)</th><td>___________________________</td></tr>
</table>

<h2>2. Participantes</h2>
<table>
  <thead><tr><th>Nome</th><th>Cargo / Setor</th><th>Presente</th></tr></thead>
  <tbody>
    <tr><td>___________________________</td><td>___________________________</td><td style="text-align:center">☐</td></tr>
    <tr><td>___________________________</td><td>___________________________</td><td style="text-align:center">☐</td></tr>
    <tr><td>___________________________</td><td>___________________________</td><td style="text-align:center">☐</td></tr>
    <tr><td>___________________________</td><td>___________________________</td><td style="text-align:center">☐</td></tr>
  </tbody>
</table>

<h2>3. Pauta</h2>
<ol>
  <li>___________________________</li>
  <li>___________________________</li>
  <li>___________________________</li>
</ol>

<h2>4. Desenvolvimento</h2>
<p style="min-height:150px;border:1px dashed #e5e7eb;padding:12px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>

<h2>5. Deliberações e Encaminhamentos</h2>
<table>
  <thead><tr><th>Ação</th><th>Responsável</th><th>Prazo</th></tr></thead>
  <tbody>
    <tr><td>___________________________</td><td>___________________________</td><td>___/___/______</td></tr>
    <tr><td>___________________________</td><td>___________________________</td><td>___/___/______</td></tr>
    <tr><td>___________________________</td><td>___________________________</td><td>___/___/______</td></tr>
  </tbody>
</table>

<h2>6. Próxima Reunião</h2>
<p>Data prevista: <strong>___/___/______</strong> · Horário: ______h · Local: ___________________________</p>

<p style="text-align:center;margin-top:32px;">Nada mais havendo a tratar, lavrou-se a presente ata que vai assinada pelos presentes.</p>
<p style="text-align:center;font-size:13px;color:#6b7280;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div style="margin-top:32px;display:grid;gap:16px;">
  <div style="border-top:1px solid #374151;padding-top:8px;"><em>Assinatura do Facilitador: ___________________________</em></div>
  <div style="border-top:1px solid #374151;padding-top:8px;"><em>Assinatura dos Presentes: (lista em anexo ou acima)</em></div>
</div>`
  });

  console.log("[076] Sprint Fase 2 — Templates OPERACIONAL + RH + FINANCEIRO + ADMINISTRATIVO concluídos.");

}, (app) => {
  console.log("[076] Rollback — nenhuma ação estrutural para desfazer.");
});
