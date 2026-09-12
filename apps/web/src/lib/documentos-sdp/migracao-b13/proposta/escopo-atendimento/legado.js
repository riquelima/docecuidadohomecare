/**
 * B13 · Fase 3 (Batch 2 — Proposta) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `proposta`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `qlltu5dopw69fqc`, nome "Escopo de Atendimento") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'qlltu5dopw69fqc';
export const LEGADO_NOME = 'Escopo de Atendimento';
export const LEGADO_CATEGORIA = 'proposta';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">ESCOPO DE ATENDIMENTO</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Escopo de Atendimento</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Definição de Serviços · {{DATA.HOJE}}</p>

<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Diagnóstico Principal</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Regime de Atendimento</th><td>{{CONTRATO.CARGA_HORARIA}} por dia</td></tr>
  <tr><th>Início do Atendimento</th><td>{{CONTRATO.DATA_INICIO}}</td></tr>
  <tr><th>Responsável Técnico</th><td>{{ENFERMEIRO.NOME}}</td></tr>
</table>

<h2>2. Atividades de Cuidado Básico</h2>
<ul>
  <li>Higiene corporal completa: banho, higiene oral, higiene íntima</li>
  <li>Troca de fraldas e controle de eliminações</li>
  <li>Posicionamento e mudança de decúbito (conforme prescrição)</li>
  <li>Auxílio na alimentação e hidratação</li>
  <li>Mobilização passiva e ativa assistida</li>
  <li>Curativo simples e prevenção de lesões por pressão</li>
  <li>Controle de sinais vitais (PA, FC, FR, Temp, SatO2)</li>
  <li>Administração de medicamentos prescritos (via oral / tópica)</li>
</ul>

<h2>3. Atividades de Apoio</h2>
<ul>
  <li>Preparação de refeições e dietas orientadas</li>
  <li>Organização e limpeza do quarto do paciente</li>
  <li>Controle de estoque de materiais e medicamentos</li>
  <li>Registro de intercorrências e evoluções</li>
  <li>Acompanhamento em consultas e exames (quando incluso no contrato)</li>
  <li>Comunicação contínua com a família sobre o estado do paciente</li>
</ul>

<h2>4. O que NÃO está incluso neste escopo</h2>
<div class="warning-box">
  <ul style="margin:0;padding-left:16px;">
    <li>Procedimentos exclusivos de médicos (prescrições, sutura, etc.)</li>
    <li>Fisioterapia, fonoaudiologia, terapia ocupacional</li>
    <li>Transporte do paciente para consultas (salvo se acordado em contrato)</li>
    <li>Compra de medicamentos e materiais com recursos próprios</li>
    <li>Serviços domésticos gerais não relacionados ao paciente</li>
  </ul>
</div>

<h2>5. Responsabilidades da Família</h2>
<ul>
  <li>Disponibilizar local seguro e adequado para o atendimento</li>
  <li>Fornecer materiais e medicamentos prescritos</li>
  <li>Manter comunicação ativa com a equipe coordenadora</li>
  <li>Informar imediatamente qualquer intercorrência ou alteração no estado do paciente</li>
  <li>Realizar os pagamentos na data acordada</li>
</ul>

<h2>6. Vigência do Escopo</h2>
<p>Este escopo é válido a partir de <strong>{{CONTRATO.DATA_INICIO}}</strong> e poderá ser revisado a qualquer momento mediante solicitação de qualquer das partes, preferencialmente após avaliação de enfermagem.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável pelo Paciente</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável Técnico</span></div>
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
  'CONTRATO.CARGA_HORARIA', 'CONTRATO.DATA_INICIO', 'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'ENFERMEIRO.NOME',
  'PACIENTE.DIAGNOSTICO', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = [
  '1. Identificação', '2. Atividades de Cuidado Básico', '3. Atividades de Apoio',
  '4. O que NÃO está incluso neste escopo', '5. Responsabilidades da Família', '6. Vigência do Escopo',
];
