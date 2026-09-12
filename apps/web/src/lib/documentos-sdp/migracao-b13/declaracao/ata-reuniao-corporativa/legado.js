/**
 * B13 · Fase 3 (Batch 4 — Declaração) — metadado do template LEGADO usado
 * como origem da re-autoria (categoria `declaracao`, CONVERSÃO ASSISTIDA
 * conforme G-10.2 §6.1). Conteúdo copiado do registro real da collection
 * `templates` (banco vivo, id `a2ss3w2swicipvj`, nome "Ata de Reunião") —
 * NÃO deve ser confundido com o sentinela `ata-reuniao` (categoria
 * `governanca`, B10) — é um registro legado DISTINTO na collection
 * `templates`, mais elaborado (12 seções, formato `doc-section__band-title`,
 * mesma família de marcação do piloto de contrato — "Padrão corporativo
 * premium (referência da biblioteca)", conforme seu próprio histórico de
 * revisões). Código SDP escolhido para não colidir: `ata-reuniao-corporativa`.
 */
export const LEGADO_ID = 'a2ss3w2swicipvj';
export const LEGADO_NOME = 'Ata de Reunião';
export const LEGADO_CATEGORIA = 'declaracao';

export const LEGADO_HTML = `<h1 class="doc-title">Ata de Reunião</h1>
<p class="doc-subtitle">{{REUNIAO.TITULO}}</p>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Código</th><th>Versão</th><th>Categoria</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>DOC-ADM-001</td><td>3.0</td><td>Administrativo</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">1</span><span class="doc-section__band-title">Identificação da Reunião</span></div></div>
<table class="doc-5w2h">
  <tr><th>Número</th><td>{{REUNIAO.NUMERO}}</td><th>Tipo</th><td>{{REUNIAO.TIPO}}</td></tr>
  <tr><th>Data</th><td>{{REUNIAO.DATA}}</td><th>Status</th><td>{{REUNIAO.STATUS}}</td></tr>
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
  <thead><tr><th style="width:5%">#</th><th style="width:22%">Nome</th><th style="width:14%">Cargo</th><th style="width:14%">Empresa / Depto.</th><th style="width:13%">Telefone</th><th style="width:20%">E-mail</th><th style="width:12%">Assinatura</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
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
    <tr><td>1</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
  </tbody>
</table>
</div>
<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">5</span><span class="doc-section__band-title">Desenvolvimento</span></div></div>
<p class="doc-text">&nbsp;</p>
</div>
<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">6</span><span class="doc-section__band-title">Decisões Tomadas</span></div></div>
<table class="doc-table doc-table--decisoes">
  <thead><tr><th style="width:10%">Nº</th><th>Decisão</th><th>Justificativa</th><th style="width:18%">Responsável</th></tr></thead>
  <tbody>
    <tr><td>D-001</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
  </tbody>
</table>
</div>
<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">7</span><span class="doc-section__band-title">Plano de Ação</span></div></div>
<table class="doc-table doc-table--plano-acao">
  <thead><tr><th style="width:8%">ID</th><th>Atividade</th><th style="width:16%">Responsável</th><th style="width:11%">Prioridade</th><th style="width:12%">Data limite</th><th style="width:12%">Status</th><th style="width:16%">Observações</th></tr></thead>
  <tbody>
    <tr><td>A-001</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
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
    <tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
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

/** Extrator para a convenção `doc-section__band-title` (mesma família do piloto de contrato). */
export function extrairEsqueletoLegadoBandTitle(html) {
  const titulos = [...html.matchAll(/doc-section__band-title">([^<]+)</g)].map((m) => m[1].trim());
  return { titulos };
}

export const LEGADO_PLACEHOLDERS = [
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'PROXIMA_REUNIAO.DATA', 'PROXIMA_REUNIAO.HORA', 'PROXIMA_REUNIAO.LOCAL',
  'PROXIMA_REUNIAO.OBJETIVO', 'PROXIMA_REUNIAO.RESPONSAVEL',
  'REUNIAO.DATA', 'REUNIAO.DEPARTAMENTO', 'REUNIAO.DURACAO', 'REUNIAO.FACILITADOR', 'REUNIAO.HORA_FIM',
  'REUNIAO.HORA_INICIO', 'REUNIAO.LINK', 'REUNIAO.LOCAL', 'REUNIAO.MODALIDADE', 'REUNIAO.NUMERO',
  'REUNIAO.OBJETIVO', 'REUNIAO.PROJETO', 'REUNIAO.SECRETARIO', 'REUNIAO.SOLICITANTE', 'REUNIAO.STATUS',
  'REUNIAO.TIPO', 'REUNIAO.TITULO', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  'Identificação da Reunião', 'Participantes', 'Objetivos da Reunião', 'Pauta', 'Desenvolvimento',
  'Decisões Tomadas', 'Plano de Ação', 'Pendências', 'Riscos Identificados', 'Observações Gerais',
  'Próxima Reunião', 'Encerramento', 'Histórico de Revisões',
];
