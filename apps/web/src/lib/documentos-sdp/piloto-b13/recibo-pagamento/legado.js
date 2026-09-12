/**
 * B13 · Piloto — metadado do template LEGADO usado como origem da re-autoria
 * (categoria `recibo`, re-autoria manual conforme G-10.2 §6.1). Conteúdo
 * copiado do registro real da collection `templates` (banco vivo, id
 * `fey5iivh0mz371t`, nome "Recibo de Pagamento") — usado SOMENTE para
 * comparação estrutural no piloto (nunca importado pelo template SDP em si,
 * que é 100% `DocumentBuilder`).
 *
 * ACHADO REAL DO PILOTO: esta família NÃO usa `<h2>` nem
 * `doc-section__band-title` no corpo — é um documento em prosa corrida sem
 * seções tituladas (só o bloco final de Histórico de Revisões usa a
 * convenção `doc-section__band-title`). Reaproveita-se aqui o extrator
 * genérico do harness (`extrairEsqueletoLegado`), cujo campo `th` já cobre
 * os rótulos da tabela de detalhamento — não foi preciso um extrator novo.
 */
export const LEGADO_ID = 'fey5iivh0mz371t';
export const LEGADO_NOME = 'Recibo de Pagamento';
export const LEGADO_CATEGORIA = 'recibo';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">RECIBO DE PAGAMENTO</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Recibo de Pagamento</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">{{DOCUMENTO.NUMERO}} · Emitido em {{DOCUMENTO.DATA_EMISSAO}}</p>
<p>Recebi de <strong>{{RESP_FINANCEIRO.NOME}}</strong>, CPF <strong>{{RESP_FINANCEIRO.CPF}}</strong>, a quantia de:</p>
<div style="text-align:center;font-size:22px;font-weight:700;color:#15803d;border:2px solid #bbf7d0;border-radius:8px;padding:16px 24px;margin:24px auto;max-width:400px;background:#f0fdf4;">{{CONTRATO.VALOR_MENSAL}}</div>
<p style="text-align:center;font-size:13px;color:#6b7280;margin-top:-12px;margin-bottom:24px;">[Valor por extenso]</p>
<p>Referente à prestação de serviços de home care ao(à) paciente <strong>{{PACIENTE.NOME}}</strong>, contrato N.º <strong>{{CONTRATO.NUMERO}}</strong>, competência: <strong>{{DATA.MES_ANO}}</strong>.</p>
<table style="margin:24px 0;">
  <tr><th style="width:35%">Prestador</th><td><strong>{{EMPRESA.RAZAO_SOCIAL}}</strong></td></tr>
  <tr><th>CNPJ</th><td>{{EMPRESA.CNPJ}}</td></tr>
  <tr><th>Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Contrato</th><td>{{CONTRATO.NUMERO}}</td></tr>
  <tr><th>Competência</th><td>{{DATA.MES_ANO}}</td></tr>
  <tr><th>Valor</th><td><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td></tr>
  <tr><th>Forma de Pagamento</th><td>{{CONTRATO.FORMA_COBRANCA}}</td></tr>
</table>
<p>Por ser verdade, firmo o presente recibo para que produza seus devidos efeitos legais.</p>
<p style="text-align:center;"><strong>{{PACIENTE.CIDADE}}, {{DATA.HOJE_EXTENSO}}.</strong></p>
<div class="assinatura-block" style="margin-top:48px;">
  <div class="assinatura-item"><div class="assinatura-linha"><strong>{{EMPRESA.RESPONSAVEL}}</strong><br>{{EMPRESA.RAZAO_SOCIAL}}<br>CNPJ: {{EMPRESA.CNPJ}}</div></div>
</div>
<div class="doc-section" data-ds3="revisoes">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">✦</span><span class="doc-section__band-title">Histórico de Revisões</span></div></div>
<table class="doc-table doc-table--revisoes"><thead><tr><th>Versão</th><th>Data</th><th>Responsável</th><th>Alteração</th></tr></thead><tbody><tr><td>1.0</td><td>{{DATA.HOJE}}</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>Emissão inicial</td></tr></tbody></table>
</div>`;

/** Placeholders legados referenciados no HTML acima (para conferência de cobertura no piloto). */
export const LEGADO_PLACEHOLDERS = [
  'SISTEMA.USUARIO_ATUAL', 'DATA.HOJE_EXTENSO', 'DATA.HOJE', 'DATA.MES_ANO',
  'DOCUMENTO.NUMERO', 'DOCUMENTO.DATA_EMISSAO',
  'RESP_FINANCEIRO.NOME', 'RESP_FINANCEIRO.CPF',
  'CONTRATO.VALOR_MENSAL', 'CONTRATO.NUMERO', 'CONTRATO.FORMA_COBRANCA',
  'PACIENTE.NOME', 'PACIENTE.CIDADE',
  'EMPRESA.RAZAO_SOCIAL', 'EMPRESA.CNPJ', 'EMPRESA.RESPONSAVEL',
];

/** Rótulos <th> da tabela de detalhamento (comparação via harness.extrairEsqueletoLegado). */
export const LEGADO_ROTULOS_DETALHAMENTO = [
  'Prestador', 'CNPJ', 'Paciente', 'Contrato', 'Competência', 'Valor', 'Forma de Pagamento',
];
