/**
 * SDP · Smart Layout Engine — camada de composição entre o Master Layout e
 * os Templates (DDS-2 Sprint 2 · `docs/document-platform/anexos/17_SMART_LAYOUT_ENGINE.md`)
 *
 * Cláusulas: SC-ARQ-01 (módulo de plataforma) · SC-CMP-01/02 (reaproveita a
 * Component Library v1.1 sem alterá-la) · SC-DS-03 (nenhum valor visual —
 * este módulo é 100% seleção/ordem/regra editorial, zero aparência) ·
 * SC-ARQ-02/CT-04 (consumo externo só via fachada `@/lib/sdp`).
 *
 * PAPEL DESTE MÓDULO
 * O Master Layout (dds/master-layout) define a geometria ÚNICA de página.
 * A Component Library (dds/component-library) define a aparência ÚNICA de
 * cada um dos 19 componentes. Nenhum dos dois sabe o que é um "Contrato" ou
 * uma "Proposta" (SC-CMP-02) — de propósito. Até esta sprint, essa lacuna
 * era preenchida a mão, arquivo a arquivo, por quem escrevia cada template
 * em `lib/documentos-sdp/*` (ver `contrato/template.js`, `proposta-comercial/
 * template.js`) — cada um decidindo por conta própria a ordem de Header/
 * Cover/Section/Signature/RevisionHistory e as regras de quebra de página.
 *
 * O Smart Layout Engine formaliza essa decisão como PERFIS DE LAYOUT
 * declarativos, um por categoria documental (`PERFIS_LAYOUT`), e expõe
 * `montarDocumento()` — uma função que aplica o perfil e usa EXCLUSIVAMENTE
 * o `DocumentBuilder` já congelado (`criarBuilder`, 04_DOCUMENT_API.md §2) e
 * o mecanismo de nó literal já em uso pelos 5 sentinelas (`builder.anexar()`)
 * para montar a árvore. Nenhuma operação nova no Builder, nenhum nó novo,
 * nenhum token novo, nenhuma aparência nova — só ORQUESTRAÇÃO do que já
 * existe (05_COMPONENT_LIBRARY.md, 19 componentes da DDS v1.1).
 *
 * O QUE ESTE MÓDULO NUNCA FAZ
 *  - Nunca define aparência (isso é da Component Library — B4).
 *  - Nunca resolve marca/placeholder (isso é da Brand Layer/Placeholder Engine).
 *  - Nunca persiste nem altera um Template já registrado (isso é do Template
 *    Registry — B8); `montarDocumento()` apenas PRODUZ uma árvore, pronta
 *    para, se o chamador quiser, ser passada a `registrarTemplate()`.
 *  - Nunca inventa conteúdo de negócio — todo texto/dado vem do chamador
 *    (`secoes[].conteudo`, `metadados`, `aprovadores`, etc.); este módulo só
 *    decide ESTRUTURA, ORDEM e REGRA EDITORIAL.
 *
 * FRONTEIRA: módulo interno da SDP — consumo externo somente via Document
 * API (`sdp/index.js`, SC-ARQ-02 · CT-04). Import direto externo é violação.
 */
import { criarBuilder } from '../../engine/document-api/builder.js';
import { ERR, falhar } from '../../engine/document-api/error-codes.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Smart Layout Engine',
  camada: 'platform',
  especificacao: '17_SMART_LAYOUT_ENGINE.md',
  implementadoEm: 'DDS-2 Sprint 2',
  implementado: true,
});

/** Domínio fechado de categorias documentais suportadas (novo valor = extensão aditiva deste módulo, não do DDS). */
export const CATEGORIAS_SMART_LAYOUT = Object.freeze(['contrato', 'proposta', 'pad', 'recibo', 'declaracao', 'aditivo']);

function congelarProfundo(valor) {
  if (valor && typeof valor === 'object' && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    for (const v of Object.values(valor)) congelarProfundo(v);
  }
  return valor;
}

/**
 * Perfis de layout por categoria documental (critério de aceite da Sprint 2:
 * "cada categoria documental deve possuir um perfil de Smart Layout próprio").
 *
 * `estrutura` — QUAIS componentes o perfil admite e em que condição (todos os
 * componentes citados já existem na Component Library v1.1 — nenhum novo).
 * `regrasEditoriais` — COMO o conteúdo fornecido pelo chamador é composto:
 * quebra de página, posicionamento de assinatura, tratamento de tabela
 * extensa, documento longo e anexos.
 *
 * Justificativa de cada perfil está em `17_SMART_LAYOUT_ENGINE.md §3`.
 */
export const PERFIS_LAYOUT = congelarProfundo({
  contrato: {
    nome: 'Contrato',
    estrutura: {
      cover: { permitido: true },
      metadataBar: { permitido: true },
      watermark: { permitido: true },
      confidencialidade: { permitido: true },
      approvalBlock: { permitido: true },
      revisionHistory: { incluir: true },
      signature: { layoutGrupo: 'empilhado', posicao: 'fim-documento' },
      anexos: { permitido: true },
    },
    regrasEditoriais: {
      documentoLongo: { quebraACada: 4 },
      tabelaExtensa: { limiteLinhas: 10, variantePadrao: 'zebrada' },
      anexos: { tituloSecao: 'Anexos' },
      // SDP Configuration Fase 1: assinatura destacada — isolada em página
      // própria (leitura contínua/foco jurídico até a assinatura; destaque
      // sem exigir variante nova de SignatureBlock).
      assinatura: { quebraAntes: true },
    },
  },
  proposta: {
    nome: 'Proposta',
    estrutura: {
      cover: { permitido: true },
      metadataBar: { permitido: true },
      watermark: { permitido: false },
      confidencialidade: { permitido: false },
      approvalBlock: { permitido: false },
      revisionHistory: { incluir: false },
      signature: { layoutGrupo: 'empilhado', posicao: 'fim-documento' },
      anexos: { permitido: true },
    },
    regrasEditoriais: {
      documentoLongo: { quebraACada: 6 },
      tabelaExtensa: { limiteLinhas: 10, variantePadrao: 'zebrada' },
      anexos: { tituloSecao: 'Anexos' },
      // Comercial — sem quebra forçada antes da assinatura (tom fluido, sem
      // formalismo jurídico do Contrato); a proposta é lida do início ao fim,
      // inclusive a assinatura, sem separação de página.
      assinatura: { quebraAntes: false },
    },
  },
  pad: {
    nome: 'PAD (Plano de Atendimento Domiciliar)',
    estrutura: {
      cover: { permitido: false },
      metadataBar: { permitido: true },
      watermark: { permitido: false },
      confidencialidade: { permitido: true },
      approvalBlock: { permitido: true },
      revisionHistory: { incluir: true },
      signature: { layoutGrupo: 'empilhado', posicao: 'apos-aprovacao' },
      anexos: { permitido: true },
    },
    regrasEditoriais: {
      documentoLongo: { quebraACada: 4 },
      tabelaExtensa: { limiteLinhas: 8, variantePadrao: 'zebrada' },
      anexos: { tituloSecao: 'Anexos Clínicos' },
      // Assinatura já fica logo após a Aprovação (posicao: apos-aprovacao,
      // acima) — decisão clínica e assinatura lidas em sequência na mesma
      // página; quebra automática aqui as separaria, contrariando o objetivo.
      assinatura: { quebraAntes: false },
    },
  },
  recibo: {
    nome: 'Recibo',
    estrutura: {
      cover: { permitido: false },
      metadataBar: { permitido: false },
      watermark: { permitido: false },
      confidencialidade: { permitido: false },
      approvalBlock: { permitido: false },
      revisionHistory: { incluir: false },
      signature: { layoutGrupo: 'empilhado', posicao: 'fim-documento' },
      anexos: { permitido: false },
    },
    regrasEditoriais: {
      // Recibo é, por contrato de negócio (05_COMPONENT_LIBRARY.md §5, matriz
      // componente×sentinela), documento CURTO de página única — nunca ganha
      // quebra automática nem anexos (ver CT-11 SC-GLD-03: Recibo sem
      // Cover/PageBreak).
      documentoLongo: { quebraACada: null },
      tabelaExtensa: { limiteLinhas: 12, variantePadrao: 'padrao' },
      anexos: { tituloSecao: null },
      assinatura: { quebraAntes: false }, // documento de página única — nunca quebra
    },
  },
  declaracao: {
    nome: 'Declaração',
    estrutura: {
      cover: { permitido: false },
      metadataBar: { permitido: true },
      watermark: { permitido: true },
      confidencialidade: { permitido: false },
      approvalBlock: { permitido: false },
      revisionHistory: { incluir: false },
      signature: { layoutGrupo: 'empilhado', posicao: 'fim-documento' },
      anexos: { permitido: false },
    },
    regrasEditoriais: {
      documentoLongo: { quebraACada: 8 },
      tabelaExtensa: { limiteLinhas: 12, variantePadrao: 'padrao' },
      anexos: { tituloSecao: null },
      // Texto central + assinatura na mesma leitura — sem quebra forçada.
      assinatura: { quebraAntes: false },
    },
  },
  aditivo: {
    nome: 'Aditivo Contratual',
    estrutura: {
      cover: { permitido: false },
      metadataBar: { permitido: true },
      watermark: { permitido: true },
      confidencialidade: { permitido: true },
      approvalBlock: { permitido: true },
      revisionHistory: { incluir: true },
      signature: { layoutGrupo: 'empilhado', posicao: 'fim-documento' },
      anexos: { permitido: true },
    },
    regrasEditoriais: {
      // Derivado do perfil Contrato (brief: "reutilizar toda a configuração
      // possível do perfil Contrato") — mesmos valores de quebraACada/
      // tabelaExtensa/assinatura.quebraAntes; only o título de anexos difere.
      documentoLongo: { quebraACada: 4 },
      tabelaExtensa: { limiteLinhas: 10, variantePadrao: 'zebrada' },
      anexos: { tituloSecao: 'Anexos do Aditivo' },
      assinatura: { quebraAntes: true },
    },
  },
});

/** Resolve o perfil de uma categoria — fail-closed (categoria fora do domínio = erro nomeado, nunca perfil-padrão silencioso). */
export function resolverPerfil(categoria) {
  if (!CATEGORIAS_SMART_LAYOUT.includes(categoria)) {
    falhar(
      ERR.SMART_LAYOUT_CATEGORIA_DESCONHECIDA,
      `Smart Layout: categoria "${categoria}" fora do domínio [${CATEGORIAS_SMART_LAYOUT.join(', ')}]`,
      { categoria },
    );
  }
  return PERFIS_LAYOUT[categoria];
}

function exigirPermissao(perfil, categoria, chave, valorFornecido) {
  if (valorFornecido === undefined || valorFornecido === null) return;
  const gate = perfil.estrutura[chave];
  const permitido = gate?.permitido ?? gate?.incluir;
  if (!permitido) {
    falhar(
      ERR.SMART_LAYOUT_COMPONENTE_NAO_PERMITIDO,
      `Smart Layout: perfil "${categoria}" não admite "${chave}" — dado fornecido foi rejeitado (fail-closed, evita composição fora do padrão editorial da categoria)`,
      { categoria, chave },
    );
  }
}

/** Aplica a regra de "tabela extensa" do perfil a um nó literal de conteúdo, sem mutar o original. */
function aplicarRegraEditorial(no, regrasEditoriais) {
  if (!no || no.tipo !== 'Table' || no.props?.variante) return no;
  const { limiteLinhas, variantePadrao } = regrasEditoriais.tabelaExtensa;
  if (Array.isArray(no.props?.linhas) && no.props.linhas.length > limiteLinhas) {
    return { ...no, props: { ...no.props, variante: variantePadrao } };
  }
  return no;
}

/**
 * Monta a árvore semântica de um documento aplicando o perfil de Smart
 * Layout da categoria — usa exclusivamente `criarBuilder` (Document API) e
 * os 19 componentes já existentes da Component Library v1.1. Não persiste,
 * não registra template, não resolve marca/placeholder.
 *
 * @param {string} categoria - uma de CATEGORIAS_SMART_LAYOUT.
 * @param {object} conteudo
 * @param {string} conteudo.template - código do template (meta.template do builder).
 * @param {object}   [conteudo.cover] - props do nó Cover (só se o perfil permitir).
 * @param {object}   [conteudo.metadados] - props do nó MetadataBar (codigo/versao/...).
 * @param {string}   [conteudo.watermarkTexto] - um de ESTADOS_WATERMARK (só se o perfil permitir).
 * @param {string}   [conteudo.nivelConfidencialidade] - um de NIVEIS_CONFIDENCIALIDADE (só se o perfil permitir).
 * @param {Array}    conteudo.secoes - [{ titulo, nivel?, numerada?, quebra?, quebraAntes?, conteudo: [noLiteral,...] }]
 * @param {Array}    [conteudo.aprovadores] - props de ApprovalBlock (só se o perfil permitir).
 * @param {*}        [conteudo.historicoRevisoes] - entradas de RevisionHistory (array, placeholder ou omisso).
 * @param {*}        [conteudo.signatarios] - signatários de SignatureBlock.
 * @param {Array}    [conteudo.anexos] - [{ titulo, conteudo: [noLiteral,...] }] (só se o perfil permitir).
 * @param {object}   [opcoes.headerOpcoes] - { variante?, mostrarSlogan?, documento? } (documento: v1.2 aditivo).
 * @param {object}   [opcoes.footerOpcoes] - { mostrarPaginacao?, mostrarDadosLegais?, documento?, dataGeracao? } (v1.2 aditivos).
 * @returns {object} árvore semântica imutável (mesmo formato de builder.build()).
 */
export function montarDocumento(categoria, conteudo = {}, opcoes = {}) {
  const perfil = resolverPerfil(categoria);
  const {
    template = null, cover, metadados, watermarkTexto, nivelConfidencialidade,
    secoes = [], aprovadores, historicoRevisoes, signatarios, anexos,
  } = conteudo;

  exigirPermissao(perfil, categoria, 'cover', cover);
  exigirPermissao(perfil, categoria, 'metadataBar', metadados);
  exigirPermissao(perfil, categoria, 'watermark', watermarkTexto);
  exigirPermissao(perfil, categoria, 'confidencialidade', nivelConfidencialidade);
  exigirPermissao(perfil, categoria, 'approvalBlock', aprovadores);
  exigirPermissao(perfil, categoria, 'anexos', anexos);
  exigirPermissao(perfil, categoria, 'revisionHistory', historicoRevisoes);

  const builder = criarBuilder({ template, categoria });

  // DocHeader/DocFooter via anexar() literal (não builder.Header()/Footer()):
  // as operações fluentes do B3 são anteriores ao v1.2 e só repassam
  // variante/mostrarSlogan (Header) e mostrarPaginacao/mostrarDadosLegais
  // (Footer) — a DocumentBuilder está congelada (não alterá-la), então os
  // campos aditivos documento/dataGeracao (v1.2 — SDP Configuration Fase 1)
  // só chegam ao nó por este caminho, já usado pelos demais componentes de
  // raiz (Cover/MetadataBar/Watermark/ConfidentialityBanner logo abaixo).
  // Validação continua fail-closed via validarArvoreOuFalhar() em build().
  const headerOpcoes = opcoes.headerOpcoes ?? {};
  builder.anexar({
    tipo: 'DocHeader',
    props: {
      variante: headerOpcoes.variante ?? 'padrao',
      mostrarSlogan: headerOpcoes.mostrarSlogan ?? false,
      ...(headerOpcoes.documento ? { documento: headerOpcoes.documento } : {}),
    },
  });

  // Cover deve ser o primeiro nó de CONTEÚDO (excluindo Header/Footer) —
  // 05_COMPONENT_LIBRARY.md §2.7 · validation/index.js (ERR_ARVORE_COVER_POSICAO).
  if (cover) builder.anexar({ tipo: 'Cover', props: cover });

  // MetadataBar/Watermark/ConfidentialityBanner são nós de RAIZ (irmãos de
  // DocHeader/DocFooter/Cover — node-types.js não os inclui em
  // CONTEUDO_DE_SECAO), portanto só podem ser anexados ANTES de qualquer
  // Section ser aberta.
  if (metadados) builder.anexar({ tipo: 'MetadataBar', props: metadados });
  if (watermarkTexto) builder.anexar({ tipo: 'Watermark', props: { texto: watermarkTexto } });
  if (nivelConfidencialidade) builder.anexar({ tipo: 'ConfidentialityBanner', props: { nivel: nivelConfidencialidade } });

  // Seções de conteúdo do chamador — Smart Layout só decide ORDEM/QUEBRA,
  // nunca o conteúdo (que já vem pronto, node a node, de quem chamou).
  const { quebraACada } = perfil.regrasEditoriais.documentoLongo;
  secoes.forEach((secao, indice) => {
    const precisaQuebraAutomatica = Number.isInteger(quebraACada) && quebraACada > 0 && indice > 0 && indice % quebraACada === 0;
    if (secao.quebraAntes || precisaQuebraAutomatica) builder.PageBreak();
    builder.Section(secao.titulo, {
      nivel: secao.nivel ?? 1,
      numerada: secao.numerada ?? true,
      quebra: secao.quebra ?? 'auto',
    });
    for (const noConteudo of secao.conteudo ?? []) {
      builder.anexar(aplicarRegraEditorial(noConteudo, perfil.regrasEditoriais));
    }
  });

  const montarAprovacao = () => {
    if (!aprovadores?.length) return;
    builder.Section('Aprovação', { nivel: 1, numerada: true });
    builder.anexar({ tipo: 'ApprovalBlock', props: { aprovadores } });
  };
  const montarHistorico = () => {
    if (!perfil.estrutura.revisionHistory.incluir) return;
    builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
    builder.RevisionHistory(historicoRevisoes, { titulo: 'Histórico de Revisões' });
  };
  const montarAssinaturas = () => {
    if (!signatarios) return;
    // SDP Configuration Fase 1: regra editorial "assinatura destacada" (perfis
    // Contrato/Aditivo) — mesmo mecanismo de PageBreak já usado acima para
    // documentoLongo/anexos, nenhuma operação nova; destaque = isolar a seção
    // de Assinaturas em página própria.
    if (perfil.regrasEditoriais.assinatura?.quebraAntes) builder.PageBreak();
    builder.Section('Assinaturas', { nivel: 1, numerada: true });
    builder.Signature(signatarios, { layoutGrupo: perfil.estrutura.signature.layoutGrupo });
  };

  // Posicionamento de assinatura (regra editorial do perfil): 'apos-aprovacao'
  // mantém a assinatura visualmente junto do bloco de aprovação (PAD — decisão
  // clínica e assinatura lidas em sequência); 'fim-documento' é o padrão dos
  // demais perfis (mesmo padrão já usado pelos 5 sentinelas existentes).
  if (perfil.estrutura.signature.posicao === 'apos-aprovacao') {
    montarAprovacao();
    montarAssinaturas();
    montarHistorico();
  } else {
    montarAprovacao();
    montarHistorico();
    montarAssinaturas();
  }

  if (perfil.estrutura.anexos.permitido && anexos?.length) {
    builder.PageBreak();
    builder.Section(perfil.regrasEditoriais.anexos.tituloSecao ?? 'Anexos', { nivel: 1, numerada: true });
    for (const anexo of anexos) {
      builder.Section(anexo.titulo, { nivel: 2, numerada: true });
      for (const no of anexo.conteudo ?? []) builder.anexar(no);
    }
  }

  // DocFooter é sempre nó de RAIZ (irmão de DocHeader/Cover), nunca filho de
  // Section — mas ao chegar aqui a pilha de seções do builder ainda tem a
  // última Section aberta (só é desempilhada quando outra Section de mesmo
  // nível/nível maior é aberta). builder.Footer() original contornava isso
  // escrevendo direto em builder.raiz; aqui fechamos a pilha explicitamente
  // para que o anexar() (mesmo usado por Cover/MetadataBar/Watermark/
  // ConfidentialityBanner acima) roteie corretamente para a raiz.
  builder.pilhaSecoes.length = 0;
  const footerOpcoes = opcoes.footerOpcoes ?? {};
  builder.anexar({
    tipo: 'DocFooter',
    props: {
      mostrarPaginacao: footerOpcoes.mostrarPaginacao ?? true,
      mostrarDadosLegais: footerOpcoes.mostrarDadosLegais ?? true,
      ...(footerOpcoes.documento ? { documento: footerOpcoes.documento } : {}),
      ...(footerOpcoes.dataGeracao ? { dataGeracao: footerOpcoes.dataGeracao } : {}),
    },
  });

  return builder.build();
}
