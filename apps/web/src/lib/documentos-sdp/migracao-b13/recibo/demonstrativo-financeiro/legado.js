/**
 * B13 · Fase 3 (Batch 4 — Recibo) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `recibo`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `j8xx03uyvgg67sb`, nome "Demonstrativo Financeiro") —
 * usado SOMENTE para comparação estrutural.
 */
export const LEGADO_ID = 'j8xx03uyvgg67sb';
export const LEGADO_NOME = 'Demonstrativo Financeiro';
export const LEGADO_CATEGORIA = 'recibo';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">DEMONSTRATIVO FINANCEIRO MENSAL</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Demonstrativo Financeiro</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{DATA.MES_ANO}} · Contrato n.º {{CONTRATO.NUMERO}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Contrato</th><td>{{CONTRATO.NUMERO}}</td></tr>
  <tr><th>Competência</th><td>{{DATA.MES_ANO}}</td></tr>
</table>
<h2>2. Serviços Prestados</h2>
<table>
  <thead><tr><th>Serviço</th><th style="text-align:center">Qtd</th><th style="text-align:right">Valor Unit.</th><th style="text-align:right">Total</th></tr></thead>
  <tbody>
    <tr><td>Plantões regulares ({{CONTRATO.CARGA_HORARIA}})</td><td style="text-align:center">__</td><td style="text-align:right">{{CONTRATO.VALOR_DIARIO}}</td><td style="text-align:right">__________</td></tr>
    <tr><td>Plantões em feriados</td><td style="text-align:center">__</td><td style="text-align:right">{{CONTRATO.VALOR_DIARIO}}</td><td style="text-align:right">__________</td></tr>
    <tr><td>Plantões extras</td><td style="text-align:center">__</td><td style="text-align:right">__________</td><td style="text-align:right">__________</td></tr>
    <tr><td>Outros serviços</td><td style="text-align:center">—</td><td style="text-align:right">—</td><td style="text-align:right">__________</td></tr>
  </tbody>
  <tfoot>
    <tr>
      <td colspan="3" style="text-align:right;font-weight:700;">TOTAL DO MÊS</td>
      <td style="text-align:right;font-weight:700;font-size:16px;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tfoot>
</table>
<h2>3. Situação do Pagamento</h2>
<table>
  <tr><th style="width:35%">Valor Faturado</th><td>{{CONTRATO.VALOR_MENSAL}}</td></tr>
  <tr><th>Valor Pago</th><td>R$ ___________</td></tr>
  <tr><th>Saldo</th><td>R$ ___________</td></tr>
  <tr><th>Situação</th><td>☐ Pago ☐ Parcial ☐ Em aberto ☐ Vencido</td></tr>
  <tr><th>Data do pagamento</th><td>___/___/______</td></tr>
</table>
<h2>4. Observações</h2>
<p style="min-height:40px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente do Demonstrativo</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Financeiro</span></div>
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
  'CONTRATO.CARGA_HORARIA', 'CONTRATO.NUMERO', 'CONTRATO.VALOR_DIARIO', 'CONTRATO.VALOR_MENSAL',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'DATA.MES_ANO',
  'EMPRESA.NOME_FANTASIA', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Serviços Prestados', '3. Situação do Pagamento', '4. Observações',
];
