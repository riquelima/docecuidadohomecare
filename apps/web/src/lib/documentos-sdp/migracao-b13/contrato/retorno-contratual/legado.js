/**
 * B13 · Fase 3 (Batch 1 — Contrato) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `contrato`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `sx2c3d8kqni56hg`, nome "Retorno Contratual") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'sx2c3d8kqni56hg';
export const LEGADO_NOME = 'Retorno Contratual';
export const LEGADO_CATEGORIA = 'contrato';

export const LEGADO_HTML = `<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Retorno Contratual</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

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
</div>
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
  'CONTRATO.DATA_INICIO', 'CONTRATO.DIA_VENCIMENTO', 'CONTRATO.NUMERO', 'CONTRATO.VALOR_MENSAL',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = ['Condições de Retorno', 'Confirmações'];
