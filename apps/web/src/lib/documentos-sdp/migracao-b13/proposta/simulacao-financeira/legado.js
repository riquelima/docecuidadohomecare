/**
 * B13 · Fase 3 (Batch 2 — Proposta) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `proposta`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `3tqdqynvmawnott`, nome "Simulação Financeira") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = '3tqdqynvmawnott';
export const LEGADO_NOME = 'Simulação Financeira';
export const LEGADO_CATEGORIA = 'proposta';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">SIMULAÇÃO FINANCEIRA</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Simulação Financeira</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Home Care · {{PACIENTE.NOME}} · {{DATA.HOJE}}</p>

<div class="info-box">
  <strong>Este documento é uma simulação estimada.</strong> Os valores apresentados podem variar conforme necessidades identificadas na avaliação, escala de cuidados contratada e eventuais ajustes de serviço.
</div>

<h2>1. Dados do Paciente e Responsável</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Responsável Financeiro</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Regime de Cuidados</th><td>{{CONTRATO.CARGA_HORARIA}} por dia</td></tr>
  <tr><th>Plantões / Mês</th><td>{{CONTRATO.PLANTOES_MES}} plantões</td></tr>
</table>

<h2>2. Investimento Mensal Estimado</h2>
<table>
  <tr><th style="width:55%">Serviço</th><th style="width:20%;text-align:right">Und.</th><th style="width:25%;text-align:right">Valor Mensal</th></tr>
  <tr>
    <td>Cuidado domiciliar — {{CONTRATO.CARGA_HORARIA}}/dia</td>
    <td style="text-align:right">{{CONTRATO.PLANTOES_MES}} plantões</td>
    <td style="text-align:right"><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td>
  </tr>
  <tr>
    <td colspan="2" style="text-align:right;font-weight:600;background:#f9fafb;">Total Mensal Estimado</td>
    <td style="text-align:right;font-weight:700;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
  </tr>
</table>

<h2>3. Projeção por Período</h2>
<table>
  <tr><th>Período</th><th style="text-align:right">Investimento Estimado</th></tr>
  <tr><td>Mensal</td><td style="text-align:right">{{CONTRATO.VALOR_MENSAL}}</td></tr>
  <tr><td>Trimestral (3 meses)</td><td style="text-align:right">—</td></tr>
  <tr><td>Semestral (6 meses)</td><td style="text-align:right">—</td></tr>
  <tr><td>Anual (12 meses)</td><td style="text-align:right">—</td></tr>
</table>
<p style="font-size:11px;color:#9ca3af;">* Projeções sujeitas a reajuste anual pelo IPCA.</p>

<h2>4. Plantões Especiais</h2>
<p>Feriados e datas especiais (24/12 noturno, 25/12, 31/12 noturno, 01/01) possuem acréscimo de <strong>{{CONTRATO.VALOR_DIARIO}}</strong> por plantão sobre o valor base.</p>

<h2>5. Formas de Pagamento</h2>
<ul>
  <li>PIX / Transferência bancária</li>
  <li>Boleto bancário</li>
  <li>Cartão de crédito (consultar disponibilidade)</li>
</ul>
<p>Vencimento em: <strong>dia {{CONTRATO.DIA_VENCIMENTO}}</strong> de cada mês.</p>

<h2>6. O que está incluso</h2>
<ul>
  <li>Intermediação e gestão de profissionais de home care qualificados</li>
  <li>Coordenação das escalas e coberturas</li>
  <li>Acompanhamento operacional 24h</li>
  <li>Suporte à família e orientações</li>
  <li>Relatórios mensais de acompanhamento</li>
</ul>

<div class="warning-box">
  <strong>Atenção:</strong> Esta simulação não constitui contrato. Os valores serão formalizados no Contrato de Prestação de Serviços após avaliação presencial e definição do escopo final.
</div>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável pelo Paciente</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Consultora Comercial</span></div>
  </div>
</div>
<p style="text-align:center;font-size:11px;color:#9ca3af;margin-top:8px;">Ribeirão Preto/SP, {{DATA.HOJE}}</p>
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
  'CONTRATO.CARGA_HORARIA', 'CONTRATO.DIA_VENCIMENTO', 'CONTRATO.PLANTOES_MES', 'CONTRATO.VALOR_DIARIO', 'CONTRATO.VALOR_MENSAL',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = [
  '1. Dados do Paciente e Responsável', '2. Investimento Mensal Estimado', '3. Projeção por Período',
  '4. Plantões Especiais', '5. Formas de Pagamento', '6. O que está incluso',
];
