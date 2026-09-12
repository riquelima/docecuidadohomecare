/**
 * B13 · Fase 3 (Batch 4 — Recibo) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `recibo`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `cq27bcva35rawia`, nome "Nota de Débito") — usado SOMENTE
 * para comparação estrutural.
 */
export const LEGADO_ID = 'cq27bcva35rawia';
export const LEGADO_NOME = 'Nota de Débito';
export const LEGADO_CATEGORIA = 'recibo';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">NOTA DE DÉBITO</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Nota de Débito</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">ND n.º {{DOCUMENTO.NUMERO}} · {{DATA.HOJE}}</p>
<table>
  <tr><th style="width:35%">Para</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Contrato</th><td>{{CONTRATO.NUMERO}}</td></tr>
  <tr><th>Competência</th><td>{{DATA.MES_ANO}}</td></tr>
</table>
<h2>Itens da Nota de Débito</h2>
<table>
  <thead><tr><th>Descrição</th><th style="text-align:center">Qtd</th><th style="text-align:right">Valor Unit.</th><th style="text-align:right">Total</th></tr></thead>
  <tbody>
    <tr><td>Plantão em feriado — ___/___/______</td><td style="text-align:center">1</td><td style="text-align:right">{{CONTRATO.VALOR_DIARIO}}</td><td style="text-align:right">{{CONTRATO.VALOR_DIARIO}}</td></tr>
    <tr><td>Plantão extra — ___/___/______</td><td style="text-align:center">1</td><td style="text-align:right">__________</td><td style="text-align:right">__________</td></tr>
    <tr><td>Outros: ___________________________</td><td style="text-align:center">—</td><td style="text-align:right">—</td><td style="text-align:right">__________</td></tr>
  </tbody>
  <tfoot>
    <tr><td colspan="3" style="text-align:right;font-weight:700;">TOTAL</td><td style="text-align:right;font-weight:700;color:#065f46;font-size:16px;">R$ ___________</td></tr>
  </tfoot>
</table>
<h2>Vencimento</h2>
<p>Este débito será incluído na próxima fatura com vencimento em ___/___/______.</p>
<p style="margin-top:24px;font-size:12px;color:#6b7280;">Emitida por {{EMPRESA.NOME_FANTASIA}} em {{DATA.HOJE}}</p>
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
  'CONTRATO.NUMERO', 'CONTRATO.VALOR_DIARIO',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'DATA.MES_ANO', 'DOCUMENTO.NUMERO',
  'EMPRESA.NOME_FANTASIA', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = ['Itens da Nota de Débito', 'Vencimento'];
