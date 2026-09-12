/**
 * B13 · Piloto — metadado do template LEGADO usado como origem da CONVERSÃO
 * ASSISTIDA (categoria `outro`, G-10.2 §6.1). Conteúdo copiado do registro
 * real da collection `templates` (banco vivo, id `lmxoqu3rvdkc1dh`, nome
 * "Ordem de Serviço") — é o INSUMO real do conversor
 * (`_shared/conversor-assistido.js`).
 *
 * ACHADO REAL DO PILOTO: documento com 5 seções `<h2>`, tabelas, lista,
 * `warning-box` E bloco de assinatura DUPLO — exercita o caminho completo
 * do parser, incluindo dois placeholders `EMPRESA.*` fora do catálogo
 * (`EMPRESA.TELEFONE`, `EMPRESA.NOME_FANTASIA`) que exigem `mapaExtra`.
 */
export const LEGADO_ID = 'lmxoqu3rvdkc1dh';
export const LEGADO_NOME = 'Ordem de Serviço';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">ORDEM DE SERVIÇO</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Ordem de Serviço</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">OS n.º {{DOCUMENTO.NUMERO}} · {{DATA.HOJE}}</p>
<h2>1. Dados do Profissional</h2>
<table>
  <tr><th style="width:35%">Profissional</th><td><strong>{{PROFISSIONAL.NOME}}</strong></td></tr>
  <tr><th>Função</th><td>{{PROFISSIONAL.FUNCAO}}</td></tr>
  <tr><th>Telefone</th><td>{{PROFISSIONAL.TELEFONE}}</td></tr>
</table>
<h2>2. Local de Atendimento</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td><strong>{{PACIENTE.NOME}}</strong></td></tr>
  <tr><th>Endereço</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Bairro</th><td>{{PACIENTE.BAIRRO}} — {{PACIENTE.CIDADE}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
</table>
<h2>3. Escala</h2>
<table>
  <tr><th style="width:35%">Regime</th><td>{{CONTRATO.CARGA_HORARIA}} por dia</td></tr>
  <tr><th>Turno</th><td>Diurno (7h-19h), Noturno (19h-7h) ou 24h</td></tr>
  <tr><th>Data de Início</th><td>{{CONTRATO.DATA_INICIO}}</td></tr>
  <tr><th>Responsável familiar</th><td>{{RESPONSAVEL.NOME}} · {{RESPONSAVEL.TELEFONE}}</td></tr>
</table>
<h2>4. Atividades e Responsabilidades</h2>
<ul>
  <li>Seguir rigorosamente o Plano Assistencial aprovado pela enfermagem</li>
  <li>Realizar higiene corporal, alimentação e medicação conforme orientações</li>
  <li>Preencher o Checklist Assistencial a cada turno</li>
  <li>Registrar qualquer intercorrência imediatamente via WhatsApp/telefone</li>
  <li>Não deixar o paciente desassistido em nenhum momento</li>
  <li>Não receber visitantes no domicílio sem autorização da família</li>
</ul>
<h2>5. Contatos de Urgência</h2>
<table>
  <tr><th style="width:40%">Coordenação Operacional</th><td>{{EMPRESA.TELEFONE}}</td></tr>
  <tr><th>Responsável familiar</th><td>{{RESPONSAVEL.TELEFONE}}</td></tr>
  <tr><th>SAMU</th><td>192</td></tr>
  <tr><th>Bombeiros</th><td>193</td></tr>
</table>
<div class="warning-box" style="margin-top:16px;"><strong>Importante:</strong> Em caso de dúvidas sobre medicamentos, alterações clínicas ou qualquer intercorrência, entre em contato imediatamente com a coordenação. Não tome decisões médicas sem orientação.</div>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item"><div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente da Ordem de Serviço</span></div></div>
  <div class="assinatura-item"><div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Coordenação Operacional</span></div></div>
</div>
<div class="doc-section" data-ds3="revisoes">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">✦</span><span class="doc-section__band-title">Histórico de Revisões</span></div></div>
<table class="doc-table doc-table--revisoes"><thead><tr><th>Versão</th><th>Data</th><th>Responsável</th><th>Alteração</th></tr></thead><tbody><tr><td>1.0</td><td>{{DATA.HOJE}}</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>Emissão inicial</td></tr></tbody></table>
</div>`;

/** Placeholders legados referenciados no HTML acima (para conferência de cobertura no piloto). */
export const LEGADO_PLACEHOLDERS = [
  'SISTEMA.USUARIO_ATUAL', 'DATA.HOJE_EXTENSO', 'DATA.HOJE', 'DOCUMENTO.NUMERO',
  'PROFISSIONAL.NOME', 'PROFISSIONAL.FUNCAO', 'PROFISSIONAL.TELEFONE',
  'PACIENTE.NOME', 'PACIENTE.ENDERECO', 'PACIENTE.BAIRRO', 'PACIENTE.CIDADE', 'PACIENTE.DIAGNOSTICO',
  'CONTRATO.CARGA_HORARIA', 'CONTRATO.DATA_INICIO',
  'RESPONSAVEL.NOME', 'RESPONSAVEL.TELEFONE',
  'EMPRESA.TELEFONE', 'EMPRESA.NOME_FANTASIA',
];

/** Títulos das 5 seções numeradas (1..5) — usados na comparação estrutural (prefixo numérico removido, mesmo achado do piloto PAD). */
export const LEGADO_TITULOS_SECOES = [
  'Dados do Profissional', 'Local de Atendimento', 'Escala', 'Atividades e Responsabilidades', 'Contatos de Urgência',
];
