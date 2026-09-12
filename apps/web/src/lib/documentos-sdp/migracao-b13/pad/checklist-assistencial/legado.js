/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - metadado do template
 * LEGADO (categoria `plano_assistencial`, re-autoria manual G-10.2 par.6.1).
 * Conteudo copiado do registro real (banco vivo, id `m0hnjjjj3yj7mjq`, nome
 * "Checklist Assistencial") — usado SOMENTE para comparação estrutural.
 */
export const LEGADO_ID = 'm0hnjjjj3yj7mjq';
export const LEGADO_NOME = 'Checklist Assistencial';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">CHECKLIST ASSISTENCIAL DIÁRIO</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Checklist Assistencial</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:20px;">Paciente: {{PACIENTE.NOME}} · Profissional: {{PROFISSIONAL.NOME}} · Data: {{DATA.HOJE}}</p>
<p><strong>Turno:</strong> ☐ Diurno (7h–19h) &nbsp; ☐ Noturno (19h–7h) &nbsp;&nbsp; <strong>Horário de entrada:</strong> ______h &nbsp; <strong>Saída:</strong> ______h</p>
<h2>1. Higiene e Conforto</h2>
<table>
  <thead><tr><th style="width:60%">Atividade</th><th style="text-align:center">Realizado</th><th>Horário</th><th>Obs.</th></tr></thead>
  <tbody>
    <tr><td>Banho (leito / banheiro)</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
    <tr><td>Higiene oral</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
    <tr><td>Higiene íntima</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
    <tr><td>Troca de fraldas</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
    <tr><td>Troca de roupas de cama</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
    <tr><td>Hidratação da pele</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td><td></td></tr>
  </tbody>
</table>
<h2>2. Alimentação e Medicação</h2>
<table>
  <thead><tr><th style="width:45%">Item</th><th>Horário 1</th><th>Horário 2</th><th>Horário 3</th><th>Obs.</th></tr></thead>
  <tbody>
    <tr><td>Café da manhã / refeição</td><td>______h</td><td>—</td><td>—</td><td></td></tr>
    <tr><td>Almoço / jantar</td><td>______h</td><td>—</td><td>—</td><td></td></tr>
    <tr><td>Lanche intermediário</td><td>______h</td><td>______h</td><td>—</td><td></td></tr>
    <tr><td>Hidratação (água/sucos)</td><td>______h</td><td>______h</td><td>______h</td><td></td></tr>
    <tr><td>Medicamentos (via oral)</td><td>______h</td><td>______h</td><td>______h</td><td></td></tr>
  </tbody>
</table>
<h2>3. Mobilização e Posicionamento</h2>
<table>
  <thead><tr><th style="width:60%">Atividade</th><th style="text-align:center">Realizado</th><th>Horário</th></tr></thead>
  <tbody>
    <tr><td>Mudança de decúbito (a cada 2h)</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h / ______h</td></tr>
    <tr><td>Mobilização passiva membros</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td></tr>
    <tr><td>Deambulação assistida</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td></tr>
    <tr><td>Sentar à poltrona / cadeira</td><td style="text-align:center">☐ Sim ☐ Não</td><td>______h</td></tr>
  </tbody>
</table>
<h2>4. Sinais Vitais</h2>
<table>
  <thead><tr><th>Parâmetro</th><th>Manhã</th><th>Tarde</th><th>Noite</th></tr></thead>
  <tbody>
    <tr><td>Pressão Arterial</td><td>_______</td><td>_______</td><td>_______</td></tr>
    <tr><td>FC / Pulso</td><td>_______</td><td>_______</td><td>_______</td></tr>
    <tr><td>Temperatura</td><td>_______</td><td>_______</td><td>_______</td></tr>
    <tr><td>SatO₂</td><td>_______</td><td>_______</td><td>_______</td></tr>
    <tr><td>Glicemia</td><td>_______</td><td>_______</td><td>_______</td></tr>
  </tbody>
</table>
<h2>5. Eliminações</h2>
<p>Diurese: ☐ Presente ☐ Ausente &nbsp;|&nbsp; Evacuação: ☐ Presente ☐ Ausente · Consistência: ☐ Normal ☐ Pastosa ☐ Líquida</p>
<h2>6. Ocorrências e Observações do Turno</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Cuidador(a) — Assinatura do Turno</span></div>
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
  'PACIENTE.NOME', 'PROFISSIONAL.NOME',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Higiene e Conforto', '2. Alimentação e Medicação', '3. Mobilização e Posicionamento',
  '4. Sinais Vitais', '5. Eliminações', '6. Ocorrências e Observações do Turno',
];
