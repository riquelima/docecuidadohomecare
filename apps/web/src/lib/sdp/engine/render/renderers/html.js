/**
 * SDP · Renderer HTML — primeira porta plugável do Render Engine (B6)
 * Especificação congelada: 08_RENDER_ENGINE.md §4 · Cláusulas: SC-ARQ-04,
 * CT-02(b), SC-DS-02/04.
 *
 * PRINCÍPIOS DESTA IMPLEMENTAÇÃO
 * 1. É A ÚNICA PORTA da SDP onde sintaxe de marcação/CSS é permitida — o
 *    núcleo do Render Engine (`engine/render/index.js`) nunca conhece HTML
 *    (SC-ARQ-04 · CT-12). Este arquivo é, por definição, a exclusão
 *    sancionada da varredura de tecnologia de renderização no núcleo.
 * 2. RASTREABILIDADE (CT-02b): todo valor visual da saída é uma referência
 *    `var(--nome-do-token)` a uma custom property CSS declarada em `:root`
 *    a partir do `mapaTokensResolvidos` do `DocumentoRenderizavel` — nenhum
 *    valor literal solto (hex/px/pt/mm) fora desse bloco `:root`.
 * 3. Projeção CONTÍNUA (não paginada): comportamentos de página real
 *    (ancoragem de rodapé, repetição de cabeçalho por página, "página N de
 *    M", quebra física) são do Print Engine (B7). Este renderer HONRA a
 *    instrução semanticamente onde cabe em fluxo contínuo (ex.: PageBreak
 *    vira um separador visível de seção) e REGISTRA em `avisos` sempre que
 *    ignora um comportamento de paginação real — nunca silenciosamente
 *    (SC-ARQ-04, ADR-005).
 * 4. Segurança de conteúdo (10 §4.3, herdada do B5): todo texto de dado é
 *    tratado como DADO — HTML-escapado antes de entrar na marcação; nunca
 *    interpretado como marcação.
 * 5. Determinismo (SC-GLD-02): função pura, sem timestamp, sem aleatoriedade,
 *    sem depender de ordem não determinística de iteração — mesma entrada
 *    produz a mesma string byte a byte.
 * 6. Alinhamento de texto (`text-align`) usa palavra-chave CSS semântica
 *    (`left`/`center`/`justify`) diretamente, não `var(--token)`: não é
 *    "valor visual" no sentido de SC-DS-04 (cor/medida/fonte) — é escolha
 *    estrutural fechada (05 §2.4 `alinhamento`), o mesmo tratamento já dado
 *    à escolha de tag HTML (`ol`/`ul`, `h1..h4`), que também não é token.
 *
 * FRONTEIRA: consumidor de `engine/render/index.js` (DocumentoRenderizavel).
 * Não é importado pelo núcleo — só o núcleo é importado por ele.
 *
 * CAMADA VISUAL ESTRUTURAL (Auditoria da Cadeia SDP, 2026-07-21): o bloco
 * `:root{...}` abaixo só declara CUSTOM PROPERTIES — nunca definiu regras de
 * caixa (display/grid/padding/margin/font-size) para as classes `doc-*` que
 * este mesmo arquivo emite, lacuna que fazia todo documento cair no HTML
 * "cru" do navegador. `FOLHA_ESTRUTURAL_SDP` (dds/structural-stylesheet) é
 * essa camada que faltava — importada aqui porque esta é a ÚNICA porta
 * sancionada para sintaxe CSS na SDP (SC-ARQ-04, princípio 1 acima); nenhuma
 * árvore semântica, Component Library, Design Tokens, Template Registry,
 * Publisher ou Document Projection foi alterada para esta correção.
 */
import { FOLHA_ESTRUTURAL_SDP_EMITIDA } from '../../../dds/structural-stylesheet/index.js';
import { dimensaoAssinaturaMm } from '../dimensaoAssinatura.js';

/* ── Utilitários de tradução token → CSS (exclusivos desta porta) ───────── */

function kebab(nomeToken) {
  return `--${nomeToken.replace(/\./g, '-')}`;
}

function escaparHtml(texto) {
  if (texto === null || texto === undefined) return '';
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Ordem canônica do shorthand CSS `border` (width style color) — única forma composta do catálogo (06 §2.5, `largura/estilo/cor`). */
const ORDEM_SHORTHAND_BORDA = ['largura', 'estilo', 'cor'];

/**
 * `{ valor, origem }` resolvido pelo Render Engine → referência CSS var()
 * rastreável (CT-02b). Token COMPOSTO (ex.: `border.brand.accent` — 06 §2.5)
 * não tem custom property própria em `:root` (só as sub-chaves, geradas por
 * `blocoRoot`) — vira o shorthand `var(--x-largura) var(--x-estilo) var(--x-cor)`,
 * na ordem exigida pela sintaxe do `border` (width style color).
 */
function cssVar(campo, sufixo) {
  if (!campo || typeof campo !== 'object' || !('origem' in campo)) return null;
  if (sufixo) return `var(${kebab(campo.origem)}-${sufixo})`;
  if (campo.valor && typeof campo.valor === 'object' && !Array.isArray(campo.valor)) {
    const base = kebab(campo.origem);
    return ORDEM_SHORTHAND_BORDA
      .filter((chave) => chave in campo.valor)
      .map((chave) => `var(${base}-${chave})`)
      .join(' ');
  }
  return `var(${kebab(campo.origem)})`;
}

/** Gera as declarações `:root{...}` a partir do mapa de tokens resolvidos (única fonte de valor visual literal desta porta — SC-DS-04). */
function blocoRoot(mapaTokensResolvidos) {
  const linhas = [];
  for (const nome of Object.keys(mapaTokensResolvidos).sort()) {
    const valor = mapaTokensResolvidos[nome];
    if (valor && typeof valor === 'object') {
      for (const sub of Object.keys(valor).sort()) {
        linhas.push(`  ${kebab(nome)}-${sub}: ${valor[sub]};`);
      }
    } else {
      linhas.push(`  ${kebab(nome)}: ${valor};`);
    }
  }
  return `:root {\n${linhas.join('\n')}\n}`;
}

/* ── Renderizadores por tipo de nó ────────────────────────────────────────
 * Cada função recebe o nó RESOLVIDO (saída do Render Engine: tipo, conteudo,
 * estilo, impressao, filhos?) e o contexto { avisos, renderizarFilhos }. */

function avisar(ctx, mensagem) {
  ctx.avisos.push(mensagem);
}

function estiloDecls(no, campos) {
  const decls = [];
  for (const [propriedadeCss, caminho] of Object.entries(campos)) {
    const campo = caminho.split('.').reduce((v, k) => v?.[k], no.estilo);
    const ref = cssVar(campo);
    if (ref) decls.push(`${propriedadeCss}: ${ref}`);
  }
  return decls;
}

function estiloAttr(decls) {
  return decls.length > 0 ? ` style="${decls.join('; ')}"` : '';
}

function estiloContainer(no, campos) {
  return estiloAttr(estiloDecls(no, campos));
}

const RENDERIZADORES = {
  DocHeader(no, ctx) {
    if (no.impressao?.repetePorPagina) {
      avisar(ctx, 'DocHeader.impressao.repetePorPagina ignorado — renderer HTML contínuo não pagina (Print Engine, SC-PRT-01 — B7)');
    }
    const { logo, nome, slogan, documento } = no.conteudo;
    const estiloFilete = estiloContainer(no, { 'border-bottom': 'fileteInferior' });
    const logoHtml = logo?.referencia ? `<img class="doc-header__logo" src="${escaparHtml(logo.referencia)}" alt="${escaparHtml(nome)}">` : '';
    const sloganHtml = slogan ? `<p class="doc-header__slogan">${escaparHtml(slogan)}</p>` : '';
    // v1.1 (padrão definitivo, SDP Configuration Fase 1): nome do documento +
    // categoria, priorizados junto do logotipo/nome da empresa (opcional, aditivo).
    // SDP-PO-013 (rodada 20 — cabeçalho definitivo, referência visual
    // homologada pelo PO 13/08/2026): quando presente, `documento.nome` deixa
    // de dividir a mesma linha do logo/nome fantasia (o formato anterior
    // espremia os dois numa faixa única e o logo saía pequeno demais). O
    // cabeçalho passa a ter DUAS FAIXAS: (1) "tira de marca" compacta — logo
    // reduzido + nome fantasia, com o filete dourado (fileteInferior) por
    // baixo dela; (2) título do documento como bloco autônomo, maior, abaixo
    // da tira — mesma hierarquia da referência aprovada. SEM 'documento' (a
    // maioria dos templates hoje: Ata/Contrato/PAD/Recibo/etc.), o
    // comportamento permanece EXATAMENTE o de antes (uma única faixa, logo +
    // nome fantasia como título, filete dourado ao pé de toda a faixa) —
    // nenhuma regressão para quem não usa o prop.
    if (documento) {
      const marcaHtml = `<div class="doc-header__marca"${estiloFilete}>${logoHtml}<p class="doc-header__nome">${escaparHtml(nome)}</p>${sloganHtml}</div>`;
      const documentoHtml = `<p class="doc-header__documento">${escaparHtml(documento.nome)}</p>`;
      return `<header class="doc-header doc-header--documento">${marcaHtml}${documentoHtml}</header>`;
    }
    return `<header class="doc-header"${estiloFilete}>${logoHtml}<p class="doc-header__nome">${escaparHtml(nome)}</p>${sloganHtml}</header>`;
  },

  DocFooter(no, ctx) {
    if (no.impressao?.ancoradoNaBase) {
      avisar(ctx, 'DocFooter.impressao.ancoradoNaBase ignorado — ancoragem física é do Print Engine (SC-PRT-03 — B7)');
    }
    if (no.conteudo.paginacao) {
      avisar(ctx, 'DocFooter.paginacao ("página N de M") ignorada aqui — numeração física real é produzida nativamente pelo Print Engine via @page/@bottom-right (B7), não pela marcação desta porta');
    }
    // v1.1 (padrão definitivo, SDP Configuration Fase 1): 3 colunas —
    // esquerda (dados legais), centro (identificação do documento), direita
    // (data de geração; a paginação física continua sendo do Print Engine).
    // Nunca inclui logotipo — rodapé extremamente discreto, sem ícones/caixas.
    const { dadosLegais, documento, dataGeracao, emissao, validade, canal } = no.conteudo;
    const colEsquerda = dadosLegais
      ? `<div class="doc-footer__coluna doc-footer__coluna--esquerda">` +
        (dadosLegais.fantasia ? `<p class="doc-footer__legal doc-footer__legal--fantasia"><strong>${escaparHtml(dadosLegais.fantasia)}</strong></p>` : '') +
        `<p class="doc-footer__legal">${escaparHtml(dadosLegais.razaoSocial)}</p>` +
        `<p class="doc-footer__legal">${escaparHtml(dadosLegais.documentoFiscal)}</p>` +
        (dadosLegais.endereco ? `<p class="doc-footer__legal">${escaparHtml(dadosLegais.endereco)}</p>` : '') +
        `</div>`
      : '';
    const colCentro = documento
      ? `<div class="doc-footer__coluna doc-footer__coluna--centro">` +
        `<p class="doc-footer__documento">${escaparHtml(documento.nome)}</p>` +
        (documento.codigo ? `<p class="doc-footer__documento">${escaparHtml(documento.codigo)}</p>` : '') +
        (documento.versao ? `<p class="doc-footer__documento">${escaparHtml(String(documento.versao).replace(/^v?/i, 'v'))}</p>` : '') +
        (canal ? `<p class="doc-footer__documento">${escaparHtml(canal)}</p>` : '') +
        `</div>`
      : '';
    const linhasDireita =
      (emissao ? `<p class="doc-footer__data">${escaparHtml(emissao)}</p>` : '') +
      (validade ? `<p class="doc-footer__data">${escaparHtml(validade)}</p>` : '') +
      (dataGeracao ? `<p class="doc-footer__data">${escaparHtml(dataGeracao)}</p>` : '');
    const colDireita = linhasDireita
      ? `<div class="doc-footer__coluna doc-footer__coluna--direita">${linhasDireita}</div>`
      : '';
    const estilo = estiloContainer(no, { 'border-top': 'fileteSuperior' });
    return `<footer class="doc-footer"${estilo}>${colEsquerda}${colCentro}${colDireita}</footer>`;
  },

  Section(no, ctx) {
    const nivel = Math.min(Math.max(no.conteudo.nivel ?? 1, 1), 4);
    const tag = `h${nivel}`;
    // Fase 7 (Campanha DDS Coverage 100%, 2026-07-21): faixa de fundo
    // full-width para o título de Section nivel 1 numerada — mesma condição
    // de `seloNumerico` (ver component-library/index.js, aparencia.faixa).
    // Fecha a lacuna "Faixa de seção (banner navy full-width)" da Auditoria
    // de Regressão do Layout Premium. Quando ativa, a cor do título vem de
    // `faixa.texto` (invertida, para contraste sobre o fundo) em vez de
    // `tituloPorNivel.N.cor` — nunca as duas ao mesmo tempo.
    const estiloTitulo = no.conteudo.seloNumerico
      ? estiloContainer(no, { background: 'faixa.superficie', color: 'faixa.texto' })
      : estiloContainer(no, { color: `tituloPorNivel.${nivel}.cor` });
    // Campanha DDS Coverage 100% (2026-07-21): `seloNumerico` já é calculado
    // pelo Component Library desde a DDS v1.1 (Biblioteca Documental Premium,
    // 2026-07-17 — component-library/index.js, aparencia.selo) mas nunca
    // tinha tradução nesta porta — o nó existia na árvore e era descartado
    // silenciosamente (SC-ARQ-04). Selo numerado circular usa exclusivamente
    // os campos já declarados em `aparencia.selo` (diametro/raio/superficie/
    // texto) — nenhum token novo, nenhuma cor/medida literal.
    let prefixoHtml = '';
    if (no.conteudo.seloNumerico && no.conteudo.numero) {
      const estiloSelo = estiloContainer(no, {
        width: 'selo.diametro',
        height: 'selo.diametro',
        'border-radius': 'selo.raio',
        background: 'selo.superficie',
        color: 'selo.texto',
      });
      prefixoHtml = `<span class="doc-section__selo"${estiloSelo}>${escaparHtml(no.conteudo.numero)}</span>`;
    } else if (no.conteudo.numero) {
      prefixoHtml = `${escaparHtml(no.conteudo.numero)}. `;
    }
    const classeSelo = no.conteudo.seloNumerico ? ' doc-section--com-selo' : '';
    const classeFaixa = no.conteudo.seloNumerico ? ' doc-section__titulo--faixa' : '';
    const titulo = `<${tag} class="doc-section__titulo${classeFaixa}"${estiloTitulo}>${prefixoHtml}${escaparHtml(no.conteudo.titulo)}</${tag}>`;
    return `<section class="doc-section doc-section--nivel-${nivel}${classeSelo}">${titulo}${ctx.renderizarFilhos(no.filhos, ctx)}</section>`;
  },

  Paragraph(no) {
    // Ênfases inline semânticas (forte/enfase — 05 §2.4): a especificação
    // congelada (04/05) não define sintaxe concreta de marca inline dentro
    // de `conteudo` — registrado como pendência aberta (não implementado
    // nesta versão; ver B6_HOMOLOGACAO.md §divergências). Conteúdo tratado
    // como texto plano, escapado (10 §4.3).
    const alinhamento = { inicio: 'left', centro: 'center', justificado: 'justify' }[no.conteudo.alinhamento] ?? 'left';
    const decls = [`text-align: ${alinhamento}`, ...estiloDecls(no, { color: 'texto.cor' })];
    return `<p class="doc-paragraph"${estiloAttr(decls)}>${escaparHtml(no.conteudo.texto)}</p>`;
  },

  ListBlock(no) {
    const tag = no.conteudo.ordenada ? 'ol' : 'ul';
    const renderizarItens = (itens) => itens.map((item) => {
      if (item && typeof item === 'object' && Array.isArray(item.itens)) {
        const subTag = item.ordenada ? 'ol' : 'ul';
        return `<li>${escaparHtml(item.texto ?? '')}<${subTag}>${renderizarItens(item.itens)}</${subTag}></li>`;
      }
      return `<li>${escaparHtml(item)}</li>`;
    }).join('');
    return `<${tag} class="doc-list">${renderizarItens(no.conteudo.itens ?? [])}</${tag}>`;
  },

  PageBreak(no, ctx) {
    avisar(ctx, 'PageBreak ignorado como quebra física — HTML contínuo; composição paginada real é do Print Engine (B7)');
    return '<hr class="doc-pagebreak" aria-hidden="true">';
  },

  Cover(no, ctx) {
    if (no.impressao?.suprimeDocHeaderNestaPagina) {
      avisar(ctx, 'Cover.impressao.suprimeDocHeaderNestaPagina não aplicável — supressão por página é comportamento do Print Engine (exceção única SC-PRT-01 — B7)');
    }
    const { titulo, subtitulo, destinatario, data, marca } = no.conteudo;
    const partes = [`<h1 class="doc-cover__titulo">${escaparHtml(titulo)}</h1>`];
    if (subtitulo) partes.push(`<p class="doc-cover__subtitulo">${escaparHtml(subtitulo)}</p>`);
    if (destinatario) partes.push(`<p class="doc-cover__destinatario">${escaparHtml(destinatario)}</p>`);
    if (data) partes.push(`<p class="doc-cover__data">${escaparHtml(data)}</p>`);
    partes.push(`<p class="doc-cover__marca">${escaparHtml(marca?.nome)}</p>`);
    return `<section class="doc-cover">${partes.join('')}</section>`;
  },

  Divider(no) {
    const estilo = estiloContainer(no, { 'border-top': 'variantes.padrao.linha' });
    return `<hr class="doc-divider"${estilo}>`;
  },

  Field(no) {
    // BUG-003 (homologação B15, 2026-07-17): campo opcional (obrigatorio:
    // false) sem valor resolvido — omite o par rótulo/valor inteiro em vez
    // de imprimir uma linha em branco. Campo obrigatório sem valor nunca
    // chega até aqui — o Placeholder Engine já barra com
    // ERR_PLACEHOLDER_NAO_RESOLVIDO antes da etapa de renderização (B5).
    const valor = no.conteudo.valor;
    if (valor === null || valor === undefined || valor === '') return '';
    const estiloRotulo = estiloContainer(no, { color: 'rotulo.cor' });
    // SDP-PO-013 (rodada premium, 2026-08-13) — Field.tom: mesma aparência
    // de Badge (.doc-badge, tokens tons.*) aplicada ao VALOR do campo, em
    // vez de texto cru. Achado real: "Situação" na Proposta Comercial
    // (Escolhido/Não escolhido) não tinha nenhuma distinção visual de
    // status. Aditivo — sem `tom`, comportamento idêntico ao de sempre.
    const valorHtml = no.conteudo.tom
      ? `<span class="doc-field__valor doc-badge doc-badge--${no.conteudo.tom}"${estiloContainer(no, { background: `tons.${no.conteudo.tom}.superficie`, color: `tons.${no.conteudo.tom}.texto` })}>${escaparHtml(valor)}</span>`
      : `<span class="doc-field__valor">${escaparHtml(valor)}</span>`;
    // SDP-PO-013 (rodada premium) — classe .doc-field--selo aplicada AQUI
    // (marcação explícita no HTML), não via seletor CSS :has(.doc-badge):
    // achado real — o motor de paginação/composição de PDF do Chromium
    // (page.pdf(), usado por "Imprimir"/"Baixar PDF") não honra :has() do
    // mesmo jeito que o DOM em tela (getComputedStyle e screenshot batiam;
    // só o PDF rasterizado divergia). Marcação explícita no HTML nunca
    // depende de suporte do seletor no motor que consome o CSS.
    const classeField = no.conteudo.tom ? 'doc-field doc-field--selo' : 'doc-field';
    return `<div class="${classeField}"><span class="doc-field__rotulo"${estiloRotulo}>${escaparHtml(no.conteudo.rotulo)}</span>${valorHtml}</div>`;
  },

  FieldGroup(no, ctx) {
    const titulo = no.conteudo.titulo ? `<h4 class="doc-fieldgroup__titulo">${escaparHtml(no.conteudo.titulo)}</h4>` : '';
    // Auditoria da Cadeia SDP (2026-07-21): `colunas` é um domínio fechado
    // 1..3 (validado em node-types.js), mesmo tratamento já dado a outros
    // domínios fechados nesta porta (doc-table--variante, doc-badge--tom,
    // doc-section--nivel-N) — vira modificador de classe consumido por
    // regras estáticas em dds/structural-stylesheet (número puro, nunca
    // token/valor visual — não é "estilo inline" no sentido de SC-DS-04).
    const colunas = no.conteudo.colunas ?? 1;
    const variante = no.conteudo.variante ?? 'padrao';
    if (variante === 'tabela') {
      // Fase 3 (Campanha DDS Coverage 100%, 2026-07-21): variante aditiva que
      // projeta os Field filhos diretamente em linhas rótulo/valor (mesma
      // fonte única de verdade — nenhum HTML/CSS legado copiado). Substitui,
      // pela arquitetura oficial da SDP, os padrões legados "doc-5w2h"
      // (colunas: 2) e "doc-table--cadastro" (colunas: 1) — um único
      // componente aditivo, sem tratamento especial por template (SC-ARQ-04).
      const camposVisiveis = (no.filhos ?? []).filter((f) => f?.conteudo?.valor !== null && f?.conteudo?.valor !== undefined && f.conteudo.valor !== '');
      const linhas = [];
      for (let i = 0; i < camposVisiveis.length; i += colunas) {
        const grupo = camposVisiveis.slice(i, i + colunas);
        const celulas = grupo.map((f) => `<th>${escaparHtml(f.conteudo.rotulo)}</th><td>${escaparHtml(f.conteudo.valor)}</td>`).join('');
        linhas.push(`<tr>${celulas}</tr>`);
      }
      return `${titulo}<table class="doc-fieldgroup doc-fieldgroup--tabela doc-fieldgroup--colunas-${colunas}"><tbody>${linhas.join('')}</tbody></table>`;
    }
    return `<div class="doc-fieldgroup doc-fieldgroup--colunas-${colunas}">${titulo}${ctx.renderizarFilhos(no.filhos, ctx)}</div>`;
  },

  Table(no) {
    const { colunas, celulasFormatadas, linhas } = no.conteudo;
    const linhasFonte = Array.isArray(celulasFormatadas) ? celulasFormatadas : (Array.isArray(linhas) ? linhas : []);
    const cabecalho = `<thead><tr>${colunas.map((c) => `<th style="text-align: ${c.alinhamento === 'fim' ? 'right' : c.alinhamento === 'centro' ? 'center' : 'left'}">${escaparHtml(c.rotulo)}</th>`).join('')}</tr></thead>`;
    const corpo = `<tbody>${linhasFonte.map((linha) => `<tr>${colunas.map((c) => `<td>${escaparHtml(linha?.[c.chave])}</td>`).join('')}</tr>`).join('')}</tbody>`;
    return `<table class="doc-table doc-table--${no.conteudo.variante}">${cabecalho}${corpo}</table>`;
  },

  Badge(no) {
    const estilo = estiloContainer(no, { background: `tons.${no.conteudo.tom}.superficie`, color: `tons.${no.conteudo.tom}.texto` });
    return `<span class="doc-badge doc-badge--${no.conteudo.tom}"${estilo}>${escaparHtml(no.conteudo.texto)}</span>`;
  },

  Callout(no) {
    const estilo = estiloContainer(no, { 'border-left': `tipos.${no.conteudo.tipo}.filete`, background: `tipos.${no.conteudo.tipo}.superficie` });
    const titulo = no.conteudo.titulo ? `<strong class="doc-callout__titulo">${escaparHtml(no.conteudo.titulo)}</strong>` : '';
    const conteudo = typeof no.conteudo.conteudo === 'string' ? escaparHtml(no.conteudo.conteudo) : '';
    // SDP-PO-013 (rodada premium, 2026-08-13) — Callout.enfase: 'destaque'
    // dá peso tipográfico maior (ver ENFASES_CALLOUT/structural-stylesheet
    // .doc-callout--destaque). Default 'padrao' preserva a classe já usada
    // por todos os Callouts existentes — nenhuma regressão visual.
    const enfase = no.conteudo.enfase ?? 'padrao';
    return `<div class="doc-callout doc-callout--${no.conteudo.tipo} doc-callout--${enfase}"${estilo}>${titulo}<p>${conteudo}</p></div>`;
  },

  SignatureBlock(no, ctx) {
    if (no.impressao?.nuncaQuebraInternamente) {
      avisar(ctx, 'SignatureBlock.impressao.nuncaQuebraInternamente não aplicável em fluxo contínuo — ancoragem/quebra física é do Print Engine (SC-PRT-04 — B7)');
    }
    const linhas = (no.conteudo.signatarios ?? []).map((s) => {
      // SDP-PO-012 (assinaturas premium): imagem tratada do signatário sobre
      // a linha. Dimensionamento PROPORCIONAL pelo metadado `proporcao`
      // (largura/altura do ativo real): assinaturas compactas/altas
      // (proporção < 2 — ex.: rubrica com carimbo) saem com 18mm de altura;
      // assinaturas largas saem com 12mm — larguras resultantes equivalentes
      // às da referência visual aprovada. Nunca deforma (width:auto).
      const proporcao = Number(s.imagem?.proporcao) || 3;
      const { alturaMm } = dimensaoAssinaturaMm(proporcao);
      const imagemHtml = s.imagem?.referencia
        ? `<img class="doc-signature__imagem" src="${escaparHtml(s.imagem.referencia)}" alt="Assinatura de ${escaparHtml(s.nome ?? '')}" style="display:block;height:${alturaMm}mm;width:auto;max-width:92%;margin:0 auto -2mm;object-fit:contain;">`
        : '';
      // Campo de data do aceite (acabamento premium): linha "Data: __/__/__"
      // sob o cargo quando o signatário declara `data`.
      const dataHtml = s.data
        ? `<span class="doc-signature__data">Data: ${escaparHtml(String(s.data))}</span>`
        : '';
      return `<div class="doc-signature">${imagemHtml}<span class="doc-signature__linha"></span><span class="doc-signature__nome">${escaparHtml(s.nome)}</span><span class="doc-signature__papel">${escaparHtml(s.papel)}</span>${dataHtml}</div>`;
    }).join('');
    return `<div class="doc-signature-block doc-signature-block--${no.conteudo.layoutGrupo}">${linhas}</div>`;
  },

  RevisionHistory(no) {
    const { colunas, celulasFormatadas } = no.conteudo;
    // SDP-PO-013 (isonomia/refino, rodada 15): título interno suprimido — a
    // faixa da Section que contém o componente já titula "Histórico de
    // Revisões"; o duplicado aparecia em sequência nos 3 modos de exportação.
    const titulo = '';
    const linhasFonte = Array.isArray(celulasFormatadas) ? celulasFormatadas : [];
    const cabecalho = `<thead><tr>${colunas.map((c) => `<th>${escaparHtml(c.rotulo)}</th>`).join('')}</tr></thead>`;
    const corpo = `<tbody>${linhasFonte.map((linha) => `<tr>${colunas.map((c) => `<td>${escaparHtml(linha?.[c.chave])}</td>`).join('')}</tr>`).join('')}</tbody>`;
    return `${titulo}<table class="doc-table doc-revision">${cabecalho}${corpo}</table>`;
  },

  /* ── Campanha DDS Coverage 100% (2026-07-21): os 4 componentes abaixo
   * (MetadataBar, ApprovalBlock, Watermark, ConfidentialityBanner) fazem
   * parte da DDS v1.1 "Biblioteca Documental Premium" (homologada em
   * 2026-07-17, ver SDP_CHANGELOG.md) — já tinham ficha + aparência
   * completas em `component-library/index.js` e já eram aceitos pelo
   * validador da árvore semântica (node-types.js) e pelo Smart Layout
   * Engine (`platform/smart-layout/index.js`, `builder.anexar({ tipo:
   * 'MetadataBar' | 'ApprovalBlock' | 'Watermark' | 'ConfidentialityBanner',
   * ... })`), mas nunca tiveram tradução nesta porta — todo nó desses 4
   * tipos era descartado silenciosamente (SC-ARQ-04) desde que a DDS v1.1
   * foi homologada. Cada renderer abaixo usa exclusivamente os campos já
   * declarados em `aparencia` — nenhum token/valor novo. ────────────────── */

  MetadataBar(no) {
    const { codigo, versao, categoria, classificacao, responsavel, emissao, ultimaRevisao, status } = no.conteudo;
    const campos = [
      ['Código', codigo],
      ['Versão', versao],
      ['Categoria', categoria],
      ['Classificação', classificacao],
      ['Responsável', responsavel],
      ['Emissão', emissao],
      ['Última revisão', ultimaRevisao],
      ['Status', status],
    ].filter(([, valor]) => valor !== null && valor !== undefined && valor !== '');
    const estiloAcento = estiloContainer(no, { 'border-left': 'acentoLateral' });
    const estiloCabecalho = estiloContainer(no, { background: 'cabecalho.superficie', color: 'cabecalho.texto', 'font-size': 'cabecalho.tamanho' });
    const estiloCorpo = estiloContainer(no, { 'font-size': 'corpo.tamanho', color: 'corpo.cor' });
    const cabecalho = `<thead><tr>${campos.map(([rotulo]) => `<th${estiloCabecalho}>${escaparHtml(rotulo)}</th>`).join('')}</tr></thead>`;
    const corpo = `<tbody><tr>${campos.map(([, valor]) => `<td${estiloCorpo}>${escaparHtml(valor)}</td>`).join('')}</tr></tbody>`;
    return `<table class="doc-metadatabar"${estiloAcento}>${cabecalho}${corpo}</table>`;
  },

  ApprovalBlock(no) {
    const { titulo, aprovadores } = no.conteudo;
    const linhas = (aprovadores ?? []).map((a) => {
      const estiloStatus = estiloContainer(no, { background: `statusTons.${a.status}.superficie`, color: `statusTons.${a.status}.texto` });
      return `<div class="doc-approval-block__linha">` +
        `<span class="doc-approval-block__nome">${escaparHtml(a.nome)}</span>` +
        `<span class="doc-approval-block__papel">${escaparHtml(a.papel)}</span>` +
        `<span class="doc-approval-block__status"${estiloStatus}>${escaparHtml(a.status)}</span>` +
        (a.data ? `<span class="doc-approval-block__data">${escaparHtml(a.data)}</span>` : '') +
        `</div>`;
    }).join('');
    return `<div class="doc-approval-block"><h4 class="doc-approval-block__titulo">${escaparHtml(titulo)}</h4>${linhas}</div>`;
  },

  Watermark(no, ctx) {
    if (no.impressao?.repetePorPagina) {
      avisar(ctx, 'Watermark.impressao.repetePorPagina ignorado — repetição física por página é do Print Engine (B7); HTML contínuo emite uma única marca-d\'água');
    }
    const estilo = estiloContainer(no, { color: `tons.${no.conteudo.texto}` });
    return `<div class="doc-watermark"${estilo}>${escaparHtml(no.conteudo.texto)}</div>`;
  },

  ConfidentialityBanner(no) {
    const estilo = estiloContainer(no, { background: `niveis.${no.conteudo.nivel}.superficie`, color: `niveis.${no.conteudo.nivel}.texto` });
    return `<div class="doc-confidentiality-banner"${estilo}>${escaparHtml(no.conteudo.nivel)}</div>`;
  },
};

function renderizarFilhos(filhos, ctx) {
  return (filhos ?? []).map((no) => renderizarNo(no, ctx)).join('');
}

/**
 * Fase 5 (Campanha DDS Coverage 100%, 2026-07-21) — modo de auditoria: quando
 * `ctx.modoAuditoria` está ativo, TODO nó processado por esta porta (com ou
 * sem renderer) gera um registro em `ctx.auditoria` — nó recebido → renderer
 * encontrado/ausente → motivo. Fecha o critério "nenhum nó válido da árvore
 * semântica pode ser descartado silenciosamente": antes desta fase só o
 * caminho de FALHA (`avisar()`) deixava rastro; o caminho de SUCESSO não
 * registrava nada, então não havia como confirmar, node a node, que a árvore
 * inteira foi de fato traduzida (só inferir isso indiretamente pela ausência
 * de avisos). Custo zero quando desligado (`modoAuditoria` padrão false) —
 * não altera `avisos`/saída HTML em nenhum modo (SC-GLD-02, determinismo).
 */
function registrarAuditoria(ctx, no, fn) {
  if (!ctx.modoAuditoria) return;
  ctx.auditoria.push({
    tipo: no.tipo,
    rendererEncontrado: !!fn,
    motivo: fn ? null : `tipo de nó "${no.tipo}" sem tradução no renderer HTML (SC-ARQ-04)`,
  });
}

function renderizarNo(no, ctx) {
  const fn = RENDERIZADORES[no.tipo];
  registrarAuditoria(ctx, no, fn);
  if (!fn) {
    avisar(ctx, `tipo de nó "${no.tipo}" sem tradução no renderer HTML — ignorado com registro (SC-ARQ-04)`);
    return '';
  }
  return fn(no, ctx);
}

/**
 * EXPORTAÇÃO ADITIVA (B7 · sem alteração de comportamento de `renderizarHtml`,
 * ver 15_HOMOLOGATION/B7_HOMOLOGACAO.md §divergências): expõe o renderizador
 * por nó para reúso exclusivo do Print Engine (`platform/print-engine`), que
 * por fronteira (12_PRINT_ENGINE.md §8) NÃO renderiza componentes — apenas
 * compõe a saída paginada a partir da MESMA tradução nó→HTML desta porta,
 * nunca duplicando a aparência dos 15 componentes (SC-DS-03). `criarContextoRenderizacao()`
 * fornece um contexto de avisos independente por chamada.
 */
export function criarContextoRenderizacao(opcoes = {}) {
  return { avisos: [], renderizarFilhos, modoAuditoria: !!opcoes.auditoria, auditoria: [] };
}
export { renderizarNo, renderizarFilhos, blocoRoot, cssVar, kebab };

/**
 * Traduz um `DocumentoRenderizavel` (saída de `engine/render/index.js`) em
 * HTML determinístico. Retorna `{ html, avisos, auditoria }` — `avisos` lista
 * todo comportamento semântico ignorado por este renderer (nunca silencioso);
 * `auditoria` (Fase 5, Campanha DDS Coverage 100%, 2026-07-21) lista, quando
 * `opcoes.auditoria` é true, TODO nó processado (renderer encontrado ou não)
 * — vazio por padrão, custo zero quando não solicitado.
 */
export function renderizarHtml(documentoRenderizavel, opcoes = {}) {
  const ctx = { avisos: [], renderizarFilhos, modoAuditoria: !!opcoes.auditoria, auditoria: [] };
  const geo = documentoRenderizavel.geometria;
  const corpoHtml = renderizarFilhos(documentoRenderizavel.nos, ctx);

  // Moldura da página: geometria simbólica do Master Layout (B6), já
  // resolvida a valor pelo Render Engine — cada margem é rastreável ao seu
  // token de origem (CT-02b). Comportamento de paginação real (N páginas
  // físicas) é do Print Engine (B7); aqui é fluxo contínuo com uma moldura.
  const estiloPagina = [
    `padding-top: ${cssVar(geo.margens.superior)}`,
    `padding-right: ${cssVar(geo.margens.externa)}`,
    `padding-bottom: ${cssVar(geo.margens.inferior)}`,
    `padding-left: ${cssVar(geo.margens.interna)}`,
    `background: ${cssVar(geo.fundo)}`,
  ].join('; ');

  const html = [
    '<!DOCTYPE html>',
    '<html lang="pt-BR">',
    '<head>',
    '<meta charset="utf-8">',
    // SDP-PO-013: prioriza o título documental (DocHeader.documento.nome) —
    // nunca um código técnico de template no <title> visível ao usuário.
    `<title>${escaparHtml(documentoRenderizavel.nos?.find((n) => n.tipo === 'DocHeader')?.conteudo?.documento?.nome ?? documentoRenderizavel.registro.template.nome ?? 'Documento')}</title>`,
    `<style>${blocoRoot(documentoRenderizavel.mapaTokensResolvidos)}\n${FOLHA_ESTRUTURAL_SDP_EMITIDA}\n.doc-page { ${estiloPagina}; }</style>`,
    '</head>',
    '<body>',
    `<div class="doc-page" data-dds-version="${escaparHtml(documentoRenderizavel.versaoDDS)}">${corpoHtml}</div>`,
    '</body>',
    '</html>',
  ].join('\n');

  return { html, avisos: ctx.avisos, auditoria: ctx.auditoria };
}
