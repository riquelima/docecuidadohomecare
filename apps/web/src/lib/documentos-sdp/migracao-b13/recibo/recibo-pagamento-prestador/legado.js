/**
 * B13 · Fase 3 (Batch 4 — Recibo) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `recibo`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `54b7ksp300l36gn`, nome "Recibo de Pagamento ao
 * Prestador") — usado SOMENTE para comparação estrutural. Documento em
 * prosa corrida (sem seções `<h2>`), mesma família do piloto
 * `piloto-recibo-pagamento`.
 */
export const LEGADO_ID = '54b7ksp300l36gn';
export const LEGADO_NOME = 'Recibo de Pagamento ao Prestador';
export const LEGADO_CATEGORIA = 'recibo';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">RECIBO DE PAGAMENTO — PRESTADOR AUTÔNOMO</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Recibo de Pagamento ao Prestador</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Competência: {{DATA.MES_ANO}}</p>
<div style="border:2px solid #1a1a1a;border-radius:4px;padding:20px;margin:20px 0;">
  <p style="margin:0 0 8px 0;font-size:13px;"><strong>RECEBEMOS DE:</strong> {{EMPRESA.RAZAO_SOCIAL}} (CNPJ: {{EMPRESA.CNPJ}})</p>
  <p style="margin:0 0 8px 0;font-size:13px;"><strong>REFERENTE A:</strong> Honorários pelos serviços de {{PROFISSIONAL.FUNCAO}} prestados no mês de {{DATA.MES_ANO}}, para atendimento do(a) paciente {{PACIENTE.NOME}}.</p>
  <p style="margin:0 0 8px 0;font-size:13px;"><strong>PERÍODO:</strong> ___/___/______ a ___/___/______</p>
  <p style="margin:0 0 8px 0;font-size:13px;"><strong>QUANTIDADE DE PLANTÕES:</strong> ______</p>
  <p style="text-align:center;font-size:24px;font-weight:700;color:#065f46;margin:16px 0;">R$ _____________,___</p>
  <p style="margin:0;font-size:12px;color:#6b7280;text-align:center;">Valor por extenso: ______________________________________________</p>
</div>
<table>
  <tr><th style="width:35%">Prestador(a)</th><td><strong>{{PROFISSIONAL.NOME}}</strong></td></tr>
  <tr><th>CPF</th><td>{{PROFISSIONAL.CPF}}</td></tr>
  <tr><th>Chave PIX / Dados bancários</th><td>___________________________</td></tr>
  <tr><th>Data do pagamento</th><td>{{DATA.HOJE_EXTENSO}}</td></tr>
</table>
<p style="margin-top:24px;font-size:12px;color:#6b7280;">Declaro, para todos os fins de direito, que recebi o valor acima discriminado, dando plena quitação pelo período especificado. Por ser verdade, firmo o presente recibo.</p>
<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{PROFISSIONAL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{PROFISSIONAL.CPF}}<br>Prestador(a) — Recibente</span></div>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'DATA.MES_ANO',
  'EMPRESA.CNPJ', 'EMPRESA.RAZAO_SOCIAL',
  'PACIENTE.NOME', 'PROFISSIONAL.CPF', 'PROFISSIONAL.FUNCAO', 'PROFISSIONAL.NOME', 'SISTEMA.USUARIO_ATUAL',
];
