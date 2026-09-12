/**
 * documentos-premium/render/imagem.js — SDP-PO-014 (refino visual, 15/08/2026).
 *
 * Medição da PROPORÇÃO REAL dos ativos de identidade (logo documental e
 * imagens de assinatura), em um único lugar, para os dois renderizadores.
 *
 * POR QUE ISTO EXISTE:
 *
 *   No navegador, uma imagem com altura fixa e object-fit: contain se ajusta
 *   sozinha. O html2canvas — que produz o PDF — não implementa object-fit:
 *   ele desenha a imagem esticada até preencher a caixa que o CSS definiu.
 *   Enquanto a caixa não tiver a proporção do ativo, o PDF sai com o logo
 *   achatado e o selo em forma de elipse, exatamente o defeito apontado pelo
 *   PO — e que NÃO aparece no Preview, porque lá o object-fit funciona.
 *
 *   A correção estrutural é não depender de object-fit: a caixa já nasce com
 *   a proporção certa, medida do próprio arquivo. Aí Preview, impressão, PDF
 *   e DOCX desenham a mesma geometria, e o object-fit no CSS passa a ser
 *   apenas uma rede de segurança para o caso de a medição falhar.
 *
 *   A medida é cacheada por URL: um documento de quatro páginas repete o
 *   mesmo logo quatro vezes e não pode decodificar a imagem quatro vezes.
 */

/** Proporção usada quando não há DOM (Node/vitest) ou o ativo não carrega. */
const PROPORCAO_RESERVA = 2.4;

const cache = new Map();

function temImagem() {
  return typeof Image !== 'undefined';
}

/**
 * Proporção (largura ÷ altura) real do ativo. Nunca rejeita: um ativo que
 * não carrega devolve a proporção de reserva, e o documento sai com uma
 * caixa razoável em vez de quebrar a emissão.
 *
 * @param {string} url
 * @returns {Promise<number>}
 */
export async function proporcaoDaImagem(url) {
  if (!url) return PROPORCAO_RESERVA;
  if (cache.has(url)) return cache.get(url);
  if (!temImagem()) return PROPORCAO_RESERVA;

  const promessa = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(
      img.naturalHeight ? img.naturalWidth / img.naturalHeight : PROPORCAO_RESERVA,
    );
    img.onerror = () => resolve(PROPORCAO_RESERVA);
    img.src = url;
  }).then((valor) => {
    cache.set(url, valor);
    return valor;
  });

  cache.set(url, promessa);
  return promessa;
}

/**
 * Dimensões em milímetros de um ativo desenhado com ALTURA fixa.
 * `larguraMaximaMm` limita a largura; quando o limite morde, a ALTURA é
 * reduzida junto, preservando a proporção — encolher só a largura é
 * precisamente o que achatava o logo.
 *
 * @param {string} url
 * @param {number} alturaMm
 * @param {number} [larguraMaximaMm=Infinity]
 * @returns {Promise<{larguraMm:number, alturaMm:number, proporcao:number}>}
 */
export function caixaDaProporcao(proporcao, alturaMm, larguraMaximaMm = Infinity) {
  const p = Number.isFinite(proporcao) && proporcao > 0 ? proporcao : PROPORCAO_RESERVA;
  let altura = alturaMm;
  let largura = altura * p;
  if (largura > larguraMaximaMm) {
    largura = larguraMaximaMm;
    altura = largura / p;
  }
  return { larguraMm: largura, alturaMm: altura, proporcao: p };
}

export async function medirImagem(url, alturaMm, larguraMaximaMm = Infinity) {
  return caixaDaProporcao(await proporcaoDaImagem(url), alturaMm, larguraMaximaMm);
}

/**
 * Recorta e mede várias URLs de uma vez; devolve
 * `url original → {larguraMm, alturaMm, src}`, com `src` já apontando para o
 * ativo recortado. URLs repetidas são processadas uma única vez.
 */
export async function medirImagens(urls, alturaMm, larguraMaximaMm = Infinity) {
  const unicas = [...new Set((urls || []).filter(Boolean))];
  const ativos = await Promise.all(unicas.map((url) => ativoRecortado(url)));
  const mapa = new Map();
  unicas.forEach((url, i) => {
    const a = ativos[i];
    mapa.set(url, { ...caixaDaProporcao(a.proporcao, alturaMm, larguraMaximaMm), src: a.url });
  });
  return mapa;
}

/* ───────────────── Recorte da moldura transparente ───────────────── */

/**
 * Os ativos de identidade vêm exportados com uma margem transparente larga
 * — o logo documental tem ~13% de vazio em cada lado, e as assinaturas ~2%,
 * em proporções diferentes entre si. O CSS não enxerga essa margem: ele
 * dimensiona o ARQUIVO, não o desenho. O efeito é exatamente o que o PO
 * relatou — o logo parece pequeno e fora do centro vertical dentro de uma
 * caixa que, medida, está correta; e as duas assinaturas saem com traços de
 * espessuras visualmente diferentes lado a lado.
 *
 * Compensar isso com uma altura maior "no olho" seria empurrar o erro para o
 * token: bastaria trocar o arquivo do logo para o ajuste virar defeito de
 * novo. A correção estável é recortar a moldura transparente e passar a
 * dimensionar o DESENHO.
 *
 * É determinístico (mesma entrada, mesmo recorte), cacheado por URL, e cai
 * de volta no ativo original em qualquer falha — canvas indisponível,
 * imagem que não carrega, ou ativo sem transparência nenhuma.
 */
const LIMIAR_ALFA = 8;

const cacheRecorte = new Map();

export async function ativoRecortado(url) {
  if (!url) return { url, proporcao: PROPORCAO_RESERVA, recortado: false };
  if (cacheRecorte.has(url)) return cacheRecorte.get(url);

  const promessa = recortar(url).catch(() => ({
    url, proporcao: PROPORCAO_RESERVA, recortado: false,
  }));
  cacheRecorte.set(url, promessa);
  return promessa;
}

async function recortar(url) {
  const original = { url, proporcao: await proporcaoDaImagem(url), recortado: false };
  if (typeof document === 'undefined' || typeof Image === 'undefined') return original;

  const img = await new Promise((resolve) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => resolve(null);
    el.src = url;
  });
  if (!img?.naturalWidth || !img.naturalHeight) return original;

  const { naturalWidth: w, naturalHeight: h } = img;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return original;
  ctx.drawImage(img, 0, 0);

  let dados;
  try {
    dados = ctx.getImageData(0, 0, w, h).data;
  } catch {
    return original; // canvas contaminado por ativo de outra origem
  }

  let x0 = w; let y0 = h; let x1 = -1; let y1 = -1;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (dados[(y * w + x) * 4 + 3] > LIMIAR_ALFA) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < x0 || y1 < y0) return original; // totalmente transparente

  const largura = x1 - x0 + 1;
  const altura = y1 - y0 + 1;
  // Ativo sem moldura relevante: devolver o original evita reencodar à toa e
  // mantém o arquivo idêntico ao que já estava homologado.
  if (largura >= w * 0.985 && altura >= h * 0.985) return original;

  const recorte = document.createElement('canvas');
  recorte.width = largura;
  recorte.height = altura;
  const ctx2 = recorte.getContext('2d');
  if (!ctx2) return original;
  ctx2.drawImage(canvas, x0, y0, largura, altura, 0, 0, largura, altura);

  return { url: recorte.toDataURL('image/png'), proporcao: largura / altura, recortado: true };
}

export function limparCacheDeImagens() {
  cache.clear();
  cacheRecorte.clear();
}

export { PROPORCAO_RESERVA };
