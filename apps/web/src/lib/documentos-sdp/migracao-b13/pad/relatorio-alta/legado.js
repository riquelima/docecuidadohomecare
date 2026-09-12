/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - metadado do template
 * LEGADO (categoria `plano_assistencial`, re-autoria manual G-10.2 par.6.1).
 * Conteudo copiado do registro real (banco vivo, id `z3kpbholw37ap90`, nome
 * "Relatório de Alta") — usado SOMENTE para comparação estrutural.
 */
export const LEGADO_ID = 'z3kpbholw37ap90';
export const LEGADO_NOME = 'Relatório de Alta';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">RELATÓRIO DE ALTA DE HOME CARE</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Relatório de Alta</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Encerramento do Atendimento · {{DATA.HOJE}}</p>
<h2>1. Identificação do Paciente</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Início do Atendimento</th><td>{{CONTRATO.DATA_INICIO}}</td></tr>
  <tr><th>Data da Alta</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Duração do Atendimento</th><td>_______</td></tr>
</table>
<h2>2. Motivo da Alta</h2>
<p>☐ Melhora clínica e independência do paciente<br>☐ Transferência para instituição de longa permanência<br>☐ Hospitalização<br>☐ Óbito<br>☐ Solicitação da família<br>☐ Outro: _________________________</p>
<h2>3. Resumo do Atendimento</h2>
<h3>3.1 Estado na admissão</h3>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h3>3.2 Evolução clínica durante o atendimento</h3>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h3>3.3 Principais intercorrências</h3>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h3>3.4 Estado na alta</h3>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h2>4. Conduta na Alta</h2>
<h3>4.1 Orientações ao responsável</h3>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h3>4.2 Medicamentos prescritos na alta</h3>
<table>
  <tr><th>Medicamento</th><th>Dose</th><th>Horário</th><th>Via</th></tr>
  <tr><td>_______________</td><td>_______</td><td>_______</td><td>_______</td></tr>
  <tr><td>_______________</td><td>_______</td><td>_______</td><td>_______</td></tr>
</table>
<h3>4.3 Encaminhamentos</h3>
<ul>
  <li>☐ Consulta médica — Especialidade: _________________________</li>
  <li>☐ Exames de controle: _________________________</li>
  <li>☐ Fisioterapia / fonoaudiologia / outros</li>
  <li>☐ Retorno ao home care se necessário</li>
</ul>
<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">{{ENFERMEIRO.COREN}}<br>Enfermeiro(a) Responsável</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável pelo Paciente<br>Ciente das Orientações de Alta</span></div>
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
  'PACIENTE.NOME', 'PACIENTE.DIAGNOSTICO', 'RESPONSAVEL.NOME', 'CONTRATO.DATA_INICIO',
  'ENFERMEIRO.NOME', 'ENFERMEIRO.COREN',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação do Paciente', '2. Motivo da Alta', '3. Resumo do Atendimento', '4. Conduta na Alta',
];

export const LEGADO_TITULOS_SUBSECOES = [
  '3.1 Estado na admissão', '3.2 Evolução clínica durante o atendimento', '3.3 Principais intercorrências', '3.4 Estado na alta',
  '4.1 Orientações ao responsável', '4.2 Medicamentos prescritos na alta', '4.3 Encaminhamentos',
];
