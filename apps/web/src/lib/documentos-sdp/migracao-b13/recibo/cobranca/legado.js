/**
 * B13 · Fase 3 (Batch 4 — Recibo) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `recibo`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `8wo0mbjfe7qqnwz`, nome "Cobrança") — usado SOMENTE para
 * comparação estrutural (nunca importado pelo template SDP em si). Formato
 * "comunicado" (sem `<h1>` de capa — cabeçalho de carta direto após idbar),
 * mesmo padrão já usado por `carta-apresentacao`/`carta-negociacao` (Batch 2).
 */
export const LEGADO_ID = '8wo0mbjfe7qqnwz';
export const LEGADO_NOME = 'Cobrança';
export const LEGADO_CATEGORIA = 'recibo';

export const LEGADO_HTML = `<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Cobrança</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<p style="margin-top:24px;"><strong>Sr(a). {{RESPONSAVEL.NOME}}</strong><br>Responsável: <strong>{{PACIENTE.NOME}}</strong> · Contrato n.º {{CONTRATO.NUMERO}}</p>
<h1 style="font-size:18px;font-weight:700;margin:32px 0 16px 0;">AVISO DE COBRANÇA</h1>
<p>Prezado(a) Sr(a). <strong>{{RESPONSAVEL.NOME}}</strong>,</p>
<p>Verificamos que existe(m) valor(es) em aberto referente(s) ao contrato n.º <strong>{{CONTRATO.NUMERO}}</strong> de prestação de serviços de home care para o(a) paciente <strong>{{PACIENTE.NOME}}</strong>.</p>
<h2>Valores em Aberto</h2>
<table>
  <thead><tr><th>Referência</th><th>Vencimento</th><th style="text-align:right">Valor Original</th><th style="text-align:right">Correção/Juros</th><th style="text-align:right">Total Atualizado</th></tr></thead>
  <tbody>
    <tr><td>___________</td><td>___/___/______</td><td style="text-align:right">__________</td><td style="text-align:right">__________</td><td style="text-align:right;font-weight:700;">__________</td></tr>
  </tbody>
  <tfoot>
    <tr><td colspan="4" style="text-align:right;font-weight:700;">TOTAL A PAGAR</td><td style="text-align:right;font-weight:700;color:#dc2626;font-size:16px;">R$ ___________</td></tr>
  </tfoot>
</table>
<div class="warning-box">
  <strong>Atenção:</strong> Sobre valores em atraso incidem juros de 1% ao mês e multa de 2%, conforme cláusula V do contrato. O não pagamento poderá resultar na <strong>suspensão dos serviços</strong>.
</div>
<h2>Como Regularizar</h2>
<p>Entre em contato conosco pelo telefone <strong>{{EMPRESA.TELEFONE}}</strong> para negociar um parcelamento ou obter os dados bancários para pagamento.</p>
<p style="margin-top:24px;">Caso já tenha efetuado o pagamento, desconsidere esta mensagem e nos envie o comprovante.</p>
<p>Atenciosamente,</p>
<div class="assinatura-block" style="margin-top:32px;">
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

/** Placeholders legados referenciados no HTML acima (para conferência de cobertura no lote). */
export const LEGADO_PLACEHOLDERS = [
  'CONTRATO.NUMERO',
  'DATA.HOJE',
  'DATA.HOJE_EXTENSO',
  'EMPRESA.NOME_FANTASIA',
  'EMPRESA.TELEFONE',
  'PACIENTE.NOME',
  'RESPONSAVEL.NOME',
  'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das 2 seções `<h2>` do corpo (formato comunicado — sem seções numeradas). */
export const LEGADO_TITULOS_CLAUSULAS = ['Valores em Aberto', 'Como Regularizar'];
