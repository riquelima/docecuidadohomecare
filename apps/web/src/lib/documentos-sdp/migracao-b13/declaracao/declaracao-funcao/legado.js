/**
 * B13 · Fase 3 (Batch 4 — Declaração) — metadado do template LEGADO usado
 * como origem da re-autoria (categoria `declaracao`, CONVERSÃO ASSISTIDA
 * conforme G-10.2 §6.1). Conteúdo copiado do registro real da collection
 * `templates` (banco vivo, id `k57ckzduk3fizro`, nome "Declaração de
 * Função"). Documento em prosa corrida (sem `<h2>`).
 */
export const LEGADO_ID = 'k57ckzduk3fizro';
export const LEGADO_NOME = 'Declaração de Função';
export const LEGADO_CATEGORIA = 'declaracao';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">DECLARAÇÃO DE FUNÇÃO E PRESTAÇÃO DE SERVIÇOS</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Declaração de Função</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">{{EMPRESA.RAZAO_SOCIAL}}</p>
<p><strong>{{EMPRESA.RAZAO_SOCIAL}}</strong>, inscrita no CNPJ sob o n.º <strong>{{EMPRESA.CNPJ}}</strong>, por meio de sua representante legal, <strong>DECLARA</strong> para os devidos fins que:</p>
<p style="text-align:center;font-size:14px;margin:32px 0;line-height:2;">
  O(A) profissional <strong>{{PROFISSIONAL.NOME}}</strong>,<br>
  portador(a) do CPF n.º <strong>{{PROFISSIONAL.CPF}}</strong>,<br>
  presta serviços autônomos à esta empresa na função de<br>
  <strong>{{PROFISSIONAL.FUNCAO}}</strong>,<br>
  desde ___/___/______.
</p>
<p>Os serviços são prestados de forma autônoma, sem vínculo empregatício, conforme contrato de prestação de serviços firmado entre as partes.</p>
<p>A presente declaração é fornecida a pedido do(a) interessado(a), para fins de <strong>___________________________</strong>, e não implica reconhecimento de qualquer relação trabalhista.</p>
<p style="text-align:center;margin-top:40px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>
<div class="assinatura-block" style="margin-top:32px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.RAZAO_SOCIAL}}<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Representante Legal</span></div>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO',
  'EMPRESA.CNPJ', 'EMPRESA.RAZAO_SOCIAL',
  'PROFISSIONAL.CPF', 'PROFISSIONAL.FUNCAO', 'PROFISSIONAL.NOME', 'SISTEMA.USUARIO_ATUAL',
];
