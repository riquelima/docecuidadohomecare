/**
 * documentos-premium/render/icones.js — SDP-PO-014.
 *
 * ÍCONES DE CANAL do rodapé (site, e-mail, WhatsApp), desenhados como BITMAP
 * e compartilhados pelas três portas.
 *
 * MESMA DECISÃO DO SELO NUMERADO, PELA MESMA RAZÃO:
 *
 *   Um ícone precisa aparecer idêntico no Preview, na impressão, no PDF e no
 *   DOCX. As alternativas eram fonte de ícones (dependeria de instalação na
 *   máquina — o erro que já custou três rodadas), SVG embutido (o DOCX não
 *   desenha SVG) ou desenho nativo em cada porta (três implementações do
 *   mesmo glifo, que divergem no primeiro ajuste).
 *
 *   Desenhado uma vez em canvas, o ícone é um arquivo só: entra como imagem
 *   no HTML, como imagem no DOCX e como imagem no PDF vetorial. Ajustar o
 *   traço é mexer num lugar.
 *
 * OS CAMINHOS SÃO SVG porque é a forma legível de descrever um contorno; o
 * canvas os consome via `Path2D`. Nenhum deles é logotipo de terceiro
 * reproduzido como marca: são pictogramas de canal, no traço do documento.
 */
import { CORES } from '../tokens.js';

/** Supersampling: o ícone tem ~3mm e vai para 300 dpi. */
const ESCALA = 16;

/** Caminhos em caixa 24×24, traço de 2 unidades. */
const CAMINHOS = Object.freeze({
  site: [
    'M12 2a10 10 0 100 20 10 10 0 000-20z',
    'M2 12h20',
    'M12 2a15 15 0 010 20a15 15 0 010-20z',
  ],
  email: [
    'M3 5h18v14H3z',
    'M3 6l9 7 9-7',
  ],
  whatsapp: [
    // Balão com a cauda inferior esquerda e o fone dentro — silhueta
    // reconhecível do canal, desenhada em traço, não o logotipo da marca.
    'M20 11.5a8 8 0 01-11.9 7L4 20l1.6-3.9A8 8 0 1120 11.5z',
    'M9 9.2c.2-.5.5-.5.8-.5h.5c.2 0 .4 0 .6.5l.7 1.6c.1.3 0 .5-.1.7l-.4.5c-.1.2-.2.3 0 .6a6 6 0 002.5 2.2c.3.1.4 0 .6-.1l.5-.5c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5v.5c0 .4-.3.8-.7 1a2.6 2.6 0 01-2.2.3 9.4 9.4 0 01-5.6-5.4 2.7 2.7 0 01.2-2.6z',
  ],
});

const PREENCHIDOS = new Set(['whatsapp']);

const cache = new Map();

function temCanvas() {
  return typeof document !== 'undefined'
    && typeof document.createElement === 'function'
    && typeof Path2D !== 'undefined';
}

/**
 * Desenha o ícone e devolve `{ dataUrl, bytes, lado }`.
 * Devolve `null` quando não há canvas (Node/vitest) — o chamador então
 * simplesmente não imprime ícone, e o texto do canal continua legível.
 *
 * @param {'site'|'email'|'whatsapp'} nome
 * @param {number} ladoMm  lado do quadrado, em milímetros
 * @param {string} [cor]
 */
export function desenharIcone(nome, ladoMm, cor = CORES.azul) {
  const caminhos = CAMINHOS[nome];
  if (!caminhos) throw new Error(`[documentos-premium/icones] ícone desconhecido: ${nome}`);

  const chave = `${nome}|${ladoMm}|${cor}`;
  if (cache.has(chave)) return cache.get(chave);
  if (!temCanvas()) return null;

  const lado = Math.max(8, Math.round((ladoMm / 25.4) * 96 * ESCALA));
  const canvas = document.createElement('canvas');
  canvas.width = lado;
  canvas.height = lado;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const escala = lado / 24;
  ctx.scale(escala, escala);
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const preencher = PREENCHIDOS.has(nome);
  caminhos.forEach((d, i) => {
    const caminho = new Path2D(d);
    // No WhatsApp o balão é contorno e o fone é sólido: é o que dá leitura
    // ao pictograma em 3mm, onde dois contornos concorrentes viram borrão.
    if (preencher && i > 0) ctx.fill(caminho);
    else ctx.stroke(caminho);
  });

  const dataUrl = canvas.toDataURL('image/png');
  const resultado = { dataUrl, lado, nome };
  cache.set(chave, resultado);
  return resultado;
}

/** Mapa `tipo → ícone` para uma lista de canais. */
export function desenharIcones(tipos, ladoMm, cor) {
  const mapa = new Map();
  for (const tipo of new Set(tipos.filter(Boolean))) {
    const icone = desenharIcone(tipo, ladoMm, cor);
    if (icone) mapa.set(tipo, icone);
  }
  return mapa;
}

export function limparCacheDeIcones() {
  cache.clear();
}

export { CAMINHOS };
