/**
 * B13 · Fase 3 (Batch 4 — Declaração) — metadado do template LEGADO usado
 * como origem da re-autoria (categoria `declaracao`, CONVERSÃO ASSISTIDA
 * conforme G-10.2 §6.1). Conteúdo copiado do registro real da collection
 * `templates` (banco vivo, id `i3t7abu45gbuhkv`, nome "Ofício"). Documento
 * em prosa corrida (sem `<h2>`).
 */
export const LEGADO_ID = 'i3t7abu45gbuhkv';
export const LEGADO_NOME = 'Ofício';
export const LEGADO_CATEGORIA = 'declaracao';

export const LEGADO_HTML = `<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Ofício</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:right;font-size:12px;color:#6b7280;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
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
</p>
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
  'DATA.ANO', 'DATA.HOJE', 'DATA.HOJE_EXTENSO',
  'EMPRESA.CNPJ', 'EMPRESA.EMAIL', 'EMPRESA.ENDERECO', 'EMPRESA.RAZAO_SOCIAL', 'EMPRESA.TELEFONE',
  'SISTEMA.USUARIO_ATUAL',
];
