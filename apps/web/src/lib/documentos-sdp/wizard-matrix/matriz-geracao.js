/**
 * matriz-geracao.js — Matriz Central do Gerador de Documentos (FASE 0)
 *
 * SDP-PO-013 (2026-08-31) — entregável da FASE 0 do "MASTER PROMPT —
 * CONSOLIDAÇÃO COMPLETA DO GERADOR DE DOCUMENTOS", aprovado pelo PO.
 *
 * Responsabilidade EXCLUSIVA deste arquivo: ser a ÚNICA fonte de verdade
 * sobre "qual origem (Contrato/Proposta/Profissional/Paciente/Financeiro/Em
 * branco) cada um dos 55 modelos publicados no Template Registry pertence,
 * de onde vêm os dados automáticos, quais campos manuais o Wizard precisa
 * pedir, e se o modelo já está com um seletor dedicado implementado ou
 * ainda só é gerável via 'Em branco'". Substitui os filtros espalhados
 * `templatesAtivos.filter(t => t.categoria === 'contrato' | 'proposta')`
 * que existiam em `GerarDocumentoWizard.jsx`.
 *
 * NÃO faz: chamadas de rede, regra de negócio, validação de geração. É
 * dado estático — puro, sem I/O — para o Wizard (e futuras Fases 1-3)
 * consultarem.
 *
 * ── Proveniência dos dados (nada aqui foi inventado) ───────────────────────
 *  1. `categoria` de cada um dos 55 `documentType` foi lida DIRETO da tabela
 *     real `sdp_templates` do banco (`apps/pocketbase/pb_data/data.db`,
 *     SELECT codigo, categoria, estado — todos os 55 com estado
 *     "publicado"), não de arquivo de migration (que pode estar
 *     desatualizado em relação ao dado real).
 *  2. `requiredFields`/`optionalFields`/regras dos 17 modelos já
 *     implementados (9 Contrato + 8 Proposta) foram copiados verbatim das
 *     tabelas `CAMPOS_EXTRAS_POR_CODIGO` e `CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO`
 *     de `GerarDocumentoWizard.jsx` (fonte real já em produção no Wizard).
 *  3. `sourceType`/`autoFields`/`requiredFields`/`optionalFields`/`listFields`
 *     dos 38 modelos novos vieram da leitura direta de cada
 *     `exigirExtras(...)` e do `contextoRaw.<entidade>` referenciado em
 *     `context-builder/mappers/<codigo>.js` (levantamento de 4 sub-agentes
 *     de pesquisa, consolidado e revisado nesta sessão).
 *  4. As 4 decisões do PO (aprovação "FASE 0: MATRIZ CENTRAL",
 *     2026-08-31) estão aplicadas nos registros de `reembolso`,
 *     `recibo-pagamento`, `registro-visita-tecnica` e `plano-assistencial`
 *     — ver o campo `pendencia`/`regrasCompatibilidade` de cada um.
 *
 * ── Como o Wizard deve consumir isto (Fase 0 — só Contrato/Proposta) ──────
 * `GerarDocumentoWizard.jsx` troca `templatesAtivos.filter(t => t.categoria
 * === 'contrato')` por `listarCodigosImplementados(SOURCE_TYPE.CONTRATO)` +
 * filtro de `templatesAtivos` pelo `codigo` (não mais pela `categoria`) —
 * mesmo conjunto de 9/8 modelos, comportamento funcional IDÊNTICO ao atual
 * (validação #3 da Fase 0), só que a decisão de "quem pertence a essa
 * origem" passa a vir de aqui, não de um filtro solto no componente. Os
 * outros 38 modelos ficam classificados nesta matriz com `disponibilidade:
 * 'proposto'` — a Fase 0 NÃO implementa os seletores/formulários deles no
 * Wizard (isso é Fase 1-3); eles continuam acessíveis hoje como sempre
 * estiveram, só pela origem "Em branco" (`disponivelEmBranco: true` em
 * TODOS os 55 — o Registry de "Em branco" já lista todas as categorias).
 */

/** Origem de negócio de um documento — a que entidade real ele se vincula. */
export const SOURCE_TYPE = Object.freeze({
  CONTRATO: 'contrato',
  PROPOSTA: 'proposta',
  PROFISSIONAL: 'profissional',
  PACIENTE: 'paciente',
  FINANCEIRO: 'financeiro',
  BLANK: 'blank', // sem entidade natural — só "Em branco" (Memorando, Ofício, etc.)
});

/**
 * Se o modelo já tem, HOJE, um seletor de origem+registro dedicado no
 * Wizard (`implementado`) ou só está classificado/mapeado nesta matriz,
 * ainda sem UI própria (`proposto` — Fases 1-3 do Master Prompt), ou foi
 * retirado de circulação por decisão de produto e não deve mais ser
 * oferecido em NENHUMA origem do Wizard, inclusive 'Em branco'
 * (`desativado` — SDP-PO-014A §5, ver `proposta-comercial` abaixo).
 */
export const DISPONIBILIDADE = Object.freeze({
  IMPLEMENTADO: 'implementado',
  PROPOSTO: 'proposto',
  DESATIVADO: 'desativado',
});

// Rótulos de exibição por origem — mesmo texto usado no plano de Fases do
// Master Prompt, reaproveitado aqui para não duplicar nomenclatura.
export const SOURCE_TYPE_LABEL = Object.freeze({
  [SOURCE_TYPE.CONTRATO]: 'Contrato',
  [SOURCE_TYPE.PROPOSTA]: 'Proposta',
  [SOURCE_TYPE.PROFISSIONAL]: 'Profissional',
  [SOURCE_TYPE.PACIENTE]: 'Paciente',
  [SOURCE_TYPE.FINANCEIRO]: 'Financeiro',
  [SOURCE_TYPE.BLANK]: 'Em branco (sem entidade natural)',
});

// ── Descrições reutilizadas de dataProvider (evita repetir string longa) ──
const DATA_PROVIDER_CONTRATO =
  "contratosService.js → contratos.listar({ filter: 'status = \"vigente\"', sort: 'numero' })";
const DATA_PROVIDER_PROPOSTA = 'proposalsService.js → propostas.listar()';
const DATA_PROVIDER_PROFISSIONAL = 'cuidadorasService.js → listarAtivas() (coleção cuidadoras)';
const DATA_PROVIDER_PACIENTE = 'pacientesService.js → listarAtivos() (coleção pacientes)';
const DATA_PROVIDER_RECEBIMENTO =
  'financeiroService.js → recebimentos.listar() / buscarPorMesEPaciente(pacienteId, mes) (coleção recebimentos_clientes)';
const DATA_PROVIDER_PAGAMENTO =
  'financeiroService.js → historicoPagamentos.listar() / listarPorPagamento(pagamentoId) (coleção historico_pagamentos)';

// Nota comum aos 9 modelos de Contrato — signatarios não é um "campo extra"
// digitado, é montado automaticamente por `construirSignatariosPadrao`
// (Contratante + slot empresa + Testemunha 1 + Testemunha 2); a única parte
// editável é `nomeTestemunha2`, estado do Wizard compartilhado entre os 9
// modelos (não por-modelo, por isso não entra em requiredFields/optionalFields
// individual).
const NOTA_SIGNATARIOS_CONTRATO =
  'signatarios (Contratante + empresa + Testemunha 1 + Testemunha 2) montado automaticamente via construirSignatariosPadrao; nomeTestemunha2 é editável no Wizard (estado compartilhado pelos 9 modelos, não um extra por-modelo).';

// Nota comum aos 4 modelos de Proposta com signatarios (carta-apresentacao,
// carta-negociacao, escopo-atendimento, simulacao-financeira).
const NOTA_SIGNATARIOS_PROPOSTA =
  'signatarios (cliente + representante da empresa) montado automaticamente via montarSignatariosProposta — mesma convenção já usada por proposta-comercial; não é um campo digitado pelo usuário.';

/**
 * @typedef {Object} ModeloMatriz
 * @property {string} documentType - código do template no Registry (sdp_templates.codigo).
 * @property {string} nome - nome de exibição do template.
 * @property {string} categoria - categoria real no Registry (sdp_templates.categoria).
 * @property {string} sourceType - um dos valores de SOURCE_TYPE.
 * @property {string|null} recordType - entidade/coleção de onde vem o registro de origem.
 * @property {string|null} dataProvider - serviço/consulta usado para listar os registros dessa origem.
 * @property {string[]} requiredFields - campos manuais obrigatórios (Etapa "Detalhes").
 * @property {string[]} optionalFields - campos manuais opcionais.
 * @property {string[]} autoFields - campos resolvidos automaticamente do domínio (informativo).
 * @property {string[]} listFields - campos que são listas/tabelas estruturadas.
 * @property {string} disponibilidade - um dos valores de DISPONIBILIDADE.
 * @property {boolean} disponivelEmBranco - true para todos os 55 (origem "Em branco" cobre o Registry inteiro).
 * @property {string|null} pendencia - risco/decisão pendente relevante para Fases futuras.
 * @property {string} regrasCompatibilidade - observações de compatibilidade/uso.
 */

/** @type {ModeloMatriz[]} */
export const MATRIZ_GERACAO_DOCUMENTAL = [
  // ═══════════════════════════════════════════════════════════════════════
  // CONTRATO (11) — 9 já implementados (EPIC-021) + 2 órfãos classificados
  // nesta Fase 0 (categoria original outro/declaração), ainda `proposto`.
  // ═══════════════════════════════════════════════════════════════════════
  {
    documentType: 'contrato-particular-servicos',
    nome: 'Contrato Particular de Prestação de Serviços',
    categoria: 'contrato',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['responsavelRg'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_CONTRATO,
  },
  {
    documentType: 'distrato-contratual',
    nome: 'Distrato Contratual',
    categoria: 'contrato',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['dataEncerramento'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_CONTRATO,
  },
  {
    documentType: 'procuracao',
    nome: 'Procuração',
    categoria: 'contrato',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['outorganteRg', 'outorganteEndereco'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_CONTRATO,
  },
  {
    documentType: 'reajuste-contratual',
    nome: 'Reajuste Contratual',
    categoria: 'contrato',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['valorMensalNovo', 'diaVencimento'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_CONTRATO,
  },
  {
    documentType: 'renovacao-contratual',
    nome: 'Renovação Contratual',
    categoria: 'contrato',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['valorMensal', 'diaVencimento', 'formaCobranca'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_CONTRATO,
  },
  {
    documentType: 'retorno-contratual',
    nome: 'Retorno Contratual',
    categoria: 'contrato',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['dataRetorno'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_CONTRATO,
  },
  {
    documentType: 'suspensao-atendimento',
    nome: 'Suspensão de Atendimento',
    categoria: 'contrato',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['dataSuspensao', 'motivo', 'duracaoPrevista', 'dataRetornoEstimada'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_CONTRATO,
  },
  {
    documentType: 'termo-responsabilidade',
    nome: 'Termo de Responsabilidade',
    categoria: 'contrato',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['responsavelRg'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_CONTRATO,
  },
  {
    documentType: 'aditivo-contratual',
    nome: 'Aditivo Contratual',
    categoria: 'contrato',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['aditivoId (seleção de Aditivo já cadastrado no Contrato — não é texto livre)'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      `${NOTA_SIGNATARIOS_CONTRATO} Tratamento especial: o campo alteracoesDescricao exigido pelo mapper vem do campo alteracoes do Aditivo selecionado (coleção aditivos) — o Wizard nunca cria/edita/avança o ciclo de vida do Aditivo, só lê um já existente.`,
  },
  {
    documentType: 'ordem-servico',
    nome: 'Ordem de Serviço',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['telefoneCoordenacao'],
    optionalFields: ['bairro', 'profissionalFuncao'],
    autoFields: [
      'profissional.nome / profissao / telefone',
      'paciente.nome / endereco / cidade / diagnostico',
      'contrato.carga_horaria / vigencia_inicio',
      'responsavel.nome / telefone',
    ],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia:
      // FASE 4 (SDP-PO-013, 2026-08-31) — levantamento honesto ao implementar:
      // `contratos` não tem NENHUMA relação real (FK) com uma cuidadora/
      // profissional específico (só um campo de texto livre
      // `profissional_responsavel`, não um vínculo resolvível) — nunca
      // inventada aqui. `profissional.nome`/`telefone` do mapper ficam em
      // branco quando gerado a partir da origem Contrato (sem profissionalId
      // resolvido); `profissional.funcao` tem fallback manual
      // (`profissionalFuncao`, optionalField). Mesmo princípio já aplicado
      // a `recibo-pagamento-prestador` na Fase 3 (pacienteNome em branco).
      "profissional.nome/telefone ficam em branco nesta origem — Contrato não tem FK real para uma cuidadora específica (não confundir com o campo de texto livre `profissional_responsavel`). Não é um bug: nenhum dado foi inventado.",
    regrasCompatibilidade:
      "Categoria real no Registry é 'outro', não 'contrato' — só entra na origem Contrato porque esta matriz classifica por sourceType (fato gerador real), não pela categoria do Registry. FASE 4: seletor dedicado implementado (campos manuais vêm exclusivamente de requiredFields/optionalFields desta matriz, nunca de uma segunda lista em CAMPOS_EXTRAS_POR_CODIGO).",
  },
  {
    documentType: 'declaracao-prestacao-servicos',
    nome: 'Declaração de Prestação de Serviços',
    categoria: 'declaracao',
    sourceType: SOURCE_TYPE.CONTRATO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['dataEmissaoExtenso', 'representanteEmpresa'],
    optionalFields: [],
    autoFields: [
      'paciente.nome / cpf / endereco / cidade',
      'contrato.tipo_servico / carga_horaria / numero / vigencia_inicio / vigencia_fim / valor_mensal',
    ],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Categoria real no Registry é 'declaracao', não 'contrato' — mesma observação do ordem-servico acima. signatarios é fixo no template (empresa, resolvido via assinantesInstitucionais global do gerarDocumentoViaSdp), não é campo de extras. FASE 4: seletor dedicado implementado (campos manuais vêm exclusivamente de requiredFields desta matriz).",
  },

  // ═══════════════════════════════════════════════════════════════════════
  // PROPOSTA (10) — 7 seletores dedicados IMPLEMENTADOS no Wizard +
  // proposta-comercial (DESATIVADO — legado SDP-PO-013, substituído pelo
  // pipeline Premium, SDP-PO-014) + 2 modelos Premium (PROPOSTO nesta
  // matriz: já implementados e ao vivo em produção via PropostaViewModal.jsx
  // + emitirDocumentoPremium, mas SEM seletor dedicado no
  // GerarDocumentoWizard.jsx genérico — ver pendencia de cada um).
  // ═══════════════════════════════════════════════════════════════════════
  {
    documentType: 'proposta-comercial',
    nome: 'Proposta Comercial (legado, desativado)',
    categoria: 'proposta',
    sourceType: SOURCE_TYPE.PROPOSTA,
    recordType: 'Proposta',
    dataProvider: DATA_PROVIDER_PROPOSTA,
    requiredFields: [],
    optionalFields: ['representanteEmpresa'],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.DESATIVADO,
    disponivelEmBranco: false,
    pendencia:
      "SDP-PO-014A §4/§5: o registro deste código NÃO existe mais em sdp_templates (confirmado por SELECT direto, 56 linhas, nenhuma com codigo='proposta-comercial'). A árvore era publicada e mantida pela migration 203 (arquivada em 15/08/2026, estado='arquivado'); a exclusão TOTAL do registro aconteceu depois disso, por um mecanismo fora das migrations — nenhum hook/script deste repositório emite DELETE para sdp_templates, e não há backup entre 15/08 e 29/08 para localizar o momento exato. Origem da exclusão: não determinável pelos artefatos disponíveis. Efeito prático: mesmo sem esta entrada de matriz, o código já era irreproduzível pelo Wizard (Em branco lista templatesAtivos, que vem do Registry real — sem linha, sem opção). O guard PipelineDaPropostaDesativadoError em geracao-consumidor/index.js recusa qualquer tentativa de gerar por este codigoSdp, independentemente do estado do Registry — dupla proteção. NÃO recriar, NÃO republicar (decisão SDP-PO-014A §4).",
    regrasCompatibilidade:
      'Caminho legado (não passa por CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO) — único modelo de Proposta que montava os próprios signatarios internamente. Substituído por proposta-completa-premium/proposta-simplificada-premium (SDP-PO-014). Mantido nesta matriz só como registro histórico — DESATIVADO, nunca disponivelEmBranco, nunca listado por listarCodigosImplementados (ver enum DISPONIBILIDADE).',
  },
  {
    documentType: 'proposta-completa-premium',
    nome: 'Proposta Comercial Completa (Premium)',
    categoria: 'proposta',
    sourceType: SOURCE_TYPE.PROPOSTA,
    recordType: 'Proposta',
    dataProvider: DATA_PROVIDER_PROPOSTA,
    requiredFields: [],
    optionalFields: [],
    autoFields: [
      'numero / cliente / responsavel / paciente / contrato (quando existente) / modalidade / escopo / investimento / cenarios / condicoes / validade — resolvidos por reunirInsumos/construirViewModelPremium',
      'marca documental e assinantes institucionais — resolverMarcaDocumental/obterAssinantesInstitucionais',
    ],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: false,
    pendencia: null,
    regrasCompatibilidade:
      'SDP-PO-014B: seletor dedicado implementado no Wizard genérico (origem Proposta → Etapa "Tipo de Documento"), convergindo para `emitirDocumentoPremium` — NUNCA para obterMapper/CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO/documentGenerationService (caminho legado, intocado). Pipeline Premium (documentos-premium/): resolverTemplatePremium → reunirInsumos → construirViewModelPremium → render/{html,docx,pdf}. Template arvore é um MANIFESTO (blocos + catálogo versionado + placeholders), não uma árvore de componentes com {{placeholders}} como o legado — Placeholder Engine/Context Builder legados não se aplicam. `disponivelEmBranco` permanece false: a origem "Em branco" usa exclusivamente o caminho obterMapper/gerarDocumentoViaSdp, que este código nunca teve (mesmo motivo original, não mudou nesta fase).',
  },
  {
    documentType: 'proposta-simplificada-premium',
    nome: 'Proposta Comercial Simplificada (Premium)',
    categoria: 'proposta',
    sourceType: SOURCE_TYPE.PROPOSTA,
    recordType: 'Proposta',
    dataProvider: DATA_PROVIDER_PROPOSTA,
    requiredFields: [],
    optionalFields: [],
    autoFields: [
      'numero / cliente / responsavel / paciente / contrato (quando existente) / modalidade / escopo / investimento / cenarios / condicoes / validade — resolvidos por reunirInsumos/construirViewModelPremium',
      'marca documental e assinantes institucionais — resolverMarcaDocumental/obterAssinantesInstitucionais',
    ],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: false,
    pendencia: null,
    regrasCompatibilidade:
      'SDP-PO-014B: mesma integração de proposta-completa-premium (ver acima) — seletor dedicado no Wizard, mesmo pipeline Premium, subconjunto ordenado de blocos (modalidade simplificada-premium, ver blocos.js). `disponivelEmBranco` permanece false pelo mesmo motivo.',
  },
  {
    documentType: 'carta-apresentacao',
    nome: 'Carta de Apresentação',
    categoria: 'proposta',
    sourceType: SOURCE_TYPE.PROPOSTA,
    recordType: 'Proposta',
    dataProvider: DATA_PROVIDER_PROPOSTA,
    requiredFields: ['telefoneContato', 'emailContato', 'siteContato'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_PROPOSTA,
  },
  {
    documentType: 'carta-negociacao',
    nome: 'Carta de Negociação',
    categoria: 'proposta',
    sourceType: SOURCE_TYPE.PROPOSTA,
    recordType: 'Proposta',
    dataProvider: DATA_PROVIDER_PROPOSTA,
    requiredFields: ['formaCobranca', 'diaVencimento'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_PROPOSTA,
  },
  {
    documentType: 'escopo-atendimento',
    nome: 'Escopo de Atendimento',
    categoria: 'proposta',
    sourceType: SOURCE_TYPE.PROPOSTA,
    recordType: 'Proposta',
    dataProvider: DATA_PROVIDER_PROPOSTA,
    requiredFields: ['enfermeiroNome'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_PROPOSTA,
  },
  {
    documentType: 'comparativo-planos',
    nome: 'Comparativo de Planos',
    categoria: 'proposta',
    sourceType: SOURCE_TYPE.PROPOSTA,
    recordType: 'Proposta',
    dataProvider: DATA_PROVIDER_PROPOSTA,
    requiredFields: [],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Mapper sem extras — 100% derivável do domínio (Proposta). Sem bloco de assinatura na árvore publicada.',
  },
  {
    documentType: 'orcamento-simplificado',
    nome: 'Orçamento Simplificado',
    categoria: 'proposta',
    sourceType: SOURCE_TYPE.PROPOSTA,
    recordType: 'Proposta',
    dataProvider: DATA_PROVIDER_PROPOSTA,
    requiredFields: ['validade', 'valorDiario', 'telefoneContato'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Sem bloco de assinatura na árvore publicada — não recebe signatarios.',
  },
  {
    documentType: 'simulacao-financeira',
    nome: 'Simulação Financeira',
    categoria: 'proposta',
    sourceType: SOURCE_TYPE.PROPOSTA,
    recordType: 'Proposta',
    dataProvider: DATA_PROVIDER_PROPOSTA,
    requiredFields: ['valorDiario'],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: NOTA_SIGNATARIOS_PROPOSTA,
  },
  {
    documentType: 'estudo-comercial',
    nome: 'Estudo Comercial',
    categoria: 'proposta',
    sourceType: SOURCE_TYPE.PROPOSTA,
    recordType: 'Proposta',
    dataProvider: DATA_PROVIDER_PROPOSTA,
    requiredFields: [
      'pacienteIdade',
      'pacientePlanoSaude',
      'modalidadeRecomendada',
      'valorDiario',
      'enfermeiroNome',
      'enfermeiroCoren',
      'elaboradoPor',
      'telefoneContato',
    ],
    optionalFields: [],
    autoFields: [],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Sem bloco de assinatura na árvore publicada — não recebe signatarios.',
  },

  // ═══════════════════════════════════════════════════════════════════════
  // PROFISSIONAL (8) — FASE 1 (SDP-PO-013, 2026-08-31): implementados no
  // Wizard (`GerarDocumentoWizard.jsx`, origem "Profissional"). Correções
  // desta Fase em relação à classificação da Fase 0 (verificadas contra a
  // árvore REAL publicada de cada template, `sdp_templates.arvore`):
  //   - `empresaNomeFantasia`/`empresaRazaoSocial`/`empresaCnpj` SAÍRAM de
  //     `requiredFields` — não são digitados pelo usuário, são resolvidos
  //     automaticamente via `resolverMarcaOrganizacao()` (mesma marca única
  //     da organização, `marca-organizacao/index.js`).
  //   - `datasOcorrencia` (advertencia) e `pontosFortes`/`pontosMelhoria`
  //     (avaliacao-profissional) SAÍRAM de `listFields` — são `Paragraph` de
  //     texto corrido na árvore publicada, não Table/lista (a Fase 0 tinha
  //     classificado errado por intuição do nome do campo, não pela árvore
  //     real). Continuam em `requiredFields`, só que como texto longo.
  //   - `signatarios` SAIU de `listFields` de todos os 8 — nunca é
  //     preenchido manualmente (é montado pelo Wizard via
  //     `montarSignatariosProfissional`, mesmo profissional + assinantes
  //     institucionais reais da organização), mesma convenção já usada por
  //     TODOS os 17 modelos de Contrato/Proposta acima (`listFields: []`
  //     mesmo tendo signatarios).
  //   - Único campo-lista real: `criterios` (avaliacao-profissional),
  //     colunas `criterio`/`nota`/`observacoes` — conferido direto na árvore
  //     publicada (Table de verdade).
  // ═══════════════════════════════════════════════════════════════════════
  {
    documentType: 'declaracao-funcao',
    nome: 'Declaração de Função',
    categoria: 'declaracao',
    sourceType: SOURCE_TYPE.PROFISSIONAL,
    recordType: 'Profissional (cuidadora)',
    dataProvider: DATA_PROVIDER_PROFISSIONAL,
    requiredFields: ['profissionalFuncao', 'finalidade', 'dataEmissao', 'cidade'],
    optionalFields: [],
    autoFields: ['profissional.nome / cpf / data_entrada', 'empresa (marca da organização)', 'signatarios (profissional + assinantes institucionais)'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Fase 1: implementado no Wizard, origem Profissional. Sem campos de empresa exigidos manualmente.',
  },
  {
    documentType: 'termo-confidencialidade',
    nome: 'Termo de Confidencialidade',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PROFISSIONAL,
    recordType: 'Profissional (cuidadora)',
    dataProvider: DATA_PROVIDER_PROFISSIONAL,
    requiredFields: ['dataEmissao'],
    optionalFields: [],
    autoFields: ['profissional.nome / cpf', 'empresaRazaoSocial (marca da organização)', 'signatarios (profissional + assinantes institucionais)'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Fase 1: implementado no Wizard, origem Profissional. empresaRazaoSocial resolvido automaticamente, não é mais campo manual.',
  },
  {
    documentType: 'termo-lgpd',
    nome: 'Termo LGPD',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PROFISSIONAL,
    recordType: 'Profissional (cuidadora)',
    dataProvider: DATA_PROVIDER_PROFISSIONAL,
    requiredFields: ['dataEmissao'],
    optionalFields: [],
    autoFields: ['profissional.nome / cpf', 'empresaRazaoSocial / empresaCnpj (marca da organização)', 'signatarios (profissional + assinantes institucionais)'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Fase 1: implementado no Wizard, origem Profissional. empresaRazaoSocial/empresaCnpj resolvidos automaticamente, não são mais campos manuais.',
  },
  {
    documentType: 'advertencia',
    nome: 'Advertência',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PROFISSIONAL,
    recordType: 'Profissional (cuidadora)',
    dataProvider: DATA_PROVIDER_PROFISSIONAL,
    requiredFields: ['dataEmissao', 'profissionalFuncao', 'motivo', 'datasOcorrencia', 'baseLegal'],
    optionalFields: [],
    autoFields: ['profissional.nome', 'empresaNomeFantasia (marca da organização)', 'signatarios (profissional + assinantes institucionais)'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Fase 1: implementado no Wizard, origem Profissional. `datasOcorrencia` é Paragraph de texto corrido na árvore publicada (não Table) — renderizado como texto longo, não como EditorListaObjetos.",
  },
  {
    documentType: 'contrato-prestador',
    nome: 'Contrato do Prestador',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PROFISSIONAL,
    recordType: 'Profissional (cuidadora)',
    dataProvider: DATA_PROVIDER_PROFISSIONAL,
    requiredFields: ['profissionalFuncao', 'dataEmissao'],
    optionalFields: [],
    autoFields: ['profissional.nome / cpf', 'empresa (marca da organização)', 'signatarios (profissional + assinantes institucionais)'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Nome parecido com 'contrato-particular-servicos' mas é OUTRO documento — vínculo trabalhista da cuidadora com a empresa, não o contrato comercial com o cliente. Fase 1: implementado no Wizard, origem Profissional.",
  },
  {
    documentType: 'suspensao-prestador',
    nome: 'Suspensão de Prestador',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PROFISSIONAL,
    recordType: 'Profissional (cuidadora)',
    dataProvider: DATA_PROVIDER_PROFISSIONAL,
    requiredFields: ['dataEmissao', 'profissionalFuncao', 'periodoDias', 'motivo', 'condicaoRetorno'],
    optionalFields: [],
    autoFields: ['profissional.nome', 'empresaNomeFantasia (marca da organização)', 'signatarios (profissional + assinantes institucionais)'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Fase 1: implementado no Wizard, origem Profissional. empresaNomeFantasia resolvido automaticamente, não é mais campo manual.',
  },
  {
    documentType: 'comunicacao-profissional',
    nome: 'Comunicação ao Profissional',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PROFISSIONAL,
    recordType: 'Profissional (cuidadora)',
    dataProvider: DATA_PROVIDER_PROFISSIONAL,
    requiredFields: [
      'dataEmissao',
      'profissionalFuncao',
      'assunto',
      'conteudo',
      'acaoNecessaria',
      'prazoConfirmacao',
      'telefoneContato',
    ],
    optionalFields: [],
    autoFields: ['profissional.nome', 'empresaNomeFantasia (marca da organização)', 'signatarios (profissional + assinantes institucionais)'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Fase 1: implementado no Wizard, origem Profissional. empresaNomeFantasia resolvido automaticamente, não é mais campo manual.',
  },
  {
    documentType: 'avaliacao-profissional',
    nome: 'Avaliação do Profissional',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PROFISSIONAL,
    recordType: 'Profissional (cuidadora)',
    dataProvider: DATA_PROVIDER_PROFISSIONAL,
    requiredFields: [
      'dataEmissao',
      'profissionalFuncao',
      'periodoAvaliado',
      'avaliadoPor',
      'cargoAvaliador',
      'criterios',
      'mediaGeral',
      'pontosFortes',
      'pontosMelhoria',
      'recomendacao',
    ],
    optionalFields: [],
    autoFields: ['profissional.nome', 'paciente.nome (contexto, opcional)', 'empresaNomeFantasia (marca da organização)', 'signatarios (profissional + assinantes institucionais)'],
    listFields: ['criterios'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Fase 1: implementado no Wizard, origem Profissional. `pontosFortes`/`pontosMelhoria` são Paragraph de texto corrido na árvore publicada (não Table) — só `criterios` é lista estruturada real (EditorListaObjetos, colunas criterio/nota/observacoes). empresaNomeFantasia resolvido automaticamente.",
  },

  // ═══════════════════════════════════════════════════════════════════════
  // PACIENTE (16) — 11 da categoria real plano_assistencial + 5 de "outro".
  //
  // FASE 2 (SDP-PO-013, 2026-08-31): implementado no Wizard, origem
  // Paciente. Classificação corrigida contra a ÁRVORE PUBLICADA REAL de
  // cada template (`lib/documentos-sdp/migracao-b13/{pad,outro}/<codigo>/
  // template.js` + `piloto-b13/plano-assistencial/template.js`), o mesmo
  // método de verificação usado na Fase 1 para Profissional — não apenas o
  // `exigirExtras(...)` do mapper. Achados que corrigiram a classificação
  // herdada da Fase 0:
  //   1. `signatarios` nunca é `listField` (é montado automaticamente pelo
  //      Wizard via `montarSignatariosPaciente`, nunca preenchido à mão —
  //      mesma convenção de Profissional/Contrato/Proposta).
  //   2. Vários campos com nome plural/"de lista" são na verdade `Paragraph`
  //      de texto corrido na árvore publicada (não `Table`) — ex.:
  //      `intercorrencias` (relatorio-mensal-acompanhamento), `medicacao`
  //      (evolucao-enfermagem), `alergias`/`contraindicacoes`/
  //      `sinaisAlertaSamu` (plano-terapeutico, usados dentro de um Callout
  //      composto), `diagnosticosAssociados`/`medicamentosEmUso`/`alergias`/
  //      `internacoesAnteriores`/`cirurgias` (avaliacao-inicial-enfermagem),
  //      `acoesFamilia` (comunicacao-cliente), `demandas`
  //      (registro-visita-domiciliar), `diagnosticosSecundarios`
  //      (plano-assistencial) — todos corrigidos de `listFields` para campo
  //      de texto simples/longo.
  //   3. Por outro lado, `checklist-assistencial` e `avaliacao-enfermagem`
  //      tinham `listFields` INCOMPLETOS na Fase 0 — a árvore publicada tem
  //      4 e 5 `Table` reais respectivamente (corrigidos abaixo).
  //   4. `relatorio-alta`: `medicamentosAlta` é a única `Table` real;
  //      `encaminhamentoEspecialidade`/`encaminhamentoExames` são `Field`
  //      dedicados (o `ListBlock` da árvore é 100% itens fixos — mesmo
  //      "achado de placeholder embutido em ListBlock.itens" já documentado
  //      no próprio template).
  //   5. `pacienteIdade` (plano-terapeutico, avaliacao-inicial-enfermagem,
  //      plano-assistencial) NUNCA é persistido — é CALCULADO a partir de
  //      `paciente.data_nascimento` (mesmo comentário already presente na
  //      árvore publicada: "não é um campo persistido") — movido para
  //      `autoFields`, nunca pedido ao usuário.
  //   6. `empresaNomeFantasia` (checklist-implantacao, solicitacao-cobertura,
  //      registro-visita-domiciliar) resolvido automaticamente via marca da
  //      organização (mesmo padrão da Fase 1) — movido para `autoFields`.
  //   7. Vários `requiredFields` da Fase 0 estavam INCOMPLETOS em relação ao
  //      `exigirExtras(...)` real do mapper (`relatorio-alta`,
  //      `evolucao-enfermagem`, `plano-terapeutico`,
  //      `avaliacao-inicial-enfermagem`, `plano-assistencial`,
  //      `checklist-implantacao`, `comunicacao-cliente`,
  //      `registro-ocorrencia`) — completados abaixo; `comunicado-
  //      reinternacao` tinha os 4 campos de hospital colapsados numa única
  //      string — separados em 4 chaves reais.
  //   8. Contexto relacional (Paciente → Contrato, Paciente → Profissional/
  //      Enfermeiro) via `montarContextoDocumental` (já suporta os 3 IDs
  //      simultaneamente) — nunca uma segunda origem: ver Wizard
  //      (`MODELOS_COM_CONTRATO_RELACIONADO`/`MODELOS_COM_PROFISSIONAL_*`).
  // ═══════════════════════════════════════════════════════════════════════
  {
    documentType: 'checklist-assistencial',
    nome: 'Checklist Assistencial',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'horarioEntrada',
      'horarioSaida',
      'higieneConforto',
      'alimentacaoMedicacao',
      'mobilizacaoPosicionamento',
      'sinaisVitais',
      'ocorrenciasObservacoes',
    ],
    optionalFields: [],
    autoFields: ['paciente.nome', 'profissional.nome (seleção obrigatória — árvore marca Field.obrigatorio)'],
    listFields: ['higieneConforto', 'alimentacaoMedicacao', 'mobilizacaoPosicionamento', 'sinaisVitais'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Fase 2: implementado no Wizard, origem Paciente. `higieneConforto`/`alimentacaoMedicacao`/`mobilizacaoPosicionamento`/`sinaisVitais` são as 4 Tables reais da árvore publicada (EditorListaObjetos). `profissionalNome` tem `Field.obrigatorio=true` na árvore — seleção de profissional é OBRIGATÓRIA neste modelo (não opcional como nos demais).",
  },
  {
    documentType: 'registro-intercorrencia',
    nome: 'Registro de Intercorrência',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'cuidadorPresente',
      'dataOcorrencia',
      'horarioOcorrencia',
      'horarioRegistro',
      'descricaoDetalhada',
      'condutaImediata',
      'encaminhamentos',
      'avaliacaoEnfermeiro',
    ],
    optionalFields: [],
    autoFields: ['paciente.nome'],
    listFields: ['encaminhamentos'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Fase 2: implementado no Wizard, origem Paciente. `encaminhamentos` é a única Table real (acao/realizada/porQuem) — descricaoDetalhada/condutaImediata/avaliacaoEnfermeiro são Paragraph de texto corrido.',
  },
  {
    documentType: 'comunicado-reinternacao',
    nome: 'Comunicado de Reinternação',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'dataOcorrencia',
      'horarioOcorrencia',
      'cuidadorPresente',
      'notificadoPor',
      'motivoReinternacao',
      'sinaisSintomas',
      'providencias',
      'hospitalNome',
      'hospitalEndereco',
      'hospitalContato',
      'hospitalMedicoResponsavel',
      'observacoesAdicionais',
    ],
    optionalFields: [],
    autoFields: ['paciente.nome', 'responsavel.nome'],
    listFields: ['providencias'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Fase 2: implementado no Wizard, origem Paciente. `hospitalNome/Endereco/Contato/MedicoResponsavel` são 4 campos reais separados (a Fase 0 os colapsava numa única string). `providencias` é a única Table real (acao/responsavel/horario).',
  },
  {
    documentType: 'relatorio-mensal-acompanhamento',
    nome: 'Relatório Mensal de Acompanhamento',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'periodo',
      'enfermeiroNome',
      'enfermeiroCoren',
      'evolucaoClinica',
      'intercorrencias',
      'sinaisVitaisMedias',
      'aderenciaPlano',
      'avaliacaoEnfermagem',
      'recomendacoes',
    ],
    optionalFields: [],
    autoFields: ['paciente.nome', 'responsavel.nome', 'contrato.tipo_servico (relacional, resolvido/selecionado do paciente)', 'profissional.nome (seleção opcional)'],
    listFields: ['sinaisVitaisMedias', 'aderenciaPlano'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Fase 2: implementado no Wizard, origem Paciente. `intercorrencias` é Paragraph de texto corrido (não lista, corrigido da Fase 0) — só `sinaisVitaisMedias`/`aderenciaPlano` são Table reais.',
  },
  {
    documentType: 'avaliacao-enfermagem',
    nome: 'Avaliação de Enfermagem',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'dataAvaliacao',
      'enfermeiroNome',
      'enfermeiroCoren',
      'sinaisVitais',
      'estadoGeral',
      'integridadePele',
      'nutricaoHidratacao',
      'medicamentos',
      'intercorrencias',
      'condutaOrientacoes',
      'proximaAvaliacaoData',
    ],
    optionalFields: [],
    autoFields: ['paciente.nome / diagnostico', 'profissional.nome (cuidadorNome — seleção opcional)'],
    listFields: ['sinaisVitais', 'estadoGeral', 'integridadePele', 'nutricaoHidratacao', 'medicamentos'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      'Fase 2: implementado no Wizard, origem Paciente. A Fase 0 só reconhecia `medicamentos` como Table — a árvore publicada tem 5 Tables reais (sinaisVitais/estadoGeral/integridadePele/nutricaoHidratacao/medicamentos, "achado 1" já documentado no próprio template: checklist clínico repetido). Chave `sinaisVitais` aqui tem colunas DIFERENTES das de `checklist-assistencial` (parametro/valor/referencia/status vs parametro/manha/tarde/noite) — o Wizard resolve as colunas por (código, chave), nunca só por chave.',
  },
  {
    documentType: 'relatorio-alta',
    nome: 'Relatório de Alta',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'dataAlta',
      'duracaoAtendimento',
      'motivoAlta',
      'estadoAdmissao',
      'evolucaoClinica',
      'principaisIntercorrencias',
      'estadoAlta',
      'orientacoesResponsavel',
      'medicamentosAlta',
      'encaminhamentoEspecialidade',
      'encaminhamentoExames',
    ],
    optionalFields: [],
    autoFields: ['paciente.nome / diagnostico', 'responsavel.nome', 'contrato.vigencia_inicio (relacional, resolvido/selecionado do paciente)'],
    listFields: ['medicamentosAlta'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Fase 2: implementado no Wizard, origem Paciente. A Fase 0 tinha `encaminhamentoEspecialidade`/`encaminhamentoExames` como listFields SEM nunca aparecerem em requiredFields — corrigido: são `Field` dedicados de texto (a própria árvore documenta por que não são `ListBlock`: 'ListBlock.itens é lista livre fora do escopo do Resolver — os 2 encaminhamentos com dado variável são Fields dedicados'). Só `medicamentosAlta` é Table real.",
  },
  {
    documentType: 'evolucao-enfermagem',
    nome: 'Evolução de Enfermagem',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'pressaoArterial',
      'frequenciaCardiaca',
      'frequenciaRespiratoria',
      'temperatura',
      'saturacaoO2',
      'glicemia',
      'estadoGeral',
      'intercorrencias',
      'alimentacaoHidratacao',
      'eliminacoes',
      'mobilidadePosicionamento',
      'medicacao',
      'orientacoesFamilia',
      'planoProximoPeriodo',
    ],
    optionalFields: [],
    autoFields: ['paciente.nome / diagnostico', 'profissional.nome (seleção obrigatória — árvore marca Field.obrigatorio)'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Fase 2: implementado no Wizard, origem Paciente. NENHUM campo é Table real na árvore publicada (a Fase 0 classificava `medicacao` como lista — é `Field` de leitura única, mesma nota da própria árvore: 'Sinais Vitais é leitura pontual, não checklist repetido'). `medicacao` estava ausente de requiredFields na Fase 0 — corrigido. `profissionalNome` tem `Field.obrigatorio=true` — seleção de profissional é OBRIGATÓRIA (mesma exceção de checklist-assistencial).",
  },
  {
    documentType: 'plano-terapeutico',
    nome: 'Plano Terapêutico',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'enfermeiroNome',
      'enfermeiroCoren',
      'diagnosticosComorbidades',
      'metasTerapeuticas',
      'dietaPrescricao',
      'restricoesAlimentares',
      'fisioterapia',
      'estimulacaoCognitiva',
      'medicamentosPrescritos',
      'alergias',
      'contraindicacoes',
      'sinaisAlertaSamu',
      'cronogramaRevisao',
    ],
    optionalFields: [],
    autoFields: ['paciente.nome / diagnostico / idade (calculada)', 'responsavel.nome', 'contrato.vigencia_inicio (relacional, resolvido/selecionado do paciente)'],
    listFields: ['diagnosticosComorbidades', 'metasTerapeuticas', 'medicamentosPrescritos', 'cronogramaRevisao'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Fase 2: implementado no Wizard, origem Paciente. `alergias`/`contraindicacoes`/`sinaisAlertaSamu` são texto simples usado dentro de um Callout COMPOSTO (múltiplos placeholders na mesma string) — nunca listas, apesar do nome plural (corrigido da Fase 0). `pacienteIdade` é CALCULADA de `paciente.data_nascimento` — nunca pedida ao usuário (movida para autoFields). 6 requiredFields estavam ausentes na Fase 0 (só apareciam em listFields, nunca cobrados do usuário) — corrigido. 4 Tables reais: diagnosticosComorbidades/metasTerapeuticas/medicamentosPrescritos/cronogramaRevisao.",
  },
  {
    documentType: 'avaliacao-inicial-enfermagem',
    nome: 'Avaliação Inicial de Enfermagem',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'enfermeiroNome',
      'enfermeiroCoren',
      'diagnosticosAssociados',
      'medicamentosEmUso',
      'alergias',
      'internacoesAnteriores',
      'cirurgias',
      'avaliacaoFisica',
      'avaliacaoFuncional',
      'adaptacoesNecessarias',
      'parecerEnfermagem',
    ],
    optionalFields: [],
    autoFields: ['paciente.nome / data_nascimento / sexo / endereco / diagnostico / idade (calculada)', 'responsavel.nome / telefone'],
    listFields: ['avaliacaoFisica', 'avaliacaoFuncional'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Fase 2: implementado no Wizard, origem Paciente. `diagnosticosAssociados`/`medicamentosEmUso`/`alergias`/`internacoesAnteriores`/`cirurgias` são `Field` de texto simples na árvore publicada, NÃO listas (corrigido da Fase 0, que os classificava como listFields sem nunca cobrá-los em requiredFields). Só `avaliacaoFisica`/`avaliacaoFuncional` são Table reais. `pacienteIdade` CALCULADA (nunca pedida) — mesma correção de plano-terapeutico.",
  },
  {
    documentType: 'registro-visita-tecnica',
    nome: 'Registro de Visita Técnica',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'enfermeiroNome',
      'enfermeiroCoren',
      'dataHoraVisita',
      'pressaoArterial',
      'frequenciaCardiaca',
      'frequenciaRespiratoria',
      'temperatura',
      'saturacaoO2',
      'glicemia',
      'peso',
      'nivelConsciencia',
      'avaliacaoAmbiente',
      'avaliacaoCuidador',
      'condutasOrientacoes',
      'proximaVisitaData',
    ],
    optionalFields: [],
    autoFields: ['paciente.nome / endereco', 'responsavel.nome', 'profissional.nome (cuidadorEscalado — seleção opcional)'],
    listFields: ['avaliacaoAmbiente', 'avaliacaoCuidador'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      // DECISÃO DO PO (aprovação "FASE 0", 2026-08-31, item 3): manter
      // vinculado a Paciente — NÃO vincular à coleção comercial
      // `visitas_tecnicas` (etapa pré-venda do Lead, entidade diferente).
      "Fase 2: implementado no Wizard, origem Paciente. DECISÃO DO PO (2026-08-31) preservada: permanece vinculado a Paciente (sourceType='paciente', dataProvider=pacientesService). NÃO confundir/vincular com a coleção `visitas_tecnicas` (etapa comercial pré-venda do Lead, usada só por VisitaTecnicaWizard.jsx — entidade completamente diferente). `avaliacaoAmbiente`/`avaliacaoCuidador` são as 2 Tables reais.",
  },
  {
    documentType: 'plano-assistencial',
    nome: 'Plano Assistencial de Home Care',
    categoria: 'plano_assistencial',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'enfermeiroNome',
      'enfermeiroCoren',
      'diagnosticosSecundarios',
      'estadoGeral',
      'grauDependencia',
      'medicoResponsavel',
      'contatoMedico',
      'cuidadorTitular',
      'necessidades',
    ],
    optionalFields: [],
    autoFields: [
      'paciente.nome / data_nascimento / sexo / cpf / endereco / diagnostico / idade (calculada)',
      'responsavel.nome / telefone / cpf',
      'contrato.tipo_servico / carga_horaria (relacional, resolvido/selecionado do paciente)',
    ],
    listFields: ['necessidades'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia:
      // ACHADO (verificação Fase 2, não corrigido nesta entrega — fora do
      // escopo do Wizard): a árvore publicada (piloto-b13/plano-assistencial/
      // template.js) monta `Signature` com um ARRAY LITERAL de objetos com
      // placeholder embutido em cada item (`[{ nome: '{{planoAssistencial.
      // enfermeiroNome}}', papel: '...' }, ...]`), o mesmo padrão que o
      // Placeholder Engine documenta (comentário "ACHADO 2" em avaliacao-
      // inicial-enfermagem/template.js) como NÃO resolvido — só resolve
      // quando a prop INTEIRA é um único placeholder de array
      // (`'{{ns.signatarios}}'`). Este template ainda não foi corrigido para
      // esse padrão (é o único dos 16 com esse desenho) — o bloco de
      // assinaturas deste modelo específico pode sair com texto de
      // placeholder não resolvido. Correção pertence à camada de conteúdo
      // do template (`lib/documentos-sdp/`), não ao Wizard — reportado para
      // decisão do PO, não alterado unilateralmente aqui.
      'Bloco de assinaturas da árvore publicada usa array literal com placeholder embutido por item (mesma classe de defeito documentada em avaliacao-inicial-enfermagem/template.js, achado 2) — pode não resolver na geração real. Correção pertence ao conteúdo do template, fora do escopo do Wizard (Fase 2).',
    regrasCompatibilidade:
      // DECISÃO DO PO (aprovação "FASE 0", 2026-08-31, item 4): manter
      // vinculado a Paciente — NÃO auto-vincular à coleção operacional
      // `planos_assistenciais` (camada de escala/cobrança, entidade diferente).
      "Fase 2: implementado no Wizard, origem Paciente. DECISÃO DO PO (2026-08-31) preservada: permanece vinculado a Paciente (sourceType='paciente', dataProvider=pacientesService). NÃO auto-vincular à coleção `planos_assistenciais` (camada operacional entre Contrato e Escala, parametriza cobrança/agendamento — entidade completamente diferente; o mapper deste template não lê nada dessa coleção). `diagnosticosSecundarios`/`necessidades` estavam incompletos em requiredFields na Fase 0 (corrigido); só `necessidades` é Table real (`diagnosticosSecundarios` é Field de texto). `pacienteIdade` CALCULADA.",
  },
  {
    documentType: 'checklist-implantacao',
    nome: 'Checklist de Implantação',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: ['enfermeiroNome', 'contratoDataInicio', 'documentacaoPaciente', 'documentacaoProfissional', 'ambienteMateriais', 'orientacoesFamilia'],
    optionalFields: [],
    autoFields: ['empresaNomeFantasia (marca da organização)', 'paciente.nome', 'responsavel.nome', 'profissional.nome (seleção opcional)', 'contrato.vigencia_inicio (relacional — pré-preenche contratoDataInicio quando resolvido)'],
    listFields: ['documentacaoPaciente', 'documentacaoProfissional', 'ambienteMateriais', 'orientacoesFamilia'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Fase 2: implementado no Wizard, origem Paciente. Categoria real no Registry é 'outro', não 'plano_assistencial' — classificado em Paciente pelo fato gerador real, não pela categoria. `empresaNomeFantasia` resolvido automaticamente via marca da organização (nunca digitado, mesmo padrão da Fase 1). `contratoDataInicio` tem `Field.obrigatorio=true` na árvore (`contrato.vigencia_inicio || extras.contratoDataInicio`) — mantido como campo manual (pré-preenchido quando o contrato é resolvido, editável) para nunca bloquear a geração quando o paciente não tem contrato vinculado. 4 Tables reais.",
  },
  {
    documentType: 'comunicacao-cliente',
    nome: 'Comunicação ao Cliente',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: ['dataEmissao', 'assunto', 'conteudo', 'acoesFamilia', 'prazoResposta', 'telefoneContato'],
    optionalFields: [],
    autoFields: ['responsavel.nome', 'paciente.nome'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: "Fase 2: implementado no Wizard, origem Paciente. Categoria real no Registry é 'outro' — classificado em Paciente pelo fato gerador real. NENHUM campo é Table real (`acoesFamilia` é Paragraph, corrigido da Fase 0); estava ausente de requiredFields — corrigido.",
  },
  {
    documentType: 'registro-ocorrencia',
    nome: 'Registro de Ocorrência',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: ['numero', 'dataHora', 'registradoPor', 'tipoOcorrencia', 'descricao', 'testemunhas', 'providencias', 'encaminhamento'],
    optionalFields: [],
    autoFields: ['paciente.nome', 'profissional.nome (seleção opcional)', 'responsavel.nome'],
    listFields: ['testemunhas'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: "Fase 2: implementado no Wizard, origem Paciente. Categoria real no Registry é 'outro' — classificado em Paciente pelo fato gerador real. `testemunhas` é a única Table real (nome/vinculo/contato) — estava ausente de requiredFields na Fase 0, corrigido.",
  },
  {
    documentType: 'solicitacao-cobertura',
    nome: 'Solicitação de Cobertura',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: [
      'dataEmissao',
      'urgencia',
      'profissionalAusente',
      'turno',
      'dataHoraCobertura',
      'duracao',
      'motivoAusencia',
      'funcaoNecessaria',
      'experienciaMinima',
      'telefoneCoordenacao',
    ],
    optionalFields: ['requisitosEspeciais'],
    autoFields: ['empresaNomeFantasia (marca da organização)', 'paciente.nome / endereco', 'responsavel.nome / telefone'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Fase 2: implementado no Wizard, origem Paciente. Categoria real no Registry é 'outro' — classificado em Paciente pelo fato gerador real. `empresaNomeFantasia` resolvido automaticamente via marca da organização (movido para autoFields). NENHUM campo é Table real. `requisitosEspeciais` é opcional na UX mas o mapper exige a chave presente (`exigirExtras` só falha em `undefined`/`null`, não em string vazia) — o Wizard sempre envia `''` quando não preenchido.",
  },
  {
    documentType: 'registro-visita-domiciliar',
    nome: 'Registro de Visita Domiciliar',
    categoria: 'outro',
    sourceType: SOURCE_TYPE.PACIENTE,
    recordType: 'Paciente',
    dataProvider: DATA_PROVIDER_PACIENTE,
    requiredFields: ['dataHoraEmissao', 'visitanteEmpresa', 'dataHoraVisita', 'objetivoVisita', 'pontosAbordados', 'demandas', 'proximosPassos'],
    optionalFields: [],
    autoFields: ['empresaNomeFantasia (marca da organização)', 'paciente.nome / endereco', 'responsavel.nome'],
    listFields: ['pontosAbordados', 'proximosPassos'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Fase 2: implementado no Wizard, origem Paciente. Categoria real no Registry é 'outro' — classificado em Paciente pelo fato gerador real. `empresaNomeFantasia` resolvido automaticamente via marca da organização (movido para autoFields). `demandas` é Paragraph de texto corrido (corrigido da Fase 0, que a classificava como lista); `pontosAbordados`/`proximosPassos` são as 2 Tables reais.",
  },

  // ═══════════════════════════════════════════════════════════════════════
  // FINANCEIRO (8) — fato gerador determinado individualmente por modelo
  // (Master Prompt, seção Financeiro). Categoria real no Registry: 'recibo'
  // para todos os 8. FASE 3 (SDP-PO-013, 2026-08-31): 7 dos 8 modelos
  // ganharam seletor de Registro dedicado no Wizard (Reembolso continua só
  // "Em branco", por decisão do PO — ver seu registro abaixo). Cada modelo
  // usa a amarração e o fato gerador INDIVIDUAIS descritos no seu próprio
  // `regrasCompatibilidade` — nunca uma regra genérica "Financeiro →
  // Contrato"/"Financeiro → Recebimento". `requiredFields` abaixo lista só
  // os campos que o USUÁRIO ainda digita na Etapa "Detalhes" — os campos
  // resolvidos automaticamente a partir do Registro selecionado (Fase 3)
  // migraram para `autoFields` e não aparecem mais como Field manual (ver
  // GerarDocumentoWizard.jsx, `renderDetalhesFinanceiro`); o mapper
  // continua exigindo o MESMO conjunto via `exigirExtras` — quem preenche
  // essas chaves agora é o Wizard (auto), não o usuário.
  // ═══════════════════════════════════════════════════════════════════════
  {
    documentType: 'demonstrativo-financeiro',
    nome: 'Demonstrativo Financeiro',
    categoria: 'recibo',
    sourceType: SOURCE_TYPE.FINANCEIRO,
    recordType: 'Recebimento (recebimentos_clientes)',
    dataProvider: DATA_PROVIDER_RECEBIMENTO,
    requiredFields: ['servicos', 'dataPagamento', 'observacoes', 'signatarios'],
    optionalFields: [],
    autoFields: [
      'paciente.nome / responsavel.nome / contrato.numero (via recebimento.paciente_id/contrato_id)',
      'mesAno ← recebimento.mes',
      'totalDoMes, valorFaturado ← recebimento.valor_receber',
      'valorPago ← recebimento.total_recebido',
      'saldo ← recebimento.saldo_receber',
      'situacao ← recebimento.status (checkbox "Pago/Parcial/Em aberto/Vencido" — Vencido quando pendente e data_vencimento já passou)',
    ],
    listFields: ['servicos', 'signatarios'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "FASE 3: correspondência forte confirmada com o schema real de recebimentos_clientes — porém os campos reais são valor_receber/total_recebido/saldo_receber/status (a suposição inicial 'valor_faturado/valor_recebido' desta matriz estava com nomes desatualizados, corrigida agora pela leitura direta do schema). `servicos` (itens do mês) e `dataPagamento` não têm coluna própria em recebimentos_clientes (só data_vencimento, semanticamente diferente de 'data em que foi pago') — permanecem campos manuais, nunca inventados a partir de outro dado.",
  },
  {
    documentType: 'recibo-pagamento-prestador',
    nome: 'Recibo de Pagamento ao Prestador',
    categoria: 'recibo',
    sourceType: SOURCE_TYPE.FINANCEIRO,
    recordType: 'Pagamento — evento individual (historico_pagamentos), profissional resolvido via historico_pagamentos.cuidadora_id',
    dataProvider: DATA_PROVIDER_PAGAMENTO,
    requiredFields: ['periodo', 'quantidadePlantoes', 'valorPorExtenso', 'chavePix'],
    optionalFields: ['signatarios'],
    autoFields: [
      'profissional.profissao / nome / cpf (via historico_pagamentos.cuidadora_id → cuidadoras, mesmo caminho já usado pela origem Profissional)',
      'mesAno ← historico_pagamentos.mes',
      'valor ← historico_pagamentos.valor_pagamento',
      'dataPagamento ← historico_pagamentos.data_pagamento',
    ],
    listFields: ['signatarios'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia:
      'Distinção mantida (regra explícita do PO): a origem é o Pagamento (historico_pagamentos), o Profissional é só o dado relacionado resolvido a partir dele — nunca tratado como origem Profissional. `pacienteNome` sai sempre em branco nesta Fase: historico_pagamentos/pagamentos_cuidadoras não têm nenhum vínculo real com um paciente específico (pagamento é por cuidadora/mês, não por paciente atendido) — nenhum dado foi inventado para preenchê-lo. `periodo`/`quantidadePlantoes`/`chavePix`/`valorPorExtenso` continuam manuais: nenhuma coluna real equivalente existe em historico_pagamentos/pagamentos_cuidadoras/cuidadoras (confirmado por leitura direta do schema) — `quantidadePlantoes` especificamente NÃO usa pagamentos_cuidadoras.total_atendimentos porque esse campo é o agregado do MÊS inteiro da cuidadora, não do evento de pagamento individual selecionado (relação não é 1:1 — usá-lo seria inventar uma correspondência que não existe).',
    regrasCompatibilidade: 'Correspondência forte com o schema real de historico_pagamentos (evento individual de pagamento à cuidadora) — implementado na Fase 3.',
  },
  {
    documentType: 'cobranca',
    nome: 'Cobrança',
    categoria: 'recibo',
    sourceType: SOURCE_TYPE.FINANCEIRO,
    recordType: 'Recebimento (recebimentos_clientes)',
    dataProvider: DATA_PROVIDER_RECEBIMENTO,
    requiredFields: ['representanteEmpresa', 'valoresEmAberto'],
    optionalFields: ['dataEmissao'],
    autoFields: ['responsavel.nome', 'paciente.nome', 'contrato.numero (via recebimento.paciente_id/contrato_id)'],
    listFields: ['valoresEmAberto'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      'FASE 3 (due diligence explícita pedida pelo PO): Recebimento CONFIRMADO como o fato gerador real (não mais "aproximado") — é de onde vêm responsável/paciente/contrato. `valoresEmAberto` (linhas de juros/correção por competência em atraso) permanece um campo manual estruturado (EditorListaObjetos): recebimentos_clientes guarda só o agregado atual (valor_receber/saldo_receber/status), sem histórico por-linha de juros — não existe hoje nenhuma coleção real com essa granularidade para derivar automaticamente. Isso é uma limitação de schema documentada, não mais um risco de mapeamento errado.',
  },
  {
    documentType: 'prestacao-contas',
    nome: 'Prestação de Contas',
    categoria: 'recibo',
    sourceType: SOURCE_TYPE.FINANCEIRO,
    recordType: 'Recebimento (recebimentos_clientes)',
    dataProvider: DATA_PROVIDER_RECEBIMENTO,
    requiredFields: ['observacoes'],
    optionalFields: ['dataEmissao'],
    autoFields: [
      'paciente.nome / responsavel.nome / contrato.numero (via recebimento.paciente_id/contrato_id)',
      'mesAno ← recebimento.mes',
      'saldoEmAberto ← recebimento.saldo_receber',
      'historicoPagamentos ← lista de TODOS os recebimentos_clientes do MESMO paciente_id (+ contrato_id quando presente), ordenada por mês (linhas: mes/faturado/pago/dataPgto/status)',
    ],
    listFields: ['historicoPagamentos'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      'FASE 3 (due diligence explícita pedida pelo PO): a colisão de nome estava correta — historico_pagamentos é de OUTRO domínio (pagamentos a cuidadoras) e nunca foi usado aqui. O fato gerador real de `historicoPagamentos` é o HISTÓRICO DE RECEBIMENTOS do próprio paciente/contrato — resolvido consultando várias linhas de recebimentos_clientes (mesmo paciente_id/contrato_id do Recebimento selecionado como Registro), nunca transformado em texto manual.',
  },
  {
    documentType: 'nota-debito',
    nome: 'Nota de Débito',
    categoria: 'recibo',
    sourceType: SOURCE_TYPE.FINANCEIRO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['numero', 'mesAno', 'itens', 'vencimentoTexto'],
    optionalFields: ['dataEmissao'],
    autoFields: ['responsavel.nome', 'paciente.nome', 'contrato.numero', 'totalDebito ← somado automaticamente das linhas de itens[].total (mesmo helper paraNumeroMonetario já usado por cobranca.js)'],
    listFields: ['itens'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Fato gerador real é o Contrato (débito referente ao contrato, não a um recebimento específico) — implementado na Fase 3.',
  },
  {
    documentType: 'recibo-pagamento',
    nome: 'Recibo de Pagamento',
    categoria: 'recibo',
    sourceType: SOURCE_TYPE.FINANCEIRO,
    recordType: 'Contrato, ancorado a um Recebimento CONFIRMADO (recebimentos_clientes, status = "recebido") da competência escolhida',
    dataProvider: `${DATA_PROVIDER_CONTRATO} + ${DATA_PROVIDER_RECEBIMENTO} (confirmação obrigatória)`,
    requiredFields: ['numero', 'representanteEmpresa'],
    optionalFields: ['dataEmissao'],
    autoFields: [
      'paciente.nome / cidade, contrato.numero / forma_cobranca, responsavel_financeiro.nome / cpf',
      'mesAno ← recebimento CONFIRMADO selecionado (nunca digitado)',
      'valorMensal ← recebimento.total_recebido do recebimento CONFIRMADO (NUNCA contrato.valor_mensal)',
    ],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    // DECISÃO DO PO (aprovação "FASE 0", 2026-08-31, item 2) — EVOLUÇÃO
    // APLICADA NA FASE 3 (2026-08-31): mapper (piloto-recibo-pagamento.js)
    // corrigido para nunca mais ler contrato.valor_mensal como prova de
    // pagamento. O Wizard resolve os recebimentos_clientes com
    // status="recebido" do Contrato/paciente escolhido: 0 confirmados →
    // geração BLOQUEADA com mensagem clara (nunca emite recibo afirmando
    // pagamento sem prova); 1 → auto-selecionado; mais de 1 (múltiplas
    // competências) → seleção explícita obrigatória da competência, nunca
    // silenciosa. `valorMensal` no documento final vem do total_recebido
    // do recebimento confirmado escolhido.
    regrasCompatibilidade:
      'DECISÃO DO PO (2026-08-31) EVOLUÍDA NA FASE 3: mapper corrigido para consultar o recebimento real confirmado (status="recebido") em vez de assumir contrato.valor_mensal como pago. Geração bloqueada sem recebimento confirmado; seleção explícita quando há mais de uma competência confirmada.',
  },
  {
    documentType: 'fatura-servicos',
    nome: 'Fatura de Serviços',
    categoria: 'recibo',
    sourceType: SOURCE_TYPE.FINANCEIRO,
    recordType: 'Contrato',
    dataProvider: DATA_PROVIDER_CONTRATO,
    requiredFields: ['numero', 'mesAno', 'chavePix', 'banco', 'agenciaConta'],
    optionalFields: ['dataEmissao'],
    autoFields: ['paciente.nome', 'responsavel.nome', 'contrato.numero / dia_vencimento / carga_horaria / plantoes_mes / valor_mensal'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade: 'Fato gerador real é o Contrato (fatura da mensalidade contratada) — implementado na Fase 3. `chavePix`/`banco`/`agenciaConta` continuam manuais: nem contratos nem config_faturamento têm essas colunas hoje (confirmado por leitura direta do schema) — nenhum dado bancário foi inventado.',
  },
  {
    documentType: 'reembolso',
    nome: 'Reembolso',
    categoria: 'recibo',
    sourceType: SOURCE_TYPE.BLANK,
    recordType: null,
    dataProvider: null,
    requiredFields: [],
    optionalFields: [],
    autoFields: [],
    listFields: ['despesas', 'signatarios'],
    disponibilidade: DISPONIBILIDADE.PROPOSTO,
    disponivelEmBranco: true,
    pendencia:
      // DECISÃO DO PO (aprovação "FASE 0", 2026-08-31, item 1).
      "DECISÃO DO PO (2026-08-31): manter disponível SOMENTE via 'Em branco' por enquanto. NÃO criar migration nem estrutura artificial ligando `despesas` a paciente/responsável — a coleção despesas real não tem esse vínculo hoje, e nenhuma outra coleção financeira serve de fato gerador para Reembolso.",
    regrasCompatibilidade: "sourceType=blank por decisão do PO — não tem origem dedicada nem no roadmap atual das Fases 1-4.",
  },

  // ═══════════════════════════════════════════════════════════════════════
  // SEM ENTIDADE NATURAL (4) — só "Em branco". Categoria real: 'declaracao'.
  // ═══════════════════════════════════════════════════════════════════════
  {
    documentType: 'memorando',
    nome: 'Memorando',
    categoria: 'declaracao',
    sourceType: SOURCE_TYPE.BLANK,
    recordType: null,
    dataProvider: null,
    requiredFields: ['numero', 'de', 'para', 'dataEmissao', 'assunto', 'conteudo'],
    optionalFields: ['remetenteCargo'],
    autoFields: ['usuario.nome (autor logado)'],
    listFields: [],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Sem entidade natural — só faz sentido via origem 'Em branco'. FASE 4: formulário dedicado (requiredFields/optionalFields desta matriz), substitui o formulário genérico de catálogo só para este código — não exige Registro (sourceType=blank).",
  },
  {
    documentType: 'comunicacao-interna',
    nome: 'Comunicação Interna',
    categoria: 'declaracao',
    sourceType: SOURCE_TYPE.BLANK,
    recordType: null,
    dataProvider: null,
    requiredFields: ['numero', 'dataEmissao', 'para', 'de', 'assunto', 'urgencia', 'conteudo', 'acaoNecessaria', 'signatarios'],
    optionalFields: [],
    autoFields: ['usuario.nome (autor logado)'],
    listFields: ['signatarios'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      // FASE 4 — `signatarios` faltava em requiredFields (só constava em
      // listFields) apesar de o mapper (exigirExtras) exigi-lo — corrigido
      // para o Wizard efetivamente validar e coletar a lista antes de gerar.
      "Sem entidade natural — só faz sentido via origem 'Em branco'. FASE 4: formulário dedicado (requiredFields/optionalFields desta matriz), substitui o formulário genérico de catálogo só para este código — não exige Registro (sourceType=blank).",
  },
  {
    documentType: 'oficio',
    nome: 'Ofício',
    categoria: 'declaracao',
    sourceType: SOURCE_TYPE.BLANK,
    recordType: null,
    dataProvider: null,
    requiredFields: [
      'numero',
      'ano',
      'dataEmissao',
      'destinatarioNome',
      'destinatarioCargo',
      'destinatarioInstituicao',
      'saudacaoDestinatario',
      'conteudo',
      'telefoneContato',
      'emailContato',
      'signatarios',
    ],
    optionalFields: [],
    autoFields: [],
    listFields: ['signatarios'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      // FASE 4 — mesma correção de comunicacao-interna: `signatarios` faltava
      // em requiredFields apesar de exigido pelo mapper.
      "Sem entidade natural — só faz sentido via origem 'Em branco'. FASE 4: formulário dedicado (requiredFields/optionalFields desta matriz), substitui o formulário genérico de catálogo só para este código — não exige Registro (sourceType=blank).",
  },
  {
    documentType: 'ata-reuniao-corporativa',
    nome: 'Ata de Reunião Corporativa',
    categoria: 'declaracao',
    sourceType: SOURCE_TYPE.BLANK,
    recordType: null,
    dataProvider: null,
    // FASE 4 (SDP-PO-013, 2026-08-31) — levantamento da Fase 0 estava
    // INCOMPLETO/DIVERGENTE do mapper real (`ata-reuniao-corporativa.js`):
    // o `exigirExtras` real exige as 31 chaves abaixo (fail-closed), não só
    // 3+2; o campo é `data` (não `dataReuniao`); "proximaReuniao" é composto
    // por 5 campos separados (proximaReuniaoData/Hora/Local/Responsavel/
    // Objetivo), não um único campo. Corrigido aqui ANTES de implementar o
    // Wizard (mesmo princípio da Fase 3: nunca confiar cegamente na matriz
    // pré-existente sem validar contra o fato gerador real). listFields (7)
    // já estava correto e é o que o PO pediu para validar com atenção
    // especial — mantido.
    requiredFields: [
      'titulo', 'numero', 'data', 'horaInicio', 'horaFim', 'local', 'facilitador', 'secretario',
      'participantes', 'pauta', 'decisoes', 'signatarios',
    ],
    optionalFields: [
      'tipo', 'status', 'duracao', 'modalidade', 'link', 'solicitante', 'departamento', 'projeto',
      'objetivo', 'desenvolvimento', 'observacoesGerais',
      'proximaReuniaoData', 'proximaReuniaoHora', 'proximaReuniaoLocal', 'proximaReuniaoResponsavel', 'proximaReuniaoObjetivo',
      'planoAcao', 'pendencias', 'riscos',
    ],
    autoFields: [],
    listFields: ['participantes', 'pauta', 'decisoes', 'planoAcao', 'pendencias', 'riscos', 'signatarios'],
    disponibilidade: DISPONIBILIDADE.IMPLEMENTADO,
    disponivelEmBranco: true,
    pendencia: null,
    regrasCompatibilidade:
      "Sem entidade natural — só faz sentido via origem 'Em branco'. O mais denso dos 55 modelos: 7 campos de lista/tabela estruturada distintos (participantes, pauta, decisoes, planoAcao, pendencias, riscos, signatarios), todos via EditorListaObjetos — nenhum vem de entidade automática. FASE 4: formulário dedicado (requiredFields/optionalFields desta matriz, corrigidos para bater com o exigirExtras real de 31 chaves — ver nota acima); planoAcao/pendencias/riscos ficam opcionais (uma ata pode legitimamente não ter ações/pendências/riscos), participantes/pauta/decisoes/signatarios são obrigatórios (mínimo de 1 linha).",
  },
];

// ── Helpers de consulta ────────────────────────────────────────────────────

/**
 * @param {string} codigo
 * @returns {ModeloMatriz|undefined}
 */
export function obterModeloPorCodigo(codigo) {
  return MATRIZ_GERACAO_DOCUMENTAL.find((m) => m.documentType === codigo);
}

/**
 * @param {string} sourceType - um valor de SOURCE_TYPE.
 * @returns {ModeloMatriz[]}
 */
export function listarModelosPorOrigem(sourceType) {
  return MATRIZ_GERACAO_DOCUMENTAL.filter((m) => m.sourceType === sourceType);
}

/**
 * Códigos com seletor de origem+registro dedicado JÁ implementado no
 * Wizard, para uma origem específica — é isto que
 * `GerarDocumentoWizard.jsx` deve consultar em vez de filtrar
 * `templatesAtivos` por `categoria`.
 * @param {string} sourceType
 * @returns {Set<string>}
 */
export function listarCodigosImplementados(sourceType) {
  return new Set(
    MATRIZ_GERACAO_DOCUMENTAL
      .filter((m) => m.sourceType === sourceType && m.disponibilidade === DISPONIBILIDADE.IMPLEMENTADO)
      .map((m) => m.documentType),
  );
}

/** @returns {ModeloMatriz[]} modelos com decisão/risco pendente registrado. */
export function listarPendencias() {
  return MATRIZ_GERACAO_DOCUMENTAL.filter((m) => !!m.pendencia);
}
