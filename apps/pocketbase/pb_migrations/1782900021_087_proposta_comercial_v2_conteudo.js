/// <reference path="../pb_data/types.d.ts" />
// Migration 087 — TASK-CRM-008: reescreve o `conteudo` do template "Proposta
// Comercial" no Design System v2 (migration 085), com conteúdo
// enriquecido/profissionalizado a partir do modelo real usado hoje pela
// equipe comercial (Orcamento_101_Francine.docx, enviado pelo usuário) —
// texto institucional, lista de cuidados prestados e blocos de identificação
// e precificação.
//
// Placeholders usados — todos confirmados existentes após a correção do
// namespace PROPOSTA em documentContextBuilder.js (mesma sprint, sem essa
// correção {{PROPOSTA.*}} sempre resolvia vazio):
//   {{PROPOSTA.NUMERO}}, {{PROPOSTA.DATA_EMISSAO}}, {{PROPOSTA.VALIDADE}},
//   {{PROPOSTA.CLIENTE}}, {{PROPOSTA.PACIENTE}}, {{PROPOSTA.RESPONSAVEL_FINANCEIRO}},
//   {{PROPOSTA.TELEFONE_FINANCEIRO}}, {{PROPOSTA.EMAIL_FINANCEIRO}},
//   {{PROPOSTA.TIPO_ATENDIMENTO}}, {{PROPOSTA.PERIODICIDADE}}, {{PROPOSTA.QUANTIDADE_PLANTOES}},
//   {{PROPOSTA.VALOR_MENSAL_FORMATADO}}, {{PROPOSTA.VALOR_TOTAL_FORMATADO}},
//   {{PROPOSTA.INICIO_PREVISTO_ATENDIMENTO}}, {{PROPOSTA.OBSERVACOES}},
//   {{EMPRESA.*}} (corrigido), {{DATA.*}}, {{SISTEMA.*}}.
//
// Nenhum <div> estrutural solto no corpo — só table/h1-h3/p/ul, sobrevive ao
// round-trip do editor TipTap (Document Studio).
migrate((app) => {
  const CONTEUDO_PROPOSTA = `<h1 class="doc-title">Proposta Comercial</h1>
<p class="doc-subtitle">Atendimento domiciliar individualizado — {{PROPOSTA.NUMERO}}</p>

<table class="doc-5w2h">
  <tr><th>Número</th><td>{{PROPOSTA.NUMERO}}</td><th>Emissão</th><td>{{PROPOSTA.DATA_EMISSAO}}</td></tr>
  <tr><th>Validade</th><td>{{PROPOSTA.VALIDADE}}</td><th>Início Previsto</th><td>{{PROPOSTA.INICIO_PREVISTO_ATENDIMENTO}}</td></tr>
</table>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">1</span><span class="doc-section__band-title">Sobre a Doce Cuidado Home Care</span></div></div>
<p class="doc-text">Na <strong>Doce Cuidado Home Care</strong>, oferecemos atendimento domiciliar com dedicação e acolhimento, por meio de equipe especializada e disponível 24 horas por dia. Nossos serviços são planejados de forma individualizada, considerando as particularidades, rotinas e necessidades de cada paciente e de seus familiares.</p>
<p class="doc-text">Selecionamos cuidadosamente nossos profissionais, de acordo com o perfil e as expectativas da família. Todos são treinados, capacitados e devidamente registrados, garantindo um cuidado seguro e humanizado no dia a dia. O acompanhamento contínuo é feito por nossa equipe de enfermagem, que supervisiona as atividades dos cuidadores e monitora de perto o estado de saúde dos pacientes.</p>
<p class="doc-text" style="margin-bottom:1.4mm"><strong>Entre os principais cuidados prestados, estão:</strong></p>
<ul style="margin:0 0 4mm 5mm;padding:0;font-size:9.4pt;line-height:1.7">
  <li>Gerenciamento e administração correta de medicamentos</li>
  <li>Presença constante e companhia afetuosa</li>
  <li>Cuidados com a higiene pessoal e bem-estar</li>
  <li>Manutenção e organização do espaço do paciente</li>
  <li>Acompanhamento em exames, consultas médicas e internações</li>
  <li>Suporte à locomoção e mudanças de posição</li>
  <li>Apoio e orientação aos familiares</li>
  <li>Promoção de atividades recreativas e sociais</li>
</ul>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">2</span><span class="doc-section__band-title">Dados do Cliente</span></div></div>
<table class="doc-table doc-table--cadastro">
  <tbody>
    <tr><td>Cliente</td><td>{{PROPOSTA.CLIENTE}}</td></tr>
    <tr><td>Paciente</td><td>{{PROPOSTA.PACIENTE}}</td></tr>
    <tr><td>Responsável Financeiro</td><td>{{PROPOSTA.RESPONSAVEL_FINANCEIRO}}</td></tr>
    <tr><td>Telefone</td><td>{{PROPOSTA.TELEFONE_FINANCEIRO}}</td></tr>
    <tr><td>E-mail</td><td>{{PROPOSTA.EMAIL_FINANCEIRO}}</td></tr>
  </tbody>
</table>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">3</span><span class="doc-section__band-title">Serviço e Precificação</span></div></div>
<table class="doc-table doc-table--operacional">
  <thead><tr><th>Descrição</th><th style="width:20%">Periodicidade</th><th style="width:16%">Plantões</th><th style="width:22%">Valor Mensal</th></tr></thead>
  <tbody>
    <tr><td>Atendimento domiciliar — {{PROPOSTA.TIPO_ATENDIMENTO}}</td><td>{{PROPOSTA.PERIODICIDADE}}</td><td>{{PROPOSTA.QUANTIDADE_PLANTOES}}</td><td><strong>{{PROPOSTA.VALOR_MENSAL_FORMATADO}}</strong></td></tr>
  </tbody>
</table>
<div class="doc-callout doc-callout--obs">
  <span class="doc-callout__label">Valor Total da Proposta</span>
  <strong style="font-size:11pt">{{PROPOSTA.VALOR_TOTAL_FORMATADO}}</strong>
</div>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">4</span><span class="doc-section__band-title">Condições Comerciais</span></div></div>
<table class="doc-table doc-table--cadastro">
  <tbody>
    <tr><td>Proposta válida até</td><td>{{PROPOSTA.VALIDADE}}</td></tr>
    <tr><td>Forma de pagamento</td><td>Transferência bancária, PIX ou outro meio previamente acordado</td></tr>
    <tr><td>Adiantamento</td><td>50% (cinquenta por cento) do valor no primeiro mês de atendimento</td></tr>
  </tbody>
</table>
<p class="doc-caption">Observações adicionais: {{PROPOSTA.OBSERVACOES}}</p>
</div>

<div class="doc-section">
<div class="doc-section__band"><div class="doc-section__band-inner"><span class="doc-section__number">5</span><span class="doc-section__band-title">Aceite</span></div></div>
<div class="doc-signatures">
  <div class="doc-signature"><div class="doc-signature__name">{{PROPOSTA.RESPONSAVEL_FINANCEIRO}}</div><div class="doc-signature__role">Cliente / Responsável Financeiro</div></div>
  <div class="doc-signature"><div class="doc-signature__name">{{EMPRESA.RESPONSAVEL}}</div><div class="doc-signature__role">{{EMPRESA.NOME_FANTASIA}}</div></div>
</div>
</div>

<p class="doc-caption">{{EMPRESA.NOME_FANTASIA}} — Proposta gerada em {{DATA.HOJE}} pelo Sistema Salutis Care OS. CNPJ {{EMPRESA.CNPJ}}.</p>`;

  try {
    const templates = app.findRecordsByFilter('templates', `nome = "Proposta Comercial"`, '-created', 1, 0);
    if (templates && templates.length > 0) {
      const tpl = templates[0];
      tpl.set('conteudo', CONTEUDO_PROPOSTA);
      app.save(tpl);
      console.log('[087] ✓ Template "Proposta Comercial" atualizado para Design System v2.');
    } else {
      console.warn('[087] ⚠ Template "Proposta Comercial" não encontrado.');
    }
  } catch (e) {
    console.error('[087] Erro ao atualizar template:', e.message);
  }
}, (app) => {
  console.log('[087] Rollback não restaura conteúdo anterior — ver histórico em template_versoes se necessário.');
});
