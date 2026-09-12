/**
 * documentos-premium/render/selo.js — SDP-PO-014 (refino visual, 15/08/2026).
 *
 * O selo numerado dourado, desenhado como BITMAP, para os dois renderizadores.
 *
 * POR QUE UM BITMAP E NÃO UM CÍRCULO CSS:
 *
 *   O selo é um círculo com um número centralizado nos dois eixos. Centralizar
 *   texto verticalmente é a coisa que mais diverge entre motores:
 *
 *     · `line-height` igual à altura funciona no navegador e falha no
 *       html2canvas, que recalcula a caixa de linha com métricas próprias —
 *       e falha DIFERENTE conforme a fonte instalada, então o mesmo código
 *       produzia um resultado no container (sem Segoe UI) e outro na máquina
 *       do usuário (com Segoe UI);
 *     · `flex` + `align-items: center` também não sobrevive à rasterização:
 *       o html2canvas posiciona o texto pelo início da caixa;
 *     · e o DOCX não tem círculo nenhum — a biblioteca não desenha formas.
 *
 *   Enquanto o selo depender de centralização de texto, ele vai desalinhar em
 *   algum dos quatro destinos, e o defeito só aparece no PDF impresso.
 *
 *   Desenhado em canvas, o selo é um pixel exato: o mesmo arquivo entra no
 *   HTML (e portanto no Preview, na impressão e no PDF) e no DOCX. A
 *   proporção 1:1 exigida pela §6 passa a ser garantida pelo canvas quadrado,
 *   não por CSS que cada motor interpreta à sua maneira.
 *
 *   Este é o "pequeno pós-processamento determinístico, testado e
 *   documentado" que a §4 admite — e ele substitui, não acrescenta,
 *   fragilidade: eram três implementações divergentes do mesmo círculo.
 */
import { SELO, FONTES } from '../tokens.js';

/** Supersampling: o selo é pequeno e vai para 144–300 dpi. */
const ESCALA = 12;

const cache = new Map();

function temCanvas() {
  return typeof document !== 'undefined' && typeof document.createElement === 'function';
}

/**
 * Desenha o selo e devolve `{ dataUrl, bytes }`.
 * Devolve `null` quando não há canvas (Node/vitest) — o chamador usa o
 * círculo CSS de reserva, que existe só para o ambiente sem DOM.
 */
export function desenharSelo(numero) {
  const chave = String(numero);
  if (cache.has(chave)) return cache.get(chave);
  if (!temCanvas()) return null;

  const lado = Math.round((SELO.diametro / 25.4) * 96 * ESCALA);
  const canvas = document.createElement('canvas');
  canvas.width = lado;
  canvas.height = lado;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const raio = lado / 2;
  ctx.fillStyle = SELO.fundo;
  ctx.beginPath();
  ctx.arc(raio, raio, raio, 0, Math.PI * 2);
  ctx.fill();

  const texto = chave;
  // Fonte proporcional ao diâmetro (não ao tamanho tipográfico do corpo):
  // um selo de dois dígitos precisa encolher para não encostar na borda.
  const fator = texto.length >= 2 ? 0.52 : 0.62;
  // A cor vem do TOKEN, não de uma constante da paleta escrita aqui. Trocar
  // `SELO.texto` para navy não mudou nada no documento justamente porque
  // este ponto lia `CORES.papel` direto — o token existia e ninguém o usava.
  ctx.fillStyle = SELO.texto;
  ctx.font = `700 ${Math.round(lado * fator)}px ${FONTES.corpo}`;
  ctx.textAlign = 'center';

  // Centralização pela CAIXA REAL DO GLIFO, medida na própria fonte que vai
  // desenhar. `textBaseline: 'middle'` centraliza pela caixa da FONTE, que
  // inclui espaço de descendente — e dígitos não têm descendente, então o
  // número sai visivelmente alto. Pior: o desvio muda conforme a fonte
  // instalada, que é como o mesmo código produzia um selo alinhado no
  // container e desalinhado na máquina do usuário.
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(texto);
  const ascent = m.actualBoundingBoxAscent ?? Math.round(lado * fator * 0.72);
  const descent = m.actualBoundingBoxDescent ?? 0;
  const alturaGlifo = ascent + descent;
  ctx.fillText(texto, raio, raio + (ascent - alturaGlifo / 2));

  const dataUrl = canvas.toDataURL('image/png');
  const resultado = { dataUrl, bytes: bytesDeDataUrl(dataUrl), lado };
  cache.set(chave, resultado);
  return resultado;
}

function bytesDeDataUrl(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const binario = atob(base64);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

/** Mapa `numero → selo` para todos os blocos numerados de um plano. */
export function desenharSelos(plano) {
  const mapa = new Map();
  for (const item of plano) {
    if (item.numero == null) continue;
    const selo = desenharSelo(item.numero);
    if (selo) mapa.set(item.numero, selo);
  }
  return mapa;
}

export function limparCacheDeSelos() {
  cache.clear();
}
