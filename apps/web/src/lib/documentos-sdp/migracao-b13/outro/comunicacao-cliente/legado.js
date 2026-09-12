/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `tq1bvdjn20qxoik`, nome "Comunicação ao Cliente").
 */
export const LEGADO_ID = 'tq1bvdjn20qxoik';
export const LEGADO_NOME = 'Comunicação ao Cliente';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Comunicação ao Cliente</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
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

export const LEGADO_PLACEHOLDERS = [
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA', 'EMPRESA.TELEFONE',
  'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = ['Ações Necessárias da Família', 'Prazo'];
