/**
 * documentos-premium/fontes/index.js — SDP-PO-014.
 *
 * REGISTRO DAS FONTES DOCUMENTAIS EMBUTIDAS.
 *
 * O documento passou a carregar a própria tipografia. A razão está medida:
 * o mesmo código produzia o título alinhado no ambiente de verificação e
 * 1,85mm fora de alinhamento na máquina do PO, porque as duas máquinas
 * resolviam `Georgia` de formas diferentes — e a Georgia sequer existe em
 * boa parte dos ambientes. Tipografia herdada do sistema operacional é uma
 * dependência oculta que a §16 não tolera: ela faz o mesmo documento ter
 * quatro aparências.
 *
 * Gelasio substitui a Georgia e Carlito substitui a Calibri, ambas com
 * compatibilidade métrica (mesmas larguras de avanço) e licença SIL OFL,
 * que permite redistribuir e embutir.
 *
 * Os quatro arquivos são carregados sob demanda (`import()` dinâmico) — são
 * ~230 KB de base64 que só interessam a quem vai gerar um PDF, e não têm
 * por que entrar no pacote inicial da aplicação.
 */

/** Nomes das famílias como registradas no PDF. */
export const FAMILIA = Object.freeze({
  titulo: 'Gelasio',
  corpo: 'Carlito',
});

/**
 * Carrega as quatro variantes e registra todas no documento jsPDF.
 * Idempotente por documento: registrar duas vezes a mesma fonte só
 * acrescentaria bytes ao arquivo final.
 *
 * @param {object} pdf instância jsPDF
 * @returns {Promise<void>}
 */
export async function registrarFontes(pdf) {
  if (pdf.__fontesPremiumRegistradas) return;

  const [g400, g700, c400, c700] = await Promise.all([
    import('./gelasioNormal.js'),
    import('./gelasioNegrito.js'),
    import('./carlitoNormal.js'),
    import('./carlitoNegrito.js'),
  ]);

  const registrar = (arquivo, base64, familia, estilo) => {
    pdf.addFileToVFS(arquivo, base64);
    pdf.addFont(arquivo, familia, estilo);
  };

  registrar('Gelasio-Regular.ttf', g400.gelasioNormal, FAMILIA.titulo, 'normal');
  registrar('Gelasio-Bold.ttf', g700.gelasioNegrito, FAMILIA.titulo, 'bold');
  registrar('Carlito-Regular.ttf', c400.carlitoNormal, FAMILIA.corpo, 'normal');
  registrar('Carlito-Bold.ttf', c700.carlitoNegrito, FAMILIA.corpo, 'bold');

  pdf.__fontesPremiumRegistradas = true;
}
