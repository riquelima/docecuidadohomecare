/**
 * B13 · Piloto — metadado do template LEGADO usado como origem da re-autoria
 * (categoria `plano_assistencial`, re-autoria manual conforme G-10.2 §6.1).
 * Conteúdo copiado do registro real da collection `templates` (banco vivo,
 * id `mxtxxlc22gmelee`, nome "Plano Assistencial de Home Care") — usado
 * SOMENTE para comparação estrutural no piloto (nunca importado pelo
 * template SDP em si, que é 100% `DocumentBuilder`).
 *
 * ACHADO REAL DO PILOTO: esta família de templates NÃO usa a convenção
 * `doc-section__band-title` (vista em Contrato/Proposta) — usa `<h2>`/`<h3>`
 * soltos com `style=` inline e `<div class="warning-box">`/`class="assinatura-block"`
 * fora do vocabulário `doc-*`. O extrator genérico do harness compartilhado
 * (`extrairEsqueletoLegado`) NÃO cobre esta convenção; este piloto usa um
 * extrator próprio (`extrairEsqueletoLegadoH2`, abaixo) — ver relatório final
 * §"ajustes necessários no pipeline".
 */
export const LEGADO_ID = 'mxtxxlc22gmelee';
export const LEGADO_NOME = 'Plano Assistencial de Home Care';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">PLANO ASSISTENCIAL DE HOME CARE</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Plano Assistencial de Home Care</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">Elaborado em {{DATA.HOJE}} · Enfermeiro(a): {{ENFERMEIRO.NOME}} · {{ENFERMEIRO.COREN}}</p>
<h2>1. Identificação do Paciente</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td><strong>{{PACIENTE.NOME}}</strong></td></tr>
  <tr><th>Data de Nascimento</th><td>{{PACIENTE.DATA_NASCIMENTO}} ({{PACIENTE.IDADE}})</td></tr>
  <tr><th>Sexo</th><td>{{PACIENTE.SEXO}}</td></tr>
  <tr><th>CPF</th><td>{{PACIENTE.CPF}}</td></tr>
  <tr><th>Endereço de Atendimento</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}} — {{RESPONSAVEL.TELEFONE}}</td></tr>
</table>
<h2>2. Diagnóstico e Condição Clínica</h2>
<table>
  <tr><th style="width:35%">Diagnóstico Principal</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Diagnósticos Secundários</th><td></td></tr>
  <tr><th>Estado Geral</th><td></td></tr>
  <tr><th>Grau de Dependência</th><td></td></tr>
  <tr><th>Médico Responsável</th><td></td></tr>
  <tr><th>Contato Médico</th><td></td></tr>
</table>
<h2>3. Equipe de Cuidados</h2>
<table>
  <tr><th style="width:35%">Enfermeiro(a) Responsável</th><td>{{ENFERMEIRO.NOME}} — {{ENFERMEIRO.COREN}}</td></tr>
  <tr><th>Cuidador(a) Titular</th><td>{{PROFISSIONAL.NOME}}</td></tr>
  <tr><th>Modalidade de Atendimento</th><td>{{CONTRATO.TIPO_SERVICO}}</td></tr>
  <tr><th>Carga Horária</th><td>{{CONTRATO.CARGA_HORARIA}}</td></tr>
</table>
<h2>4. Necessidades Identificadas</h2>
<table>
  <thead><tr><th>Área</th><th>Necessidade</th><th>Prioridade</th></tr></thead>
  <tbody>
    <tr><td>Higiene</td><td></td><td></td></tr>
    <tr><td>Alimentação</td><td></td><td></td></tr>
    <tr><td>Mobilidade</td><td></td><td></td></tr>
    <tr><td>Medicação</td><td></td><td></td></tr>
    <tr><td>Sinais Vitais</td><td></td><td></td></tr>
    <tr><td>Comunicação</td><td></td><td></td></tr>
    <tr><td>Segurança</td><td></td><td></td></tr>
    <tr><td>Emocional/Psicológico</td><td></td><td></td></tr>
  </tbody>
</table>
<h2>5. Intervenções Planejadas</h2>
<h3>5.1 Cuidados de Higiene e Conforto</h3>
<ul>
  <li>Banho de leito ou assistido conforme capacidade do paciente</li>
  <li>Higiene oral após refeições</li>
  <li>Troca de fraldas e cuidados perineais quando necessário</li>
  <li>Prevenção de lesões por pressão com mudança de decúbito a cada 2h</li>
  <li>Hidratação e cuidados com a pele</li>
</ul>
<h3>5.2 Alimentação e Hidratação</h3>
<ul>
  <li>Auxílio ou supervisão das refeições conforme orientação nutricional</li>
  <li>Controle de ingesta hídrica conforme prescrição</li>
  <li>Atenção à textura dos alimentos conforme necessidade</li>
</ul>
<h3>5.3 Mobilidade e Prevenção de Quedas</h3>
<ul>
  <li>Exercícios de mudança de decúbito e mobilização passiva</li>
  <li>Auxílio para deambulação e transferências</li>
  <li>Garantir ambiente seguro e sem obstáculos</li>
</ul>
<h3>5.4 Controle e Monitoramento</h3>
<ul>
  <li>Aferição de sinais vitais conforme prescrição</li>
  <li>Supervisão e registro da administração de medicamentos</li>
  <li>Observação e registro de alterações clínicas</li>
</ul>
<h2>6. Sinais de Alerta — Comunicar Imediatamente</h2>
<div class="warning-box">
  <ul>
    <li>Febre acima de 38°C</li>
    <li>Queda ou trauma</li>
    <li>Alteração de nível de consciência</li>
    <li>Dificuldade respiratória</li>
    <li>Dor intensa ou súbita</li>
    <li>Sangramento não habitual</li>
    <li>Recusa alimentar por mais de 24h</li>
    <li>Lesão de pele nova ou piora de lesão existente</li>
  </ul>
</div>
<h2>7. Comunicação com a Família</h2>
<p>Relatório mensal de evolução enviado até o dia 05 de cada mês. Contato de urgência disponível pelo telefone: <strong>{{EMPRESA.TELEFONE}}</strong>.</p>
<h2>8. Assinaturas</h2>
<div class="assinatura-block">
  <div class="assinatura-item"><div class="assinatura-linha"><strong>{{ENFERMEIRO.NOME}}</strong><br>Enfermeiro(a) Responsável<br>{{ENFERMEIRO.COREN}}</div></div>
  <div class="assinatura-item"><div class="assinatura-linha"><strong>{{RESPONSAVEL.NOME}}</strong><br>Responsável pelo Paciente<br>CPF: {{RESPONSAVEL.CPF}}</div></div>
</div>
<div class="doc-section" data-ds3="revisoes">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">✦</span><span class="doc-section__band-title">Histórico de Revisões</span></div></div>
<table class="doc-table doc-table--revisoes"><thead><tr><th>Versão</th><th>Data</th><th>Responsável</th><th>Alteração</th></tr></thead><tbody><tr><td>1.0</td><td>{{DATA.HOJE}}</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>Emissão inicial</td></tr></tbody></table>
</div>`;

/** Extrator específico para a convenção `<h2>` (esta família NÃO usa doc-section__band-title). */
export function extrairEsqueletoLegadoH2(html) {
  const titulosH2 = [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1].trim());
  const titulosH3 = [...html.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map((m) => m[1].trim());
  return { titulosH2, titulosH3 };
}

/** Placeholders legados referenciados no HTML acima (para conferência de cobertura no piloto). */
export const LEGADO_PLACEHOLDERS = [
  'SISTEMA.USUARIO_ATUAL', 'DATA.HOJE_EXTENSO', 'DATA.HOJE',
  'ENFERMEIRO.NOME', 'ENFERMEIRO.COREN',
  'PACIENTE.NOME', 'PACIENTE.DATA_NASCIMENTO', 'PACIENTE.IDADE', 'PACIENTE.SEXO', 'PACIENTE.CPF', 'PACIENTE.ENDERECO', 'PACIENTE.DIAGNOSTICO',
  'RESPONSAVEL.NOME', 'RESPONSAVEL.TELEFONE', 'RESPONSAVEL.CPF',
  'PROFISSIONAL.NOME', 'CONTRATO.TIPO_SERVICO', 'CONTRATO.CARGA_HORARIA',
  'EMPRESA.TELEFONE',
];

/** Títulos das 8 seções numeradas (1..8) — usados na comparação estrutural. */
export const LEGADO_TITULOS_SECOES = [
  '1. Identificação do Paciente', '2. Diagnóstico e Condição Clínica', '3. Equipe de Cuidados',
  '4. Necessidades Identificadas', '5. Intervenções Planejadas', '6. Sinais de Alerta — Comunicar Imediatamente',
  '7. Comunicação com a Família', '8. Assinaturas',
];

/** Títulos das 4 subseções de "5. Intervenções Planejadas". */
export const LEGADO_TITULOS_SUBSECOES_INTERVENCOES = [
  '5.1 Cuidados de Higiene e Conforto', '5.2 Alimentação e Hidratação',
  '5.3 Mobilidade e Prevenção de Quedas', '5.4 Controle e Monitoramento',
];
