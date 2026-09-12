/**
 * B13 · Fase 3 (Batch 1 — Contrato) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `contrato`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `eo7xaz54vu0t4hb`, nome "Suspensão de Atendimento") —
 * usado SOMENTE para comparação estrutural (nunca importado pelo template
 * SDP em si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'eo7xaz54vu0t4hb';
export const LEGADO_NOME = 'Suspensão de Atendimento';
export const LEGADO_CATEGORIA = 'contrato';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO DE SUSPENSÃO TEMPORÁRIA DE ATENDIMENTO</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Suspensão de Atendimento</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Contrato n.º {{CONTRATO.NUMERO}}</p>

<p>Pelo presente instrumento, as partes abaixo identificadas acordam a suspensão temporária dos serviços de home care:</p>

<p><strong>PRESTADORA:</strong> {{EMPRESA.RAZAO_SOCIAL}}, CNPJ n.º {{EMPRESA.CNPJ}}.</p>
<p><strong>CONTRATANTE:</strong> {{RESPONSAVEL.NOME}}, CPF n.º {{RESPONSAVEL.CPF}}, responsável pelo(a) paciente <strong>{{PACIENTE.NOME}}</strong>.</p>

<h2>I. DA SUSPENSÃO</h2>
<p>Fica acordado entre as partes a suspensão temporária dos serviços contratados sob o contrato n.º <strong>{{CONTRATO.NUMERO}}</strong>, a partir de <strong>{{DATA.HOJE}}</strong>.</p>

<h2>II. DO MOTIVO</h2>
<p>A suspensão se dá por solicitação do CONTRATANTE, pelo seguinte motivo:</p>
<div class="info-box">_______________________________________________________________________________________________________</div>

<h2>III. DO PERÍODO</h2>
<p>A suspensão terá duração prevista de _____ dias/semanas, com retorno estimado para: <strong>___/___/______</strong>.</p>

<h2>IV. DAS CONDIÇÕES DURANTE A SUSPENSÃO</h2>
<ul>
  <li>O contrato permanece vigente durante o período de suspensão</li>
  <li>Não haverá cobrança de mensalidade pelos dias efetivamente suspensos</li>
  <li>A PRESTADORA manterá reserva da equipe para retorno imediato quando solicitado</li>
  <li>O CONTRATANTE deverá comunicar o retorno com mínimo de 48 horas de antecedência</li>
  <li>Em caso de suspensão superior a 30 dias, as partes deverão renegociar os termos do contrato</li>
</ul>

<div class="warning-box">
  <strong>Atenção:</strong> A suspensão não desobriga o pagamento de mensalidades caso já faturadas, mas suspende a geração de novas faturas pelo período acordado.
</div>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{RESPONSAVEL.CPF}}<br>Contratante</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Prestadora</span></div>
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
  'CONTRATO.NUMERO', 'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.CNPJ', 'EMPRESA.RAZAO_SOCIAL',
  'PACIENTE.NOME', 'RESPONSAVEL.CPF', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das cláusulas (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = ['I. DA SUSPENSÃO', 'II. DO MOTIVO', 'III. DO PERÍODO', 'IV. DAS CONDIÇÕES DURANTE A SUSPENSÃO'];
