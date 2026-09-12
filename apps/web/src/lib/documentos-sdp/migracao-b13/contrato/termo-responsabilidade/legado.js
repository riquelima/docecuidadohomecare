/**
 * B13 · Fase 3 (Batch 1 — Contrato) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `contrato`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `aeegniba6fr9edt`, nome "Termo de Responsabilidade") —
 * usado SOMENTE para comparação estrutural (nunca importado pelo template
 * SDP em si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'aeegniba6fr9edt';
export const LEGADO_NOME = 'Termo de Responsabilidade';
export const LEGADO_CATEGORIA = 'contrato';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">TERMO DE RESPONSABILIDADE</h1>


<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Termo de Responsabilidade</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:13px;margin-bottom:32px;">Serviços de Home Care — Doce Cuidado</p>

<p>Eu, <strong>{{RESPONSAVEL.NOME}}</strong>, portador(a) do CPF n.º <strong>{{RESPONSAVEL.CPF}}</strong>, RG n.º <strong>{{RESPONSAVEL.RG}}</strong>, na qualidade de <strong>{{RESPONSAVEL.PARENTESCO}}</strong> do(a) paciente <strong>{{PACIENTE.NOME}}</strong>, declaro e assumo as seguintes responsabilidades perante a <strong>{{EMPRESA.NOME_FANTASIA}}</strong>:</p>

<h2>I. Responsabilidades do Declarante</h2>
<ol>
  <li style="margin-bottom:8px;">Fornecer informações verdadeiras e completas sobre o estado de saúde, histórico médico, medicamentos em uso e condições gerais do paciente;</li>
  <li style="margin-bottom:8px;">Disponibilizar ambiente adequado, seguro e com as condições mínimas necessárias para a prestação dos cuidados domiciliares;</li>
  <li style="margin-bottom:8px;">Assegurar o fornecimento de materiais, equipamentos e medicamentos prescritos para o atendimento do paciente;</li>
  <li style="margin-bottom:8px;">Informar imediatamente a equipe coordenadora sobre quaisquer intercorrências, alterações no estado de saúde ou mudanças relevantes;</li>
  <li style="margin-bottom:8px;">Tratar com respeito e cordialidade todos os profissionais escalados para o atendimento do paciente;</li>
  <li style="margin-bottom:8px;">Não solicitar aos profissionais de cuidado a realização de tarefas alheias ao escopo contratado;</li>
  <li style="margin-bottom:8px;">Realizar os pagamentos nas datas acordadas em contrato;</li>
  <li style="margin-bottom:8px;">Comunicar com antecedência mínima de 48 horas sobre ausências, viagens ou alterações na rotina que impactem o atendimento.</li>
</ol>

<h2>II. Ciência sobre os Profissionais</h2>
<p>Declaro estar ciente de que os profissionais indicados pela <strong>{{EMPRESA.NOME_FANTASIA}}</strong> são trabalhadores autônomos/parceiros, não existindo vínculo empregatício entre estes e a família, bem como que a contratação direta de qualquer profissional indicado constitui infração contratual sujeita às penalidades previstas.</p>

<h2>III. Autorização para Emergências</h2>
<p>Em caso de emergência médica e na impossibilidade de contato imediato com o responsável, autorizo os profissionais de cuidado a acionar o SAMU (192) ou Corpo de Bombeiros (193) e a tomar as providências de primeiros socorros necessárias.</p>

<h2>IV. Autorização de Imagem</h2>
<p>Autorizo o uso de imagens e vídeos do(a) paciente para fins exclusivamente institucionais da <strong>{{EMPRESA.NOME_FANTASIA}}</strong>, conforme política de privacidade da empresa e em conformidade com a LGPD (Lei n.º 13.709/2018).</p>

<p style="text-align:center;margin-top:32px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<div class="assinatura-block" style="margin-top:40px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{RESPONSAVEL.NOME}}<br><span style="font-size:11px;color:#6b7280;">CPF: {{RESPONSAVEL.CPF}} · {{RESPONSAVEL.PARENTESCO}}<br>Declarante / Responsável</span></div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Testemunha Institucional</span></div>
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

/** Placeholders legados referenciados no HTML acima (para conferência de cobertura no lote). */
export const LEGADO_PLACEHOLDERS = [
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.NOME_FANTASIA',
  'PACIENTE.NOME', 'RESPONSAVEL.CPF', 'RESPONSAVEL.NOME', 'RESPONSAVEL.PARENTESCO', 'RESPONSAVEL.RG', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = [
  'I. Responsabilidades do Declarante', 'II. Ciência sobre os Profissionais',
  'III. Autorização para Emergências', 'IV. Autorização de Imagem',
];
