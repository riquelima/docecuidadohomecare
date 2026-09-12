/// <reference path="../pb_data/types.d.ts" />
// Sprint Document Studio — Fase 2 — Migration 075
// Templates ASSISTENCIAL: Avaliação Enfermagem, Relatório Alta, Reinternação, Visita Técnica,
//   Registro Intercorrência, Checklist Assistencial, Plano Terapêutico
// (Plano Assistencial, Avaliação Inicial, Evolução Enfermagem, Relatório Mensal já existem em 070)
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
        console.log(`[075] Template '${dados.nome}' já existe — ignorando.`);
        return;
      }
      const col = app.findCollectionByNameOrId("pbc_doc_templates");
      const r = new Record(col);
      r.set("nome",         dados.nome);
      r.set("descricao",    dados.descricao || "");
      r.set("categoria",    dados.cat_legado || "plano_assistencial");
      r.set("categoria_id", dados.categoria_id || null);
      r.set("layout_id",    dados.layout_id   || null);
      r.set("conteudo",     dados.conteudo);
      r.set("ativo",        true);
      r.set("versao",       1);
      r.set("placeholders_usados", JSON.stringify(dados.placeholders || []));
      app.save(r);
      console.log(`[075] ✓ '${dados.nome}'`);
    } catch (e) {
      console.error(`[075] Erro '${dados.nome}':`, e.message);
    }
  }

  const catAssistencial = getCatId("assistencial");
  const layoutId        = getLayoutPadrao();

  // ══════════════════════════════════════════════════════════════════════════════
  // 1. AVALIAÇÃO DE ENFERMAGEM (periódica — diferente da Avaliação Inicial)
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Avaliação de Enfermagem",
    descricao: "Avaliação periódica de enfermagem para acompanhamento clínico do paciente em home care.",
    cat_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  // ══════════════════════════════════════════════════════════════════════════════
  // 2. RELATÓRIO DE ALTA
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Relatório de Alta",
    descricao: "Relatório formal emitido no encerramento do atendimento de home care, com resumo da evolução do paciente.",
    cat_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  // ══════════════════════════════════════════════════════════════════════════════
  // 3. REINTERNAÇÃO
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Comunicado de Reinternação",
    descricao: "Comunicado formal sobre hospitalização/reinternação do paciente durante o atendimento de home care.",
    cat_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  // ══════════════════════════════════════════════════════════════════════════════
  // 4. VISITA TÉCNICA
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Registro de Visita Técnica",
    descricao: "Registro de visita técnica de enfermagem ao domicílio do paciente.",
    cat_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  // ══════════════════════════════════════════════════════════════════════════════
  // 5. REGISTRO DE INTERCORRÊNCIA
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Registro de Intercorrência",
    descricao: "Registro formal de intercorrência clínica ou operacional durante o atendimento de home care.",
    cat_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  // ══════════════════════════════════════════════════════════════════════════════
  // 6. CHECKLIST ASSISTENCIAL
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Checklist Assistencial",
    descricao: "Checklist diário de cuidados assistenciais a ser preenchido pelo cuidador a cada turno.",
    cat_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  // ══════════════════════════════════════════════════════════════════════════════
  // 7. PLANO TERAPÊUTICO
  // ══════════════════════════════════════════════════════════════════════════════
  seedTemplate({
    nome: "Plano Terapêutico",
    descricao: "Plano terapêutico multidisciplinar com metas, intervenções e cronograma de acompanhamento.",
    cat_legado: "plano_assistencial", categoria_id: catAssistencial, layout_id: layoutId,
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

  console.log("[075] Sprint Fase 2 — Templates ASSISTENCIAL concluídos.");

}, (app) => {
  console.log("[075] Rollback — nenhuma ação estrutural para desfazer.");
});
