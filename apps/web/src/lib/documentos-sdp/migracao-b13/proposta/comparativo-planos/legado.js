/**
 * B13 · Fase 3 (Batch 2 — Proposta) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `proposta`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `udagt97rsi24tbu`, nome "Comparativo de Planos") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'udagt97rsi24tbu';
export const LEGADO_NOME = 'Comparativo de Planos';
export const LEGADO_CATEGORIA = 'proposta';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">COMPARATIVO DE PLANOS DE ATENDIMENTO</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Comparativo de Planos</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · {{DATA.HOJE}}</p>

<p>Prezado(a) <strong>{{RESPONSAVEL.NOME}}</strong>, elaboramos este comparativo de planos para o(a) paciente <strong>{{PACIENTE.NOME}}</strong>, considerando as diferentes necessidades e orçamentos disponíveis.</p>

<h2>1. Comparativo de Modalidades</h2>
<table>
  <thead>
    <tr>
      <th style="width:28%">Modalidade</th>
      <th style="width:24%;text-align:center">Básico<br><span style="font-weight:400;font-size:11px">12h Diurno</span></th>
      <th style="width:24%;text-align:center">Intermediário<br><span style="font-weight:400;font-size:11px">12h + Pernoite</span></th>
      <th style="width:24%;text-align:center">Integral<br><span style="font-weight:400;font-size:11px">24h/dia</span></th>
    </tr>
  </thead>
  <tbody>
    <tr><td>Cobertura</td><td style="text-align:center">7h às 19h</td><td style="text-align:center">7h às 19h + Pernoite</td><td style="text-align:center">24 horas</td></tr>
    <tr><td>Profissional em campo</td><td style="text-align:center">1 cuidador</td><td style="text-align:center">1 diurno + 1 noturno</td><td style="text-align:center">Rodízio 12/12h</td></tr>
    <tr><td>Gestão de escalas</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td></tr>
    <tr><td>Cobertura em ausências</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td></tr>
    <tr><td>Relatório mensal</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td></tr>
    <tr><td>Supervisão de enfermagem</td><td style="text-align:center">Quinzenal</td><td style="text-align:center">Quinzenal</td><td style="text-align:center">Semanal</td></tr>
    <tr><td>Plano Assistencial</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td></tr>
    <tr>
      <td><strong>Investimento Mensal</strong></td>
      <td style="text-align:center;font-weight:700;color:#065f46;">Consultar</td>
      <td style="text-align:center;font-weight:700;color:#065f46;">Consultar</td>
      <td style="text-align:center;font-weight:700;color:#065f46;">Consultar</td>
    </tr>
  </tbody>
</table>

<h2>2. Diferenciais Inclusos em Todos os Planos</h2>
<ul>
  <li>Seleção criteriosa dos profissionais de cuidado</li>
  <li>Treinamento e capacitação contínua da equipe</li>
  <li>Coordenação operacional e gestão de coberturas</li>
  <li>Canal de comunicação direto com a família</li>
  <li>Documentação clínica e registro de evoluções</li>
</ul>

<h2>3. Serviços Complementares</h2>
<table>
  <tr><th style="width:50%">Serviço</th><th>Disponibilidade</th></tr>
  <tr><td>Plantão extra / feriado</td><td>Sob demanda · valor adicional por plantão</td></tr>
  <tr><td>Acompanhamento em consultas</td><td>Sob demanda · hora adicional</td></tr>
  <tr><td>Supervisão adicional de enfermagem</td><td>Sob demanda</td></tr>
  <tr><td>Fisioterapia / fonoaudiologia (parceiros)</td><td>Sob demanda · orçamento separado</td></tr>
</table>

<div class="info-box" style="margin-top:20px;">
  <strong>Recomendação:</strong> Após avaliação presencial, nossa enfermeira irá indicar o plano mais adequado às necessidades clínicas e operacionais do(a) paciente <strong>{{PACIENTE.NOME}}</strong>.
</div>

<p style="text-align:center;margin-top:32px;font-size:12px;color:#6b7280;">Documento gerado por {{EMPRESA.NOME_FANTASIA}} em {{DATA.HOJE}}</p>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = [
  '1. Comparativo de Modalidades', '2. Diferenciais Inclusos em Todos os Planos', '3. Serviços Complementares',
];
