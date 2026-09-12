/**
 * B13 · Fase 3 (Batch 1 — Contrato) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `contrato`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `ihrmcj7ugitv8uk`, nome "Distrato Contratual") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'ihrmcj7ugitv8uk';
export const LEGADO_NOME = 'Distrato Contratual';
export const LEGADO_CATEGORIA = 'contrato';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">DISTRATO DE CONTRATO DE PRESTAÇÃO DE SERVIÇOS</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Distrato Contratual</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Referente ao Contrato n.º {{CONTRATO.NUMERO}}</p>

<p>Pelo presente instrumento particular, de um lado:</p>

<p><strong>PRESTADORA:</strong> {{EMPRESA.RAZAO_SOCIAL}}, CNPJ n.º {{EMPRESA.CNPJ}}, doravante denominada <strong>DOCE CUIDADO HOME CARE</strong>;</p>

<p><strong>CONTRATANTE:</strong> {{RESPONSAVEL.NOME}}, CPF n.º {{RESPONSAVEL.CPF}}, responsável pelo(a) paciente <strong>{{PACIENTE.NOME}}</strong>;</p>

<p>As partes acima identificadas têm entre si, justa e acordada, a rescisão amigável do Contrato de Prestação de Serviços n.º <strong>{{CONTRATO.NUMERO}}</strong>, firmado em <strong>{{CONTRATO.DATA_INICIO}}</strong>, nos termos a seguir:</p>

<h2>I. DO OBJETO</h2>
<p>As partes resolvem, de comum acordo e sem litigiosidade, rescindir o contrato supracitado, que tinha como objeto a intermediação de profissionais de home care para atendimento domiciliar do(a) paciente <strong>{{PACIENTE.NOME}}</strong>.</p>

<h2>II. DA DATA DE ENCERRAMENTO</h2>
<p>Fica estabelecido que os serviços serão encerrados na data de <strong>{{DATA.HOJE}}</strong>, a partir da qual cessam todos os direitos e obrigações decorrentes do referido contrato, exceto aquelas expressamente ressalvadas neste instrumento.</p>

<h2>III. DAS OBRIGAÇÕES PENDENTES</h2>
<p>A CONTRATANTE declara que todos os valores relativos aos serviços prestados até a presente data estão devidamente quitados, não restando qualquer débito pendente, salvo os expressamente descritos abaixo:</p>
<div class="info-box">Não há débitos pendentes entre as partes, declarando-se plena quitação mútua.</div>

<h2>IV. DA DEVOLUÇÃO DE MATERIAIS</h2>
<p>Eventuais materiais, equipamentos ou documentos de propriedade de qualquer das partes deverão ser devolvidos em até 5 (cinco) dias úteis contados desta data.</p>

<h2>V. DA DECLARAÇÃO DE QUITAÇÃO</h2>
<p>Rescindido o contrato nos termos acima, as partes declaram-se mutuamente quites e nada mais têm a reclamar uma da outra a qualquer título, seja no presente ou no futuro, dando-se plena, geral e irrevogável quitação.</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{RESPONSAVEL.CPF}}<br>Contratante</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">Doce Cuidado Home Care<br><span style="font-size:11px;color:#6b7280;">CNPJ: {{EMPRESA.CNPJ}}<br>Prestadora</span></div>
  </div>
</div>

<table style="width:100%;margin-top:32px;">
  <tr>
    <td style="width:50%;padding-right:16px;vertical-align:top;">
      <p style="border-top:1px solid #374151;padding-top:8px;margin:0;font-size:12px;">Testemunha 1:<br>Nome: ___________________________<br>CPF: ___________________________</p>
    </td>
    <td style="width:50%;padding-left:16px;vertical-align:top;">
      <p style="border-top:1px solid #374151;padding-top:8px;margin:0;font-size:12px;">Testemunha 2:<br>Nome: ___________________________<br>CPF: ___________________________</p>
    </td>
  </tr>
</table>
<div class="doc-section" data-ds3="revisoes">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">✦</span><span class="doc-section__band-title">Histórico de Revisões</span></div></div>
<table class="doc-table doc-table--revisoes">
  <thead><tr><th style="width:12%">Versão</th><th style="width:20%">Data</th><th style="width:28%">Responsável</th><th>Alteração</th></tr></thead>
  <tbody>
    <tr><td>1.0</td><td>{{DATA.HOJE}}</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>Emissão inicial</td></tr>
  </tbody>
</table>
</div>`;

/** Placeholders legados referenciados no HTML acima (para conferência de cobertura no lote). */
export const LEGADO_PLACEHOLDERS = [
  'CONTRATO.DATA_INICIO', 'CONTRATO.NUMERO', 'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.CNPJ', 'EMPRESA.RAZAO_SOCIAL',
  'PACIENTE.NOME', 'RESPONSAVEL.CPF', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das cláusulas (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = [
  'I. DO OBJETO', 'II. DA DATA DE ENCERRAMENTO', 'III. DAS OBRIGAÇÕES PENDENTES',
  'IV. DA DEVOLUÇÃO DE MATERIAIS', 'V. DA DECLARAÇÃO DE QUITAÇÃO',
];
