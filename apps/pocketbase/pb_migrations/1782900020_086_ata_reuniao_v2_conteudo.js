/// <reference path="../pb_data/types.d.ts" />
// Migration 086 — TASK-CRM-008: reescreve o `conteudo` do template "Ata de
// Reunião" para consumir as classes do Design System v2 (migration 085),
// mantendo as mesmas 12 seções e os mesmos placeholders {{REUNIAO.*}}/
// {{PROXIMA_REUNIAO.*}} da versão anterior (migration 078) — só a camada
// visual muda, nenhuma regra de negócio/placeholder novo aqui.
//
// Todas as tags usadas (table/thead/tbody/tr/th/td, h1-h3, p) sobrevivem ao
// round-trip do editor TipTap (Document Studio) — nada de <div> estrutural
// solto no corpo do template (só cabecalho/rodape do LAYOUT usam <div>, e
// esses nunca passam pelo editor).
migrate((app) => {
  const CONTEUDO_ATA = `<h1 class="doc-title">Ata de Reunião</h1>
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

<p class="doc-caption"><strong>{{EMPRESA.NOME_FANTASIA}}</strong> — Documento de uso interno. Reprodução não autorizada. Gerenciado pelo Salutis Care OS — CNPJ {{EMPRESA.CNPJ}} — {{DATA.ANO}}.</p>`;

  try {
    const templates = app.findRecordsByFilter('templates', `nome ~ "Ata"`, '-created', 1, 0);
    if (templates && templates.length > 0) {
      const tpl = templates[0];
      tpl.set('conteudo', CONTEUDO_ATA);
      app.save(tpl);
      console.log('[086] ✓ Template "' + tpl.getString('nome') + '" atualizado para Design System v2.');
    } else {
      console.warn('[086] ⚠ Template "Ata" não encontrado.');
    }
  } catch (e) {
    console.error('[086] Erro ao atualizar template:', e.message);
  }
}, (app) => {
  console.log('[086] Rollback não restaura conteúdo anterior — ver histórico em template_versoes se necessário.');
});
