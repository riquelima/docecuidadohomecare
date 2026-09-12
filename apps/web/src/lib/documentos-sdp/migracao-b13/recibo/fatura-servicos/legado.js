/**
 * B13 · Fase 3 (Batch 4 — Recibo) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `recibo`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `ujgwfqh6l2hjxzv`, nome "Fatura de Serviços") — usado
 * SOMENTE para comparação estrutural.
 */
export const LEGADO_ID = 'ujgwfqh6l2hjxzv';
export const LEGADO_NOME = 'Fatura de Serviços';
export const LEGADO_CATEGORIA = 'recibo';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">FATURA DE SERVIÇOS</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Fatura de Serviços</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Fatura n.º {{DOCUMENTO.NUMERO}} · Competência: {{DATA.MES_ANO}}</p>
<table>
  <tr><th style="width:35%">Emitente</th><td>{{EMPRESA.RAZAO_SOCIAL}} · CNPJ: {{EMPRESA.CNPJ}}</td></tr>
  <tr><th>Destinatário</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Contrato</th><td>{{CONTRATO.NUMERO}}</td></tr>
  <tr><th>Emissão</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Vencimento</th><td>Dia {{CONTRATO.DIA_VENCIMENTO}} do mês corrente</td></tr>
</table>
<h2>Itens Faturados</h2>
<table>
  <thead><tr><th>Descrição</th><th style="text-align:center">Qtd</th><th style="text-align:right">Valor</th></tr></thead>
  <tbody>
    <tr>
      <td><strong>Serviços de Home Care — {{CONTRATO.CARGA_HORARIA}}/dia</strong><br><span style="font-size:11px;color:#6b7280;">Competência {{DATA.MES_ANO}} · {{CONTRATO.PLANTOES_MES}} plantões</span></td>
      <td style="text-align:center">{{CONTRATO.PLANTOES_MES}}</td>
      <td style="text-align:right">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <td colspan="2" style="text-align:right;font-weight:700;font-size:14px;">TOTAL DA FATURA</td>
      <td style="text-align:right;font-weight:700;font-size:18px;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tfoot>
</table>
<h2>Dados para Pagamento</h2>
<table>
  <tr><th style="width:35%">PIX</th><td>{{EMPRESA.TELEFONE}} (celular)</td></tr>
  <tr><th>Banco</th><td>___________________________</td></tr>
  <tr><th>Agência / Conta</th><td>___________________________</td></tr>
</table>
<div class="info-box">
  Após o pagamento, envie o comprovante pelo WhatsApp para {{EMPRESA.TELEFONE}}. Atraso gera juros de 1% a.m. e multa de 2%.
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
  'CONTRATO.CARGA_HORARIA', 'CONTRATO.DIA_VENCIMENTO', 'CONTRATO.NUMERO', 'CONTRATO.PLANTOES_MES', 'CONTRATO.VALOR_MENSAL',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'DATA.MES_ANO', 'DOCUMENTO.NUMERO',
  'EMPRESA.CNPJ', 'EMPRESA.RAZAO_SOCIAL', 'EMPRESA.TELEFONE',
  'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = ['Itens Faturados', 'Dados para Pagamento'];
