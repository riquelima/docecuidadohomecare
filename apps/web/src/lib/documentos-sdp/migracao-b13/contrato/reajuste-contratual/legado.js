/**
 * B13 · Fase 3 (Batch 1 — Contrato) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `contrato`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `zz61s3bn1kchn6m`, nome "Reajuste Contratual") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'zz61s3bn1kchn6m';
export const LEGADO_NOME = 'Reajuste Contratual';
export const LEGADO_CATEGORIA = 'contrato';

export const LEGADO_HTML = `<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Reajuste Contratual</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<p style="margin-top:24px;"><strong>Sr(a). {{RESPONSAVEL.NOME}}</strong><br>Responsável pelo(a) paciente: <strong>{{PACIENTE.NOME}}</strong><br>Contrato n.º {{CONTRATO.NUMERO}}</p>

<h1 style="font-size:18px;font-weight:700;margin:32px 0 16px 0;">COMUNICADO DE REAJUSTE CONTRATUAL</h1>


<p>Prezado(a) {{RESPONSAVEL.NOME}},</p>

<p>Conforme previsto na Cláusula V do Contrato de Prestação de Serviços n.º <strong>{{CONTRATO.NUMERO}}</strong>, informamos que será aplicado o reajuste anual dos valores contratuais, baseado na variação do <strong>IPCA</strong> (Índice Nacional de Preços ao Consumidor Amplo) acumulada nos últimos 12 meses.</p>

<h2>Valores Atualizados</h2>
<table>
  <tr><th style="width:50%">Descrição</th><th style="text-align:center">Valor Atual</th><th style="text-align:center">Índice Aplicado</th><th style="text-align:right">Novo Valor</th></tr>
  <tr>
    <td>Mensalidade Home Care</td>
    <td style="text-align:center">—</td>
    <td style="text-align:center">IPCA Acum. 12m</td>
    <td style="text-align:right;font-weight:700;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
  </tr>
</table>

<h2>Vigência</h2>
<p>O novo valor será cobrado a partir da <strong>próxima fatura</strong>, com vencimento no dia <strong>{{CONTRATO.DIA_VENCIMENTO}}</strong> do mês subsequente ao recebimento deste comunicado.</p>

<h2>Base Legal</h2>
<p>O reajuste está previsto contratualmente e é calculado com base nos índices oficiais divulgados pelo IBGE, não constituindo alteração unilateral das condições contratuais.</p>

<div class="info-box">
  Em caso de dúvidas, nossa equipe está à disposição para esclarecimentos antes da próxima fatura.
</div>

<p style="margin-top:24px;">Agradecemos pela confiança depositada na <strong>{{EMPRESA.NOME_FANTASIA}}</strong> e nos colocamos à disposição.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Gestão de Contratos</span></div>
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
  'CONTRATO.DIA_VENCIMENTO', 'CONTRATO.NUMERO', 'CONTRATO.VALOR_MENSAL',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = ['Valores Atualizados', 'Vigência', 'Base Legal'];
