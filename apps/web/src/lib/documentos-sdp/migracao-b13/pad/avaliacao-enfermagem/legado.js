/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - metadado do template
 * LEGADO (categoria `plano_assistencial`, re-autoria manual G-10.2 par.6.1).
 * Conteudo copiado do registro real (banco vivo, id `36ywztnzmfw742r`, nome
 * "Avaliação de Enfermagem") — usado SOMENTE para comparação estrutural.
 */
export const LEGADO_ID = '36ywztnzmfw742r';
export const LEGADO_NOME = 'Avaliação de Enfermagem';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">AVALIAÇÃO DE ENFERMAGEM</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Avaliação de Enfermagem</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Avaliação Periódica · {{DATA.HOJE}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Data da Avaliação</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Enfermeiro(a) Avaliador</th><td>{{ENFERMEIRO.NOME}} · {{ENFERMEIRO.COREN}}</td></tr>
  <tr><th>Cuidador(a) Responsável</th><td>{{PROFISSIONAL.NOME}}</td></tr>
</table>
<h2>2. Avaliação Clínica</h2>
<h3>2.1 Sinais Vitais</h3>
<table>
  <tr><th style="width:35%">Parâmetro</th><th>Valor</th><th>Referência</th><th>Status</th></tr>
  <tr><td>Pressão Arterial</td><td>_______</td><td>120/80 mmHg</td><td>☐ Normal ☐ Alterada</td></tr>
  <tr><td>Frequência Cardíaca</td><td>_______</td><td>60–100 bpm</td><td>☐ Normal ☐ Alterada</td></tr>
  <tr><td>Frequência Respiratória</td><td>_______</td><td>12–20 irpm</td><td>☐ Normal ☐ Alterada</td></tr>
  <tr><td>Temperatura</td><td>_______</td><td>36–37.5 °C</td><td>☐ Normal ☐ Alterada</td></tr>
  <tr><td>Saturação O₂</td><td>_______</td><td>≥ 95%</td><td>☐ Normal ☐ Alterada</td></tr>
  <tr><td>Peso</td><td>_______</td><td>—</td><td>☐ Estável ☐ Alterado</td></tr>
</table>
<h3>2.2 Estado Geral</h3>
<table>
  <tr><th style="width:35%">Item</th><th>Avaliação</th></tr>
  <tr><td>Nível de consciência</td><td>☐ Alerta ☐ Confuso ☐ Sonolento ☐ Torporoso</td></tr>
  <tr><td>Comunicação</td><td>☐ Preservada ☐ Parcial ☐ Ausente</td></tr>
  <tr><td>Mobilidade</td><td>☐ Independente ☐ Assistida ☐ Dependente total</td></tr>
  <tr><td>Deglutição</td><td>☐ Preservada ☐ Disfagia leve ☐ Disfagia grave</td></tr>
  <tr><td>Controle esfincteriano</td><td>☐ Preservado ☐ Incontinência urinária ☐ Incontinência fecal ☐ Ambos</td></tr>
  <tr><td>Humor / comportamento</td><td>☐ Calmo ☐ Agitado ☐ Deprimido ☐ Ansioso</td></tr>
</table>
<h3>2.3 Integridade da Pele</h3>
<table>
  <tr><th style="width:35%">Item</th><th>Avaliação</th></tr>
  <tr><td>Estado geral da pele</td><td>☐ Íntegra ☐ Ressecada ☐ Edemaciada ☐ Alterada</td></tr>
  <tr><td>Lesão por pressão</td><td>☐ Ausente ☐ Grau I ☐ Grau II ☐ Grau III ☐ Grau IV</td></tr>
  <tr><td>Localização (se presente)</td><td>_______________________</td></tr>
  <tr><td>Outros ferimentos/curativos</td><td>_______________________</td></tr>
</table>
<h3>2.4 Nutrição e Hidratação</h3>
<table>
  <tr><th style="width:35%">Item</th><th>Avaliação</th></tr>
  <tr><td>Via de alimentação</td><td>☐ Oral ☐ SNE ☐ Gastrostomia ☐ Parenteral</td></tr>
  <tr><td>Aceitação alimentar</td><td>☐ Boa ☐ Regular ☐ Ruim ☐ Recusa</td></tr>
  <tr><td>Hidratação</td><td>☐ Adequada ☐ Insuficiente</td></tr>
</table>
<h2>3. Medicamentos em Uso</h2>
<table>
  <tr><th>Medicamento</th><th>Dose</th><th>Horário</th><th>Via</th><th>Observações</th></tr>
  <tr><td>_______________</td><td>_______</td><td>_______</td><td>_______</td><td>_______</td></tr>
  <tr><td>_______________</td><td>_______</td><td>_______</td><td>_______</td><td>_______</td></tr>
  <tr><td>_______________</td><td>_______</td><td>_______</td><td>_______</td><td>_______</td></tr>
</table>
<h2>4. Intercorrências desde a Última Avaliação</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h2>5. Conduta e Orientações</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h2>6. Próxima Avaliação</h2>
<p>Data prevista para próxima avaliação de enfermagem: <strong>___/___/______</strong></p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">{{ENFERMEIRO.COREN}}<br>Enfermeiro(a) Responsável</span></div>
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

export function extrairEsqueletoLegadoH2(html) {
  const titulosH2 = [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1].trim());
  const titulosH3 = [...html.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map((m) => m[1].trim());
  return { titulosH2, titulosH3 };
}

export const LEGADO_PLACEHOLDERS = [
  'SISTEMA.USUARIO_ATUAL', 'DATA.HOJE_EXTENSO', 'DATA.HOJE',
  'PACIENTE.NOME', 'PACIENTE.DIAGNOSTICO',
  'ENFERMEIRO.NOME', 'ENFERMEIRO.COREN', 'PROFISSIONAL.NOME',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Avaliação Clínica', '3. Medicamentos em Uso',
  '4. Intercorrências desde a Última Avaliação', '5. Conduta e Orientações', '6. Próxima Avaliação',
];

export const LEGADO_TITULOS_SUBSECOES_CLINICA = [
  '2.1 Sinais Vitais', '2.2 Estado Geral', '2.3 Integridade da Pele', '2.4 Nutrição e Hidratação',
];
