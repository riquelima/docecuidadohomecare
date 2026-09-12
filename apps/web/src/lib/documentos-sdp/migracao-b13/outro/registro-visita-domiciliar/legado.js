/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `3r3fdkvlheazing`, nome "Registro de Visita Domiciliar").
 * Não confundir com `registro-visita-tecnica` (categoria `plano_assistencial`,
 * Batch 3) — são templates legados distintos.
 */
export const LEGADO_ID = '3r3fdkvlheazing';
export const LEGADO_NOME = 'Registro de Visita Domiciliar';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">REGISTRO DE VISITA DOMICILIAR</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Registro de Visita Domiciliar</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{EMPRESA.NOME_FANTASIA}} · {{DATA.HOJE}}</p>
<h2>1. Dados da Visita</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Endereço</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Familiar presente</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Visitante (empresa)</th><td>___________________________</td></tr>
  <tr><th>Data / Hora</th><td>{{DATA.HOJE}} · ______h às ______h</td></tr>
  <tr><th>Objetivo da visita</th><td>☐ Rotina ☐ Resolução de problema ☐ Avaliação ☐ Implantação</td></tr>
</table>
<h2>2. Pontos Abordados</h2>
<table>
  <tr><th style="width:50%">Assunto</th><th>Status</th></tr>
  <tr><td>Satisfação da família com o serviço</td><td>☐ Ótimo ☐ Bom ☐ Regular ☐ Insatisfatório</td></tr>
  <tr><td>Desempenho do cuidador em campo</td><td>☐ Ótimo ☐ Bom ☐ Regular ☐ Insatisfatório</td></tr>
  <tr><td>Condições do ambiente de atendimento</td><td>☐ Adequado ☐ Necessita ajustes</td></tr>
  <tr><td>Materiais e medicamentos disponíveis</td><td>☐ Adequado ☐ Necessita reposição</td></tr>
  <tr><td>Documentação atualizada</td><td>☐ Sim ☐ Não</td></tr>
</table>
<h2>3. Demandas e Resolutivas</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>
<h2>4. Próximos Passos</h2>
<table>
  <tr><th>Ação</th><th>Responsável</th><th>Prazo</th></tr>
  <tr><td>___________________________</td><td>___________</td><td>___/___/______</td></tr>
  <tr><td>___________________________</td><td>___________</td><td>___/___/______</td></tr>
</table>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Familiar Presente — Ciente</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Representante da Empresa</span></div>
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
  'PACIENTE.ENDERECO', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Dados da Visita', '2. Pontos Abordados', '3. Demandas e Resolutivas', '4. Próximos Passos',
];
