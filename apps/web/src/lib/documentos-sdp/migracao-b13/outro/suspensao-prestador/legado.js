/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `rgw8qgabjiq1jf5`, nome "Suspensão de Prestador"). Não
 * confundir com `suspensao-atendimento` (categoria `contrato`, Batch 1).
 */
export const LEGADO_ID = 'rgw8qgabjiq1jf5';
export const LEGADO_NOME = 'Suspensão de Prestador';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">COMUNICADO DE SUSPENSÃO DE ESCALAS</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Suspensão de Prestador</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Documento Confidencial — RH</p>
<p style="text-align:right;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<p style="margin-top:16px;">Para: <strong>{{PROFISSIONAL.NOME}}</strong><br>Função: {{PROFISSIONAL.FUNCAO}}</p>
<h1 style="font-size:16px;font-weight:700;margin:24px 0 16px 0;">SUSPENSÃO TEMPORÁRIA DE ESCALAS</h1>
<p>A coordenação da <strong>{{EMPRESA.NOME_FANTASIA}}</strong> comunica formalmente a <strong>suspensão temporária</strong> das escalas do(a) profissional acima identificado(a), pelo período de _____ dias, a contar de {{DATA.HOJE_EXTENSO}}.</p>
<h2>Motivo</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>
<h2>Condições da Suspensão</h2>
<ul>
  <li>Não haverá prestação de serviços e, consequentemente, não haverá pagamento durante o período</li>
  <li>O retorno às escalas está condicionado a: ___________________________</li>
  <li>Esta suspensão é registrada no histórico do profissional na empresa</li>
</ul>
<div class="warning-box">
  A reincidência de situações que motivaram esta suspensão poderá resultar no encerramento definitivo do contrato de prestação de serviços.
</div>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente — ou em desacordo (registrar motivo)</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Coordenação / RH</span></div>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA',
  'PROFISSIONAL.FUNCAO', 'PROFISSIONAL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = ['Motivo', 'Condições da Suspensão'];
