/**
 * documentos-premium/render/medidor.js — SDP-PO-014.
 *
 * Mede a altura real de cada unidade, no MESMO navegador, com a MESMA folha
 * de estilo e a MESMA largura útil que a página final terá. É a peça que
 * torna a paginação um fato medido em vez de uma estimativa.
 *
 * Detalhe que costuma ser o bug: imagens. Logo documental e ativos de
 * assinatura mudam a altura da unidade que os contém, e uma medição feita
 * antes de o bitmap carregar produz uma página que "cabia" e depois
 * transborda. Por isso `medirUnidades` só mede depois de aguardar a
 * decodificação das imagens do container de medição.
 *
 * Sem DOM (vitest/node), `medirEstimado` fornece alturas plausíveis para os
 * testes das regras de paginação. Ele NUNCA é usado em documento real: os
 * três destinos reais rodam no navegador, e usar estimativa em um deles
 * reintroduziria exatamente a divergência entre motores que esta camada
 * existe para eliminar.
 */
import { PAGINA, mmParaPx96 } from '../tokens.js';
import { folhaPremiumEmitida } from '../folha.js';

const ID_ESTILO = 'pp-medidor-folha';
const PX_POR_MM = mmParaPx96(1);

function temDom() {
  return typeof document !== 'undefined' && !!document.body;
}

function garantirEstilo(doc) {
  if (doc.getElementById(ID_ESTILO)) return;
  const estilo = doc.createElement('style');
  estilo.id = ID_ESTILO;
  estilo.textContent = folhaPremiumEmitida();
  doc.head.appendChild(estilo);
}

function criarContainer(doc) {
  const caixa = doc.createElement('div');
  caixa.className = 'pp-doc';
  caixa.setAttribute('data-pp-medidor', '1');
  caixa.style.position = 'absolute';
  caixa.style.left = '-100000px';
  caixa.style.top = '0';
  caixa.style.width = `${PAGINA.area.largura}mm`;
  caixa.style.background = '#fff';
  caixa.style.visibility = 'hidden';
  caixa.style.pointerEvents = 'none';
  doc.body.appendChild(caixa);
  return caixa;
}

async function aguardarImagens(raiz) {
  const imagens = Array.from(raiz.querySelectorAll('img'));
  if (!imagens.length) return;
  await Promise.all(imagens.map((img) => {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    if (typeof img.decode === 'function') return img.decode().catch(() => undefined);
    return new Promise((resolve) => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  }));
}

/**
 * Mede as unidades e o título de bloco.
 * @returns {Promise<{unidades:number[], titulo:number, alturaCorpo:number}>}
 */
export async function medirUnidades(unidades, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc || !doc.body) return medirEstimado(unidades);

  garantirEstilo(doc);
  const caixa = criarContainer(doc);
  try {
    // Título de referência: mesma marcação real, com selo, para que a altura
    // usada no cálculo seja a altura que o título terá na página.
    const refTitulo = doc.createElement('div');
    refTitulo.innerHTML = '<section class="pp-bloco"><div class="pp-bloco-titulo">'
      + '<span class="pp-selo">9</span><span class="pp-bloco-titulo-texto">Referência</span></div></section>';
    caixa.appendChild(refTitulo);

    const nos = unidades.map((un) => {
      const no = doc.createElement('div');
      no.innerHTML = `<section class="pp-bloco" data-bloco="${un.blocoId}">${un.corpo}</section>`;
      caixa.appendChild(no);
      return no;
    });

    await aguardarImagens(caixa);

    const alturaTitulo = refTitulo.getBoundingClientRect().height / PX_POR_MM;
    const alturas = nos.map((no) => no.getBoundingClientRect().height / PX_POR_MM);

    return { unidades: alturas, titulo: alturaTitulo, alturaCorpo: PAGINA.area.corpo };
  } finally {
    caixa.remove();
  }
}

/**
 * Estimativa determinística para ambiente sem DOM. Deriva a altura do
 * volume de texto e da estrutura declarada — grosseira de propósito: serve
 * para exercitar as regras do paginador nos testes, não para produzir um
 * documento.
 */
export function medirEstimado(unidades) {
  const alturas = unidades.map((un) => {
    const html = un.corpo || '';
    const textoPuro = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const caracteresPorLinha = 105;
    const alturaLinha = 4.2;
    const linhas = Math.max(1, Math.ceil(textoPuro.length / caracteresPorLinha));
    let altura = linhas * alturaLinha;
    const cartoes = (html.match(/class="pp-cartao/g) || []).length;
    const cenarios = (html.match(/class="pp-cenario"|pp-cenario /g) || []).length;
    const tabelas = (html.match(/<table/g) || []).length;
    const linhasTabela = (html.match(/<tr/g) || []).length;
    const assinaturas = (html.match(/class="pp-assinatura"/g) || []).length;
    altura += cartoes * 6 + cenarios * 8 + tabelas * 6 + linhasTabela * 2 + assinaturas * 20;
    return Number(altura.toFixed(2));
  });
  return { unidades: alturas, titulo: 6.4, alturaCorpo: PAGINA.area.corpo };
}

export const MM_EM_PX = PX_POR_MM;
