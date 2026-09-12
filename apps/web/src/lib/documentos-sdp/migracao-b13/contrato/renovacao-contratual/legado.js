/**
 * B13 · Fase 3 (Batch 1 — Contrato) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `contrato`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `vl9ayef2plsexgc`, nome "Renovação Contratual") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'vl9ayef2plsexgc';
export const LEGADO_NOME = 'Renovação Contratual';
export const LEGADO_CATEGORIA = 'contrato';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO DE RENOVAÇÃO CONTRATUAL</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Renovação Contratual</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Referente ao Contrato n.º {{CONTRATO.NUMERO}}</p>

<p>Pelo presente instrumento particular, as partes abaixo qualificadas acordam a renovação do contrato original:</p>

<p><strong>PRESTADORA:</strong> {{EMPRESA.RAZAO_SOCIAL}}, CNPJ n.º {{EMPRESA.CNPJ}}, doravante denominada <strong>DOCE CUIDADO HOME CARE</strong>.</p>

<p><strong>CONTRATANTE:</strong> {{RESPONSAVEL.NOME}}, CPF n.º {{RESPONSAVEL.CPF}}, responsável pelo(a) paciente <strong>{{PACIENTE.NOME}}</strong>.</p>

<h2>I. DO CONTRATO ORIGINAL</h2>
<p>O contrato n.º <strong>{{CONTRATO.NUMERO}}</strong>, firmado em <strong>{{CONTRATO.DATA_INICIO}}</strong>, com vencimento em <strong>{{CONTRATO.DATA_FIM}}</strong>, é objeto da presente renovação.</p>

<h2>II. DA RENOVAÇÃO</h2>
<p>As partes resolvem renovar o contrato acima por mais <strong>12 (doze) meses</strong>, a partir de {{CONTRATO.DATA_FIM}}, mantendo-se todas as demais cláusulas e condições do contrato original, exceto as aqui expressamente alteradas.</p>

<h2>III. DOS VALORES RENOVADOS</h2>
<table>
  <tr><th style="width:50%">Item</th><th>Valor Atualizado</th></tr>
  <tr><td>Valor Mensal dos Serviços</td><td><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td></tr>
  <tr><td>Dia de Vencimento</td><td>Dia {{CONTRATO.DIA_VENCIMENTO}} de cada mês</td></tr>
  <tr><td>Forma de Cobrança</td><td>{{CONTRATO.FORMA_COBRANCA}}</td></tr>
</table>

<h2>IV. DO REAJUSTE</h2>
<p>O valor aqui estabelecido já contempla o reajuste anual pelo índice IPCA aplicado sobre o período anterior. A próxima atualização ocorrerá após 12 (doze) meses da data de renovação.</p>

<h2>V. DAS DEMAIS CONDIÇÕES</h2>
<p>Permanecem inalteradas todas as demais cláusulas e condições do Contrato de Prestação de Serviços original n.º {{CONTRATO.NUMERO}}, passando este Termo a fazer parte integrante do referido instrumento.</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{RESPONSAVEL.CPF}}<br>Contratante</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Prestadora</span></div>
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
  'CONTRATO.DATA_FIM', 'CONTRATO.DATA_INICIO', 'CONTRATO.DIA_VENCIMENTO', 'CONTRATO.FORMA_COBRANCA', 'CONTRATO.NUMERO', 'CONTRATO.VALOR_MENSAL',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.CNPJ', 'EMPRESA.RAZAO_SOCIAL', 'PACIENTE.NOME', 'RESPONSAVEL.CPF', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das cláusulas (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = ['I. DO CONTRATO ORIGINAL', 'II. DA RENOVAÇÃO', 'III. DOS VALORES RENOVADOS', 'IV. DO REAJUSTE', 'V. DAS DEMAIS CONDIÇÕES'];
