/**
 * B13 · Piloto — metadado do template LEGADO usado como origem da CONVERSÃO
 * ASSISTIDA (categoria `declaracao`, G-10.2 §6.1). Conteúdo copiado do
 * registro real da collection `templates` (banco vivo, id
 * `y6ngc9hfa4aan1h`, nome "Declaração de Prestação de Serviços") — é o
 * INSUMO real do conversor (`_shared/conversor-assistido.js`), diferente
 * dos pilotos de re-autoria onde o legado só serve para comparação.
 *
 * ACHADO REAL DO PILOTO: este documento não tem NENHUM `<h2>` (documento
 * curto, corrido) — exercita o caminho de fallback do conversor ("Sem h2:
 * documento curto... processa o corpo inteiro como um bloco só").
 */
export const LEGADO_ID = 'y6ngc9hfa4aan1h';
export const LEGADO_NOME = 'Declaração de Prestação de Serviços';
export const LEGADO_CATEGORIA = 'declaracao';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">DECLARAÇÃO DE PRESTAÇÃO DE SERVIÇOS</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Declaração de Prestação de Serviços</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:40px;">{{DOCUMENTO.NUMERO}} · {{DOCUMENTO.DATA_EMISSAO}}</p>
<p>A <strong>{{EMPRESA.RAZAO_SOCIAL}}</strong>, pessoa jurídica de direito privado, inscrita no CNPJ sob o n.º <strong>{{EMPRESA.CNPJ}}</strong>, com sede em <strong>{{EMPRESA.ENDERECO}}</strong>, por meio de seu representante legal abaixo assinado, vem por meio desta <strong>DECLARAR</strong> que:</p>
<p>Presta e/ou prestou serviços de home care ao(à) paciente <strong>{{PACIENTE.NOME}}</strong>, CPF <strong>{{PACIENTE.CPF}}</strong>, residente em <strong>{{PACIENTE.ENDERECO}}</strong>, na modalidade <strong>{{CONTRATO.TIPO_SERVICO}}</strong>, com carga horária de <strong>{{CONTRATO.CARGA_HORARIA}}</strong>, conforme Contrato de Prestação de Serviços N.º <strong>{{CONTRATO.NUMERO}}</strong>, vigente no período de <strong>{{CONTRATO.DATA_INICIO}}</strong> a <strong>{{CONTRATO.DATA_FIM}}</strong>.</p>
<p>O valor mensal dos serviços prestados corresponde a <strong>{{CONTRATO.VALOR_MENSAL}}</strong>.</p>
<p>A presente declaração é emitida para os fins que se fizerem necessários, não havendo quaisquer outros propósitos além dos aqui explicitados.</p>
<p style="text-align:center;margin-top:48px;"><strong>{{PACIENTE.CIDADE}}, {{DATA.HOJE_EXTENSO}}.</strong></p>
<div class="assinatura-block" style="margin-top:48px;">
  <div class="assinatura-item" style="max-width:320px;margin:0 auto;"><div class="assinatura-linha"><strong>{{EMPRESA.RESPONSAVEL}}</strong><br>{{EMPRESA.RAZAO_SOCIAL}}<br>CNPJ: {{EMPRESA.CNPJ}}</div></div>
</div>
<div class="doc-section" data-ds3="revisoes">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">✦</span><span class="doc-section__band-title">Histórico de Revisões</span></div></div>
<table class="doc-table doc-table--revisoes"><thead><tr><th>Versão</th><th>Data</th><th>Responsável</th><th>Alteração</th></tr></thead><tbody><tr><td>1.0</td><td>{{DATA.HOJE}}</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>Emissão inicial</td></tr></tbody></table>
</div>`;

/** Placeholders legados referenciados no HTML acima (para conferência de cobertura no piloto). */
export const LEGADO_PLACEHOLDERS = [
  'SISTEMA.USUARIO_ATUAL', 'DATA.HOJE_EXTENSO', 'DATA.HOJE', 'DOCUMENTO.NUMERO', 'DOCUMENTO.DATA_EMISSAO',
  'EMPRESA.RAZAO_SOCIAL', 'EMPRESA.CNPJ', 'EMPRESA.ENDERECO', 'EMPRESA.RESPONSAVEL',
  'PACIENTE.NOME', 'PACIENTE.CPF', 'PACIENTE.ENDERECO', 'PACIENTE.CIDADE',
  'CONTRATO.TIPO_SERVICO', 'CONTRATO.CARGA_HORARIA', 'CONTRATO.NUMERO', 'CONTRATO.DATA_INICIO', 'CONTRATO.DATA_FIM', 'CONTRATO.VALOR_MENSAL',
];
