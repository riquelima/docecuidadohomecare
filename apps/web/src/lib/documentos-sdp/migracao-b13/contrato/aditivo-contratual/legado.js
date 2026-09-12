/**
 * B13 · Fase 3 (Batch 1 — Contrato) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `contrato`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `0mlnoatu1u23dqd`, nome "Aditivo Contratual") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = '0mlnoatu1u23dqd';
export const LEGADO_NOME = 'Aditivo Contratual';
export const LEGADO_CATEGORIA = 'contrato';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO ADITIVO AO CONTRATO DE PRESTAÇÃO DE SERVIÇOS</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Aditivo Contratual</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">Aditivo ao Contrato N.º {{CONTRATO.NUMERO}} · Emitido em {{DOCUMENTO.DATA_EMISSAO}}</p>

<p>Pelo presente instrumento, as partes abaixo identificadas celebram o presente Termo Aditivo ao Contrato de Prestação de Serviços de Home Care firmado em {{CONTRATO.DATA_INICIO}}, conforme as condições seguintes:</p>

<h2>PARTES</h2>
<table>
  <tr><th style="width:35%">CONTRATADA</th><td><strong>{{EMPRESA.RAZAO_SOCIAL}}</strong>, CNPJ {{EMPRESA.CNPJ}}</td></tr>
  <tr><th>CONTRATANTE</th><td><strong>{{RESPONSAVEL.NOME}}</strong>, CPF {{RESPONSAVEL.CPF}}</td></tr>
  <tr><th>PACIENTE</th><td><strong>{{PACIENTE.NOME}}</strong>, CPF {{PACIENTE.CPF}}</td></tr>
  <tr><th>Contrato Original</th><td>N.º {{CONTRATO.NUMERO}}, celebrado em {{CONTRATO.DATA_INICIO}}</td></tr>
</table>

<h2>CLÁUSULA 1ª — DO OBJETO DO ADITIVO</h2>
<p>O presente Termo Aditivo tem por objeto alterar as seguintes condições do Contrato original, permanecendo inalteradas todas as demais cláusulas e condições não expressamente modificadas por este instrumento.</p>

<h2>CLÁUSULA 2ª — DAS ALTERAÇÕES</h2>
<div class="warning-box">
  <strong>Preencher as alterações específicas deste aditivo:</strong>
  <p>Exemplos de alterações comuns:</p>
  <ul>
    <li>Alteração de modalidade de atendimento</li>
    <li>Alteração de valor mensal</li>
    <li>Alteração de carga horária</li>
    <li>Inclusão ou exclusão de serviços</li>
    <li>Alteração de forma de pagamento</li>
  </ul>
</div>

<p>[Descrever aqui as alterações específicas deste aditivo]</p>

<h2>CLÁUSULA 3ª — DA VIGÊNCIA</h2>
<p>As alterações introduzidas por este Termo Aditivo entrarão em vigor na data de sua assinatura pelas partes.</p>

<h2>CLÁUSULA 4ª — DA RATIFICAÇÃO</h2>
<p>As demais cláusulas e condições do Contrato N.º {{CONTRATO.NUMERO}}, não expressamente alteradas pelo presente Termo Aditivo, permanecem em pleno vigor e são ratificadas pelas partes.</p>

<p>E por estarem justas e acordadas, as partes assinam o presente instrumento em 2 (duas) vias de igual teor.</p>
<p style="text-align:center;"><strong>{{PACIENTE.CIDADE}}, {{DATA.HOJE_EXTENSO}}.</strong></p>

<div class="assinatura-block">
  <div class="assinatura-item">
    <div class="assinatura-linha"><strong>{{EMPRESA.RESPONSAVEL}}</strong><br>{{EMPRESA.NOME_FANTASIA}}</div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha"><strong>{{RESPONSAVEL.NOME}}</strong><br>Contratante</div>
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
  'CONTRATO.DATA_INICIO', 'CONTRATO.NUMERO', 'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'DOCUMENTO.DATA_EMISSAO',
  'EMPRESA.CNPJ', 'EMPRESA.NOME_FANTASIA', 'EMPRESA.RAZAO_SOCIAL', 'EMPRESA.RESPONSAVEL',
  'PACIENTE.CIDADE', 'PACIENTE.CPF', 'PACIENTE.NOME', 'RESPONSAVEL.CPF', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das cláusulas/seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = [
  'PARTES', 'CLÁUSULA 1ª — DO OBJETO DO ADITIVO', 'CLÁUSULA 2ª — DAS ALTERAÇÕES',
  'CLÁUSULA 3ª — DA VIGÊNCIA', 'CLÁUSULA 4ª — DA RATIFICAÇÃO',
];
