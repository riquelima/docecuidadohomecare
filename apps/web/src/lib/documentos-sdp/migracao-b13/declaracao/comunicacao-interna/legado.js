/**
 * B13 · Fase 3 (Batch 4 — Declaração) — metadado do template LEGADO usado
 * como origem da re-autoria (categoria `declaracao`, CONVERSÃO ASSISTIDA
 * conforme G-10.2 §6.1 — hand-authoring informado pela taxonomia
 * estrutural de `piloto-b13/_shared/conversor-assistido.js`: idbar
 * removida, tabela 2-col → FieldGroup, checkboxes → texto literal fixo,
 * bloco de assinatura → SignatureBlock via array-placeholder — com revisão
 * manual obrigatória do achado crítico de SignatureBlock, ver template.js).
 * Conteúdo copiado do registro real da collection `templates` (banco vivo,
 * id `4whh93sqcu5net2`, nome "Comunicação Interna").
 */
export const LEGADO_ID = '4whh93sqcu5net2';
export const LEGADO_NOME = 'Comunicação Interna';
export const LEGADO_CATEGORIA = 'declaracao';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">COMUNICAÇÃO INTERNA</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Comunicação Interna</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = ['Conteúdo', 'Ação Necessária'];
