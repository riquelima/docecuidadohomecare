/**
 * documentos-premium/render/html.js — SDP-PO-014.
 *
 * Monta o DOCUMENTO HTML COMPLETO a partir do view-model. Este é o artefato
 * único que Preview, impressão e PDF consomem (§4): mesma árvore DOM, mesma
 * folha de estilo, mesmas páginas já materializadas. O parâmetro `modo`
 * altera exclusivamente a classe do `<body>`, e essa classe controla apenas
 * a moldura (sombra/respiro na tela × quebra real no papel).
 *
 * CABEÇALHO — modelo documental da Biblioteca (decisão do PO 15/08/2026,
 * 2ª rodada de refino). Sem capa; barra superior bipartida azul/dourada;
 * logo documental à esquerda, régua vertical, bloco de identidade
 * (categoria · instituição · tipo do documento); à direita, os chips de
 * metadados, centralizados verticalmente contra o bloco de identidade; e
 * filete azul fechando a faixa.
 *
 * O selo de situação ("APROVADA") saiu na 3ª rodada de refino e a linha de
 * controle sob o filete saiu na 4ª, ambos por decisão do PO. Os dois saíram
 * do view-model junto — não ficou caminho morto esperando reativação.
 *
 * Essa decisão REVOGA as vedações da §7 quanto a barra de metadados, ficha
 * técnica e categoria — o PO passou a exigi-las. Continuam de pé: nunca o
 * logo principal do sistema, nunca o logo do produto, nunca "Salutis Care
 * OS", nunca a chave técnica `proposta-comercial`; e o título documental
 * exato permanece obrigatório, agora como a linha de tipo do documento.
 *
 * RODAPÉ (§12): único para todos os formatos, ancorado no pé de toda página
 * — curta, cheia ou de continuação — porque a página é um flex container de
 * altura fixa e o rodapé é o último item de altura reservada, não um
 * elemento posicionado por cálculo. Número, versão, emissão e validade
 * migraram para os chips do cabeçalho na mesma decisão do PO.
 *
 * FAIL-CLOSED (§7): sem logo documental o documento não é montado. A
 * verificação já existe na resolução da marca; ela é repetida aqui de
 * propósito — a regra vale para o documento, então quem monta o documento
 * responde por ela, e nenhum caminho novo pode contorná-la por esquecimento.
 */
import { folhaPremiumEmitida } from '../folha.js';
import { TITULO_DOCUMENTO, planoDeBlocos } from '../blocos.js';
import { CABECALHO, ASSINATURA, SELO, RODAPE, TIPOGRAFIA } from '../tokens.js';
import { construirUnidades, esc } from './unidades.js';
import { paginar, agruparPagina } from './paginador.js';
import { medirUnidades, medirEstimado } from './medidor.js';
import { desenharSelos } from './selo.js';
import { desenharIcones } from './icones.js';
import { medirImagem, medirImagens, ativoRecortado, caixaDaProporcao } from './imagem.js';
import { normalizarViewModel } from '../viewModel/compatibilidade.js';

export class LogoDocumentalAusenteNoDocumento extends Error {
  constructor() {
    super('Logo para Documentos não configurado. O documento premium não é emitido sem ele — '
      + 'configure em Configurações → Sistema → Identidade da Empresa. O logo da interface e o logo '
      + 'do produto nunca são usados como substituto.');
    this.name = 'LogoDocumentalAusenteNoDocumento';
    this.code = 'ERR_LOGO_DOCUMENTAL_AUSENTE';
  }
}

const MODOS = new Set(['preview', 'impressao', 'pdf']);

const LADO_SELO = SELO.diametro;

/* ─────────────────────────── Cabeçalho ───────────────────────────── */

/**
 * Dimensões do logo em milímetros, a partir da proporção REAL do ativo.
 * Sem isto o cabeçalho precisa reservar a largura máxima — e o título fica
 * distante do logo — ou encolher a célula, e aí o html2canvas some com a
 * imagem. Medido uma vez por documento (o cache é por URL, em imagem.js).
 *
 * Quando o ativo é largo demais, quem cede é a ALTURA junto com a largura:
 * medirImagem reduz as duas preservando a proporção. Limitar só a largura
 * era o que achatava o logo no PDF.
 */
async function medirLogo(url) {
  const ativo = await ativoRecortado(url);
  const caixa = caixaDaProporcao(
    ativo.proporcao, CABECALHO.alturaLogo, CABECALHO.larguraMaximaLogo,
  );
  return { ...caixa, src: ativo.url };
}

function chipHtml(chip) {
  return '<div class="pp-cab-chip-celula">'
    + '<div class="pp-cab-chip"><div class="pp-cab-chip-conteudo">'
    + `<span class="pp-cab-chip-rotulo">${esc(chip.rotulo)}</span>`
    + `<span class="pp-cab-chip-valor">${esc(chip.valor || '—')}</span>`
    + '</div></div></div>';
}

/**
 * Cabeçalho documental — modelo da Biblioteca (decisão do PO 15/08/2026).
 *
 * Quatro faixas empilhadas, nesta ordem e sem exceção: barra bipartida,
 * corpo (marca à esquerda, metadados à direita), filete azul, linha de
 * controle. Nenhuma delas é posicionada por cálculo: são blocos em fluxo
 * dentro de um cabeçalho de altura fixa, e é isso que faz a repetição em
 * todas as páginas ser idêntica por construção.
 *
 * TUDO em tabela, nada em flex. O html2canvas — que produz o PDF — não
 * centraliza flex de forma confiável e posiciona o conteúdo pelo início da
 * caixa. A régua vertical entre o logo e a identidade é `border-left` da
 * célula de identidade, não um elemento de altura 100%, pela mesma razão.
 */
function cabecalhoHtml(vm, logo) {
  const c = vm.cabecalho || {};
  const larguraLogo = logo.larguraMm.toFixed(2);
  const alturaLogo = logo.alturaMm.toFixed(2);
  const chips = (c.chips || []).filter((x) => x && x.rotulo);
  const linhas = [];
  for (let i = 0; i < chips.length; i += 2) {
    linhas.push(`<div class="pp-cab-chip-linha">${chips.slice(i, i + 2).map(chipHtml).join('')}</div>`);
  }

  const identidade = '<div class="pp-cab-identidade">'
    + (c.categoria ? `<span class="pp-cab-categoria">${esc(c.categoria)}</span>` : '')
    + (c.instituicao ? `<span class="pp-cab-instituicao">${esc(c.instituicao)}</span>` : '')
    + `<span class="pp-cab-tipo">${esc(c.tipoDocumento || vm.documento.titulo || TITULO_DOCUMENTO)}</span>`
    + '</div>';

  return '<header class="pp-cabecalho">'
    + '<div class="pp-cab-barra">'
    + '<span class="pp-cab-barra-azul"></span><span class="pp-cab-barra-ouro"></span>'
    + '</div>'
    + '<div class="pp-cab-corpo">'
    + '<div class="pp-cab-marca">'
    + `<div class="pp-cab-logo-celula" style="width:${larguraLogo}mm">`
    + `<img class="pp-cabecalho-logo" style="width:${larguraLogo}mm;height:${alturaLogo}mm" src="${esc(logo.src || vm.marca.logo)}" alt="">`
    + '</div>'
    + `<div class="pp-cab-identidade-celula">${identidade}</div>`
    + '</div>'
    + `<div class="pp-cab-meta"><div class="pp-cab-chips">${linhas.join('')}</div></div>`
    + '</div>'
    + '<div class="pp-cab-filete"></div>'
    + '</header>';
}

/* ───────────────────────────── Rodapé ────────────────────────────── */

function linha(valor) {
  return valor ? `<span class="pp-rodape-linha">${esc(valor)}</span>` : '';
}

/**
 * Rodapé documental — modelo da Biblioteca: filete dourado, caixa azul clara
 * com cantos arredondados, logo à esquerda, identificação institucional em
 * seguida e, à direita, canais e paginação.
 *
 * As duas colunas chegam prontas do view-model (`rodape.identificacao` e
 * `rodape.canais`): esta função só as desenha. Nenhuma decisão de ordem ou
 * de rótulo acontece aqui.
 *
 * A §12 continua atendida — os itens identificadores estão em toda página.
 * O que mudou foi ONDE: número, versão, emissão e validade vivem nos chips
 * do cabeçalho, e o rodapé carrega a identificação institucional.
 *
 * O endereço aparece RESUMIDO (bairro e cidade/UF), por decisão do PO:
 * logradouro, número e complemento não interessam ao cliente e faziam a
 * linha quebrar. A redução acontece no view-model, a partir dos campos
 * estruturados de `organization_settings.address` — não por corte de string.
 */
function rodapeHtml(vm, pagina, total, logo, icones) {
  const r = vm.rodape;
  const colunaLogo = logo?.src
    ? `<div class="pp-rodape-coluna pp-rodape-coluna--logo"><img class="pp-rodape-logo" style="width:${logo.larguraMm.toFixed(2)}mm;height:${logo.alturaMm.toFixed(2)}mm" src="${esc(logo.src)}" alt=""></div>`
    : '';

  const identificacao = (r.identificacao || []).map((l) => (l.forte
    ? `<span class="pp-rodape-linha pp-rodape-empresa">${esc(l.texto)}</span>`
    : linha(l.texto))).join('');

  // Cada canal leva o pictograma à esquerda do texto; o par inteiro é que
  // se alinha à direita. O ícone é a MESMA imagem que o PDF e o DOCX usam.
  const canais = (r.canais || []).map((c) => {
    const icone = icones?.get(c.tipo);
    const marca = icone
      ? `<img class="pp-rodape-icone" style="width:${RODAPE.ladoIcone}mm;height:${RODAPE.ladoIcone}mm" src="${icone.dataUrl}" alt="">`
      : '';
    return `<span class="pp-rodape-linha pp-rodape-canal">${marca}<span class="pp-rodape-canal-texto">${esc(c.texto)}</span></span>`;
  }).join('');

  return '<footer class="pp-rodape"><div class="pp-rodape-ancora">'
    + '<div class="pp-rodape-filete"></div>'
    + '<div class="pp-rodape-caixa"><div class="pp-rodape-grade">'
    + colunaLogo
    + `<div class="pp-rodape-coluna">${identificacao}</div>`
    + '<div class="pp-rodape-coluna pp-rodape-coluna--direita">'
    + canais
    + `<span class="pp-rodape-linha pp-rodape-paginacao">Página ${pagina} de ${total}</span>`
    + '</div>'
    + '</div></div>'
    + '</div></footer>';
}

/* ────────────────────────────── Página ───────────────────────────── */

function grupoHtml(grupo, selos) {
  const selo = selos?.get(grupo.numero);
  const marcaSelo = grupo.numero == null
    ? ''
    : (selo
      // Largura e altura repetidas no atributo style, iguais entre si: o selo
      // é 1:1 por exigência da §6, e o html2canvas desenha a imagem esticada
      // até a caixa. Uma caixa quadrada explícita é o que garante o círculo.
      ? `<img class="pp-selo-img" style="width:${LADO_SELO}mm;height:${LADO_SELO}mm" src="${selo.dataUrl}" alt="${grupo.numero}">`
      : `<span class="pp-selo">${grupo.numero}</span>`);
  const classeSecao = grupo.continuacao ? 'pp-bloco pp-bloco-continuacao' : 'pp-bloco';
  const corpo = grupo.unidades.map((u) => u.corpo).join('');
  // Selo e título em CÉLULAS separadas, ambas centralizadas verticalmente
  // pela linha da tabela — a única construção que html2canvas e navegador
  // resolvem igual (ver a nota em folha.js).
  return `<section class="${classeSecao}" data-bloco="${esc(grupo.blocoId)}">`
    + '<div class="pp-bloco-titulo">'
    + (grupo.numero == null ? '' : `<div class="pp-selo-celula">${marcaSelo}</div>`)
    + `<div class="pp-titulo-celula"><span class="pp-bloco-titulo-texto">${esc(grupo.titulo)}</span></div>`
    + '</div>'
    + `${corpo}</section>`;
}

function paginaHtml(vm, unidadesDaPagina, numero, total, selos, logo, logoRodape, icones) {
  const grupos = agruparPagina(unidadesDaPagina).map((g) => grupoHtml(g, selos)).join('');
  return `<div class="pp-pagina" data-pagina="${numero}" data-total="${total}">`
    + cabecalhoHtml(vm, logo)
    + `<main class="pp-corpo">${grupos}</main>`
    + rodapeHtml(vm, numero, total, logoRodape, icones)
    + '</div>';
}

/* ───────────────────────────── Documento ─────────────────────────── */

function documentoHtml(vm, paginas, modo, selos, logo, logoRodape, icones) {
  const total = paginas.length;
  const corpo = paginas.map((p, i) => paginaHtml(vm, p, i + 1, total, selos, logo, logoRodape, icones)).join('');
  const titulo = [vm.documento.titulo, vm.documento.numero].filter(Boolean).join(' — ');
  return '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n'
    + '<meta charset="utf-8">\n'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + `<title>${esc(titulo)}</title>\n`
    + `<style>\n${folhaPremiumEmitida()}\n</style>\n`
    + '</head>\n'
    + `<body class="pp-doc pp-modo-${modo}" data-modalidade="${esc(vm.modalidade)}" `
    + `data-paginas="${total}" data-vm="${esc(vm.versao)}">\n${corpo}\n</body>\n</html>`;
}

/**
 * Renderiza o documento premium.
 *
 * @param {object} vm             view-model canônico
 * @param {object} [opcoes]
 * @param {'preview'|'impressao'|'pdf'} [opcoes.modo='preview']
 * @param {Document|null} [opcoes.documentoAlvo]  DOM usado para medir
 * @param {boolean} [opcoes.permitirEstimativa=false]  só para testes
 * @returns {Promise<{html:string, paginas:number, diagnostico:object}>}
 */
export async function renderizarPremiumHtml(entrada, opcoes = {}) {
  const modo = opcoes.modo || 'preview';
  if (!MODOS.has(modo)) throw new Error(`[documentos-premium/render] modo inválido: ${modo}`);
  // Snapshot antigo é promovido ANTES de qualquer leitura de campo — nenhum
  // ponto do renderizador precisa saber que existiram formas anteriores.
  const vm = normalizarViewModel(entrada);
  if (!vm?.marca?.logo) throw new LogoDocumentalAusenteNoDocumento();

  // Os ativos de identidade são medidos ANTES de montar as unidades: a caixa
  // precisa nascer com a proporção do arquivo, porque o html2canvas ignora
  // object-fit e desenha a imagem esticada até preencher a caixa (§4/§11).
  const [logo, logoRodape, imagens] = await Promise.all([
    medirLogo(vm.marca.logo),
    // O mesmo ativo recortado, na altura do rodapé — a medida é cacheada por
    // URL, então o recorte acontece uma vez só por documento.
    medirImagem(vm.marca.logo, RODAPE.alturaLogo, RODAPE.larguraColunaLogo)
      .then(async (caixa) => ({ ...caixa, src: (await ativoRecortado(vm.marca.logo)).url })),
    medirImagens(
      (vm.validacao?.assinantes || []).map((a) => a.imagem),
      ASSINATURA.alturaAtivo,
      ASSINATURA.larguraLinha,
    ),
  ]);

  const unidades = construirUnidades(vm, { imagens });
  if (!unidades.length) {
    throw new Error('[documentos-premium/render] o documento não produziu nenhum bloco visível — '
      + 'verifique a modalidade e os dados da proposta.');
  }

  const alvo = opcoes.documentoAlvo ?? (typeof document !== 'undefined' ? document : null);
  const medidas = alvo
    ? await medirUnidades(unidades, alvo)
    : (opcoes.permitirEstimativa ? medirEstimado(unidades) : (() => {
      throw new Error('[documentos-premium/render] medição indisponível: renderize no navegador. '
        + 'Estimativa só é permitida em teste (permitirEstimativa).');
    })());

  const { paginas, diagnostico } = paginar(unidades, medidas);
  // Selos desenhados uma vez por documento e reaproveitados em todas as
  // páginas — o cache do módulo garante que dois documentos na mesma sessão
  // usem o mesmo bitmap.
  const selos = desenharSelos(planoDeBlocos(vm));
  const icones = desenharIcones(
    (vm.rodape?.canais || []).map((c) => c.tipo), RODAPE.ladoIcone, TIPOGRAFIA.rodape.cor,
  );
  return {
    html: documentoHtml(vm, paginas, modo, selos, logo, logoRodape, icones),
    paginas: paginas.length,
    diagnostico: { ...diagnostico, unidades: unidades.length, modo },
  };
}

export { construirUnidades };
