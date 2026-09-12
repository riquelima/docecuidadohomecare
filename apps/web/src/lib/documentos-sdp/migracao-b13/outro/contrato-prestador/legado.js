/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `7z12m5etdj9wuho`, nome "Contrato do Prestador"). Apesar
 * do nome, é categorizado como `outro` no banco vivo (não `contrato`) — não
 * confundir com os templates da categoria `contrato` (Batch 1).
 */
export const LEGADO_ID = '7z12m5etdj9wuho';
export const LEGADO_NOME = 'Contrato do Prestador';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">CONTRATO DE PRESTAÇÃO DE SERVIÇOS AUTÔNOMOS</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Contrato do Prestador</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Profissional Parceiro</p>
<p><strong>CONTRATANTE:</strong> {{EMPRESA.RAZAO_SOCIAL}}, CNPJ n.º {{EMPRESA.CNPJ}}, doravante denominada <strong>DOCE CUIDADO</strong>.</p>
<p><strong>CONTRATADO(A):</strong> {{PROFISSIONAL.NOME}}, CPF n.º {{PROFISSIONAL.CPF}}, função: <strong>{{PROFISSIONAL.FUNCAO}}</strong>, doravante denominado(a) <strong>PRESTADOR(A)</strong>.</p>
<h2>I. Do Objeto</h2>
<p>O(A) PRESTADOR(A) compromete-se a prestar serviços de <strong>{{PROFISSIONAL.FUNCAO}}</strong> de forma autônoma, nas residências dos pacientes indicados pela DOCE CUIDADO, conforme escalas programadas.</p>
<h2>II. Da Natureza da Relação</h2>
<p>Fica expressamente estabelecido que a relação entre as partes é de natureza civil, sem qualquer vínculo empregatício, subordinação hierárquica permanente ou exclusividade. O(A) PRESTADOR(A) é profissional autônomo(a) e poderá prestar serviços para outros clientes, desde que não haja conflito de interesse ou quebra de confidencialidade.</p>
<h2>III. Das Obrigações do Prestador</h2>
<ol>
  <li>Comparecer nos locais e horários determinados nas ordens de serviço;</li>
  <li>Portar seus documentos pessoais e comprovante de habilitação profissional;</li>
  <li>Seguir rigorosamente o Plano Assistencial de cada paciente;</li>
  <li>Comunicar imediatamente qualquer intercorrência à coordenação;</li>
  <li>Manter sigilo absoluto sobre informações dos pacientes e famílias;</li>
  <li>Comunicar com antecedência mínima de 24h qualquer impossibilidade de cumprimento da escala;</li>
  <li>Manter postura ética, profissional e respeitosa com pacientes e familiares.</li>
</ol>
<h2>IV. Da Remuneração</h2>
<p>O valor de cada plantão será informado na ordem de serviço correspondente. O pagamento será realizado conforme calendário de pagamentos da DOCE CUIDADO, mediante registro de ponto e comprovação de cumprimento.</p>
<h2>V. Da Vigência</h2>
<p>O presente contrato é firmado por prazo indeterminado, podendo ser encerrado por qualquer das partes mediante comunicação prévia de 15 (quinze) dias.</p>
<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{PROFISSIONAL.CPF}}<br>Prestador(a)</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Contratante</span></div>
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
  'PROFISSIONAL.CPF', 'PROFISSIONAL.FUNCAO', 'PROFISSIONAL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  'I. Do Objeto', 'II. Da Natureza da Relação', 'III. Das Obrigações do Prestador', 'IV. Da Remuneração', 'V. Da Vigência',
];
