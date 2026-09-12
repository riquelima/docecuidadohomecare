/**
 * documentos-premium/exportacao/pdf.js — SDP-PO-014.
 *
 * PDF a partir do MESMO HTML do Preview e da impressão. Uma página do PDF
 * corresponde a exatamente um elemento `.pp-pagina` — não há fatiamento por
 * altura, não há busca por "candidatos a quebra", não há reposicionamento de
 * cabeçalho/rodapé depois do fato.
 *
 * POR QUE ISSO IMPORTA (causa raiz do PDF defeituoso anterior):
 *
 *   O exportador legado rasterizava o documento inteiro num único bitmap e
 *   depois cortava esse bitmap procurando alturas "seguras" entre elementos.
 *   Como o corte era decidido no bitmap e não no conteúdo, ele produzia
 *   títulos órfãos, faixas cortadas ao meio, assinatura isolada e páginas
 *   quase vazias — e nenhum desses defeitos existia no Preview, porque o
 *   Preview nunca passava por esse algoritmo. Eram dois documentos.
 *
 *   Aqui o documento já chega paginado. O papel do exportador é
 *   fotografar cada página, uma por vez, na proporção exata do A4. Se o
 *   Preview está certo, o PDF está certo — não por disciplina, por
 *   construção.
 *
 * A rasterização por página também elimina o limite de altura de canvas que
 * fazia documentos longos perderem qualidade: cada bitmap tem a altura de
 * uma folha, não a do documento inteiro.
 */
import { PAGINA } from '../tokens.js';

const ESCALA_PADRAO = 3;

/** Cria o iframe isolado onde o documento é montado para rasterização. */
function criarPalco(doc, html) {
  const iframe = doc.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-100000px';
  iframe.style.top = '0';
  iframe.style.width = `${PAGINA.largura}mm`;
  iframe.style.height = `${PAGINA.altura}mm`;
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  doc.body.appendChild(iframe);

  return new Promise((resolve) => {
    iframe.addEventListener('load', () => resolve(iframe), { once: true });
    iframe.srcdoc = html;
  });
}

async function aguardarRecursos(janela) {
  const doc = janela.document;
  if (doc.fonts?.ready) await doc.fonts.ready.catch(() => undefined);
  const imagens = Array.from(doc.images || []);
  await Promise.all(imagens.map((img) => {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise((resolve) => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  }));
  // Um quadro de layout depois do carregamento das imagens: garante que as
  // alturas finais já estão aplicadas antes de fotografar.
  await new Promise((resolve) => janela.requestAnimationFrame(() => janela.requestAnimationFrame(resolve)));
}

/**
 * Gera o PDF do documento premium.
 *
 * @param {string} html  documento completo, modo 'pdf'
 * @param {object} [opcoes]
 * @param {string} [opcoes.nomeArquivo]
 * @param {number} [opcoes.escala=3]  fator de rasterização
 * @param {Document} [opcoes.documentoAlvo]
 * @returns {Promise<{blob: Blob, paginas: number, nomeArquivo: string}>}
 */
export async function gerarPdfPremium(html, opcoes = {}) {
  const doc = opcoes.documentoAlvo ?? (typeof document !== 'undefined' ? document : null);
  if (!doc) throw new Error('[documentos-premium/pdf] exportação de PDF exige navegador.');

  const escala = opcoes.escala ?? ESCALA_PADRAO;
  const nomeArquivo = opcoes.nomeArquivo || 'proposta-comercial.pdf';

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  const iframe = await criarPalco(doc, html);
  try {
    const janela = iframe.contentWindow;
    await aguardarRecursos(janela);

    const paginas = Array.from(janela.document.querySelectorAll('.pp-pagina'));
    if (!paginas.length) throw new Error('[documentos-premium/pdf] o documento não contém páginas materializadas.');

    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });

    for (let i = 0; i < paginas.length; i += 1) {
      const canvas = await html2canvas(paginas[i], {
        scale: escala,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#FFFFFF',
        logging: false,
        windowWidth: paginas[i].scrollWidth,
        windowHeight: paginas[i].scrollHeight,
      });
      // PNG, NÃO JPEG.
      //
      // O JPEG a 95% economizava arquivo e cobrava a diferença em qualidade
      // exatamente onde o documento é mais exigente: texto fino sobre fundo
      // colorido. As faixas azuis, os chips e os rótulos em caixa alta saíam
      // com halo de compressão — o "borrado" que o PO apontou. Um documento
      // comercial que o cliente amplia na tela não pode ter artefato de
      // compressão em cima da tipografia.
      //
      // O PNG é sem perda; o peso volta a ser controlado pela compressão
      // Flate do próprio PDF (`compress: true` no construtor) e pela escala
      // de rasterização, que continua sendo o único botão de qualidade.
      const imagem = canvas.toDataURL('image/png');
      if (i > 0) pdf.addPage('a4', 'portrait');
      // A página inteira ocupa a folha inteira: origem 0,0 e dimensões A4.
      // Não há margem aplicada aqui — a margem já é parte do desenho da
      // página, idêntica à do Preview e à da impressão.
      pdf.addImage(imagem, 'PNG', 0, 0, PAGINA.largura, PAGINA.altura, undefined, 'FAST');
    }

    return { blob: pdf.output('blob'), paginas: paginas.length, nomeArquivo };
  } finally {
    iframe.remove();
  }
}

/**
 * Rasteriza cada página em PNG — usado para a evidência visual de
 * homologação (rasterizações integrais em 144 dpi, §18).
 * @returns {Promise<string[]>} data URLs, uma por página
 */
export async function rasterizarPaginas(html, opcoes = {}) {
  const doc = opcoes.documentoAlvo ?? (typeof document !== 'undefined' ? document : null);
  if (!doc) throw new Error('[documentos-premium/pdf] rasterização exige navegador.');
  const dpi = opcoes.dpi ?? 144;
  const escala = dpi / 96;

  const { default: html2canvas } = await import('html2canvas');
  const iframe = await criarPalco(doc, html);
  try {
    const janela = iframe.contentWindow;
    await aguardarRecursos(janela);
    const paginas = Array.from(janela.document.querySelectorAll('.pp-pagina'));
    const saida = [];
    for (const pagina of paginas) {
      const canvas = await html2canvas(pagina, { scale: escala, useCORS: true, backgroundColor: '#FFFFFF', logging: false });
      saida.push(canvas.toDataURL('image/png'));
    }
    return saida;
  } finally {
    iframe.remove();
  }
}
