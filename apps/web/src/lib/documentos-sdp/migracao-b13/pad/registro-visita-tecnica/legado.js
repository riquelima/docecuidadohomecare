/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - metadado do template
 * LEGADO (categoria `plano_assistencial`, re-autoria manual G-10.2 par.6.1).
 * Conteudo copiado do registro real (banco vivo, id `ohn1oaezpjxy3zy`, nome
 * "Registro de Visita Técnica") — usado SOMENTE para comparação estrutural.
 */
export const LEGADO_ID = 'ohn1oaezpjxy3zy';
export const LEGADO_NOME = 'Registro de Visita Técnica';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">REGISTRO DE VISITA TÉCNICA DE ENFERMAGEM</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Registro de Visita Técnica</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{DATA.HOJE}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Endereço</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Responsável presente</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Cuidador(a) escalado</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Enfermeiro(a) visitante</th><td>{{ENFERMEIRO.NOME}} · {{ENFERMEIRO.COREN}}</td></tr>
  <tr><th>Data / Hora</th><td>{{DATA.HOJE}} · ______h às ______h</td></tr>
  <tr><th>Tipo de visita</th><td>☐ Rotina ☐ Avaliação ☐ Urgência ☐ Supervisão</td></tr>
</table>
<h2>2. Estado do Paciente</h2>
<table>
  <tr><th style="width:35%">PA</th><td>_______</td><th style="width:20%">FC</th><td>_______</td></tr>
  <tr><th>FR</th><td>_______</td><th>Temp</th><td>_______</td></tr>
  <tr><th>SatO₂</th><td>_______</td><th>Glicemia</th><td>_______</td></tr>
  <tr><th>Peso</th><td>_______</td><th>Nível consciência</th><td>_______</td></tr>
</table>
<h2>3. Avaliação do Ambiente</h2>
<table>
  <tr><th style="width:50%">Item</th><th>Status</th><th>Observações</th></tr>
  <tr><td>Organização e limpeza do quarto</td><td>☐ Adequado ☐ Inadequado</td><td></td></tr>
  <tr><td>Ventilação e iluminação</td><td>☐ Adequado ☐ Inadequado</td><td></td></tr>
  <tr><td>Segurança do ambiente</td><td>☐ Adequado ☐ Inadequado</td><td></td></tr>
  <tr><td>Equipamentos em ordem</td><td>☐ Adequado ☐ Inadequado</td><td></td></tr>
  <tr><td>Estoque de materiais</td><td>☐ Adequado ☐ Reposição necessária</td><td></td></tr>
  <tr><td>Medicamentos organizados</td><td>☐ Adequado ☐ Inadequado</td><td></td></tr>
</table>
<h2>4. Avaliação do Cuidador em Campo</h2>
<table>
  <tr><th style="width:50%">Critério</th><th>Status</th></tr>
  <tr><td>Conhecimento das rotinas do paciente</td><td>☐ Satisfatório ☐ Necessita orientação</td></tr>
  <tr><td>Técnica de higienização</td><td>☐ Correta ☐ Necessita correção</td></tr>
  <tr><td>Administração de medicamentos</td><td>☐ Correta ☐ Necessita treinamento</td></tr>
  <tr><td>Registro de evoluções</td><td>☐ Atualizado ☐ Desatualizado</td></tr>
  <tr><td>Relacionamento com o paciente</td><td>☐ Adequado ☐ Necessita melhoria</td></tr>
</table>
<h2>5. Condutas e Orientações</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h2>6. Próxima Visita Programada</h2>
<p><strong>___/___/______</strong> · Tipo: ☐ Rotina ☐ Retorno ☐ Urgência</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">{{ENFERMEIRO.COREN}}<br>Enfermeiro(a) Visitante</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Responsável — Ciente da Visita</span></div>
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
  'PACIENTE.NOME', 'PACIENTE.ENDERECO', 'RESPONSAVEL.NOME', 'PROFISSIONAL.NOME',
  'ENFERMEIRO.NOME', 'ENFERMEIRO.COREN',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Estado do Paciente', '3. Avaliação do Ambiente',
  '4. Avaliação do Cuidador em Campo', '5. Condutas e Orientações', '6. Próxima Visita Programada',
];
