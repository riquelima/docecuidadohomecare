/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - metadado do template
 * LEGADO (categoria `plano_assistencial`, re-autoria manual G-10.2 par.6.1).
 * Conteudo copiado do registro real (banco vivo, id `amr3hihhm71zfg4`, nome
 * "Registro de Intercorrência") — usado SOMENTE para comparação estrutural.
 */
export const LEGADO_ID = 'amr3hihhm71zfg4';
export const LEGADO_NOME = 'Registro de Intercorrência';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">REGISTRO DE INTERCORRÊNCIA</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Registro de Intercorrência</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Home Care · {{EMPRESA.NOME_FANTASIA}}</p>
<h2>1. Identificação da Ocorrência</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Cuidador(a) presente</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Data</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Horário da ocorrência</th><td>______h</td></tr>
  <tr><th>Horário do registro</th><td>______h</td></tr>
  <tr><th>Turno</th><td>☐ Diurno ☐ Noturno</td></tr>
</table>
<h2>2. Classificação da Intercorrência</h2>
<table>
  <tr>
    <td style="width:50%">
      <strong>Clínica:</strong><br>
      ☐ Queda<br>☐ Alteração de nível de consciência<br>☐ Dificuldade respiratória<br>
      ☐ Convulsão<br>☐ Dor intensa<br>☐ Sangramento<br>☐ Alteração de sinais vitais<br>☐ Reação medicamentosa<br>☐ Outra: ___________
    </td>
    <td style="width:50%">
      <strong>Operacional:</strong><br>
      ☐ Falta/ausência do cuidador<br>☐ Conflito com a família<br>☐ Falta de material/medicamento<br>
      ☐ Problema com equipamento<br>☐ Solicitação de cobertura emergencial<br>☐ Outra: ___________
    </td>
  </tr>
</table>
<h2>3. Descrição Detalhada</h2>
<p style="min-height:100px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h2>4. Conduta Imediata</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h2>5. Encaminhamentos</h2>
<table>
  <tr><th style="width:50%">Ação</th><th>Realizada?</th><th>Por quem</th></tr>
  <tr><td>Família comunicada</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
  <tr><td>Enfermagem comunicada</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
  <tr><td>Empresa comunicada</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
  <tr><td>Médico acionado</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
  <tr><td>SAMU acionado</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
  <tr><td>Hospitalização</td><td>☐ Sim ☐ Não</td><td>___________</td></tr>
</table>
<h2>6. Avaliação do Enfermeiro</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Cuidador(a) — Relato da Ocorrência</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">Enfermeiro(a) — Avaliação e Conduta</span></div>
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
  'SISTEMA.USUARIO_ATUAL', 'DATA.HOJE_EXTENSO', 'DATA.HOJE', 'EMPRESA.NOME_FANTASIA',
  'PACIENTE.NOME', 'PROFISSIONAL.NOME', 'ENFERMEIRO.NOME',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação da Ocorrência', '2. Classificação da Intercorrência', '3. Descrição Detalhada',
  '4. Conduta Imediata', '5. Encaminhamentos', '6. Avaliação do Enfermeiro',
];
