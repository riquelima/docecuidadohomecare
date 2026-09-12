/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `5oh2q3b5zlrysa8`, nome "Advertência").
 */
export const LEGADO_ID = '5oh2q3b5zlrysa8';
export const LEGADO_NOME = 'Advertência';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">CARTA DE ADVERTÊNCIA</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Advertência</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Documento Confidencial — RH</p>
<p style="text-align:right;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<p style="margin-top:16px;">Para: <strong>{{PROFISSIONAL.NOME}}</strong><br>Função: {{PROFISSIONAL.FUNCAO}}</p>
<h1 style="font-size:16px;font-weight:700;margin:24px 0 16px 0;">ADVERTÊNCIA</h1>
<p>A <strong>{{EMPRESA.NOME_FANTASIA}}</strong> vem, por meio desta, formalizar advertência ao(à) profissional <strong>{{PROFISSIONAL.NOME}}</strong>, em função dos seguintes fatos ocorridos:</p>
<h2>Motivo da Advertência</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>
<h2>Data(s) da Ocorrência</h2>
<p>___/___/______ · ___/___/______</p>
<h2>Base Legal e Contratual</h2>
<p>A conduta acima descrita contraria:</p>
<ul>
  <li>☐ Cláusulas do Contrato de Prestação de Serviços</li>
  <li>☐ Termo de Confidencialidade assinado</li>
  <li>☐ Código de Conduta Profissional</li>
  <li>☐ Orientações da coordenação</li>
  <li>☐ Outras: ___________________________</li>
</ul>
<h2>Consequências e Expectativas</h2>
<p>A reincidência de condutas semelhantes poderá acarretar em <strong>suspensão</strong> ou <strong>rescisão</strong> do contrato de prestação de serviços, sem prejuízo das responsabilidades civis ou criminais eventualmente cabíveis.</p>
<div class="info-box">
  O(A) profissional declara ter lido e compreendido o teor desta advertência e reconhece os fatos acima descritos.
</div>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente e de acordo — ou em desacordo (registrar)</span></div>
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

export const LEGADO_TITULOS_SECOES = [
  'Motivo da Advertência', 'Data(s) da Ocorrência', 'Base Legal e Contratual', 'Consequências e Expectativas',
];
