/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `w5aa9ewy0pmxk4i`, nome "Solicitação de Cobertura").
 */
export const LEGADO_ID = 'w5aa9ewy0pmxk4i';
export const LEGADO_NOME = 'Solicitação de Cobertura';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">SOLICITAÇÃO DE COBERTURA DE PLANTÃO</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Solicitação de Cobertura</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · {{DATA.HOJE}}</p>
<div class="warning-box">
  <strong>URGÊNCIA:</strong> ☐ Alta (responder em até 2h) &nbsp; ☐ Média (até 6h) &nbsp; ☐ Baixa (até 24h)
</div>
<h2>1. Dados do Plantão</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Endereço</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Profissional ausente</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Turno</th><td>☐ Diurno (7h–19h) ☐ Noturno (19h–7h) ☐ 24h</td></tr>
  <tr><th>Data/hora da cobertura</th><td>___/___/______ às ______h</td></tr>
  <tr><th>Duração</th><td>______ horas</td></tr>
</table>
<h2>2. Motivo da Ausência</h2>
<p>☐ Doença (atestado pendente) &nbsp; ☐ Emergência familiar &nbsp; ☐ Falta injustificada &nbsp; ☐ Férias/folga &nbsp; ☐ Outro: ___________</p>
<h2>3. Perfil do Profissional para Cobertura</h2>
<table>
  <tr><th style="width:35%">Função necessária</th><td>{{PROFISSIONAL.FUNCAO}}</td></tr>
  <tr><th>Experiência mínima</th><td>☐ Home care ☐ Idosos ☐ Acamados ☐ Alzheimer ☐ Cuidados paliativos</td></tr>
  <tr><th>Requisitos especiais</th><td>___________________________</td></tr>
</table>
<h2>4. Informações para o Profissional de Cobertura</h2>
<ul>
  <li>Plano Assistencial disponível na residência</li>
  <li>Medicamentos organizados no armário de medicamentos</li>
  <li>Familiar responsável: {{RESPONSAVEL.NOME}} · {{RESPONSAVEL.TELEFONE}}</li>
  <li>Coordenação: {{EMPRESA.TELEFONE}}</li>
</ul>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">Solicitante<br><span style="font-size:11px;color:#6b7280;">Nome e assinatura</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Coordenação Operacional<br><span style="font-size:11px;color:#6b7280;">{{EMPRESA.NOME_FANTASIA}}</span></div>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA', 'EMPRESA.TELEFONE',
  'PACIENTE.ENDERECO', 'PACIENTE.NOME', 'PROFISSIONAL.FUNCAO', 'PROFISSIONAL.NOME',
  'RESPONSAVEL.NOME', 'RESPONSAVEL.TELEFONE', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Dados do Plantão', '2. Motivo da Ausência', '3. Perfil do Profissional para Cobertura',
  '4. Informações para o Profissional de Cobertura',
];
