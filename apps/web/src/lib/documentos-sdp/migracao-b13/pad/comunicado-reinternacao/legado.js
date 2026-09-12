/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - metadado do template
 * LEGADO (categoria `plano_assistencial`, re-autoria manual G-10.2 par.6.1).
 * Conteudo copiado do registro real (banco vivo, id `he4tfyzcze1gwwg`, nome
 * "Comunicado de Reinternação") — usado SOMENTE para comparação estrutural.
 *
 * ACHADO: o metadado `placeholders_usados` do registro legado lista
 * `EMPRESA.NOME_FANTASIA`, mas o HTML real desta instancia NAO referencia
 * esse placeholder em nenhum ponto (confirmado por grep no HTML de origem)
 * — mesma classe de achado ja registrada no Batch 2 par.2.1 (metadado
 * desatualizado em relacao ao HTML real). `LEGADO_PLACEHOLDERS` abaixo
 * reflete o HTML real, nao o metadado.
 */
export const LEGADO_ID = 'he4tfyzcze1gwwg';
export const LEGADO_NOME = 'Comunicado de Reinternação';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">COMUNICADO DE REINTERNAÇÃO HOSPITALAR</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Comunicado de Reinternação</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">Registro de Intercorrência · {{DATA.HOJE}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Data da Ocorrência</th><td>{{DATA.HOJE}}</td></tr>
  <tr><th>Horário</th><td>_______h</td></tr>
  <tr><th>Cuidador(a) presente</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Notificado por</th><td>{{ENFERMEIRO.NOME}}</td></tr>
</table>
<h2>2. Motivo da Reinternação</h2>
<p>Descreva o motivo que levou à necessidade de hospitalização:</p>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h2>3. Sinais e Sintomas Observados</h2>
<p style="min-height:80px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<h2>4. Providências Tomadas</h2>
<table>
  <tr><th style="width:35%">Ação</th><th>Responsável</th><th>Horário</th></tr>
  <tr><td>☐ SAMU acionado</td><td>___________</td><td>______h</td></tr>
  <tr><td>☐ Família comunicada</td><td>___________</td><td>______h</td></tr>
  <tr><td>☐ Empresa comunicada</td><td>___________</td><td>______h</td></tr>
  <tr><td>☐ Paciente transportado</td><td>___________</td><td>______h</td></tr>
  <tr><td>☐ Prontuário enviado</td><td>___________</td><td>______h</td></tr>
</table>
<h2>5. Hospital de Destino</h2>
<table>
  <tr><th style="width:35%">Hospital</th><td>_________________________</td></tr>
  <tr><th>Endereço</th><td>_________________________</td></tr>
  <tr><th>Contato</th><td>_________________________</td></tr>
  <tr><th>Médico responsável</th><td>_________________________</td></tr>
</table>
<h2>6. Status do Contrato durante a Internação</h2>
<div class="info-box">
  O contrato de home care fica <strong>suspenso</strong> durante o período de internação hospitalar. A escala de profissionais será mantida em reserva para retorno imediato após a alta hospitalar.
</div>
<h2>7. Observações Adicionais</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">__________________________________________________________________________________________________________________________________</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Cuidador(a) presente na ocorrência</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{ENFERMEIRO.NOME}}<br><span style="font-size:11px;color:#6b7280;">Enfermeiro(a) — Notificação</span></div>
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
  'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'PROFISSIONAL.NOME', 'ENFERMEIRO.NOME',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Motivo da Reinternação', '3. Sinais e Sintomas Observados',
  '4. Providências Tomadas', '5. Hospital de Destino', '6. Status do Contrato durante a Internação',
  '7. Observações Adicionais',
];
