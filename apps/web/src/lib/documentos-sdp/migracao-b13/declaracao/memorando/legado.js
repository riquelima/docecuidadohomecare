/**
 * B13 · Fase 3 (Batch 4 — Declaração) — metadado do template LEGADO usado
 * como origem da re-autoria (categoria `declaracao`, CONVERSÃO ASSISTIDA
 * conforme G-10.2 §6.1). Conteúdo copiado do registro real da collection
 * `templates` (banco vivo, id `z3vy3j1vvmt8k4o`, nome "Memorando").
 * Documento em prosa corrida (sem `<h2>`), sem bloco de assinatura
 * institucional (remetente é campo em branco no legado).
 */
export const LEGADO_ID = 'z3vy3j1vvmt8k4o';
export const LEGADO_NOME = 'Memorando';
export const LEGADO_CATEGORIA = 'declaracao';

export const LEGADO_HTML = `<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Memorando</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<div style="border:1px solid #e5e7eb;border-radius:4px;padding:16px;margin-bottom:24px;">
  <table style="border:none;">
    <tr>
      <td style="border:none;width:15%;font-weight:600;padding:4px 8px 4px 0;">MEMORANDO</td>
      <td style="border:none;padding:4px 0;">n.º ___/{{DATA.ANO}}</td>
    </tr>
    <tr>
      <td style="border:none;font-weight:600;padding:4px 8px 4px 0;">DE</td>
      <td style="border:none;padding:4px 0;">___________________________</td>
    </tr>
    <tr>
      <td style="border:none;font-weight:600;padding:4px 8px 4px 0;">PARA</td>
      <td style="border:none;padding:4px 0;">___________________________</td>
    </tr>
    <tr>
      <td style="border:none;font-weight:600;padding:4px 8px 4px 0;">DATA</td>
      <td style="border:none;padding:4px 0;">{{DATA.HOJE}}</td>
    </tr>
    <tr>
      <td style="border:none;font-weight:600;padding:4px 8px 4px 0;">ASSUNTO</td>
      <td style="border:none;padding:4px 0;font-weight:600;">___________________________</td>
    </tr>
  </table>
</div>
<p style="min-height:150px;border:1px dashed #e5e7eb;padding:12px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">___________________________<br><span style="font-size:11px;color:#6b7280;">Remetente — Cargo / Setor</span></div>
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
  'DATA.ANO', 'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'SISTEMA.USUARIO_ATUAL',
];
