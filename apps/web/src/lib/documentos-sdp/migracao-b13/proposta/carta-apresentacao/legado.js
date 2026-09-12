/**
 * B13 · Fase 3 (Batch 2 — Proposta) — metadado do template LEGADO usado como
 * origem da re-autoria (categoria `proposta`, re-autoria manual conforme
 * G-10.2 §6.1). Conteúdo copiado do registro real da collection `templates`
 * (banco vivo, id `l2dbueh1cilxr9d`, nome "Carta de Apresentação") — usado
 * SOMENTE para comparação estrutural (nunca importado pelo template SDP em
 * si, que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'l2dbueh1cilxr9d';
export const LEGADO_NOME = 'Carta de Apresentação';
export const LEGADO_CATEGORIA = 'proposta';

export const LEGADO_HTML = `<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Carta de Apresentação</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<p style="text-align:right;color:#6b7280;font-size:12px;">Ribeirão Preto/SP, {{DATA.HOJE_EXTENSO}}.</p>

<p style="margin-top:24px;"><strong>Ilmo(a). Sr(a). {{RESPONSAVEL.NOME}}</strong></p>
<p>Responsável pelo(a) paciente <strong>{{PACIENTE.NOME}}</strong></p>

<h1 style="font-size:18px;font-weight:700;margin-top:32px;margin-bottom:16px;">CARTA DE APRESENTAÇÃO</h1>


<p>É com muito prazer que nos apresentamos. A <strong>{{EMPRESA.NOME_FANTASIA}}</strong> é uma empresa especializada em Home Care, dedicada à prestação de serviços de cuidados domiciliares de alta qualidade, com foco na dignidade, conforto e bem-estar do paciente e da família.</p>

<p>Atuamos com uma equipe multidisciplinar de profissionais qualificados — técnicos em enfermagem, auxiliares de cuidador, enfermeiros e gestores de caso — todos devidamente registrados e capacitados para atendimento humanizado.</p>

<h2>Nossos Diferenciais</h2>
<ul>
  <li><strong>Profissionais selecionados e treinados</strong> com rigoroso processo de contratação</li>
  <li><strong>Gestão de escalas e coberturas</strong> garantindo continuidade do atendimento 24/7</li>
  <li><strong>Coordenação de enfermagem</strong> com acompanhamento técnico especializado</li>
  <li><strong>Relatórios mensais</strong> de evolução do paciente para a família</li>
  <li><strong>Suporte permanente</strong> à família via WhatsApp e telefone</li>
  <li><strong>Plano Assistencial individualizado</strong> desenvolvido por enfermeira responsável</li>
</ul>

<h2>Nossa Missão</h2>
<p>Proporcionar ao paciente o melhor cuidado possível no conforto do lar, enquanto oferecemos à família a tranquilidade de saber que seu familiar está sendo atendido com carinho, competência e responsabilidade.</p>

<h2>Próximos Passos</h2>
<p>Estamos à disposição para agendar uma visita de avaliação sem custo, na qual nossa enfermeira responsável conhecerá o paciente, avaliará as necessidades e elaborará um Plano Assistencial personalizado com a melhor proposta de atendimento.</p>

<p style="margin-top:32px;">Contamos com a sua confiança e aguardamos o contato.</p>

<div class="assinatura-block" style="margin-top:48px;">
  <div class="assinatura-item">
    <div class="assinatura-linha">{{EMPRESA.NOME_FANTASIA}}<br><span style="font-size:11px;color:#6b7280;">Equipe Comercial</span></div>
  </div>
</div>

<p style="margin-top:32px;font-size:12px;color:#6b7280;">
  <strong>{{EMPRESA.TELEFONE}}</strong> · {{EMPRESA.EMAIL}} · {{EMPRESA.SITE}}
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
  'DATA.HOJE', 'DATA.HOJE_EXTENSO', 'EMPRESA.EMAIL', 'EMPRESA.NOME_FANTASIA', 'EMPRESA.SITE', 'EMPRESA.TELEFONE',
  'PACIENTE.NOME', 'RESPONSAVEL.NOME', 'SISTEMA.USUARIO_ATUAL',
];

/** Títulos das seções (extraídos de `<h2>` real) — usados na comparação estrutural. */
export const LEGADO_TITULOS_CLAUSULAS = ['Nossos Diferenciais', 'Nossa Missão', 'Próximos Passos'];
