/**
 * B13 · Fase 3 (Batch 2 — Proposta) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `proposta`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `7wfyn8ej0zq7lx9`, nome "Estudo Comercial") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = '7wfyn8ej0zq7lx9';
export const LEGADO_NOME = 'Estudo Comercial';
export const LEGADO_CATEGORIA = 'proposta';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:20px;font-weight:700;margin-bottom:4px;">ESTUDO COMERCIAL</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Estudo Comercial</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Elaborado em {{DATA.HOJE}} · Referente ao paciente: {{PACIENTE.NOME}}</p>

<h2>1. Dados do Paciente</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td><strong>{{PACIENTE.NOME}}</strong></td></tr>
  <tr><th>Idade</th><td>{{PACIENTE.IDADE}}</td></tr>
  <tr><th>Diagnóstico</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Plano de Saúde</th><td>{{PACIENTE.PLANO_SAUDE}}</td></tr>
  <tr><th>Endereço de Atendimento</th><td>{{PACIENTE.ENDERECO}}</td></tr>
</table>

<h2>2. Avaliação das Necessidades</h2>
<p>Com base nas informações coletadas durante a avaliação inicial, identificamos as seguintes necessidades de cuidado:</p>
<ul>
  <li>Cuidados básicos de higiene pessoal e conforto</li>
  <li>Acompanhamento e suporte à mobilidade</li>
  <li>Controle e administração de medicamentos conforme prescrição médica</li>
  <li>Monitoramento de sinais vitais</li>
  <li>Suporte à alimentação e hidratação</li>
</ul>

<h2>3. Opções de Atendimento</h2>
<table>
  <thead>
    <tr>
      <th>Modalidade</th>
      <th>Descrição</th>
      <th style="text-align:right;">Valor Mensal</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>12h Diurno</strong></td>
      <td>Cuidadora das 07h às 19h · 30 plantões/mês</td>
      <td style="text-align:right;">A consultar</td>
    </tr>
    <tr>
      <td><strong>12h Noturno</strong></td>
      <td>Cuidadora das 19h às 07h · 30 plantões/mês</td>
      <td style="text-align:right;">A consultar</td>
    </tr>
    <tr>
      <td><strong>24h Contínuo</strong></td>
      <td>Cuidadora em regime de escala 24h</td>
      <td style="text-align:right;">{{CONTRATO.VALOR_MENSAL}}</td>
    </tr>
  </tbody>
</table>

<h2>4. Simulação Financeira — Opção Recomendada</h2>
<table>
  <tr><th style="width:40%">Modalidade Recomendada</th><td><strong>{{CONTRATO.TIPO_SERVICO}}</strong></td></tr>
  <tr><th>Carga Horária</th><td>{{CONTRATO.CARGA_HORARIA}}</td></tr>
  <tr><th>Valor Mensal</th><td><strong>{{CONTRATO.VALOR_MENSAL}}</strong></td></tr>
  <tr><th>Valor Diário</th><td>{{CONTRATO.VALOR_DIARIO}}</td></tr>
  <tr><th>Plantões/Mês</th><td>{{CONTRATO.PLANTOES_MES}}</td></tr>
  <tr><th>Forma de Pagamento</th><td>{{CONTRATO.FORMA_COBRANCA}} · vencimento dia {{CONTRATO.DIA_VENCIMENTO}}</td></tr>
</table>

<h2>5. Equipe Técnica</h2>
<p>O atendimento será supervisionado pela nossa coordenação de enfermagem:</p>
<table>
  <tr><th style="width:35%">Enfermeiro(a) Responsável</th><td>{{ENFERMEIRO.NOME}}</td></tr>
  <tr><th>Registro COREN</th><td>{{ENFERMEIRO.COREN}}</td></tr>
</table>

<div class="info-box">
  <strong>Nosso compromisso:</strong> Todo paciente da {{EMPRESA.NOME_FANTASIA}} recebe Plano Assistencial individualizado e supervisão periódica de enfermagem, garantindo qualidade e segurança no cuidado domiciliar.
</div>

<p style="text-align:right;margin-top:32px;font-size:12px;color:#6b7280;">
  Estudo elaborado por: {{EMPRESA.RESPONSAVEL}}<br>
  Data: {{DATA.HOJE}} · {{EMPRESA.TELEFONE}}
</p>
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
  'CONTRATO.CARGA_HORARIA', 'CONTRATO.DIA_VENCIMENTO', 'CONTRATO.FORMA_COBRANCA', 'CONTRATO.PLANTOES_MES', 'CONTRATO.TIPO_SERVICO', 'CONTRATO.VALOR_DIARIO', 'CONTRATO.VALOR_MENSAL',
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA', 'EMPRESA.RESPONSAVEL', 'EMPRESA.TELEFONE', 'ENFERMEIRO.COREN', 'ENFERMEIRO.NOME',
  'PACIENTE.DIAGNOSTICO', 'PACIENTE.ENDERECO', 'PACIENTE.IDADE', 'PACIENTE.NOME', 'PACIENTE.PLANO_SAUDE', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = [
  '1. Dados do Paciente', '2. Avaliação das Necessidades', '3. Opções de Atendimento',
  '4. Simulação Financeira — Opção Recomendada', '5. Equipe Técnica',
];
