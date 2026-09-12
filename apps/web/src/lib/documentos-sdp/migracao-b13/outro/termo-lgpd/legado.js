/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `o412d5yza1a0bvd`, nome "Termo LGPD").
 */
export const LEGADO_ID = 'o412d5yza1a0bvd';
export const LEGADO_NOME = 'Termo LGPD';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO DE CONSENTIMENTO — LGPD</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Termo LGPD</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Lei Geral de Proteção de Dados — Lei n.º 13.709/2018</p>
<p>Eu, <strong>{{PROFISSIONAL.NOME}}</strong>, CPF n.º <strong>{{PROFISSIONAL.CPF}}</strong>, declaro ter sido informado(a) e consinto com o tratamento dos meus dados pessoais pela <strong>{{EMPRESA.RAZAO_SOCIAL}}</strong> (CNPJ: {{EMPRESA.CNPJ}}), conforme os termos abaixo:</p>
<h2>1. Dados Coletados</h2>
<p>A empresa coletará os seguintes dados pessoais:</p>
<ul>
  <li>Dados de identificação: nome, RG, CPF, data de nascimento, filiação;</li>
  <li>Dados de contato: endereço, telefone, e-mail;</li>
  <li>Dados profissionais: formação, certificações, registros profissionais (COREN, CREFITO, etc.);</li>
  <li>Dados bancários para pagamento;</li>
  <li>Dados de saúde (quando obrigatório por lei ou segurança).</li>
</ul>
<h2>2. Finalidade do Tratamento</h2>
<ul>
  <li>Gestão do relacionamento contratual e pagamentos;</li>
  <li>Controle de escalas e agenda de atendimento;</li>
  <li>Cumprimento de obrigações legais e fiscais;</li>
  <li>Gestão da segurança dos atendimentos domiciliares;</li>
  <li>Comunicações relacionadas ao serviço prestado.</li>
</ul>
<h2>3. Armazenamento e Segurança</h2>
<p>Os dados serão armazenados em sistema seguro, com acesso restrito, pelo período necessário ao cumprimento das finalidades acima e às obrigações legais aplicáveis.</p>
<h2>4. Compartilhamento</h2>
<p>Os dados poderão ser compartilhados apenas com órgãos públicos quando exigido por lei. Não serão vendidos ou cedidos a terceiros para fins comerciais.</p>
<h2>5. Direitos do Titular</h2>
<p>O(A) signatário(a) poderá, a qualquer momento: acessar seus dados, solicitar correção, portabilidade ou exclusão, além de revogar este consentimento mediante solicitação formal à empresa.</p>
<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{PROFISSIONAL.CPF}}<br>Titular dos Dados</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">Controladora dos Dados</span></div>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.CNPJ', 'EMPRESA.RAZAO_SOCIAL',
  'PROFISSIONAL.CPF', 'PROFISSIONAL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Dados Coletados', '2. Finalidade do Tratamento', '3. Armazenamento e Segurança',
  '4. Compartilhamento', '5. Direitos do Titular',
];
