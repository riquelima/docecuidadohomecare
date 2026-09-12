/**
 * documentos-premium/render/pdf/regua.js — SDP-PO-014.
 *
 * A RÉGUA do renderizador vetorial: as primitivas de desenho em milímetros.
 *
 * POR QUE ESTE ARQUIVO EXISTE:
 *
 *   O PDF deixou de ser uma fotografia do HTML. Antes, o documento era
 *   rasterizado pelo html2canvas e colado numa folha A4 — e o html2canvas
 *   posiciona texto por uma conta de linha de base que diverge da do
 *   navegador. A divergência é invisível em algumas máquinas e de quase 2mm
 *   em outras; foi ela que produziu, três vezes seguidas, um documento
 *   correto na verificação e torto na máquina do PO.
 *
 *   Aqui não há linha de base a adivinhar. Cada texto é desenhado numa
 *   coordenada em milímetros calculada a partir dos mesmos tokens que o
 *   Preview usa, e a fonte viaja embutida no arquivo. A mesma entrada produz
 *   o mesmo PDF em qualquer computador — que é o que a §16 pede e o que a
 *   rasterização não conseguia garantir.
 *
 * CONVENÇÃO DE COORDENADAS:
 *
 *   Tudo em milímetros, origem no canto superior esquerdo da folha, `y`
 *   crescendo para baixo — igual ao CSS. jsPDF desenha texto pela LINHA DE
 *   BASE; esta régua expõe `escrever` recebendo o TOPO da caixa de linha e
 *   converte internamente. Nenhum chamador manipula linha de base.
 */
import { TIPOGRAFIA, FONTES } from '../../tokens.js';
import { FAMILIA } from '../../fontes/index.js';

const PT_POR_MM = 72 / 25.4;

export const mm = (pt) => pt / PT_POR_MM;
export const pt = (milimetros) => milimetros * PT_POR_MM;

/** Família jsPDF correspondente ao papel tipográfico do token. */
function familiaDe(ficha) {
  return ficha.familia === 'titulo' ? FAMILIA.titulo : FAMILIA.corpo;
}

/**
 * Régua de desenho vinculada a um documento jsPDF.
 *
 * Guarda o estilo tipográfico corrente para não reconfigurar o PDF a cada
 * palavra — trocar de fonte no jsPDF é barato, mas repetir a troca milhares
 * de vezes num documento longo não é.
 */
export class Regua {
  constructor(pdf) {
    this.pdf = pdf;
    this.estiloCorrente = null;
  }

  /* ───────────────────────── Tipografia ───────────────────────── */

  /**
   * Aplica um papel tipográfico do catálogo de tokens.
   * @param {string} nome chave em TIPOGRAFIA
   * @param {object} [extras] { cor, negrito }
   */
  usar(nome, extras = {}) {
    const t = TIPOGRAFIA[nome];
    if (!t) throw new Error(`[pdf/regua] papel tipográfico inexistente: ${nome}`);
    const familia = familiaDe(t);
    const estilo = (extras.negrito ?? t.peso >= 600) ? 'bold' : 'normal';
    const tamanho = t.tamanho;
    const cor = extras.cor || t.cor || '#1F2937';
    const chave = `${familia}|${estilo}|${tamanho}|${cor}`;
    if (chave !== this.estiloCorrente) {
      this.pdf.setFont(familia, estilo);
      this.pdf.setFontSize(tamanho);
      this.pdf.setTextColor(cor);
      this.estiloCorrente = chave;
    }
    return t;
  }

  /** Altura de UMA linha do papel tipográfico, em mm. */
  alturaLinha(nome) {
    const t = TIPOGRAFIA[nome];
    return mm(t.tamanho * (t.altura || 1.3));
  }

  /**
   * Distância do TOPO da caixa de linha até a linha de base, em mm.
   *
   * Metade da entrelinha mais a ascendente da fonte — a mesma conta que o
   * navegador faz. As métricas vêm do arquivo da fonte embutida, não de um
   * palpite: é isso que faz o texto cair no mesmo lugar aqui e no Preview.
   */
  linhaDeBase(nome) {
    const t = TIPOGRAFIA[nome];
    const familia = familiaDe(t);
    const m = this.metricasDe(familia);
    const alturaCaixa = t.tamanho * (t.altura || 1.3);
    const conteudo = t.tamanho * (m.ascendente + m.descendente);
    const meiaEntrelinha = (alturaCaixa - conteudo) / 2;
    return mm(meiaEntrelinha + t.tamanho * m.ascendente);
  }

  /** Métricas verticais normalizadas (em `em`) da fonte embutida. */
  metricasDe(familia) {
    if (!this._metricas) this._metricas = new Map();
    if (this._metricas.has(familia)) return this._metricas.get(familia);
    let valor = { ascendente: 0.9, descendente: 0.24 };
    try {
      const f = this.pdf.getFont(familia, 'normal');
      const escala = f?.metadata?.Unicode?.unitsPerEm
        || f?.metadata?.unitsPerEm || 1000;
      const asc = f?.metadata?.ascender ?? f?.metadata?.Unicode?.ascender;
      const desc = f?.metadata?.descender ?? f?.metadata?.Unicode?.descender;
      if (typeof asc === 'number' && typeof desc === 'number') {
        valor = { ascendente: asc / escala, descendente: Math.abs(desc) / escala };
      }
    } catch {
      // Métricas indisponíveis: os padrões acima são os da Gelasio/Carlito e
      // erram por frações de milímetro, nunca pela ordem de grandeza que a
      // rasterização errava.
    }
    this._metricas.set(familia, valor);
    return valor;
  }

  /** Largura do texto em mm, no papel tipográfico indicado. */
  largura(texto, nome, extras = {}) {
    this.usar(nome, extras);
    return mm(this.pdf.getStringUnitWidth(String(texto ?? '')) * TIPOGRAFIA[nome].tamanho);
  }

  /* ────────────────────────── Desenho ─────────────────────────── */

  /**
   * Escreve UMA linha. `y` é o TOPO da caixa de linha, não a linha de base.
   * @param {object} opcoes { alinhamento: 'esquerda'|'centro'|'direita', larguraMm }
   */
  escrever(texto, x, y, nome, opcoes = {}) {
    const t = this.usar(nome, opcoes);
    const base = y + this.linhaDeBase(nome);
    const conteudo = opcoes.caixaAlta ? String(texto ?? '').toUpperCase() : String(texto ?? '');
    if (!conteudo) return;

    const espacamento = opcoes.espacamento ?? t.espacamento ?? 0;
    if (espacamento) {
      this.escreverEspacado(conteudo, x, base, nome, espacamento, opcoes);
      return;
    }
    let alvo = x;
    if (opcoes.alinhamento === 'centro') alvo = x + (opcoes.larguraMm || 0) / 2;
    if (opcoes.alinhamento === 'direita') alvo = x + (opcoes.larguraMm || 0);
    this.pdf.text(conteudo, alvo, base, {
      align: opcoes.alinhamento === 'centro' ? 'center'
        : opcoes.alinhamento === 'direita' ? 'right' : 'left',
      baseline: 'alphabetic',
    });
  }

  /**
   * Texto com espaçamento entre letras (as tarjas em caixa alta do
   * cabeçalho). jsPDF não tem `letter-spacing`, então cada caractere é
   * posicionado — determinístico e sem surpresa de motor.
   */
  escreverEspacado(texto, x, base, nome, espacamentoPt, opcoes = {}) {
    const t = TIPOGRAFIA[nome];
    const passo = mm(espacamentoPt);
    const letras = [...texto];
    const larguras = letras.map((c) => mm(this.pdf.getStringUnitWidth(c) * t.tamanho));
    const total = larguras.reduce((a, b) => a + b, 0) + passo * Math.max(0, letras.length - 1);
    let cursor = x;
    if (opcoes.alinhamento === 'centro') cursor = x + ((opcoes.larguraMm || 0) - total) / 2;
    if (opcoes.alinhamento === 'direita') cursor = x + (opcoes.larguraMm || 0) - total;
    letras.forEach((c, i) => {
      this.pdf.text(c, cursor, base, { baseline: 'alphabetic' });
      cursor += larguras[i] + passo;
    });
  }

  /**
   * Escreve um parágrafo com quebra automática e devolve a altura ocupada.
   * @returns {number} altura em mm
   */
  paragrafo(texto, x, y, larguraMm, nome, opcoes = {}) {
    const linhas = this.quebrarEm(texto, nome, larguraMm, opcoes);
    const alturaLinha = this.alturaLinha(nome);
    linhas.forEach((linha, i) => {
      this.escrever(linha, x, y + i * alturaLinha, nome, { ...opcoes, larguraMm });
    });
    return linhas.length * alturaLinha;
  }

  /** Quebra em linhas medindo palavra a palavra com a fonte real. */
  quebrarEm(texto, nome, larguraMm, extras = {}) {
    const t = this.usar(nome, extras);
    const conteudo = String(texto ?? '').trim();
    if (!conteudo) return [];
    const palavras = conteudo.split(/\s+/);
    const linhas = [];
    let atual = '';
    const larguraDe = (s) => mm(this.pdf.getStringUnitWidth(s) * t.tamanho);
    for (const palavra of palavras) {
      const tentativa = atual ? `${atual} ${palavra}` : palavra;
      if (larguraDe(tentativa) <= larguraMm || !atual) {
        atual = tentativa;
      } else {
        linhas.push(atual);
        atual = palavra;
      }
    }
    if (atual) linhas.push(atual);
    return linhas;
  }

  /** Altura que um parágrafo ocuparia, sem desenhar. */
  alturaParagrafo(texto, larguraMm, nome, extras = {}) {
    return this.quebrarEm(texto, nome, larguraMm, extras).length * this.alturaLinha(nome);
  }

  /* ──────────────────────── Formas e caixas ───────────────────── */

  retangulo(x, y, largura, altura, opcoes = {}) {
    const { preenchimento, borda, espessura = 0.2, raio = 0 } = opcoes;
    if (preenchimento) this.pdf.setFillColor(preenchimento);
    if (borda) { this.pdf.setDrawColor(borda); this.pdf.setLineWidth(espessura); }
    const estilo = preenchimento && borda ? 'FD' : preenchimento ? 'F' : 'S';
    if (raio > 0) this.pdf.roundedRect(x, y, largura, altura, raio, raio, estilo);
    else this.pdf.rect(x, y, largura, altura, estilo);
  }

  linha(x, y, largura, cor, espessura) {
    this.pdf.setDrawColor(cor);
    this.pdf.setLineWidth(espessura);
    this.pdf.line(x, y, x + largura, y);
  }

  circulo(cx, cy, raio, cor) {
    this.pdf.setFillColor(cor);
    this.pdf.circle(cx, cy, raio, 'F');
  }

  imagem(dataUrl, x, y, largura, altura) {
    if (!dataUrl) return;
    const formato = /^data:image\/jpe?g/i.test(dataUrl) ? 'JPEG' : 'PNG';
    this.pdf.addImage(dataUrl, formato, x, y, largura, altura, undefined, 'SLOW');
  }
}

export { FONTES };
