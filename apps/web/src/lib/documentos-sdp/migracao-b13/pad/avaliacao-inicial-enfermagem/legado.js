/**
 * B13 · Fase 3 (Batch 3 — Plano Assistencial/PAD) — metadado do template
 * LEGADO usado como origem da re-autoria (categoria `plano_assistencial`,
 * re-autoria manual conforme G-10.2 §6.1). Conteúdo copiado do registro real
 * da collection `templates` (banco vivo, id `v8w7npqq6h810cn`, nome
 * "Avaliação Inicial de Enfermagem") — usado SOMENTE para comparação
 * estrutural (nunca importado pelo template SDP em si, que é 100%
 * `DocumentBuilder`). Convenção `<h2>` solta (não `doc-section__band-title`),
 * mesma família do piloto `plano-assistencial` (ver B13_PILOTO_RELATORIO.md §3).
 */
export const LEGADO_ID = 'v8w7npqq6h810cn';
export const LEGADO_NOME = 'Avaliação Inicial de Enfermagem';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">AVALIAÇÃO INICIAL DE ENFERMAGEM</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Avaliação Inicial de Enfermagem</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">Data: {{DATA.HOJE}} · Enfermeiro(a): {{ENFERMEIRO.NOME}} · {{ENFERMEIRO.COREN}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td>{{PACIENTE.NOME}}</td></tr>
  <tr><th>Data de Nascimento</th><td>{{PACIENTE.DATA_NASCIMENTO}} ({{PACIENTE.IDADE}})</td></tr>
  <tr><th>Sexo</th><td>{{PACIENTE.SEXO}}</td></tr>
  <tr><th>Endereço</th><td>{{PACIENTE.ENDERECO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}} — {{RESPONSAVEL.TELEFONE}}</td></tr>
</table>
<h2>2. Diagnóstico e Histórico</h2>
<table>
  <tr><th style="width:35%">Diagnóstico Principal</th><td>{{PACIENTE.DIAGNOSTICO}}</td></tr>
  <tr><th>Diagnósticos Associados</th><td></td></tr>
  <tr><th>Medicamentos em Uso</th><td></td></tr>
  <tr><th>Alergias</th><td></td></tr>
  <tr><th>Internações Anteriores</th><td></td></tr>
  <tr><th>Cirurgias</th><td></td></tr>
</table>
<h2>3. Avaliação Física</h2>
<table>
  <thead><tr><th>Parâmetro</th><th>Resultado</th><th>Observação</th></tr></thead>
  <tbody>
    <tr><td>Pressão Arterial</td><td></td><td></td></tr>
    <tr><td>Frequência Cardíaca</td><td></td><td></td></tr>
    <tr><td>Frequência Respiratória</td><td></td><td></td></tr>
    <tr><td>Temperatura</td><td></td><td></td></tr>
    <tr><td>Saturação O₂</td><td></td><td></td></tr>
    <tr><td>Glicemia (se aplicável)</td><td></td><td></td></tr>
    <tr><td>Peso</td><td></td><td></td></tr>
    <tr><td>Altura</td><td></td><td></td></tr>
    <tr><td>IMC</td><td></td><td></td></tr>
  </tbody>
</table>
<h2>4. Avaliação Funcional</h2>
<table>
  <thead><tr><th>Atividade</th><th>Independente</th><th>Assistido</th><th>Dependente</th></tr></thead>
  <tbody>
    <tr><td>Higiene pessoal</td><td></td><td></td><td></td></tr>
    <tr><td>Banho</td><td></td><td></td><td></td></tr>
    <tr><td>Vestuário</td><td></td><td></td><td></td></tr>
    <tr><td>Alimentação</td><td></td><td></td><td></td></tr>
    <tr><td>Deambulação</td><td></td><td></td><td></td></tr>
    <tr><td>Transferência</td><td></td><td></td><td></td></tr>
    <tr><td>Controle esfincteriano</td><td></td><td></td><td></td></tr>
    <tr><td>Comunicação</td><td></td><td></td><td></td></tr>
  </tbody>
</table>
<h2>5. Avaliação do Ambiente Domiciliar</h2>
<table>
  <tr><th style="width:35%">Condições do domicílio</th><td>( ) Adequado ( ) Necessita adaptação</td></tr>
  <tr><th>Risco de queda</th><td>( ) Baixo ( ) Moderado ( ) Alto</td></tr>
  <tr><th>Adaptações necessárias</th><td></td></tr>
  <tr><th>Cuidador familiar treinado</th><td>( ) Sim ( ) Não</td></tr>
</table>
<h2>6. Parecer de Enfermagem e Plano</h2>
<p>[Registrar parecer, orientações fornecidas à família e plano de cuidados proposto]</p>
<div class="assinatura-block" style="margin-top:48px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{ENFERMEIRO.NOME}}</strong><br>
      {{ENFERMEIRO.COREN}}
    </div>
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

/** Extrator específico para a convenção `<h2>` (esta família NÃO usa doc-section__band-title). */
export function extrairEsqueletoLegadoH2(html) {
  const titulosH2 = [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1].trim());
  return { titulosH2 };
}

/** Placeholders legados referenciados no HTML acima (para conferência de cobertura no lote). */
export const LEGADO_PLACEHOLDERS = [
  'SISTEMA.USUARIO_ATUAL', 'DATA.HOJE_EXTENSO', 'DATA.HOJE',
  'ENFERMEIRO.NOME', 'ENFERMEIRO.COREN',
  'PACIENTE.NOME', 'PACIENTE.DATA_NASCIMENTO', 'PACIENTE.IDADE', 'PACIENTE.SEXO', 'PACIENTE.ENDERECO', 'PACIENTE.DIAGNOSTICO',
  'RESPONSAVEL.NOME', 'RESPONSAVEL.TELEFONE',
];

/** Títulos das 6 seções numeradas (1..6) — usados na comparação estrutural. */
export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Diagnóstico e Histórico', '3. Avaliação Física',
  '4. Avaliação Funcional', '5. Avaliação do Ambiente Domiciliar', '6. Parecer de Enfermagem e Plano',
];
