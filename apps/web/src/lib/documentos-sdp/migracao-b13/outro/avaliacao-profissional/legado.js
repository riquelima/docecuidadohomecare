/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `mbmapyjraj5fsqw`, nome "Avaliação do Profissional").
 */
export const LEGADO_ID = 'mbmapyjraj5fsqw';
export const LEGADO_NOME = 'Avaliação do Profissional';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">AVALIAÇÃO DE DESEMPENHO DO PROFISSIONAL</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Avaliação do Profissional</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · {{DATA.HOJE}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Profissional</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Função</th><td>{{PROFISSIONAL.FUNCAO}}</td></tr>
  <tr><th>Paciente atendido</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Período avaliado</th><td>___/___/______ a ___/___/______</td></tr>
  <tr><th>Avaliado por</th><td>___________________________</td></tr>
  <tr><th>Cargo do avaliador</th><td>___________________________</td></tr>
</table>
<h2>2. Critérios de Avaliação</h2>
<p><em>Pontuação: 1 = Insatisfatório · 2 = Regular · 3 = Bom · 4 = Muito Bom · 5 = Excelente</em></p>
<table>
  <tr><th style="width:55%">Critério</th><th style="text-align:center">Nota</th><th>Observações</th></tr>
  <tr><td>Pontualidade e assiduidade</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Apresentação pessoal e higiene</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Técnica nos cuidados prestados</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Relacionamento com o paciente</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Relacionamento com a família</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Comunicação com a coordenação</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Registro de evoluções e checklists</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Seguimento do Plano Assistencial</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Proatividade e iniciativa</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td>Ética e sigilo profissional</td><td style="text-align:center">__</td><td></td></tr>
  <tr><td colspan="1"><strong>MÉDIA GERAL</strong></td><td style="text-align:center;font-weight:700;">___</td><td></td></tr>
</table>
<h2>3. Pontos Fortes</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>
<h2>4. Pontos de Melhoria</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>
<h2>5. Recomendação</h2>
<p>☐ Manter nas escalas &nbsp; ☐ Manter com acompanhamento &nbsp; ☐ Treinamento recomendado &nbsp; ☐ Desligamento recomendado</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente da Avaliação</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">___________________________<br><span style="font-size:11px;color:#6b7280;">Coordenação / Avaliador</span></div>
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
  'PACIENTE.NOME', 'PROFISSIONAL.FUNCAO', 'PROFISSIONAL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Critérios de Avaliação', '3. Pontos Fortes', '4. Pontos de Melhoria', '5. Recomendação',
];
