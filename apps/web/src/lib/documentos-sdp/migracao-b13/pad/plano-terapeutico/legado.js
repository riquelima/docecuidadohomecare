/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - metadado do template
 * LEGADO (categoria `plano_assistencial`, re-autoria manual G-10.2 par.6.1).
 * Conteudo copiado do registro real (banco vivo, id `olb140cs8hjg9gl`, nome
 * "Plano Terapêutico") — usado SOMENTE para comparação estrutural.
 */
export const LEGADO_ID = 'olb140cs8hjg9gl';
export const LEGADO_NOME = 'Plano Terapêutico';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">PLANO TERAPÊUTICO INDIVIDUAL</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Plano Terapêutico</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Home Care · {{DATA.HOJE}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Idade</th><td>{{PACIENTE.IDADE}}</td></tr>
  <tr><th>Diagnóstico Principal</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Início do Atendimento</th><td>{{CONTRATO.DATA_INICIO}}</td></tr>
  <tr><th>Elaborado por</th><td>{{ENFERMEIRO.NOME}} · {{ENFERMEIRO.COREN}}</td></tr>
</table>
<h2>2. Diagnósticos e Comorbidades</h2>
<table>
  <tr><th>#</th><th>Diagnóstico / Condição</th><th>Status</th></tr>
  <tr><td>1</td><td>{{PACIENTE.DIAGNOSTICO}}</td><td>Principal</td></tr>
  <tr><td>2</td><td>___________________________</td><td>Comorbidade</td></tr>
  <tr><td>3</td><td>___________________________</td><td>Comorbidade</td></tr>
</table>
<h2>3. Metas Terapêuticas</h2>
<table>
  <tr><th style="width:40%">Meta</th><th>Prazo</th><th>Indicador</th></tr>
  <tr><td>Manutenção da integridade da pele sem lesão por pressão</td><td>Contínuo</td><td>Ausência de LPP</td></tr>
  <tr><td>Controle dos sinais vitais dentro dos parâmetros normais</td><td>Diário</td><td>PA, FC, SatO₂</td></tr>
  <tr><td>Nutrição e hidratação adequadas</td><td>Diário</td><td>Ingesta registrada</td></tr>
  <tr><td>Mobilização e prevenção de complicações por imobilismo</td><td>Diário</td><td>Protocolo de mobilização</td></tr>
  <tr><td>___________________________</td><td>___________</td><td>___________</td></tr>
</table>
<h2>4. Intervenções por Área</h2>
<h3>4.1 Enfermagem</h3>
<ul>
  <li>Avaliação clínica periódica (quinzenal ou conforme necessidade)</li>
  <li>Supervisão de curativos e cuidados com a pele</li>
  <li>Controle e revisão da prescrição medicamentosa</li>
  <li>Orientação e capacitação contínua do cuidador</li>
</ul>
<h3>4.2 Cuidados Diários</h3>
<ul>
  <li>Higiene completa diária</li>
  <li>Mudança de decúbito a cada 2 horas</li>
  <li>Administração de medicamentos conforme prescrição</li>
  <li>Registro de sinais vitais e eliminações</li>
  <li>Estímulo à comunicação e interação social</li>
</ul>
<h3>4.3 Nutrição</h3>
<ul>
  <li>Dieta: _________________________ (prescrição médica/nutricional)</li>
  <li>Via de administração: ☐ Oral ☐ SNE ☐ Gastrostomia</li>
  <li>Consistência: ☐ Normal ☐ Pastosa ☐ Líquida ☐ Hipercalórica</li>
  <li>Restrições: _________________________</li>
</ul>
<h3>4.4 Reabilitação e Estimulação</h3>
<ul>
  <li>Fisioterapia: ☐ Prescrita ☐ Não indicada · Frequência: _______________</li>
  <li>Fonoaudiologia: ☐ Prescrita ☐ Não indicada</li>
  <li>Estimulação cognitiva: ☐ Sim ☐ Não · Tipo: _______________</li>
  <li>Terapia ocupacional: ☐ Prescrita ☐ Não indicada</li>
</ul>
<h2>5. Medicamentos Prescritos</h2>
<table>
  <tr><th>Medicamento</th><th>Dose</th><th>Horário</th><th>Via</th><th>Prescritor</th></tr>
  <tr><td>___________</td><td>_____</td><td>_____</td><td>_____</td><td>___________</td></tr>
  <tr><td>___________</td><td>_____</td><td>_____</td><td>_____</td><td>___________</td></tr>
  <tr><td>___________</td><td>_____</td><td>_____</td><td>_____</td><td>___________</td></tr>
</table>
<h2>6. Alertas e Contraindicações</h2>
<div class="warning-box">
  <strong>Alergias:</strong> ___________________________<br>
  <strong>Contraindicações:</strong> ___________________________<br>
  <strong>Sinais de alerta para acionar o SAMU:</strong> ___________________________
</div>
<h2>7. Cronograma de Revisão do Plano</h2>
<table>
  <tr><th>Data</th><th>Tipo de Revisão</th><th>Responsável</th></tr>
  <tr><td>___/___/______</td><td>Revisão quinzenal</td><td>{{ENFERMEIRO.NOME}}</td></tr>
  <tr><td>___/___/______</td><td>Revisão mensal</td><td>{{ENFERMEIRO.NOME}}</td></tr>
</table>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">{{ENFERMEIRO.COREN}}<br>Enfermeiro(a) Responsável</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável — Ciente do Plano</span></div>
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
  'PACIENTE.NOME', 'PACIENTE.IDADE', 'PACIENTE.DIAGNOSTICO', 'RESPONSAVEL.NOME',
  'CONTRATO.DATA_INICIO', 'ENFERMEIRO.NOME', 'ENFERMEIRO.COREN',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Diagnósticos e Comorbidades', '3. Metas Terapêuticas',
  '4. Intervenções por Área', '5. Medicamentos Prescritos', '6. Alertas e Contraindicações',
  '7. Cronograma de Revisão do Plano',
];

export const LEGADO_TITULOS_SUBSECOES_INTERVENCOES = [
  '4.1 Enfermagem', '4.2 Cuidados Diários', '4.3 Nutrição', '4.4 Reabilitação e Estimulação',
];
