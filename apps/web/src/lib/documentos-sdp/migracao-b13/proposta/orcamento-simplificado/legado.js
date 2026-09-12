/**
 * B13 · Fase 3 (Batch 2 — Proposta) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `proposta`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `6vyvjsory7zvbds`, nome "Orçamento Simplificado") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = '6vyvjsory7zvbds';
export const LEGADO_NOME = 'Orçamento Simplificado';
export const LEGADO_CATEGORIA = 'proposta';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">ORÇAMENTO DE HOME CARE</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Orçamento Simplificado</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:28px;">{{DATA.HOJE}} · Válido até {{PROPOSTA.VALIDADE}}</p>

<table style="margin-bottom:24px;">
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
</table>

<h2>Serviço Solicitado</h2>
<table>
  <thead>
    <tr><th>Descrição</th><th style="text-align:center">Qtd/Mês</th><th style="text-align:right">Valor Mensal</th></tr>
  </thead>
  <tbody>
    <tr>
      <td>
        <strong>Cuidados de Home Care</strong><br>
        <span style="font-size:11px;color:#6b7280;">Regime de {{CONTRATO.CARGA_HORARIA}} por dia · Profissional qualificado</span>
      </td>
      <td style="text-align:center">{{CONTRATO.PLANTOES_MES}} plantões</td>
      <td style="text-align:right;font-weight:700;font-size:16px;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <td colspan="2" style="text-align:right;font-weight:600;font-size:14px;">TOTAL / MÊS</td>
      <td style="text-align:right;font-weight:700;font-size:18px;color:#065f46;">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tfoot>
</table>

<div class="info-box">
  <strong>Incluído:</strong> gestão de escalas, cobertura em ausências, plano assistencial, relatório mensal e suporte à família.<br>
  <strong>Feriados:</strong> acréscimo de {{CONTRATO.VALOR_DIARIO}} por plantão especial.
</div>

<p style="margin-top:20px;font-size:12px;color:#6b7280;">Para contratar ou tirar dúvidas: <strong>{{EMPRESA.TELEFONE}}</strong></p>
<p style="font-size:12px;color:#9ca3af;">* Orçamento sujeito a confirmação após avaliação inicial. Reajuste anual pelo IPCA.</p>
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
  'CONTRATO.CARGA_HORARIA', 'CONTRATO.PLANTOES_MES', 'CONTRATO.VALOR_DIARIO', 'CONTRATO.VALOR_MENSAL',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.TELEFONE', 'PACIENTE.NOME', 'PROPOSTA.VALIDADE', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = ['Serviço Solicitado'];
