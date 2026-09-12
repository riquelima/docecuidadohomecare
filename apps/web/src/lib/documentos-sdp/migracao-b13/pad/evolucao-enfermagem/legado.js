/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - metadado do template
 * LEGADO usado como origem da re-autoria (categoria `plano_assistencial`,
 * re-autoria manual conforme G-10.2 par.6.1). Conteudo copiado do registro
 * real da collection `templates` (banco vivo, id `0n16m6lz2kes0ta`, nome
 * "Evolução de Enfermagem") - usado SOMENTE para comparação estrutural
 * (nunca importado pelo template SDP em si, que e 100% `DocumentBuilder`).
 */
export const LEGADO_ID = '0n16m6lz2kes0ta';
export const LEGADO_NOME = 'Evolução de Enfermagem';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">EVOLUÇÃO DE ENFERMAGEM</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Evolução de Enfermagem</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:24px;">Data: {{DATA.HOJE}} · Paciente: {{PACIENTE.NOME}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:30%">Paciente</th><td>{{PACIENTE.NOME}}</td><th style="width:20%">Data</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td><th>Profissional</th><td>{{PROFISSIONAL.NOME}}</td></tr>
</table>
<h2>2. Sinais Vitais</h2>
<table>
  <tr><th>PA</th><th>FC</th><th>FR</th><th>Temp.</th><th>Sat. O₂</th><th>Glicemia</th></tr>
  <tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>
</table>
<h2>3. Evolução Clínica</h2>
<p><strong>Estado Geral:</strong></p>
<p>[Registrar estado geral do paciente, aparência, nível de consciência, humor]</p>
<p><strong>Intercorrências:</strong></p>
<p>[Registrar ocorrências do período — quedas, alterações, recusas, etc. Se nenhuma: "Sem intercorrências no período."]</p>
<p><strong>Alimentação e Hidratação:</strong></p>
<p>[Registrar aceitação alimentar e ingesta hídrica]</p>
<p><strong>Eliminações:</strong></p>
<p>[Registrar eliminações vesicais e intestinais]</p>
<p><strong>Mobilidade e Posicionamento:</strong></p>
<p>[Registrar mobilidade, mudanças de decúbito realizadas, deambulação]</p>
<p><strong>Medicação:</strong></p>
<p>[Registrar medicamentos administrados e intercorrências com medicação]</p>
<h2>4. Cuidados Realizados</h2>
<ul>
  <li>( ) Higiene corporal completa</li>
  <li>( ) Higiene oral</li>
  <li>( ) Curativo(s)</li>
  <li>( ) Mudança de decúbito</li>
  <li>( ) Exercícios passivos</li>
  <li>( ) Administração de medicamentos</li>
  <li>( ) Aferição de sinais vitais</li>
  <li>( ) Outros: ___________</li>
</ul>
<h2>5. Orientações à Família</h2>
<p>[Registrar orientações fornecidas ao familiar presente]</p>
<h2>6. Plano para o Próximo Período</h2>
<p>[Registrar intercorrências a observar e cuidados prioritários]</p>
<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{PROFISSIONAL.NOME}}</strong><br>
      {{PROFISSIONAL.FUNCAO}}<br>
      {{PROFISSIONAL.COREN}}
    </div>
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
  return { titulosH2 };
}

export const LEGADO_PLACEHOLDERS = [
  'SISTEMA.USUARIO_ATUAL', 'DATA.HOJE_EXTENSO', 'DATA.HOJE',
  'PACIENTE.NOME', 'PACIENTE.DIAGNOSTICO',
  'PROFISSIONAL.NOME', 'PROFISSIONAL.FUNCAO', 'PROFISSIONAL.COREN',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Sinais Vitais', '3. Evolução Clínica',
  '4. Cuidados Realizados', '5. Orientações à Família', '6. Plano para o Próximo Período',
];
