/**
 * B13 · Fase 3 (Batch 4 — Recibo) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `recibo`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `soz88wi7s5l2ujw`, nome "Reembolso") — usado SOMENTE para
 * comparação estrutural.
 */
export const LEGADO_ID = 'soz88wi7s5l2ujw';
export const LEGADO_NOME = 'Reembolso';
export const LEGADO_CATEGORIA = 'recibo';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">SOLICITAÇÃO / COMPROVANTE DE REEMBOLSO</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Reembolso</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO',
  'EMPRESA.NOME_FANTASIA', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Despesas para Reembolso', '3. Forma de Devolução',
];
