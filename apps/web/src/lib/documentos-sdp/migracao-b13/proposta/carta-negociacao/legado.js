/**
 * B13 · Fase 3 (Batch 2 — Proposta) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `proposta`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `vheb4koboluwv1n`, nome "Carta de Negociação") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 *
 * Achado de metadado (não estrutural): o campo `placeholders_usados` do
 * registro legado lista apenas 6 placeholders (RESPONSAVEL.NOME,
 * PACIENTE.NOME, CONTRATO.VALOR_MENSAL, CONTRATO.DATA_INICIO,
 * EMPRESA.NOME_FANTASIA, DATA.HOJE_EXTENSO), mas o HTML real referencia 10
 * (incluindo CONTRATO.FORMA_COBRANCA, CONTRATO.DIA_VENCIMENTO, DATA.HOJE e
 * SISTEMA.USUARIO_ATUAL, que não estavam catalogados). `LEGADO_PLACEHOLDERS`
 * abaixo reflete o HTML real (extraído via regex), não o metadado — mesmo
 * padrão de rigor usado nos demais templates do lote.
 */
export const LEGADO_ID = 'vheb4koboluwv1n';
export const LEGADO_NOME = 'Carta de Negociação';
export const LEGADO_CATEGORIA = 'proposta';

export const LEGADO_HTML = `<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Carta de Negociação</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<p style="margin-top:24px;"><strong>Sr(a). {{RESPONSAVEL.NOME}}</strong><br>Responsável pelo(a) paciente: <strong>{{PACIENTE.NOME}}</strong></p>

<h1 style="font-size:18px;font-weight:700;margin:32px 0 16px 0;">CARTA DE CONDIÇÕES ESPECIAIS DE NEGOCIAÇÃO</h1>


<p>Em atenção ao nosso entendimento sobre as necessidades do(a) paciente <strong>{{PACIENTE.NOME}}</strong> e ao interesse da família em iniciar os serviços de home care com a <strong>{{EMPRESA.NOME_FANTASIA}}</strong>, apresentamos formalmente as condições especiais acordadas:</p>

<h2>Condições Especiais Negociadas</h2>
<table>
  <tr><th style="width:45%">Item</th><th>Condição</th></tr>
  <tr><td>Valor Mensal Acordado</td><td><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td></tr>
  <tr><td>Início do Atendimento</td><td>{{CONTRATO.DATA_INICIO}}</td></tr>
  <tr><td>Forma de Pagamento</td><td>{{CONTRATO.FORMA_COBRANCA}}</td></tr>
  <tr><td>Dia do Vencimento</td><td>Dia {{CONTRATO.DIA_VENCIMENTO}} de cada mês</td></tr>
  <tr><td>Validade desta proposta</td><td>30 dias a partir desta data</td></tr>
</table>

<h2>Condições Gerais</h2>
<p>As condições aqui apresentadas são válidas exclusivamente para a situação específica descrita neste documento e não constituem precedente para outros contratos. O valor acordado será reajustado anualmente pelo IPCA, independente de qualquer condição especial vigente.</p>

<h2>Próximo Passo</h2>
<p>Para formalização, basta confirmar o aceite desta proposta e assinar o Contrato de Prestação de Serviços. Nossa equipe entrará em contato para agendar a implantação.</p>

<p style="margin-top:32px;">Agradecemos pela confiança e permanecemos à disposição.</p>
<p>Atenciosamente,</p>

<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Equipe Comercial</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável — Aceite da Proposta</span></div>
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
  'CONTRATO.DATA_INICIO', 'CONTRATO.DIA_VENCIMENTO', 'CONTRATO.FORMA_COBRANCA', 'CONTRATO.VALOR_MENSAL',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = ['Condições Especiais Negociadas', 'Condições Gerais', 'Próximo Passo'];
