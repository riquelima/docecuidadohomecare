/**
 * B13 · Fase 3 (Batch 4 — Outro) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `outro`, CONVERSÃO ASSISTIDA conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `lgskv3xm7poyro8`, nome "Registro de Ocorrência").
 */
export const LEGADO_ID = 'lgskv3xm7poyro8';
export const LEGADO_NOME = 'Registro de Ocorrência';
export const LEGADO_CATEGORIA = 'outro';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">REGISTRO DE OCORRÊNCIA</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Registro de Ocorrência</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">RO n.º {{DOCUMENTO.NUMERO}} · {{DATA.HOJE}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Data/Hora</th><td>{{DATA.HOJE}} · ______h</td></tr>
  <tr><th>Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Profissional envolvido</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Familiar presente</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Registrado por</th><td>___________________________</td></tr>
</table>
<h2>2. Tipo de Ocorrência</h2>
<p>
  ☐ Comportamental / Disciplinar &nbsp; ☐ Clínica / Assistencial &nbsp; ☐ Dano ao patrimônio<br>
  ☐ Conflito interpessoal &nbsp; ☐ Não comparecimento &nbsp; ☐ Outra: ___________
</p>
<h2>3. Descrição da Ocorrência</h2>
<p style="min-height:100px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>
<h2>4. Testemunhas</h2>
<table>
  <tr><th style="width:40%">Nome</th><th>Vínculo</th><th>Contato</th></tr>
  <tr><td>___________________</td><td>___________</td><td>___________</td></tr>
  <tr><td>___________________</td><td>___________</td><td>___________</td></tr>
</table>
<h2>5. Providências Imediatas</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>
<h2>6. Encaminhamento</h2>
<p>
  ☐ Advertência verbal &nbsp; ☐ Advertência escrita &nbsp; ☐ Suspensão<br>
  ☐ Comunicado à família &nbsp; ☐ Remanejamento de escala &nbsp; ☐ Rescisão<br>
  ☐ Outro: ___________
</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">Ciente da Ocorrência</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Coordenação — Responsável pelo Registro</span></div>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'DOCUMENTO.NUMERO', 'EMPRESA.NOME_FANTASIA',
  'PACIENTE.NOME', 'PROFISSIONAL.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Tipo de Ocorrência', '3. Descrição da Ocorrência',
  '4. Testemunhas', '5. Providências Imediatas', '6. Encaminhamento',
];
