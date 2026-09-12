/**
 * documentos-premium/render/pdf/documento.js — SDP-PO-014.
 *
 * PORTA PDF VETORIAL. Terceira porta do documento premium, irmã do DOCX:
 * consome o MESMO view-model, a MESMA ordem de blocos (`planoDeBlocos`) e os
 * MESMOS tokens. Não lê HTML, não rasteriza nada, não fotografa a tela.
 *
 * POR QUE ELA SUBSTITUIU A FOTOGRAFIA DO HTML:
 *
 *   O PDF anterior era o Preview rasterizado pelo html2canvas. A composição
 *   ficava correta em algumas máquinas e torta em outras, porque o
 *   html2canvas calcula a linha de base do texto de um jeito e o navegador de
 *   outro. Medido no PDF exportado pelo PO: todo o texto descia ~2mm dentro
 *   da própria caixa — 1,85mm no título da faixa, 2,07mm nos chips —, valor
 *   praticamente igual para fontes de 11pt e de 5,5pt. Desvio constante em
 *   milímetros, insensível ao tamanho da fonte: não era métrica de fonte, era
 *   o motor de rasterização. No ambiente de verificação o mesmo código dava
 *   0,06mm, e foi por isso que o defeito passou três vezes pelos testes.
 *
 *   Aqui não existe motor intermediário. Cada elemento é desenhado numa
 *   coordenada em milímetros derivada dos tokens, com a fonte embutida no
 *   arquivo. O PDF deixou de depender do computador que o gera — que é a
 *   condição para a §16 ser verificável — e passou a ter texto de verdade:
 *   pesquisável, selecionável e cerca de trinta vezes menor.
 *
 * COMO A PÁGINA É MONTADA:
 *
 *   Cada bloco produz PEÇAS. Uma peça sabe a própria altura e sabe se
 *   desenhar numa coordenada. O paginador coloca peças em sequência e abre
 *   página quando a próxima não cabe — e as regras editoriais do comando
 *   viram propriedades das peças, não heurísticas do paginador:
 *
 *     · `grudaProxima`  — a faixa de título nunca fica órfã no pé (§8)
 *     · `indivisivel`   — cartão de cenário e bloco de assinaturas não partem
 *     · `ancoraFinal`   — assinatura nunca sozinha numa página (§11)
 *
 *   Cabeçalho e rodapé não entram nesse fluxo: são faixas de altura fixa
 *   desenhadas em toda página, como no Preview.
 */
import { jsPDF } from 'jspdf';
import {
  PAGINA, CORES, TIPOGRAFIA, CABECALHO, RODAPE, SELO, FAIXA_TITULO,
  ESPACO, CARTAO, TABELA, BORDA, RAIO, ASSINATURA, QUEBRA,
} from '../../tokens.js';
import { planoDeBlocos, TITULO_DOCUMENTO } from '../../blocos.js';
import { normalizarViewModel } from '../../viewModel/compatibilidade.js';
import { registrarFontes } from '../../fontes/index.js';
import { ativoRecortado, caixaDaProporcao } from '../imagem.js';
import { desenharSelo } from '../selo.js';
import { desenharIcones } from '../icones.js';
import { Regua } from './regua.js';

const X0 = PAGINA.margem.esquerda;
const LARGURA = PAGINA.area.largura;
const TOPO_CORPO = PAGINA.margem.topo + PAGINA.faixa.cabecalho;
const BASE_CORPO = PAGINA.altura - PAGINA.margem.base - PAGINA.faixa.rodape;
const ALTURA_CORPO = BASE_CORPO - TOPO_CORPO;

/* ─────────────────────────── Peças ──────────────────────────────── */

const peca = (altura, desenhar, extras = {}) => ({ altura, desenhar, ...extras });

/* ─────────────────────────── Cabeçalho ──────────────────────────── */

function desenharCabecalho(r, vm, ativos) {
  const c = vm.cabecalho || {};
  const y0 = PAGINA.margem.topo;

  // Barra bipartida.
  const larguraAzul = LARGURA * CABECALHO.barraFracaoAzul;
  r.retangulo(X0, y0, larguraAzul, CABECALHO.barraAltura, { preenchimento: CORES.azul });
  r.retangulo(X0 + larguraAzul, y0, LARGURA - larguraAzul, CABECALHO.barraAltura, { preenchimento: CORES.dourado });

  const yCorpo = y0 + CABECALHO.barraAltura + CABECALHO.folgaAposBarra;

  // Logo, medido pela proporção real do ativo já recortado.
  const logo = ativos.logo;
  const alturaBloco = Math.max(CABECALHO.alturaLogo, alturaIdentidade(r, c));
  if (logo?.dataUrl) {
    r.imagem(logo.dataUrl, X0, yCorpo + (alturaBloco - logo.alturaMm) / 2, logo.larguraMm, logo.alturaMm);
  }

  // Régua vertical entre marca e identidade.
  const xDivisor = X0 + (logo?.larguraMm || 0) + CABECALHO.folgaLogoDivisor;
  r.pdf.setDrawColor(CORES.filete);
  r.pdf.setLineWidth(CABECALHO.divisorEspessura);
  r.pdf.line(xDivisor, yCorpo, xDivisor, yCorpo + alturaBloco);

  // Bloco de identidade, centralizado verticalmente contra o bloco.
  const xTexto = xDivisor + CABECALHO.folgaDivisorTexto;
  const hIdent = alturaIdentidade(r, c);
  let y = yCorpo + (alturaBloco - hIdent) / 2;
  if (c.categoria) {
    r.escrever(c.categoria, xTexto, y, 'cabecalhoCategoria', { caixaAlta: true });
    y += r.alturaLinha('cabecalhoCategoria') + 1.1;
  }
  if (c.instituicao) {
    r.escrever(c.instituicao, xTexto, y, 'cabecalhoInstituicao', { caixaAlta: true });
    y += r.alturaLinha('cabecalhoInstituicao') + 1.1;
  }
  r.escrever(c.tipoDocumento || vm.documento.titulo || TITULO_DOCUMENTO, xTexto, y, 'cabecalhoTipo', { caixaAlta: true });

  // Chips à direita, em duas colunas, centralizados contra o mesmo bloco.
  const chips = (c.chips || []).filter((x) => x && x.rotulo);
  const linhas = Math.ceil(chips.length / 2);
  const alturaChips = linhas * CABECALHO.chipAltura + (linhas - 1) * CABECALHO.chipFolga;
  const xChips = X0 + LARGURA - (CABECALHO.chipLargura * 2 + CABECALHO.chipFolga);
  let yChip = yCorpo + (alturaBloco - alturaChips) / 2;
  chips.forEach((chip, i) => {
    const col = i % 2;
    const lin = Math.floor(i / 2);
    const x = xChips + col * (CABECALHO.chipLargura + CABECALHO.chipFolga);
    const yc = yChip + lin * (CABECALHO.chipAltura + CABECALHO.chipFolga);
    desenharChip(r, chip, x, yc);
  });

  // Filete azul fecha a faixa. A linha de controle que ficava aqui foi
  // retirada por decisão do PO (4ª rodada), junto com a do rodapé.
  const yFilete = yCorpo + alturaBloco + CABECALHO.folgaAntesFilete;
  r.retangulo(X0, yFilete, LARGURA, CABECALHO.espessuraFilete, { preenchimento: CABECALHO.corFilete });
}

function alturaIdentidade(r, c) {
  let h = 0;
  if (c.categoria) h += r.alturaLinha('cabecalhoCategoria') + 1.1;
  if (c.instituicao) h += r.alturaLinha('cabecalhoInstituicao') + 1.1;
  h += r.alturaLinha('cabecalhoTipo');
  return h;
}

function desenharChip(r, chip, x, y) {
  r.retangulo(x, y, CABECALHO.chipLargura, CABECALHO.chipAltura, {
    preenchimento: CORES.papelAlt, borda: CORES.filete,
    espessura: BORDA.fina, raio: CABECALHO.chipRaio,
  });
  // Rótulo e valor CENTRALIZADOS NO EIXO VERTICAL da caixa (decisão do PO):
  // o par é medido e posicionado pelo centro, não empurrado pelo respiro.
  const hRotulo = r.alturaLinha('chipRotulo');
  const hValor = r.alturaLinha('chipValor');
  const yTexto = y + (CABECALHO.chipAltura - (hRotulo + hValor)) / 2;
  const larguraUtil = CABECALHO.chipLargura - CABECALHO.chipRespiroH * 2;
  r.escrever(chip.rotulo, x + CABECALHO.chipRespiroH, yTexto, 'chipRotulo', { caixaAlta: true, larguraMm: larguraUtil });
  r.escrever(chip.valor || '—', x + CABECALHO.chipRespiroH, yTexto + hRotulo, 'chipValor', { larguraMm: larguraUtil });
}

/* ──────────────────────────── Rodapé ────────────────────────────── */

/**
 * Rodapé documental. As duas colunas chegam prontas do view-model
 * (`rodape.identificacao` e `rodape.canais`); esta função só as desenha, na
 * mesma ordem que a porta HTML — porque é a mesma lista, não porque duas
 * implementações foram lembradas de concordar.
 */
function desenharRodape(r, vm, ativos, pagina, total) {
  const rod = vm.rodape || {};

  const esquerda = (rod.identificacao || []).map((l) => ({
    texto: l.texto, papel: l.forte ? 'rodapeForte' : 'rodape',
  }));
  const direita = [
    ...(rod.canais || []).map((c) => ({ texto: c.texto, papel: 'rodape', tipo: c.tipo })),
    { texto: `Página ${pagina} de ${total}`, papel: 'rodape' },
  ];

  const alturaDe = (linhas) => linhas.reduce((a, l) => a + r.alturaLinha(l.papel), 0);
  const alturaTexto = Math.max(alturaDe(esquerda), alturaDe(direita));
  const alturaCaixa = Math.max(
    alturaTexto + RODAPE.respiroVertical * 2,
    RODAPE.alturaLogo + RODAPE.respiroVertical * 2,
  );
  const yCaixa = PAGINA.altura - PAGINA.margem.base - alturaCaixa;
  const yFilete = yCaixa - RODAPE.filete;

  r.retangulo(X0, yFilete, LARGURA, RODAPE.filete, { preenchimento: RODAPE.corFilete });
  r.retangulo(X0, yCaixa, LARGURA, alturaCaixa, { preenchimento: RODAPE.fundo, raio: RODAPE.raio });

  const logo = ativos.logoRodape;
  if (logo?.dataUrl) {
    r.imagem(logo.dataUrl, X0 + RODAPE.respiroHorizontal, yCaixa + (alturaCaixa - logo.alturaMm) / 2,
      logo.larguraMm, logo.alturaMm);
  }

  const xEsquerda = X0 + RODAPE.respiroHorizontal + RODAPE.larguraColunaLogo;
  let y = yCaixa + (alturaCaixa - alturaDe(esquerda)) / 2;
  for (const l of esquerda) {
    r.escrever(l.texto, xEsquerda, y, l.papel);
    y += r.alturaLinha(l.papel);
  }

  // Coluna direita: cada canal leva o pictograma à ESQUERDA do texto, e o
  // conjunto ícone+texto é que fica alinhado à direita. Por isso a largura
  // do texto é medida antes: o ícone é posicionado a partir dela, não de uma
  // coluna fixa que desalinharia a cada canal de comprimento diferente.
  const xDireita = X0 + LARGURA - RODAPE.respiroHorizontal;
  let yd = yCaixa + (alturaCaixa - alturaDe(direita)) / 2;
  for (const l of direita) {
    const alturaLinha = r.alturaLinha(l.papel);
    const icone = l.tipo ? ativos.icones?.get(l.tipo) : null;
    r.escrever(l.texto, xDireita - LARGURA, yd, l.papel,
      { alinhamento: 'direita', larguraMm: LARGURA });
    if (icone) {
      const largura = r.largura(l.texto, l.papel);
      const lado = RODAPE.ladoIcone;
      r.imagem(icone.dataUrl,
        xDireita - largura - RODAPE.folgaIcone - lado,
        yd + (alturaLinha - lado) / 2,
        lado, lado);
    }
    yd += alturaLinha;
  }
}

/* ──────────────────────── Faixa de título ───────────────────────── */

function pecaFaixaTitulo(r, item, selos) {
  const hTitulo = r.alturaLinha('tituloSecao');
  const altura = Math.max(hTitulo, SELO.diametro) + FAIXA_TITULO.respiroVertical * 2;
  return peca(altura, (rr, y) => {
    rr.retangulo(X0, y, LARGURA, altura, { preenchimento: FAIXA_TITULO.fundo, raio: FAIXA_TITULO.raio });
    let x = X0 + FAIXA_TITULO.respiroHorizontal;
    if (item.numero != null) {
      const selo = selos.get(item.numero);
      const yS = y + (altura - SELO.diametro) / 2;
      if (selo) rr.imagem(selo.dataUrl, x, yS, SELO.diametro, SELO.diametro);
      else rr.circulo(x + SELO.diametro / 2, yS + SELO.diametro / 2, SELO.diametro / 2, SELO.fundo);
      x += SELO.diametro + SELO.folgaDireita;
    }
    // O título é centralizado pela CAIXA ALTA contra o centro do círculo: a
    // conta é feita aqui, com as métricas da fonte embutida, e não delegada
    // a um motor que a resolve de outro jeito.
    rr.escrever(item.titulo, x, y + (altura - hTitulo) / 2, 'tituloSecao', { cor: FAIXA_TITULO.texto });
  }, { grudaProxima: true, titulo: true });
}

/* ─────────────────────── Peças de conteúdo ──────────────────────── */

function pecasParagrafos(r, paragrafos, papel = 'corpo') {
  return (paragrafos || []).filter(Boolean).map((p) => {
    const altura = r.alturaParagrafo(p, LARGURA, papel);
    return peca(altura, (rr, y) => { rr.paragrafo(p, X0, y, LARGURA, papel, { justificado: true }); });
  });
}

function pecasLista(r, itens) {
  return (itens || []).filter(Boolean).map((i) => {
    const recuo = 4.2;
    const altura = r.alturaParagrafo(i, LARGURA - recuo, 'corpo');
    return peca(altura, (rr, y) => {
      rr.escrever('·', X0 + 1, y, 'corpo');
      rr.paragrafo(i, X0 + recuo, y, LARGURA - recuo, 'corpo');
    });
  });
}

function pecaGradeCampos(r, campos, colunas, modoLinhas) {
  const lista = (campos || []).filter(Boolean);
  if (!lista.length) return [];
  const largCol = (LARGURA - CARTAO.respiro * 2 - ESPACO.gradeColuna * (colunas - 1)) / colunas;
  const hRotulo = r.alturaLinha('rotulo');
  const alturasLinha = [];
  for (let i = 0; i < lista.length; i += colunas) {
    const fatia = lista.slice(i, i + colunas);
    const h = Math.max(...fatia.map((c) => r.alturaParagrafo(c.valor || ' ', largCol, 'valor') || r.alturaLinha('valor')));
    alturasLinha.push(hRotulo + ESPACO.xs + h);
  }
  const alturaConteudo = alturasLinha.reduce((a, b) => a + b, 0)
    + ESPACO.gradeLinha * (alturasLinha.length - 1);
  const altura = alturaConteudo + CARTAO.respiro * 2;

  return [peca(altura, (rr, y) => {
    rr.retangulo(X0, y, LARGURA, altura, {
      preenchimento: CARTAO.fundo, borda: CARTAO.borda,
      espessura: CARTAO.larguraBorda, raio: RAIO.cartao,
    });
    let yl = y + CARTAO.respiro;
    for (let i = 0, li = 0; i < lista.length; i += colunas, li += 1) {
      const fatia = lista.slice(i, i + colunas);
      fatia.forEach((campo, col) => {
        const x = X0 + CARTAO.respiro + col * (largCol + ESPACO.gradeColuna);
        // Conteúdo alinhado à ESQUERDA e centralizado no eixo vertical da
        // linha — o alinhamento que o PO pediu, na direção que ele pediu.
        rr.escrever(campo.rotulo, x, yl, 'rotulo', { caixaAlta: true, larguraMm: largCol });
        const valor = campo.valor || (modoLinhas ? '' : '');
        if (valor) {
          rr.paragrafo(valor, x, yl + hRotulo + ESPACO.xs, largCol, 'valor');
        } else if (modoLinhas) {
          const yLinha = yl + hRotulo + ESPACO.xs + r.alturaLinha('valor') - 0.6;
          rr.linha(x, yLinha, largCol, CORES.filete, BORDA.fina);
        }
      });
      yl += alturasLinha[li] + ESPACO.gradeLinha;
    }
  }, { indivisivel: true })];
}

function pecaTabela(r, colunas, linhas, rodape) {
  if (!colunas?.length || !linhas?.length) return [];
  const largCol = LARGURA / colunas.length;
  const hCab = r.alturaLinha('tabelaCabecalho') + TABELA.respiroCelula * 2;
  const alturas = linhas.map((l) => Math.max(...colunas.map((c) => r.alturaParagrafo(String(l[c.chave] ?? ''), largCol - TABELA.respiroCelula * 2, 'tabelaCelula'))) + TABELA.respiroCelula * 2);

  const pecas = [];
  let indice = 0;
  while (indice < linhas.length) {
    const inicio = indice;
    const fatia = [];
    let h = hCab;
    while (indice < linhas.length && (fatia.length < QUEBRA.linhasMinimasTabela || h + alturas[indice] <= ALTURA_CORPO - 20)) {
      fatia.push(linhas[indice]); h += alturas[indice]; indice += 1;
      if (h > ALTURA_CORPO - 20) break;
    }
    const ultima = indice >= linhas.length;
    const hRodape = (ultima && rodape) ? hCab : 0;
    pecas.push(peca(h + hRodape, (rr, y) => {
      // Cabeçalho REEMITIDO em cada fatia: é o que impede faixa azul órfã.
      rr.retangulo(X0, y, LARGURA, hCab, { preenchimento: CORES.azul });
      colunas.forEach((c, i) => {
        rr.escrever(c.rotulo, X0 + i * largCol + TABELA.respiroCelula, y + TABELA.respiroCelula,
          'tabelaCabecalho', {
            caixaAlta: true,
            alinhamento: c.numerico ? 'direita' : 'esquerda',
            larguraMm: largCol - TABELA.respiroCelula * 2,
          });
      });
      let yl = y + hCab;
      fatia.forEach((linha, i) => {
        const alt = alturas[inicio + i];
        if ((inicio + i) % 2 === 1) {
          rr.retangulo(X0, yl, LARGURA, alt, { preenchimento: CORES.azulFundo });
        }
        rr.linha(X0, yl, LARGURA, CORES.filete, BORDA.fina);
        colunas.forEach((c, j) => {
          rr.paragrafo(String(linha[c.chave] ?? ''), X0 + j * largCol + TABELA.respiroCelula,
            yl + TABELA.respiroCelula, largCol - TABELA.respiroCelula * 2, 'tabelaCelula',
            { alinhamento: c.numerico ? 'direita' : 'esquerda' });
        });
        yl += alt;
      });
      if (ultima && rodape) {
        rr.retangulo(X0, yl, LARGURA, hCab, { preenchimento: CORES.azulFundoForte });
        rr.escrever(rodape.rotulo, X0 + TABELA.respiroCelula, yl + TABELA.respiroCelula, 'corpoForte');
        rr.escrever(rodape.valor, X0 + TABELA.respiroCelula, yl + TABELA.respiroCelula, 'corpoForte',
          { alinhamento: 'direita', larguraMm: LARGURA - TABELA.respiroCelula * 2 });
      }
      rr.retangulo(X0, y, LARGURA, h + hRodape, { borda: CORES.filete, espessura: BORDA.fina });
    }));
  }
  return pecas;
}

function pecaAviso(r, aviso) {
  if (!aviso) return [];
  const larg = LARGURA - 6;
  const hTitulo = r.alturaLinha('rotulo');
  const hTexto = r.alturaParagrafo(aviso.texto, larg, 'nota');
  const altura = hTitulo + ESPACO.xs + hTexto + CARTAO.respiro * 2;
  return [peca(altura, (rr, y) => {
    rr.retangulo(X0, y, LARGURA, altura, { preenchimento: CORES.douradoFundo });
    rr.retangulo(X0, y, 1.2, altura, { preenchimento: CORES.dourado });
    rr.escrever(aviso.titulo, X0 + 4, y + CARTAO.respiro, 'rotulo', { caixaAlta: true, cor: CORES.douradoEscuro });
    rr.paragrafo(aviso.texto, X0 + 4, y + CARTAO.respiro + hTitulo + ESPACO.xs, larg - 2, 'nota');
  }, { indivisivel: true })];
}

function pecaCenario(r, c) {
  const detalhes = [
    c.escala ? { rotulo: 'Escala', valor: c.escala } : null,
    c.plantoesMes ? { rotulo: 'Plantões/mês', valor: c.plantoesMes } : null,
    c.equipe?.length ? { rotulo: 'Equipe', valor: c.equipe.join(' · ') } : null,
    c.servicos?.length ? { rotulo: 'Serviços incluídos', valor: c.servicos.join(' · ') } : null,
  ].filter(Boolean);

  const larg = LARGURA - CARTAO.respiro * 2 - 1.2;
  const hNome = r.alturaLinha('subtitulo');
  const hChip = r.alturaLinha('rotulo') + 1.6;
  const colDet = (larg - ESPACO.gradeColuna) / 2;
  const hRotulo = r.alturaLinha('rotulo');
  const alturasDet = [];
  for (let i = 0; i < detalhes.length; i += 2) {
    const fatia = detalhes.slice(i, i + 2);
    alturasDet.push(hRotulo + ESPACO.xs
      + Math.max(...fatia.map((d) => r.alturaParagrafo(d.valor, colDet, 'valor'))));
  }
  const hDet = alturasDet.reduce((a, b) => a + b, 0) + ESPACO.gradeLinha * Math.max(0, alturasDet.length - 1);
  const hObs = c.observacoes ? ESPACO.sm + r.alturaParagrafo(c.observacoes, larg, 'nota') : 0;
  const altura = CARTAO.respiro * 2 + hNome + ESPACO.xs + hChip + ESPACO.sm + hDet + hObs;

  return peca(altura, (rr, y) => {
    rr.retangulo(X0, y, LARGURA, altura, {
      preenchimento: c.escolhido ? CORES.douradoFundo : CORES.papel,
      borda: CORES.filete, espessura: BORDA.fina, raio: RAIO.cartao,
    });
    rr.retangulo(X0, y, 1.2, altura, { preenchimento: c.escolhido ? CORES.dourado : CORES.azul });
    const x = X0 + CARTAO.respiro + 1.2;
    let yl = y + CARTAO.respiro;
    rr.escrever(c.nome, x, yl, 'subtitulo', { cor: CORES.azul });
    rr.escrever(c.valorMensal, x, yl, 'valor', { cor: CORES.azul, alinhamento: 'direita', larguraMm: larg });
    yl += hNome + ESPACO.xs;
    const rotuloChip = c.escolhido ? 'Escolhido' : 'Alternativa';
    const largChip = rr.largura(rotuloChip, 'rotulo', { caixaAlta: true }) + 5;
    rr.retangulo(x, yl, largChip, hChip, {
      preenchimento: c.escolhido ? CORES.dourado : CORES.papelAlt,
      borda: c.escolhido ? CORES.dourado : CORES.filete, espessura: BORDA.fina, raio: RAIO.chip,
    });
    rr.escrever(rotuloChip, x, yl + (hChip - rr.alturaLinha('rotulo')) / 2, 'rotulo', {
      caixaAlta: true, alinhamento: 'centro', larguraMm: largChip,
      cor: c.escolhido ? CORES.papel : CORES.tintaFraca,
    });
    yl += hChip + ESPACO.sm;
    for (let i = 0, li = 0; i < detalhes.length; i += 2, li += 1) {
      detalhes.slice(i, i + 2).forEach((d, col) => {
        const xd = x + col * (colDet + ESPACO.gradeColuna);
        rr.escrever(d.rotulo, xd, yl, 'rotulo', { caixaAlta: true });
        rr.paragrafo(d.valor, xd, yl + hRotulo + ESPACO.xs, colDet, 'valor');
      });
      yl += alturasDet[li] + ESPACO.gradeLinha;
    }
    if (c.observacoes) rr.paragrafo(c.observacoes, x, yl, larg, 'nota');
  }, { indivisivel: true });
}

function pecaInvestimento(r, inv) {
  const hRotulo = r.alturaLinha('rotulo');
  const hValor = r.alturaLinha('destaqueValor');
  const altura = Math.max(hRotulo, hValor) + CARTAO.respiro * 2;
  const hDetalhe = inv.detalhe ? r.alturaParagrafo(inv.detalhe, LARGURA, 'nota') + ESPACO.xs : 0;
  return [peca(altura + hDetalhe, (rr, y) => {
    rr.retangulo(X0, y, LARGURA, altura, {
      preenchimento: CORES.azulFundo, borda: CORES.fileteForte, espessura: BORDA.fina, raio: RAIO.cartao,
    });
    rr.retangulo(X0, y, 1.2, altura, { preenchimento: CORES.dourado });
    rr.escrever(inv.rotulo, X0 + CARTAO.respiro + 1.2, y + (altura - hRotulo) / 2, 'rotulo',
      { caixaAlta: true, cor: CORES.azulClaro });
    rr.escrever(inv.valor || '—', X0, y + (altura - hValor) / 2, 'destaqueValor',
      { alinhamento: 'direita', larguraMm: LARGURA - CARTAO.respiro });
    if (inv.detalhe) rr.paragrafo(inv.detalhe, X0, y + altura + ESPACO.xs, LARGURA, 'nota');
  }, { indivisivel: true })];
}

function pecaAssinaturas(r, assinantes, ativos) {
  const n = assinantes.length || 1;
  const col = LARGURA / n;
  const hAtivo = ASSINATURA.alturaAtivo;
  const hNome = r.alturaLinha('assinaturaNome');
  const hCargo = r.alturaLinha('assinaturaCargo');
  // `folgaAcimaDoBloco` entra na ALTURA da peça e desloca o desenho: é o
  // equivalente vetorial do `margin-top` que a porta HTML aplica.
  const acima = ASSINATURA.folgaAcimaDoBloco;
  const altura = acima + hAtivo + ASSINATURA.folgaAtivoLinha + ESPACO.xs + hNome + hCargo + ESPACO.sm;
  return peca(altura, (rr, y) => {
    assinantes.forEach((a, i) => {
      const x = X0 + i * col;
      const yb = y + acima;
      const ativo = ativos.assinaturas?.get(a.imagem);
      if (ativo?.dataUrl) {
        rr.imagem(ativo.dataUrl, x + (col - ativo.larguraMm) / 2,
          yb + (hAtivo - ativo.alturaMm), ativo.larguraMm, ativo.alturaMm);
      }
      // Calha lateral: a linha nunca encosta na assinatura vizinha.
      const largLinha = Math.min(ASSINATURA.larguraLinha, col - 2 * ASSINATURA.folgaLateralEntreAssinaturas);
      const yLinha = yb + hAtivo + ASSINATURA.folgaAtivoLinha;
      rr.linha(x + (col - largLinha) / 2, yLinha, largLinha, ASSINATURA.corLinha, ASSINATURA.espessuraLinha);
      rr.escrever(a.nome, x, yLinha + ESPACO.xs, 'assinaturaNome', { alinhamento: 'centro', larguraMm: col });
      rr.escrever(a.cargo, x, yLinha + ESPACO.xs + hNome, 'assinaturaCargo', { alinhamento: 'centro', larguraMm: col });
    });
  }, { indivisivel: true, assinatura: true });
}

/* ─────────────────────── Conteúdo por bloco ─────────────────────── */

function pecasDoBloco(r, item, vm, ativos) {
  const modoLinhas = item.modo === 'linhas';
  switch (item.id) {
    case 'apresentacao': return pecasParagrafos(r, vm.apresentacao.paragrafos);
    case 'partes': return pecaGradeCampos(r, vm.partes.campos, 3, modoLinhas);
    case 'objetivo': return vm.objetivo.texto ? pecasParagrafos(r, [vm.objetivo.texto]) : [];
    case 'contexto': return pecasLista(r, vm.contexto.itens);
    // Estrutura mista — ver `render/unidades.js` para o porquê do fallback.
    case 'solucao': return [
      ...pecasParagrafos(r, vm.solucao.paragrafos),
      ...pecasLista(r, vm.solucao.itens || []),
      ...pecasParagrafos(r, vm.solucao.fechamento || []),
    ];
    case 'cenarios': {
      if (!vm.cenarios.itens.length) return [];
      return [...pecaAviso(r, vm.cenarios.aviso), ...vm.cenarios.itens.map((c) => pecaCenario(r, c))];
    }
    case 'comparativo': {
      if (!vm.comparativo.linhas.length) return [];
      return [...pecaTabela(r, vm.comparativo.colunas, vm.comparativo.linhas, null),
        ...pecaAviso(r, vm.comparativo.nota)];
    }
    case 'servicos': return pecasLista(r, vm.servicos.itens);
    case 'equipe': return pecasLista(r, vm.equipe.itens);
    case 'cobertura': return pecasParagrafos(r, vm.cobertura.paragrafos);
    case 'investimento': return pecaInvestimento(r, vm.investimento);
    case 'memoria': return vm.memoria.linhas.length
      ? pecaTabela(r, vm.memoria.colunas, vm.memoria.linhas,
        vm.memoria.total ? { rotulo: 'Total', valor: vm.memoria.total } : null)
      : [];
    case 'condicoes': return pecaGradeCampos(r, vm.condicoes.campos, 3, modoLinhas);
    case 'aceite': {
      const a = vm.aceite;
      const hDecl = r.alturaParagrafo(a.declaracao, LARGURA, 'corpo');
      const assinatura = pecaAssinaturas(r, [{ nome: a.nome, cargo: a.papel, imagem: '' }], ativos);
      const hData = r.alturaLinha('nota');
      const folgaData = ASSINATURA.folgaAntesData;
      return [peca(hDecl + ESPACO.lg + assinatura.altura + folgaData + hData, (rr, y) => {
        rr.paragrafo(a.declaracao, X0, y, LARGURA, 'corpo', { justificado: true });
        assinatura.desenhar(rr, y + hDecl + ESPACO.lg);
        rr.escrever(`${a.rotuloData}: ____ / ____ / ________`,
          X0, y + hDecl + ESPACO.lg + assinatura.altura + folgaData, 'nota',
          { alinhamento: 'centro', larguraMm: LARGURA });
      }, { indivisivel: true, assinatura: true })];
    }
    case 'validacao': return vm.validacao.assinantes.length
      ? [pecaAssinaturas(r, vm.validacao.assinantes, ativos)] : [];
    case 'revisoes': return vm.revisoes.linhas.length
      ? pecaTabela(r, vm.revisoes.colunas, vm.revisoes.linhas, null) : [];
    default:
      throw new Error(`[pdf/documento] bloco sem tradutor: ${item.id}`);
  }
}

/* ──────────────────────────── Paginação ─────────────────────────── */

/**
 * Distribui as peças em páginas.
 *
 * As regras editoriais do comando são propriedades das peças, não exceções
 * do paginador: uma faixa de título gruda na peça seguinte (§8), assinatura
 * nunca fica sozinha (§11) e nenhuma página sai vazia (§13).
 */
function paginar(pecas) {
  const paginas = [];
  let atual = [];
  let y = 0;

  const fechar = () => { if (atual.length) { paginas.push(atual); atual = []; y = 0; } };

  for (let i = 0; i < pecas.length; i += 1) {
    const p = pecas[i];
    // Uma faixa de título só entra se ela E a peça seguinte couberem.
    const conjunto = p.grudaProxima && pecas[i + 1]
      ? p.altura + ESPACO.aposTituloSecao + pecas[i + 1].altura
      : p.altura;

    if (y > 0 && y + conjunto > ALTURA_CORPO) fechar();

    atual.push({ ...p, y });
    y += p.altura + (p.titulo ? ESPACO.aposTituloSecao : (p.espacoDepois ?? ESPACO.sm));
  }
  fechar();

  // §11: bloco de assinaturas nunca sozinho numa página — puxa o que veio
  // antes até a página deixar de ser só assinatura.
  if (paginas.length >= 2) {
    const ultima = paginas[paginas.length - 1];
    const soAssinatura = ultima.every((p) => p.assinatura || p.titulo);
    if (soAssinatura) {
      const anterior = paginas[paginas.length - 2];
      while (anterior.length > 1) {
        const candidata = anterior[anterior.length - 1];
        const alturaUltima = ultima.reduce((a, p) => a + p.altura + ESPACO.entreSecoes, 0);
        if (alturaUltima + candidata.altura + ESPACO.entreSecoes > ALTURA_CORPO) break;
        anterior.pop();
        ultima.unshift(candidata);
        if (!ultima.every((p) => p.assinatura || p.titulo)) break;
      }
      // Reposiciona as duas páginas afetadas.
      for (const pagina of [anterior, ultima]) {
        let yy = 0;
        for (const p of pagina) {
          p.y = yy;
          yy += p.altura + (p.titulo ? ESPACO.aposTituloSecao : (p.espacoDepois ?? ESPACO.sm));
        }
      }
    }
  }

  return paginas.filter((p) => p.length > 0);
}

/* ──────────────────────────── Ativos ────────────────────────────── */

async function prepararAtivos(vm) {
  const logoAtivo = await ativoRecortado(vm.marca.logo);
  const cabecalho = caixaDaProporcao(logoAtivo.proporcao, CABECALHO.alturaLogo, CABECALHO.larguraMaximaLogo);
  const rodape = caixaDaProporcao(logoAtivo.proporcao, RODAPE.alturaLogo, RODAPE.larguraColunaLogo - 2);

  const assinaturas = new Map();
  for (const a of (vm.validacao?.assinantes || [])) {
    if (!a.imagem || assinaturas.has(a.imagem)) continue;
    const ativo = await ativoRecortado(a.imagem);
    const caixa = caixaDaProporcao(ativo.proporcao, ASSINATURA.alturaAtivo, ASSINATURA.larguraLinha);
    assinaturas.set(a.imagem, { ...caixa, dataUrl: ativo.url });
  }

  const icones = desenharIcones(
    (vm.rodape?.canais || []).map((c) => c.tipo),
    RODAPE.ladoIcone,
    TIPOGRAFIA.rodape.cor,
  );

  return {
    logo: { ...cabecalho, dataUrl: logoAtivo.url },
    logoRodape: { ...rodape, dataUrl: logoAtivo.url },
    assinaturas,
    icones,
  };
}

/* ──────────────────────────── Emissão ───────────────────────────── */

/**
 * Gera o PDF vetorial do documento premium.
 *
 * @param {object} entrada view-model canônico (snapshot antigo é promovido)
 * @param {object} [opcoes] { nomeArquivo }
 * @returns {Promise<{blob: Blob, paginas: number, nomeArquivo: string}>}
 */
export async function gerarPdfVetorial(entrada, opcoes = {}) {
  const vm = normalizarViewModel(entrada);
  if (!vm?.marca?.logo) {
    const erro = new Error('Logo para Documentos não configurado — o PDF premium não é emitido sem ele.');
    erro.code = 'ERR_LOGO_DOCUMENTAL_AUSENTE';
    throw erro;
  }

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  await registrarFontes(pdf);
  const r = new Regua(pdf);

  const ativos = await prepararAtivos(vm);
  const plano = planoDeBlocos(vm);
  const selos = new Map();
  for (const item of plano) {
    if (item.numero == null) continue;
    const selo = desenharSelo(item.numero);
    if (selo) selos.set(item.numero, selo);
  }

  // Montagem: peças de todos os blocos, na ordem canônica.
  const pecas = [];
  for (const item of plano) {
    const conteudo = pecasDoBloco(r, item, vm, ativos);
    if (!conteudo.length) continue;            // §13: bloco sem conteúdo não existe
    pecas.push(pecaFaixaTitulo(r, item, selos));
    // O respiro DEPOIS de cada peça é decidido aqui, onde se sabe se ela é
    // interna ao bloco ou a última dele. Sem essa distinção, dois parágrafos
    // do mesmo texto ficavam tão afastados quanto dois blocos diferentes.
    conteudo.forEach((c, i) => {
      pecas.push({ ...c, espacoDepois: i === conteudo.length - 1 ? ESPACO.entreSecoes : ESPACO.sm });
    });
  }
  if (!pecas.length) {
    throw new Error('[pdf/documento] o documento não produziu nenhum bloco visível.');
  }

  const paginas = paginar(pecas);

  paginas.forEach((pagina, i) => {
    if (i > 0) pdf.addPage('a4', 'portrait');
    desenharCabecalho(r, vm, ativos);
    for (const p of pagina) p.desenhar(r, TOPO_CORPO + p.y);
    desenharRodape(r, vm, ativos, i + 1, paginas.length);
  });

  pdf.setProperties({
    title: [vm.documento.titulo, vm.documento.numero].filter(Boolean).join(' — '),
    subject: vm.documento.titulo,
    author: vm.marca.nomeFantasia || 'Doce Cuidado Home Care',
    creator: 'documentos-premium (SDP-PO-014)',
  });

  return {
    blob: pdf.output('blob'),
    paginas: paginas.length,
    nomeArquivo: opcoes.nomeArquivo || 'proposta-comercial.pdf',
    diagnostico: {
      motor: 'vetorial',
      pecas: pecas.length,
      ocupacao: paginas.map((p) => {
        const fim = p[p.length - 1];
        return Number(((fim.y + fim.altura) / ALTURA_CORPO).toFixed(3));
      }),
    },
  };
}

export { ALTURA_CORPO, LARGURA, X0, TOPO_CORPO };
