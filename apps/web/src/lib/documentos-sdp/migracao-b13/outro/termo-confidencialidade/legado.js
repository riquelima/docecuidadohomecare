/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `lfzae1e05y60xvb`, nome "Termo de Confidencialidade").
 * Contém 3 ocorrências do literal "DOCE CUIDADO" no corpo — mantidas aqui
 * fielmente por ser cópia de referência do HTML de origem (não alimenta
 * `builder.build()`); NÃO reproduzidas em `template.js` (ver achado
 * CT-01..03 / ERR_ARVORE_CONTEUDO_PROIBIDO já registrado em
 * `contrato-prestador`).
 */
export const LEGADO_ID = 'lfzae1e05y60xvb';
export const LEGADO_NOME = 'Termo de Confidencialidade';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO DE CONFIDENCIALIDADE E SIGILO PROFISSIONAL</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Termo de Confidencialidade</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">{{EMPRESA.RAZAO_SOCIAL}}</p>
<p>Eu, <strong>{{PROFISSIONAL.NOME}}</strong>, CPF n.º <strong>{{PROFISSIONAL.CPF}}</strong>, na qualidade de prestador(a) de serviços à <strong>{{EMPRESA.RAZAO_SOCIAL}}</strong> (DOCE CUIDADO HOME CARE), assumo os seguintes compromissos:</p>
<h2>I. Das Informações Confidenciais</h2>
<p>Compreendo que, no exercício de minhas atividades, terei acesso a informações sigilosas de natureza:</p>
<ul>
  <li><strong>Pessoal e familiar:</strong> dados, rotinas, histórico e situação familiar dos pacientes atendidos;</li>
  <li><strong>Clínica e de saúde:</strong> diagnósticos, medicamentos, prontuários, condições médicas;</li>
  <li><strong>Financeira:</strong> valores contratuais, situação econômica dos clientes;</li>
  <li><strong>Institucional:</strong> processos internos, estratégias, dados de clientes e colaboradores da empresa.</li>
</ul>
<h2>II. Das Obrigações</h2>
<ol>
  <li>Não divulgar, sob nenhuma hipótese, quaisquer informações confidenciais a terceiros;</li>
  <li>Não utilizar tais informações para proveito próprio ou de terceiros;</li>
  <li>Não fotografar ou filmar pacientes, residências ou documentos sem expressa autorização;</li>
  <li>Não comentar sobre os pacientes em redes sociais, aplicativos ou qualquer meio de comunicação;</li>
  <li>Comunicar imediatamente à coordenação qualquer suspeita de violação de sigilo.</li>
</ol>
<h2>III. Da Vigência</h2>
<p>O presente termo tem validade pelo período em que mantiver vínculo com a DOCE CUIDADO e por prazo indeterminado após o encerramento, sendo os segredos industriais e dados de saúde protegidos permanentemente.</p>
<h2>IV. Das Penalidades</h2>
<p>O descumprimento deste termo sujeitará o(a) signatário(a) às sanções cíveis e criminais previstas na legislação vigente, incluindo a Lei n.º 13.709/2018 (LGPD) e o Código Penal Brasileiro.</p>
<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{PROFISSIONAL.CPF}}</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">Testemunha Institucional</span></div>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.RAZAO_SOCIAL',
  'PROFISSIONAL.CPF', 'PROFISSIONAL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  'I. Das Informações Confidenciais', 'II. Das Obrigações', 'III. Da Vigência', 'IV. Das Penalidades',
];
