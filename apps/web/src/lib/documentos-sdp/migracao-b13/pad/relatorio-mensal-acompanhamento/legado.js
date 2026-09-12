/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - metadado do template
 * LEGADO (categoria `plano_assistencial`, re-autoria manual G-10.2 par.6.1).
 * Conteudo copiado do registro real (banco vivo, id `66yhvt060dmjn2x`, nome
 * "Relatório Mensal de Acompanhamento") — usado SOMENTE para comparação
 * estrutural.
 */
export const LEGADO_ID = '66yhvt060dmjn2x';
export const LEGADO_NOME = 'Relatório Mensal de Acompanhamento';
export const LEGADO_CATEGORIA = 'plano_assistencial';

export const LEGADO_HTML = `<h1 style="text-align:center;font-size:18px;font-weight:700;margin-bottom:4px;">RELATÓRIO MENSAL DE ACOMPANHAMENTO</h1>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Relatório Mensal de Acompanhamento</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:center;color:#6b7280;font-size:12px;margin-bottom:32px;">Referência: {{DATA.MES_ANO}} · Paciente: {{PACIENTE.NOME}}</p>
<h2>1. Identificação</h2>
<table>
  <tr><th style="width:35%">Paciente</th><td><strong>{{PACIENTE.NOME}}</strong></td></tr>
  <tr><th>Período</th><td>{{DATA.MES_ANO}}</td></tr>
  <tr><th>Modalidade</th><td>{{CONTRATO.TIPO_SERVICO}}</td></tr>
  <tr><th>Responsável</th><td>{{RESPONSAVEL.NOME}}</td></tr>
  <tr><th>Enfermeiro(a)</th><td>{{ENFERMEIRO.NOME}} — {{ENFERMEIRO.COREN}}</td></tr>
  <tr><th>Cuidador(a)</th><td>{{PROFISSIONAL.NOME}}</td></tr>
</table>
<h2>2. Evolução Clínica no Período</h2>
<p>[Descrever a evolução geral do paciente no mês, comparando com o período anterior]</p>
<h2>3. Intercorrências</h2>
<p>[Registrar todas as intercorrências do mês — quedas, hospitalizações, alterações clínicas, etc. Se nenhuma: "Não foram registradas intercorrências no período."]</p>
<h2>4. Controle de Sinais Vitais — Médias do Período</h2>
<table>
  <thead><tr><th>Parâmetro</th><th>Média</th><th>Mínimo</th><th>Máximo</th><th>Observações</th></tr></thead>
  <tbody>
    <tr><td>Pressão Arterial</td><td></td><td></td><td></td><td></td></tr>
    <tr><td>Frequência Cardíaca</td><td></td><td></td><td></td><td></td></tr>
    <tr><td>Temperatura</td><td></td><td></td><td></td><td></td></tr>
    <tr><td>Saturação O₂</td><td></td><td></td><td></td><td></td></tr>
  </tbody>
</table>
<h2>5. Aderência ao Plano Assistencial</h2>
<table>
  <thead><tr><th>Item</th><th>Aderência</th><th>Observação</th></tr></thead>
  <tbody>
    <tr><td>Higiene e conforto</td><td>( ) Total ( ) Parcial</td><td></td></tr>
    <tr><td>Alimentação</td><td>( ) Total ( ) Parcial</td><td></td></tr>
    <tr><td>Medicação</td><td>( ) Total ( ) Parcial</td><td></td></tr>
    <tr><td>Exercícios/mobilidade</td><td>( ) Total ( ) Parcial</td><td></td></tr>
  </tbody>
</table>
<h2>6. Avaliação de Enfermagem</h2>
<p>[Parecer da coordenação de enfermagem sobre a evolução do paciente, qualidade do cuidado e recomendações]</p>
<h2>7. Recomendações para o Próximo Período</h2>
<p>[Orientações e metas para o mês seguinte]</p>
<div class="assinatura-block">
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{ENFERMEIRO.NOME}}</strong><br>
      Coordenação de Enfermagem<br>
      {{ENFERMEIRO.COREN}}
    </div>
  </div>
  <div class="assinatura-item">
    <div class="assinatura-linha">
      <strong>{{RESPONSAVEL.NOME}}</strong><br>
      Responsável pelo Paciente<br>
      Data: ___/___/______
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

export function extrairEsqueletoLegadoH2(html) {
  const titulosH2 = [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1].trim());
  return { titulosH2 };
}

export const LEGADO_PLACEHOLDERS = [
  'SISTEMA.USUARIO_ATUAL', 'DATA.HOJE_EXTENSO', 'DATA.HOJE', 'DATA.MES_ANO',
  'PACIENTE.NOME', 'CONTRATO.TIPO_SERVICO', 'RESPONSAVEL.NOME',
  'ENFERMEIRO.NOME', 'ENFERMEIRO.COREN', 'PROFISSIONAL.NOME',
];

export const LEGADO_TITULOS_SECOES = [
  '1. Identificação', '2. Evolução Clínica no Período', '3. Intercorrências',
  '4. Controle de Sinais Vitais — Médias do Período', '5. Aderência ao Plano Assistencial',
  '6. Avaliação de Enfermagem', '7. Recomendações para o Próximo Período',
];
