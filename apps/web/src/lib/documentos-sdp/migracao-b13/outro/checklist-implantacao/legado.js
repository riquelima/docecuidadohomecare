/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `crv7rrrnhtvrz7e`, nome "Checklist de Implantação").
 */
export const LEGADO_ID = 'crv7rrrnhtvrz7e';
export const LEGADO_NOME = 'Checklist de Implantação';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">CHECKLIST DE IMPLANTAÇÃO DE ATENDIMENTO</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Checklist de Implantação</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · Data de início: {{CONTRATO.DATA_INICIO}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Cuidador(a) escalado</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Enfermeiro Responsável</th><td>{{ENFERMEIRO.NOME}}</td></tr>
</table>
<h2>2. Documentação — Paciente</h2>
<table>
  <tr><th style="width:60%">Item</th><th style="text-align:center">OK</th><th>Responsável</th></tr>
  <tr><td>Contrato de prestação de serviços assinado</td><td style="text-align:center">☐</td><td>Comercial</td></tr>
  <tr><td>Termo de Responsabilidade assinado</td><td style="text-align:center">☐</td><td>Comercial</td></tr>
  <tr><td>Cópia do documento de identidade do responsável</td><td style="text-align:center">☐</td><td>Comercial</td></tr>
  <tr><td>Laudos e receitas médicas atualizadas</td><td style="text-align:center">☐</td><td>Família</td></tr>
  <tr><td>Plano Assistencial elaborado e assinado</td><td style="text-align:center">☐</td><td>Enfermagem</td></tr>
  <tr><td>Lista de medicamentos atualizada</td><td style="text-align:center">☐</td><td>Enfermagem</td></tr>
</table>
<h2>3. Documentação — Profissional</h2>
<table>
  <tr><th style="width:60%">Item</th><th style="text-align:center">OK</th></tr>
  <tr><td>Contrato do prestador assinado</td><td style="text-align:center">☐</td></tr>
  <tr><td>Termo de Confidencialidade assinado</td><td style="text-align:center">☐</td></tr>
  <tr><td>Termo LGPD assinado</td><td style="text-align:center">☐</td></tr>
  <tr><td>Documentos pessoais recebidos (RG, CPF, registro)</td><td style="text-align:center">☐</td></tr>
  <tr><td>Ordem de Serviço emitida e entregue</td><td style="text-align:center">☐</td></tr>
</table>
<h2>4. Ambiente e Materiais</h2>
<table>
  <tr><th style="width:60%">Item</th><th style="text-align:center">OK</th><th>Observações</th></tr>
  <tr><td>Quarto/leito adequado e seguro</td><td style="text-align:center">☐</td><td></td></tr>
  <tr><td>Iluminação e ventilação adequadas</td><td style="text-align:center">☐</td><td></td></tr>
  <tr><td>Fraldas e materiais de higiene disponíveis</td><td style="text-align:center">☐</td><td></td></tr>
  <tr><td>Medicamentos organizados e identificados</td><td style="text-align:center">☐</td><td></td></tr>
  <tr><td>Equipamentos necessários disponíveis (cama, cadeira, etc.)</td><td style="text-align:center">☐</td><td></td></tr>
  <tr><td>Contatos de emergência fixados no local</td><td style="text-align:center">☐</td><td></td></tr>
</table>
<h2>5. Orientações à Família</h2>
<table>
  <tr><th style="width:60%">Item</th><th style="text-align:center">Realizado</th></tr>
  <tr><td>Apresentação da equipe e forma de contato</td><td style="text-align:center">☐</td></tr>
  <tr><td>Explicação do Plano Assistencial</td><td style="text-align:center">☐</td></tr>
  <tr><td>Orientações sobre medicamentos</td><td style="text-align:center">☐</td></tr>
  <tr><td>Processo de comunicação de intercorrências</td><td style="text-align:center">☐</td></tr>
  <tr><td>Forma de pagamento e faturamento</td><td style="text-align:center">☐</td></tr>
</table>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Familiar — Implantação concluída</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">Enfermeiro(a) — Implantação concluída</span></div>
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
  'CONTRATO.DATA_INICIO', 'DATA.HOJE', 'DATA.HOJE_EXTENSO',
  'EMPRESA.NOME_FANTASIA', 'ENFERMEIRO.NOME', 'PACIENTE.NOME', 'PROFISSIONAL.NOME', 'RESPONSAVEL.NOME',
  'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Documentação — Paciente', '3. Documentação — Profissional',
  '4. Ambiente e Materiais', '5. Orientações à Família',
];
