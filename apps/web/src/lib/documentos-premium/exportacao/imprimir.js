/**
 * documentos-premium/exportacao/imprimir.js — SDP-PO-014.
 *
 * Impressão do documento premium. Recebe o MESMO HTML do Preview e do PDF,
 * apenas no modo 'impressao', e entrega ao diálogo do navegador.
 *
 * Não injeta CSS, não reescreve marcação, não abre `window.open` com
 * `document.write` (que era como dois componentes diferentes imprimiam duas
 * versões diferentes do mesmo documento, cada um com seu próprio bloco
 * `@media print` improvisado). Um iframe isolado com `srcdoc` preserva o
 * documento exatamente como ele é.
 *
 * O título do documento do iframe é ajustado porque é dele que o Chrome
 * deriva o nome sugerido em "Salvar como PDF" — sem isso o arquivo sai com
 * o nome da rota da aplicação.
 */

const ESPERA_APOS_IMPRESSAO_MS = 1500;

/**
 * @param {string} html      documento completo, modo 'impressao'
 * @param {object} [opcoes]
 * @param {string} [opcoes.titulo]  nome sugerido no diálogo de impressão
 * @param {Document} [opcoes.documentoAlvo]
 */
export async function imprimirPremium(html, opcoes = {}) {
  const doc = opcoes.documentoAlvo ?? (typeof document !== 'undefined' ? document : null);
  if (!doc) throw new Error('[documentos-premium/imprimir] impressão exige navegador.');

  const iframe = doc.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  doc.body.appendChild(iframe);

  await new Promise((resolve) => {
    iframe.addEventListener('load', resolve, { once: true });
    iframe.srcdoc = html;
  });

  const janela = iframe.contentWindow;
  const documentoInterno = janela.document;

  if (opcoes.titulo) documentoInterno.title = opcoes.titulo;
  if (documentoInterno.fonts?.ready) await documentoInterno.fonts.ready.catch(() => undefined);
  await Promise.all(Array.from(documentoInterno.images || []).map((img) => (
    img.complete ? Promise.resolve() : new Promise((r) => {
      img.addEventListener('load', r, { once: true });
      img.addEventListener('error', r, { once: true });
    })
  )));

  janela.focus();
  janela.print();

  // A remoção precisa esperar o diálogo: destruir o iframe antes disso
  // cancela a impressão em alguns navegadores.
  setTimeout(() => iframe.remove(), ESPERA_APOS_IMPRESSAO_MS);
}
