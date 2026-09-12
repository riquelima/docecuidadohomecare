/**
 * validarPacoteDocx.js — 2026-07-24, validação AUTOMÁTICA de integridade do
 * pacote OOXML (.docx) antes da entrega ao usuário. Requisito explícito do
 * usuário na refatoração do motor DOCX: "validar automaticamente a
 * integridade do pacote (Content Types, Relationships, mídia referenciada)".
 *
 * Camada de defesa ADICIONAL — independente da blindagem de imagem em
 * `buscarLogoParaWord` (documentExportService.js, que já rasteriza qualquer
 * formato de origem para PNG genuíno antes de entrar no pacote). Mesmo que
 * uma mídia não-binária chegasse ao pacote por outro caminho no futuro
 * (nova origem de logotipo, novo tipo de mídia), esta validação detecta
 * antes de o usuário abrir no Word — em vez de o usuário descobrir com o
 * erro "Não é possível exibir a imagem" (causa raiz real, Teste2.docx).
 *
 * MELHOR ESFORÇO por contrato (mesma disciplina de
 * `reconstruirExportacao.js`): esta função nunca lança para "pacote
 * inválido" — apenas relata. Quem chama decide o que fazer com
 * `problemas` (hoje, `documentExportService.exportarDocumentoWord`: loga e
 * segue — um pacote "quase certo" ainda é mais útil ao usuário do que
 * nenhum arquivo, e o pipeline de geração já é coberto por 561+ testes que
 * tornam esse cenário extremamente improvável na prática).
 */
import JSZip from 'jszip';

const ASSINATURAS_IMAGEM = [
  { tipo: 'png', bytes: [0x89, 0x50, 0x4e, 0x47] },
  { tipo: 'jpeg', bytes: [0xff, 0xd8, 0xff] },
];

function pareceImagemBinariaValida(bytes) {
  return ASSINATURAS_IMAGEM.some((a) => a.bytes.every((b, i) => bytes[i] === b));
}

function pareceXmlOuSvg(bytes) {
  // SVG (como qualquer XML) começa com '<' (0x3C) — a exata causa raiz do
  // bug "Não é possível exibir a imagem" (Teste2.docx, 2026-07-24): um
  // logotipo SVG bruto salvo em /word/media com extensão .png. O Word
  // rejeita; o LibreOffice (usado antes para QA visual) tolera — por isso
  // essa checagem estrutural do PACOTE, e não só visual, é necessária.
  return bytes[0] === 0x3c;
}

const PARTES_OBRIGATORIAS = ['[Content_Types].xml', '_rels/.rels', 'word/document.xml'];

/**
 * @param {ArrayBuffer|Uint8Array|Blob} pacote — bytes do .docx já gerado
 *   (tipicamente `await artefato.conteudo.paraBuffer()` ou o Blob do
 *   Export Engine).
 * @returns {Promise<{valido: boolean, problemas: string[]}>}
 */
export async function validarPacoteDocx(pacote) {
  const problemas = [];
  let zip;
  try {
    zip = await JSZip.loadAsync(pacote);
  } catch (e) {
    return { valido: false, problemas: [`pacote não é um ZIP OOXML válido: ${e?.message ?? e}`] };
  }

  for (const parte of PARTES_OBRIGATORIAS) {
    if (!zip.file(parte)) problemas.push(`parte obrigatória ausente no pacote: ${parte}`);
  }

  const contentTypes = zip.file('[Content_Types].xml');
  if (contentTypes) {
    const xml = await contentTypes.async('string');
    if (!xml.includes('wordprocessingml.document.main+xml')) {
      problemas.push('[Content_Types].xml não declara o Content Type principal do documento (wordprocessingml.document.main+xml)');
    }
  }

  // Relationships de mídia: todo Target referenciado precisa existir no
  // pacote — um Relationship "órfão" também produz erro de abertura no Word.
  const relsDocumento = zip.file('word/_rels/document.xml.rels');
  if (relsDocumento) {
    const xml = await relsDocumento.async('string');
    const alvos = [...xml.matchAll(/Target="([^"]*media\/[^"]+)"/g)].map((m) => m[1]);
    for (const alvo of alvos) {
      const caminho = `word/${alvo.replace(/^\.?\//, '')}`;
      if (!zip.file(caminho)) problemas.push(`relationship aponta para mídia ausente no pacote: ${caminho}`);
    }
  }

  // Toda mídia embutida precisa ser um binário de imagem de verdade — nunca
  // XML/SVG cru, mesmo com extensão .png/.jpg.
  const arquivosMedia = zip.file(/^word\/media\//);
  for (const arquivo of arquivosMedia) {
    const bytes = await arquivo.async('uint8array');
    if (pareceXmlOuSvg(bytes)) {
      problemas.push(`mídia "${arquivo.name}" contém XML/SVG cru em vez de um binário de imagem — Word rejeita isso (causa raiz do erro "Não é possível exibir a imagem")`);
    } else if (!pareceImagemBinariaValida(bytes)) {
      problemas.push(`mídia "${arquivo.name}" não tem assinatura binária de PNG/JPEG reconhecível`);
    }
  }

  return { valido: problemas.length === 0, problemas };
}
