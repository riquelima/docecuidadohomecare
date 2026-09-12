/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `uzjyn58eee1zolt`, nome "Comunicação ao Profissional").
 */
export const LEGADO_ID = 'uzjyn58eee1zolt';
export const LEGADO_NOME = 'Comunicação ao Profissional';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Comunicação ao Profissional</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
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
  'PROFISSIONAL.FUNCAO', 'PROFISSIONAL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = ['Ação Necessária', 'Prazo para Confirmação'];
