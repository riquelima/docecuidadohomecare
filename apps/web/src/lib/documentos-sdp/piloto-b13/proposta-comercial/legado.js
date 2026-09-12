/**
 * B13 · Piloto — metadado do template LEGADO usado como origem da re-autoria
 * (categoria `proposta`, re-autoria manual conforme G-10.2 §6.1). Conteúdo
 * copiado do registro real da collection `templates` (banco vivo, id
 * `qaqoneg2mx30eyk`, nome "Proposta Comercial") — usado SOMENTE para
 * comparação estrutural no piloto (nunca importado pelo template SDP em si,
 * que é 100% `DocumentBuilder`).
 */
export const LEGADO_ID = 'qaqoneg2mx30eyk';
export const LEGADO_NOME = 'Proposta Comercial';
export const LEGADO_CATEGORIA = 'proposta';

export const LEGADO_HTML = `<h1 class="doc-title">Proposta Comercial</h1>
<p class="doc-subtitle">Atendimento domiciliar individualizado — {{PROPOSTA.NUMERO}}</p>
<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr><th>Documento</th><th>Versão</th><th>Classificação</th><th>Responsável</th><th>Emissão</th></tr></thead><tbody><tr><td>Proposta Comercial</td><td>1.0</td><td>Uso Interno</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>{{DATA.HOJE_EXTENSO}}</td></tr></tbody></table>
<table class="doc-5w2h">
  <tr><th>Número</th><td>{{PROPOSTA.NUMERO}}</td><th>Emissão</th><td>{{PROPOSTA.DATA_EMISSAO}}</td></tr>
  <tr><th>Validade</th><td>{{PROPOSTA.VALIDADE}}</td><th>Início Previsto</th><td>{{PROPOSTA.INICIO_PREVISTO_ATENDIMENTO}}</td></tr>
</table>
<div class="doc-section"><div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">1</span><span class="doc-section__band-title">Sobre a Doce Cuidado Home Care</span></div></div>
<p class="doc-text">Na Doce Cuidado Home Care, oferecemos atendimento domiciliar com dedicação e acolhimento.</p>
<ul><li>Gerenciamento e administração correta de medicamentos</li><li>Presença constante e companhia afetuosa</li><li>Cuidados com a higiene pessoal e bem-estar</li><li>Manutenção e organização do espaço do paciente</li><li>Acompanhamento em exames, consultas médicas e internações</li><li>Suporte à locomoção e mudanças de posição</li><li>Apoio e orientação aos familiares</li><li>Promoção de atividades recreativas e sociais</li></ul>
</div>
<div class="doc-section"><div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">2</span><span class="doc-section__band-title">Dados do Cliente</span></div></div>
<table class="doc-table doc-table--cadastro"><tbody>
<tr><td>Cliente</td><td>{{PROPOSTA.CLIENTE}}</td></tr>
<tr><td>Paciente</td><td>{{PROPOSTA.PACIENTE}}</td></tr>
<tr><td>Responsável Financeiro</td><td>{{PROPOSTA.RESPONSAVEL_FINANCEIRO}}</td></tr>
<tr><td>Telefone</td><td>{{PROPOSTA.TELEFONE_FINANCEIRO}}</td></tr>
<tr><td>E-mail</td><td>{{PROPOSTA.EMAIL_FINANCEIRO}}</td></tr>
</tbody></table>
</div>
<div class="doc-section"><div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">3</span><span class="doc-section__band-title">Serviço e Precificação</span></div></div>
<table class="doc-table doc-table--operacional"><thead><tr><th>Descrição</th><th>Periodicidade</th><th>Plantões</th><th>Valor Mensal</th></tr></thead>
<tbody><tr><td>Atendimento domiciliar — {{PROPOSTA.TIPO_ATENDIMENTO}}</td><td>{{PROPOSTA.PERIODICIDADE}}</td><td>{{PROPOSTA.QUANTIDADE_PLANTOES}}</td><td>{{PROPOSTA.VALOR_MENSAL_FORMATADO}}</td></tr></tbody></table>
<div class="doc-callout doc-callout--obs"><span class="doc-callout__label">Valor Total da Proposta</span>{{PROPOSTA.VALOR_TOTAL_FORMATADO}}</div>
</div>
<div class="doc-section"><div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">4</span><span class="doc-section__band-title">Condições Comerciais</span></div></div>
<table class="doc-table doc-table--cadastro"><tbody>
<tr><td>Proposta válida até</td><td>{{PROPOSTA.VALIDADE}}</td></tr>
<tr><td>Forma de pagamento</td><td>Transferência bancária, PIX ou outro meio previamente acordado</td></tr>
<tr><td>Adiantamento</td><td>50% do valor no primeiro mês de atendimento</td></tr>
</tbody></table>
<p class="doc-caption">Observações adicionais: {{PROPOSTA.OBSERVACOES}}</p>
</div>
<div class="doc-section"><div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">5</span><span class="doc-section__band-title">Aceite</span></div></div>
<div class="doc-signatures">
<div class="doc-signature"><div class="doc-signature__name">{{PROPOSTA.RESPONSAVEL_FINANCEIRO}}</div><div class="doc-signature__role">Cliente / Responsável Financeiro</div></div>
<div class="doc-signature"><div class="doc-signature__name">{{EMPRESA.RESPONSAVEL}}</div><div class="doc-signature__role">{{EMPRESA.NOME_FANTASIA}}</div></div>
</div>
</div>
<p class="doc-caption">{{EMPRESA.NOME_FANTASIA}} — Proposta gerada em {{DATA.HOJE}} pelo Sistema Salutis Care OS. CNPJ {{EMPRESA.CNPJ}}.</p>
<div class="doc-section" data-ds3="revisoes"><div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">✦</span><span class="doc-section__band-title">Histórico de Revisões</span></div></div>
<table class="doc-table doc-table--revisoes"><thead><tr><th>Versão</th><th>Data</th><th>Responsável</th><th>Alteração</th></tr></thead><tbody><tr><td>1.0</td><td>{{DATA.HOJE}}</td><td>{{SISTEMA.USUARIO_ATUAL}}</td><td>Emissão inicial</td></tr></tbody></table>
</div>`;

/** Placeholders legados referenciados no HTML acima (para conferência de cobertura no piloto). */
export const LEGADO_PLACEHOLDERS = [
  'SISTEMA.USUARIO_ATUAL', 'DATA.HOJE_EXTENSO', 'DATA.HOJE',
  'PROPOSTA.NUMERO', 'PROPOSTA.DATA_EMISSAO', 'PROPOSTA.VALIDADE', 'PROPOSTA.INICIO_PREVISTO_ATENDIMENTO',
  'PROPOSTA.CLIENTE', 'PROPOSTA.PACIENTE', 'PROPOSTA.RESPONSAVEL_FINANCEIRO', 'PROPOSTA.TELEFONE_FINANCEIRO', 'PROPOSTA.EMAIL_FINANCEIRO',
  'PROPOSTA.TIPO_ATENDIMENTO', 'PROPOSTA.PERIODICIDADE', 'PROPOSTA.QUANTIDADE_PLANTOES', 'PROPOSTA.VALOR_MENSAL_FORMATADO', 'PROPOSTA.VALOR_TOTAL_FORMATADO',
  'PROPOSTA.OBSERVACOES',
  'EMPRESA.RESPONSAVEL', 'EMPRESA.NOME_FANTASIA', 'EMPRESA.CNPJ',
];

/** Títulos das 5 seções numeradas (1..5) — usados na comparação estrutural. */
export const LEGADO_TITULOS_SECOES = [
  'Sobre a Doce Cuidado Home Care', 'Dados do Cliente', 'Serviço e Precificação',
  'Condições Comerciais', 'Aceite',
];
