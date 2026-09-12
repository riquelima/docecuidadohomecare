/// <reference path="../pb_data/types.d.ts" />
// Migration 112 — ATA DE REUNIÃO v3 PREMIUM (padrão corporativo de referência).
// Diretriz do product owner (2026-07-13): a Ata deixa de ser formulário e vira
// o TEMPLATE CORPORATIVO DE REFERÊNCIA de toda a biblioteca documental.
// Estrutura canônica (PADRAO_TEMPLATE_CORPORATIVO.md): identificação →
// 12 seções → encerramento institucional → assinaturas premium → histórico
// de revisões. Consome EXCLUSIVAMENTE classes do Theme (migs 085+111) —
// zero CSS próprio. Placeholders: somente os resolvíveis hoje
// ({{REUNIAO.*}}, {{PROXIMA_REUNIAO.*}}, {{DATA.*}}, {{SISTEMA.USUARIO_ATUAL}}).
// Mesmo padrão de UPDATE da migration 086 (que substituiu a v1 da 078).
migrate((app) => {
  const CONTEUDO = `<h1 class="doc-title">Ata de Reunião</h1>
<p class="doc-subtitle">{{REUNIAO.TITULO}}</p>

<div class="doc-idbar" data-ds3="idbar">
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Código</span><span class="doc-idbar__value">DOC-ADM-001</span></div>
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Versão</span><span class="doc-idbar__value">3.0</span></div>
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Categoria</span><span class="doc-idbar__value">Administrativo</span></div>
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Classificação</span><span class="doc-idbar__value">Uso Interno</span></div>
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Responsável</span><span class="doc-idbar__value">{{SISTEMA.USUARIO_ATUAL}}</span></div>
  <div class="doc-idbar__cell"><span class="doc-idbar__label">Emissão</span><span class="doc-idbar__value">{{DATA.HOJE_EXTENSO}}</span></div>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">1</span><span class="doc-section__band-title">Identificação da Reunião</span></div></div>
<table class="doc-5w2h">
  <tr><th>Número</th><td>{{REUNIAO.NUMERO}}</td><th>Tipo</th><td>{{REUNIAO.TIPO}}</td></tr>
  <tr><th>Data</th><td>{{REUNIAO.DATA}}</td><th>Status</th><td><span class="doc-badge doc-badge--success">{{REUNIAO.STATUS}}</span></td></tr>
  <tr><th>Hora início</th><td>{{REUNIAO.HORA_INICIO}}</td><th>Hora término</th><td>{{REUNIAO.HORA_FIM}}</td></tr>
  <tr><th>Duração</th><td>{{REUNIAO.DURACAO}}</td><th>Modalidade</th><td>{{REUNIAO.MODALIDADE}}</td></tr>
  <tr><th>Local</th><td>{{REUNIAO.LOCAL}}</td><th>Link (se online)</th><td>{{REUNIAO.LINK}}</td></tr>
  <tr><th>Facilitador</th><td>{{REUNIAO.FACILITADOR}}</td><th>Secretário</th><td>{{REUNIAO.SECRETARIO}}</td></tr>
  <tr><th>Solicitante</th><td>{{REUNIAO.SOLICITANTE}}</td><th>Departamento</th><td>{{REUNIAO.DEPARTAMENTO}}</td></tr>
  <tr><th>Projeto relacionado</th><td colspan="3">{{REUNIAO.PROJETO}}</td></tr>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">2</span><span class="doc-section__band-title">Participantes</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th style="width:6%">#</th><th>Nome</th><th>Cargo</th><th>Empresa / Depto.</th><th>Telefone</th><th>E-mail</th><th style="width:12%">Presença</th><th style="width:14%">Assinatura</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--success">Presente</span></td><td>&nbsp;</td></tr>
    <tr><td>2</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--success">Presente</span></td><td>&nbsp;</td></tr>
    <tr><td>3</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--warning">Ausente</span></td><td>&nbsp;</td></tr>
    <tr><td>4</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--navy">Convocado</span></td><td>&nbsp;</td></tr>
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
  <thead><tr><th style="width:7%">Item</th><th>Descrição</th><th style="width:14%">Tempo previsto</th><th style="width:20%">Responsável</th><th style="width:14%">Status</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--success">Concluído</span></td></tr>
    <tr><td>2</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--warning">Pendente</span></td></tr>
    <tr><td>3</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">5</span><span class="doc-section__band-title">Desenvolvimento</span></div></div>
<p class="doc-text"><em>Registre aqui o desenvolvimento da reunião — debates, contribuições, esclarecimentos e deliberações intermediárias. Este campo aceita listas, tabelas, imagens, links e marcações do editor.</em></p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">6</span><span class="doc-section__band-title">Decisões Tomadas</span></div></div>
<table class="doc-table doc-table--decisoes">
  <thead><tr><th style="width:10%">Nº</th><th>Decisão</th><th>Justificativa</th><th style="width:18%">Responsável</th></tr></thead>
  <tbody>
    <tr><td>D-001</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td>D-002</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">7</span><span class="doc-section__band-title">Plano de Ação</span></div></div>
<table class="doc-table doc-table--plano-acao">
  <thead><tr><th style="width:8%">ID</th><th>Atividade</th><th style="width:16%">Responsável</th><th style="width:11%">Prioridade</th><th style="width:12%">Data limite</th><th style="width:12%">Status</th><th style="width:16%">Observações</th></tr></thead>
  <tbody>
    <tr><td>A-001</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--gold">Alta</span></td><td>&nbsp;</td><td><span class="doc-badge doc-badge--teal">Em andamento</span></td><td>&nbsp;</td></tr>
    <tr><td>A-002</td><td>&nbsp;</td><td>&nbsp;</td><td><span class="doc-badge doc-badge--navy">Média</span></td><td>&nbsp;</td><td><span class="doc-badge doc-badge--gold">Aberta</span></td><td>&nbsp;</td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">8</span><span class="doc-section__band-title">Pendências</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th>Pendência</th><th style="width:20%">Responsável</th><th style="width:14%">Prazo</th><th style="width:22%">Impacto</th></tr></thead>
  <tbody>
    <tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">9</span><span class="doc-section__band-title">Riscos Identificados</span></div></div>
<table class="doc-table doc-table--riscos">
  <thead><tr><th>Risco</th><th style="width:15%">Probabilidade</th><th style="width:15%">Impacto</th><th style="width:30%">Mitigação</th></tr></thead>
  <tbody>
    <tr><td>&nbsp;</td><td><span class="doc-badge doc-badge--warning">Média</span></td><td><span class="doc-badge doc-badge--gold">Alto</span></td><td>&nbsp;</td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">10</span><span class="doc-section__band-title">Observações Gerais</span></div></div>
<div class="doc-callout doc-callout--obs"><span class="doc-callout__label">Observações</span>&nbsp;</div>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">11</span><span class="doc-section__band-title">Próxima Reunião</span></div></div>
<table class="doc-5w2h">
  <tr><th>Data</th><td>{{PROXIMA_REUNIAO.DATA}}</td><th>Hora</th><td>{{PROXIMA_REUNIAO.HORA}}</td></tr>
  <tr><th>Local</th><td>{{PROXIMA_REUNIAO.LOCAL}}</td><th>Convocação</th><td>{{PROXIMA_REUNIAO.RESPONSAVEL}}</td></tr>
  <tr><th>Objetivo</th><td colspan="3">{{PROXIMA_REUNIAO.OBJETIVO}}</td></tr>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">12</span><span class="doc-section__band-title">Encerramento</span></div></div>
<div class="doc-closing">Não havendo outros assuntos a tratar, encerrou-se a presente reunião, sendo esta ata lavrada para registro dos fatos, decisões e encaminhamentos deliberados, passando a produzir seus efeitos administrativos após a ciência dos participantes.</div>

<div class="doc-sign-grid">
  <div class="doc-sign-grid__cell"><div class="doc-sign-grid__line"><span class="doc-sign-grid__name">{{REUNIAO.FACILITADOR}}</span><br><span class="doc-sign-grid__role">Facilitador</span><br><span class="doc-sign-grid__meta">{{REUNIAO.DATA}}</span></div></div>
  <div class="doc-sign-grid__cell"><div class="doc-sign-grid__line"><span class="doc-sign-grid__name">{{REUNIAO.SECRETARIO}}</span><br><span class="doc-sign-grid__role">Secretário</span><br><span class="doc-sign-grid__meta">{{REUNIAO.DATA}}</span></div></div>
</div>
<p class="doc-text" style="text-align:center"><span class="doc-qr-slot">QR Code</span>&nbsp;&nbsp;<span class="doc-qr-slot">Assinatura Digital</span></p>
</div>

<div class="doc-section" data-ds3="revisoes">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">✦</span><span class="doc-section__band-title">Histórico de Revisões</span></div></div>
<table class="doc-table doc-table--revisoes">
  <thead><tr><th style="width:12%">Versão</th><th style="width:20%">Data</th><th style="width:28%">Responsável</th><th>Alteração</th></tr></thead>
  <tbody>
    <tr><td>3.0</td><td>{{DATA.HOJE}}</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>Padrão corporativo premium (referência da biblioteca)</td></tr>
  </tbody>
</table>
</div>`;

  try {
    const registros = app.findRecordsByFilter("templates", `nome = "Ata de Reunião"`, "", 1, 0);
    if (!registros || registros.length === 0) {
      console.log("[112] Template 'Ata de Reunião' não encontrado — rode a migration 107 (repair) antes.");
      return;
    }
    const r = registros[0];
    r.set("conteudo", CONTEUDO);
    app.save(r);
    console.log("[112] Ata de Reunião v3 PREMIUM aplicada (template de referência).");
  } catch (e) {
    console.log("[112] Falha: " + e);
    throw e;
  }
}, (app) => { /* down: conteúdo anterior recuperável via migration 086/107 */ });
