/**
 * B13 · Fase 3 (Batch 4 — Recibo) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `recibo`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `vrruif2647jv0cf`, nome "Prestação de Contas") — usado
 * SOMENTE para comparação estrutural.
 */
export const LEGADO_ID = 'vrruif2647jv0cf';
export const LEGADO_NOME = 'Prestação de Contas';
export const LEGADO_CATEGORIA = 'recibo';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">PRESTAÇÃO DE CONTAS</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Prestação de Contas</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{DATA.MES_ANO}} · Paciente: {{PACIENTE.NOME}}</p>
<p>Prezado(a) <strong>{{RESPONSAVEL.NOME}}</strong>, segue abaixo a prestação de contas referente aos serviços de home care prestados à <strong>{{PACIENTE.NOME}}</strong>, contrato n.º <strong>{{CONTRATO.NUMERO}}</strong>.</p>
<h2>Histórico de Pagamentos — Últimos 3 meses</h2>
<table>
  <thead><tr><th>Mês</th><th style="text-align:right">Faturado</th><th style="text-align:right">Pago</th><th>Data Pgto</th><th>Status</th></tr></thead>
  <tbody>
    <tr><td>___________</td><td style="text-align:right">__________</td><td style="text-align:right">__________</td><td>___/___/______</td><td>☐ Ok</td></tr>
    <tr><td>___________</td><td style="text-align:right">__________</td><td style="text-align:right">__________</td><td>___/___/______</td><td>☐ Ok</td></tr>
    <tr><td>{{DATA.MES_ANO}}</td><td style="text-align:right">{{CONTRATO.VALOR_MENSAL}}</td><td style="text-align:right">__________</td><td>___/___/______</td><td>☐ Pendente</td></tr>
  </tbody>
  <tfoot>
    <tr><td><strong>SALDO EM ABERTO</strong></td><td colspan="3"></td><td style="font-weight:700;color:#dc2626;">R$ ___________</td></tr>
  </tfoot>
</table>
<h2>Observações</h2>
<p style="min-height:60px;border:1px dashed #e5e7eb;padding:8px;border-radius:4px;">_______________________________________________________________________________________________________________________________</p>
<div class="info-box">
  Em caso de divergências, favor entrar em contato com o financeiro em até 5 dias úteis da emissão deste documento.
</div>
<p style="text-align:center;margin-top:24px;font-size:12px;color:#6b7280;">Emitido em {{DATA.HOJE}} por {{EMPRESA.NOME_FANTASIA}}</p>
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
  'CONTRATO.NUMERO', 'CONTRATO.VALOR_MENSAL',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'DATA.MES_ANO',
  'EMPRESA.NOME_FANTASIA', 'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

export const LEGADO_TITULOS_SECOES = ['Histórico de Pagamentos — Últimos 3 meses', 'Observações'];
