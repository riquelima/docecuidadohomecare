/**
 * B13 · Fase 3 (Batch 1 — Contrato) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `contrato`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `b33gsegp0mpuumm`, nome "Procuração") — usado SOMENTE
 * para comparação estrutural (nunca importado pelo template SDP em si, que
 * é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'b33gsegp0mpuumm';
export const LEGADO_NOME = 'Procuração';
export const LEGADO_CATEGORIA = 'contrato';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">PROCURAÇÃO PARTICULAR</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Procuração</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Serviços de Home Care — Doce Cuidado</p>

<p><strong>OUTORGANTE:</strong> {{RESPONSAVEL.NOME}}, portador(a) do RG n.º <strong>{{RESPONSAVEL.RG}}</strong> e CPF n.º <strong>{{RESPONSAVEL.CPF}}</strong>, residente em {{RESPONSAVEL.ENDERECO}}, responsável pelo(a) paciente <strong>{{PACIENTE.NOME}}</strong>.</p>

<p><strong>OUTORGADA:</strong> <strong>{{EMPRESA.NOME_FANTASIA}}</strong>, em relação aos serviços de home care contratados.</p>

<h2>Poderes Conferidos</h2>
<p>Pelo presente instrumento, o OUTORGANTE confere à OUTORGADA os seguintes poderes, em relação ao atendimento domiciliar do(a) paciente <strong>{{PACIENTE.NOME}}</strong>:</p>

<ol>
  <li style="margin-bottom:8px;"><strong>Gestão de escalas:</strong> organizar, substituir e alterar a escala de profissionais de cuidado conforme necessidade operacional e clínica;</li>
  <li style="margin-bottom:8px;"><strong>Comunicações médicas:</strong> manter comunicação com a equipe médica que assiste o paciente para fins de coordenação do cuidado;</li>
  <li style="margin-bottom:8px;"><strong>Contratação de profissionais:</strong> selecionar e alocar profissionais habilitados para o atendimento;</li>
  <li style="margin-bottom:8px;"><strong>Tomada de decisões emergenciais:</strong> na impossibilidade de contato com o OUTORGANTE, tomar decisões relacionadas ao acionamento de socorro e primeiros cuidados;</li>
  <li style="margin-bottom:8px;"><strong>Acesso às dependências:</strong> permitir o acesso controlado dos profissionais escalados ao local de atendimento do paciente.</li>
</ol>

<h2>Vedações Expressas</h2>
<p>Esta procuração não outorga à OUTORGADA poderes para:</p>
<ul>
  <li>Representar o OUTORGANTE perante órgãos públicos, cartórios ou instituições financeiras;</li>
  <li>Tomar decisões médicas que requeiram autorização familiar;</li>
  <li>Movimentar bens, valores ou patrimônio do OUTORGANTE ou do paciente;</li>
  <li>Firmar contratos em nome do OUTORGANTE.</li>
</ul>

<h2>Vigência</h2>
<p>A presente procuração tem validade pelo prazo de vigência do contrato de prestação de serviços firmado entre as partes, podendo ser revogada a qualquer tempo por instrumento escrito.</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{RESPONSAVEL.CPF}}<br>Outorgante</span></div>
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA',
  'PACIENTE.NOME', 'RESPONSAVEL.CPF', 'RESPONSAVEL.ENDERECO', 'RESPONSAVEL.NOME', 'RESPONSAVEL.RG', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = ['Poderes Conferidos', 'Vedações Expressas', 'Vigência'];
