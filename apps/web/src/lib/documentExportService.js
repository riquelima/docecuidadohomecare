/**
 * documentExportService.js — Exportação de documentos (Templates / Documentos Gerados)
 * Criado na Sprint 11 — Fase 2 (TAREFA 6). Revisado na Sprint 11 — Fase 3 (TAREFA 5).
 *
 * O HTML permanece o formato oficial interno (dados_snapshot + conteudo_gerado).
 * PDF e DOCX são formatos de EXPORTAÇÃO — nunca a fonte de verdade.
 *
 * ── PDF ───────────────────────────────────────────────────────────────────
 * Status: FUNCIONAL, sem gap conhecido para o caso de uso atual.
 * Reaproveita html2canvas + jsPDF (já usados em RelatorioPDF.js) — renderiza
 * o HTML num container temporário fora da tela e captura como imagem paginada.
 * Limitação aceita: não é texto selecionável (é uma imagem dentro do PDF, mesma
 * limitação de RelatorioPDF.js) — mas não exige nenhuma dependência nova, e
 * cobre o uso real (imprimir/anexar/enviar por e-mail).
 *
 * ── DOCX — MVP, não é OOXML real (débito técnico registrado, item 25 de
 *    DECISOES_PENDENTES.md) ─────────────────────────────────────────────────
 * NÃO existe biblioteca de geração de OOXML real (`docx`, `docxtemplater`)
 * instalada no projeto, e o registro npm está bloqueado no sandbox usado para
 * validar este código — adicionar uma dependência nova sem poder testar o
 * build seria arriscado. Solução MVP sem dependência nova: gera um arquivo
 * `application/msword` cujo conteúdo é o HTML envolvido nos namespaces
 * `xmlns:o`/`xmlns:w` que o Microsoft Word reconhece nativamente ao abrir
 * (técnica clássica de "Word HTML export", usada há décadas por sistemas que
 * geram ".doc" sem biblioteca). Abre corretamente no Word/LibreOffice.
 *
 * O QUE FALTA EXATAMENTE PARA OOXML COMPLETO (.docx real):
 *   Um .docx real é um arquivo ZIP contendo, no mínimo:
 *     1. [Content_Types].xml       — declara os tipos MIME de cada parte do zip
 *     2. _rels/.rels                — relacionamentos raiz do pacote
 *     3. word/document.xml          — o conteúdo em si, em XML WordprocessingML
 *        (não em HTML — precisa de um parser HTML→WordprocessingML, que é
 *        exatamente o que bibliotecas como `docx`/`html-to-docx` fazem)
 *     4. word/_rels/document.xml.rels
 *     5. word/styles.xml            — estilos (negrito, títulos, etc.)
 *     6. word/fontTable.xml, word/settings.xml (opcionais, mas esperados pelo Word)
 *   Gerar isso à mão sem biblioteca (zip + XML) é reimplementar uma biblioteca
 *   inteira — não é razoável nem seguro fazer isso "na mão" nesta sprint.
 *   Caminho real: adicionar a dependência `html-to-docx` (ou `docx`) — decisão
 *   que precisa ser tomada e testada no ambiente real do usuário (Windows),
 *   não neste sandbox (registro npm bloqueado aqui).
 * Enquanto isso não for autorizado, o MVP acima é aceito como suficiente
 * (usuários finais abrem o ".doc" no Word normalmente).
 */

import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { dimensaoAssinaturaMm, MM_PARA_PX_96DPI } from '@/lib/sdp';

/**
 * Introspecção do estado real da exportação (Sprint 11 — Fase 3, TAREFA 5).
 * Consumido pelo relatório da sprint e disponível para uma futura UI de
 * diagnóstico — não fabrica nenhum dado, só descreve o que este módulo faz.
 */
export function getExportCapabilities() {
  return {
    pdf: { status: 'completo', mecanismo: 'html2canvas+jsPDF', textoSelecionavel: false, dependenciaNova: false },
    docx: {
      // 2026-07-24 ("Opção A", decisão do usuário): .docx OOXML REAL via
      // `exportarDocumentoWord` (SDP.export 'docx', biblioteca `docx`) para
      // documentos recém-gerados; o MVP html-como-word permanece SÓ como
      // fallback para documentos antigos sem `_exportacaoSdp`.
      status: 'completo',
      mecanismo: 'SDP.export docx (OOXML real) com fallback html-como-word para documentos antigos',
      ooxmlReal: true,
      dependenciaNova: true,
      faltaPara: 'regenerar a árvore de documentos ANTIGOS (persistidos antes desta entrega) a partir do snapshot, para que o fallback legado deixe de existir — próxima evolução registrada.',
    },
  };
}

const CSS_BASE = `
  body { font-family: Arial, sans-serif; color: #111; }
  h1,h2,h3 { margin-top: 1.2em; }
  table { border-collapse: collapse; width: 100%; }
  td, th { border: 1px solid #ccc; padding: 6px 10px; }
`;

/** Exporta um HTML de documento (template ou documento gerado) para PDF. */
export async function exportarDocumentoPDF(htmlContent, filename = 'documento.pdf') {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '800px';
  container.style.background = '#ffffff';
  container.style.padding = '32px';
  // SDP-PO-013 (equivalência entre formatos, 13/08/2026): documentos da SDP
  // são HTML COMPLETOS com folha de estilo própria (`:root` + folha
  // estrutural — classes `doc-*`). Injetar o CSS_BASE legado por cima
  // sobrepunha bordas cinzas em TODAS as tabelas do layout premium
  // (`td,th{border:1px solid #ccc}`) — o "Baixar PDF" saía visivelmente
  // diferente do Preview/impressão. O CSS_BASE agora só se aplica a
  // conteúdo legado (fragmentos sem folha própria da SDP).
  const ehDocumentoSdp = typeof htmlContent === 'string' && htmlContent.includes('doc-page');
  container.innerHTML = ehDocumentoSdp
    ? (htmlContent || '')
    : `<style>${CSS_BASE}</style>${htmlContent || ''}`;
  document.body.appendChild(container);

  try {
    // DS v3.2 (homologação 2026-07-13): scale 2→3 — o product owner reportou
    // "letras pontilhadas" no PDF raster. Nitidez REAL (texto selecionável)
    // continua sendo o caminho oficial: Imprimir → Salvar como PDF.
    const canvas = await html2canvas(container, { scale: 3, useCORS: true, logging: false, backgroundColor: '#ffffff' });
    // BUG (2026-07-24, reportado pelo usuário): PDFs saindo com ~30MB para 2
    // páginas. Causa raiz medida no PDF real (pdfimages): a página era
    // embutida como PNG e o jsPDF, sem `compress`, grava o bitmap CRU no
    // stream (2400×4311×3 bytes ≈ 29,6MB, "ratio 100%"). Correção dupla, sem
    // mudar o render (mesmo html2canvas/escala/visual): (1) JPEG qualidade
    // 0.85 — o jsPDF embute os bytes JPEG diretamente (DCTDecode), ~0,6MB por
    // página única em vez de 29,6MB (medido com a imagem real do PDF
    // reportado); fundo branco já é garantido por `backgroundColor` acima
    // (JPEG não tem canal alfa); (2) `compress: true` — Flate nos demais
    // streams do PDF. Resultado: ~30MB → <1MB, mesmo visual.
    const imgData = canvas.toDataURL('image/jpeg', 0.95); // r20: isonomia de qualidade com o download direto (era 0.85)
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const scaledHeight = canvas.height * (pdfWidth / canvas.width);

    let heightLeft = scaledHeight;
    let position = 0;
    pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, scaledHeight);
    heightLeft -= pdfHeight;
    while (heightLeft >= 0) {
      position = heightLeft - scaledHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, scaledHeight);
      heightLeft -= pdfHeight;
    }
    pdf.save(filename);
  } finally {
    document.body.removeChild(container);
  }
}

/**
 * Resolve `var(--nome)` para o valor literal declarado — o parser HTML→Word
 * do Microsoft Word (herdado do antigo motor Trident/mshtml, usado na
 * técnica "Word HTML export" deste módulo) NÃO suporta variáveis CSS
 * (`var()`). O Design System v2 oficial (`pbc_doc_layouts.css_custom`) é
 * construído inteiro sobre `:root{ --doc-navy:...; --doc-teal:...; }` +
 * `var(--doc-*)` em toda regra — no navegador (Preview/PDF) isso funciona
 * normalmente, mas no Word cada `var(--doc-navy)` etc. simplesmente não
 * resolve para nada, e o documento abre sem nenhuma cor/tipografia do tema
 * (a causa raiz real do "Word com modelo antigo", distinta e adicional ao
 * bug de posição do `<style>` corrigido abaixo). "Achata" as variáveis em
 * valores literais só para o caminho Word — PDF/Preview continuam com o
 * CSS original (o navegador resolve `var()` nativamente, sem necessidade
 * de achatar nada).
 */
function achatarVariaveisCSS(css) {
  if (!css) return css;
  const declaracoes = {};
  const regexDecl = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let m;
  while ((m = regexDecl.exec(css))) declaracoes[m[1]] = m[2].trim();

  let resultado = css;
  // Várias passadas: algumas variáveis são definidas em função de outras
  // (ex.: --doc-border-navy: 0.9pt solid var(--doc-navy)).
  for (let i = 0; i < 6; i++) {
    let alterou = false;
    resultado = resultado.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (match, nome, fallback) => {
      if (declaracoes[nome] !== undefined) { alterou = true; return declaracoes[nome]; }
      if (fallback !== undefined) { alterou = true; return fallback.trim(); }
      return match;
    });
    if (!alterou) break;
  }
  return resultado;
}

/**
 * Extrai o CSS oficial (achatado, pronto pro Word) e o corpo do documento a
 * partir do `htmlContent` bruto. Função pura, exportada só para teste
 * permanente (BUG, Auditoria da Cadeia SDP, 2026-07-21) — a regex original
 * (`/^\s*<style>.../`) exigia que o <style> fosse literalmente o PRIMEIRO
 * caractere de `htmlContent` (formato do DocumentEngine legado). A SDP nova
 * (lib/sdp/ — Proposta e Contrato) grava `conteudo_gerado` como um
 * documento HTML completo (`<!DOCTYPE html><html><head>...<style>...
 * </style></head><body>...`) — a âncora nunca casava, `cssOficial` ficava
 * vazio e o HTML inteiro (com <!DOCTYPE>/<html>/<head> aninhados) era
 * jogado dentro do <body> do wrapper Word, HTML inválido que o Word
 * processa de forma imprevisível. Cobre os DOIS formatos: extrai TODO
 * <style> presente em qualquer posição (não só no início) e, para o corpo,
 * usa o conteúdo de <body>...</body> quando existir (formato SDP novo);
 * quando não existir <body> (formato legado, fragmento solto sem wrapper de
 * documento), usa o conteúdo com os <style> removidos — mesmo comportamento
 * de antes para o formato antigo, nenhuma regressão (ver
 * BUG-HML-Word-Tema-Antigo, 2026-07-11, abaixo).
 */
export function extrairEstiloECorpoParaWord(htmlContent) {
  const estilos = [...(htmlContent || '').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  const cssOficial = estilos ? achatarVariaveisCSS(estilos) : '';
  const matchBody = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(htmlContent || '');
  const corpo = matchBody ? matchBody[1] : (htmlContent || '').replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  return { cssOficial, corpo };
}

/**
 * Exporta um HTML de documento para ".doc" compatível com Word (MVP — ver nota no
 * topo do arquivo). Registrado em DECISOES_PENDENTES.md item 24 como débito técnico
 * conhecido — não é OOXML real.
 */
export function exportarDocumentoDOCX(htmlContent, filename = 'documento.doc', titulo = 'Documento') {
  const nomeArquivo = filename.endsWith('.doc') || filename.endsWith('.docx') ? filename : `${filename}.doc`;

  // BUG-HML-Word-Tema-Antigo (2026-07-11): o DocumentEngine sempre embute o
  // CSS oficial (Design System v2, `pbc_doc_layouts.css_custom`) como o
  // PRIMEIRO <style> do conteúdo gerado — `_aplicarLayout()`:
  // `<style>${css}</style>${cabecalho}${conteudoGerado}${rodape}`. O PDF
  // funciona porque o navegador aplica esse <style> não importa onde ele
  // esteja no DOM; o parser HTML→Word do Microsoft Word só confia em
  // <style> dentro de <head> — deixá-lo solto dentro de <body> (como era
  // antes) fazia o Word ignorar o DS v2 inteiro e renderizar só com o
  // CSS_BASE genérico (Arial sem nenhuma identidade visual). Correção:
  // extrai esse <style> do início do conteúdo e move para o <head>, na
  // mesma posição/ordem de cascata que o PDF já usa (CSS_BASE primeiro,
  // como reset mínimo; DS v2 depois, para vencer em caso de conflito) —
  // e achata as variáveis CSS (ver `achatarVariaveisCSS` acima), porque
  // mover o <style> pro <head> sozinho não bastava: o Word não resolve
  // `var()`, então mesmo no lugar certo o CSS "não fazia nada" visualmente.
  const { cssOficial, corpo } = extrairEstiloECorpoParaWord(htmlContent);

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"><title>${titulo}</title>
    <style>${CSS_BASE}</style>
    <style>${cssOficial}</style>
    </head>
    <body>${corpo}</body>
    </html>`;
  const blob = new Blob(['﻿', html], { type: 'application/msword' });
  baixarBlob(blob, nomeArquivo);
}

function baixarBlob(blob, nomeArquivo) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Word OOXML REAL (2026-07-24, "Opção A" — decisão do usuário): exporta um
 * `.docx` nativo e editável via `SDP.export(..., 'docx')` (porta DOCX do
 * Render Engine + DocxExporter do Export Engine — gate G-AR15 fechado),
 * quando o documento veio de uma geração recém-feita por
 * `gerarDocumentoViaSdp` (que anexa `_exportacaoSdp: { arvore, marca }`
 * transiente ao registro retornado). Fecha, para esse caminho, o débito
 * técnico do ".doc" HTML-como-Word (item 25 de DECISOES_PENDENTES.md) — a
 * causa raiz do "Word todo desconfigurado" reportado pelo usuário: o Word
 * não interpreta o CSS moderno do layout premium; agora recebe elementos
 * NATIVOS (títulos, tabelas, campos, bloco de assinaturas, cabeçalho/rodapé
 * com paginação de campo real).
 *
 * Fallback consciente: documento SEM `_exportacaoSdp` E sem
 * `dados_snapshot` reconstruível (ex.: documento pré-SDP, formato
 * incompatível) continua saindo pelo caminho legado `.doc` — nunca quebra;
 * para o caso comum (documento persistido, reaberto da Central de
 * Documentos), `resolverEntradaSdp` já reconstrói a árvore via
 * `reconstruirExportacaoSdp` (ver comentário daquela função).
 *
 * Integridade do pacote: valida automaticamente (`validarPacoteDocx`) antes
 * de entregar — MELHOR ESFORÇO, nunca bloqueia o download (loga e segue).
 */
/**
 * SDP-PO-014 — desvio para a camada documental premium.
 *
 * Um documento emitido pelo pipeline premium carrega o VIEW-MODEL inteiro em
 * `dados_snapshot.viewModel`. Reexportar é, então, rodar o mesmo pipeline com
 * a mesma entrada — não "tentar reconstruir" a partir do HTML salvo, que era
 * a origem das divergências entre a emissão e a reexportação pela Central.
 *
 * Retorna o view-model quando o documento é premium; `null` quando não é
 * (documentos históricos seguem pelo caminho antigo, apenas para leitura e
 * reexportação do que já existia — nenhuma emissão nova passa por lá).
 */
async function viewModelPremiumDe(documento) {
  const bruto = documento?.dados_snapshot;
  if (!bruto) return null;
  try {
    const snapshot = typeof bruto === 'string' ? JSON.parse(bruto) : bruto;
    if (snapshot?._meta?.motor !== 'documentos-premium') return null;
    return snapshot.viewModel || null;
  } catch {
    return null;
  }
}

export async function exportarDocumentoWord(documento, filename = 'documento.docx') {
  const vmPremium = await viewModelPremiumDe(documento);
  if (vmPremium) {
    const { exportarDocxPremium } = await import('@/lib/documentos-premium/index.js');
    const { blob, nomeArquivo } = await exportarDocxPremium(vmPremium, { nomeArquivo: filename });
    await validarBlobDocxMelhorEsforco(blob);
    return baixarBlob(blob, nomeArquivo.endsWith('.docx') ? nomeArquivo : `${nomeArquivo}.docx`);
  }
  const entrada = await resolverEntradaSdp(documento);
  if (!entrada) {
    return exportarDocumentoDOCX(documento?.conteudo_gerado, filename.replace(/\.docx$/i, '.doc'), documento?.titulo || 'Documento');
  }
  const { SDP } = await import('@/lib/sdp');
  const logo = await buscarLogoParaWord(entrada.marca);
  // SDP-PO-012 (assinaturas premium): busca os bytes das imagens de
  // assinatura referenciadas na árvore e os entrega à porta DOCX
  // (word/media). FAIL-CLOSED por decisão do PO: assinatura CONFIGURADA que
  // falha ao carregar bloqueia a exportação com orientação — nunca um
  // documento com validação institucional silenciosamente incompleta.
  const imagens = await buscarImagensDeAssinatura(entrada.alvo);
  // SDP-PO-012 (correção 4 do PO — "círculos dourados verdadeiros 1:1" no
  // DOCX): melhor esforço, NUNCA bloqueia a exportação — diferente das
  // assinaturas (validação institucional), o selo numerado é um reforço
  // visual; falha ao carregar cai para o texto solto de antes (com aviso).
  const selos = await buscarImagensDeSelos(entrada.alvo);
  const artefato = SDP.export(entrada.alvo, 'docx', { marca: entrada.marca, logo, imagens: { ...imagens, ...selos } });
  const blob = await artefato.conteudo.paraBlob();
  await validarBlobDocxMelhorEsforco(blob);
  const nomeArquivo = filename.endsWith('.docx') ? filename : `${filename.replace(/\.doc$/i, '')}.docx`;
  baixarBlob(blob, nomeArquivo);
}

/**
 * Validação de integridade do pacote .docx (Content Types, Relationships,
 * mídia referenciada — ver `validarPacoteDocx.js`) — AUXILIAR, nunca deve
 * impedir a entrega de um arquivo já gerado e testado pelo pipeline SDP.
 */
async function validarBlobDocxMelhorEsforco(blob) {
  try {
    const { SDP } = await import('@/lib/sdp');
    const { valido, problemas } = await SDP.validateExportedPackage(blob);
    if (!valido) {
      console.warn('[exportarDocumentoWord] pacote .docx com possíveis problemas de integridade (arquivo entregue mesmo assim — melhor esforço):', problemas);
    }
  } catch (e) {
    console.warn('[exportarDocumentoWord] validação de integridade do pacote indisponível:', e?.message ?? e);
  }
}

/**
 * Resolve o insumo SDP para exportação nativa (Word/PDF vetorial):
 *   1. geração recém-feita → `_exportacaoSdp` transiente (árvore resolvida);
 *   2. documento PERSISTIDO (Central de Documentos — o caso "Teste.doc"
 *      reportado pelo usuário em 2026-07-24) → RECONSTRUÇÃO a partir do
 *      snapshot + Registry (`reconstruirExportacaoSdp`), melhor esforço;
 *   3. nada disponível → `null` (chamador cai no caminho legado).
 */
/**
 * Percorre a árvore/projeção coletando as referências de imagem de
 * assinatura (SignatureBlock.signatarios[].imagem.referencia) e busca os
 * bytes + dimensões reais de cada uma. Lança erro claro quando uma imagem
 * CONFIGURADA não pode ser carregada (decisão do PO — validação
 * institucional nunca sai silenciosamente incompleta).
 */
async function buscarImagensDeAssinatura(alvo) {
  const referencias = new Set();
  (function coletar(no) {
    if (!no || typeof no !== 'object') return;
    const signatarios = no?.conteudo?.signatarios ?? no?.props?.signatarios;
    if (Array.isArray(signatarios)) {
      for (const s of signatarios) {
        if (s?.imagem?.referencia) referencias.add(s.imagem.referencia);
      }
    }
    for (const filho of (no.filhos ?? no.nos ?? [])) coletar(filho);
  })(alvo);
  if (referencias.size === 0) return undefined;

  const imagens = {};
  for (const referencia of referencias) {
    try {
      const resposta = await fetch(referencia);
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      const dimensoesOriginais = await medirImagem(referencia);
      // SDP-PO-012 (correção 3 do PO — hardening, NÃO a causa raiz do "V
      // solto" da assinatura da Fernanda): hipótese testada e descartada
      // nesta rodada — "downscale extremo (~10x) corrompe a reamostragem
      // de PNG com canal alfa no LibreOffice". Testado isoladamente
      // (rasterização via canvas para ~4x o tamanho-alvo de exibição, como
      // já feito para o logotipo em `buscarLogoParaWord`) e o fragmento
      // corrompido persistiu IDÊNTICO — a hipótese estava errada. A causa
      // raiz real é `docDefaults.pPrDefault.spacing.line` sem `lineRule`
      // explícito em `renderers/docx.js` (o LibreOffice recorta o conteúdo
      // do parágrafo — inclusive imagem inline — à altura quase-exata de
      // 276 twips quando `lineRule` fica implícito; a assinatura da
      // Fernanda, quase quadrada, ultrapassa muito mais essa altura que a
      // do William, larga e baixa — daí só a dela aparecer cortada a um
      // fragmento do topo). Corrigido lá com `lineRule: LineRuleType.AUTO`
      // explícito. Esta rasterização via canvas PERMANECE aqui — é uma
      // melhoria defensável por si só (evita embutir o ativo-fonte bruto
      // em resolução muito maior que a exibida), só não é o que resolveu o
      // defeito relatado.
      const proporcao = dimensoesOriginais.largura && dimensoesOriginais.altura
        ? dimensoesOriginais.largura / dimensoesOriginais.altura
        : 3;
      const { alturaMm } = dimensaoAssinaturaMm(proporcao);
      const alturaExibicaoPx = Math.max(1, Math.round(alturaMm * MM_PARA_PX_96DPI));
      const larguraExibicaoPx = Math.max(1, Math.round(alturaExibicaoPx * proporcao));
      const FATOR_RESOLUCAO_ASSINATURA = 4; // nitidez de impressão sem regime de downscale extremo no consumidor OOXML
      const canvas = document.createElement('canvas');
      canvas.width = larguraExibicaoPx * FATOR_RESOLUCAO_ASSINATURA;
      canvas.height = alturaExibicaoPx * FATOR_RESOLUCAO_ASSINATURA;
      const ctx2d = canvas.getContext('2d');
      const imgEl = await new Promise((resolver, rejeitar) => {
        const img = new Image();
        img.onload = () => resolver(img);
        img.onerror = () => rejeitar(new Error('imagem ilegível para rasterização'));
        img.src = referencia;
      });
      ctx2d.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
      const pngBlob = await new Promise((resolver) => canvas.toBlob(resolver, 'image/png'));
      if (!pngBlob) throw new Error('rasterização em canvas não produziu PNG');
      const buffer = await pngBlob.arrayBuffer();
      imagens[referencia] = {
        dados: buffer,
        tipo: 'png',
        largura: canvas.width,
        altura: canvas.height,
      };
    } catch (e) {
      throw new Error(`Assinatura configurada não pôde ser carregada (${referencia}): ${e.message}. `
        + 'Verifique o ativo de assinatura em Configurações antes de exportar — o documento não é gerado com validação institucional incompleta.');
    }
  }
  return imagens;
}

// SDP-PO-012 (correção 4 do PO): ativos pré-gerados do selo numerado
// circular (component-library.js, Section.aparencia.selo — diâmetro 6mm,
// cor.brand.secondary/dourado) — a biblioteca `docx` não expõe geometria de
// elipse por trás de sua API pública de shapes (`WpsShapeRun` sempre emite
// `prstGeom prst="rect"`, confirmado por inspeção do pacote instalado), então
// um círculo VERDADEIRO no Word só existe como imagem. 9 dígitos cobrem
// qualquer quantidade razoável de Sections numeradas de nível 1; acima
// disso, cai no texto solto de antes (aviso não-silencioso do próprio
// renderer — SC-ARQ-04). Cor fixa no ativo (limitação consciente: a porta
// HTML/PDF continua 100% dirigida por token/marca; só esta imagem estática
// não reflete uma futura troca de cor de marca sem regenerar o arquivo).
function referenciaSelo(numero) {
  const n = Number(numero);
  if (!Number.isInteger(n) || n < 1 || n > 9) return null;
  return `/branding/selos/selo-${n}.png`;
}

/**
 * Percorre a árvore/projeção coletando os números de Section com selo
 * circular (`seloNumerico: true`) e busca os bytes de cada imagem de selo
 * correspondente. MELHOR ESFORÇO: nunca lança — qualquer falha só significa
 * que aquele selo específico sai como texto (comportamento anterior).
 *
 * CAUSA RAIZ (achado na verificação visual real desta rodada — correção 4
 * do PO continuava saindo sem círculo mesmo após os ativos `selo-N.png` e a
 * tradução ImageRun em docx.js estarem prontos): `conteudo.seloNumerico` e
 * `conteudo.numero` só existem depois que o Render Engine projeta a árvore
 * (`engine/render/index.js::resolverNos` — numeração sequencial "calculada
 * por render-engine", ver component-library.js linha ~311). `entrada.alvo`
 * (produzido por `resolverEntradaSdp`, caso comum: `_exportacaoSdp.arvore`
 * de uma geração recém-feita) é a árvore ANTES dessa projeção — só tem
 * `props` (numerada/nivel), não `conteudo`. `buscarImagensDeAssinatura`
 * (acima) não sofre disso porque tem fallback `?? no?.props?.signatarios`;
 * este coletor não tinha equivalente para um campo 100% derivado. Corrigido
 * replicando aqui a MESMA regra de numeração do render-engine (contador de
 * Section por grupo de irmãos, reinicia a cada nível — 05 §2.3), preferindo
 * `conteudo.numero` já calculado quando disponível (árvore reconstruída da
 * Central de Documentos, já projetada) e caindo para o contador replicado
 * caso contrário — funciona nos dois formatos de árvore que `entrada.alvo`
 * pode assumir.
 */
async function buscarImagensDeSelos(alvo) {
  const numeros = new Set();
  function numerada1(no) {
    const numerada = no?.conteudo?.numerada ?? no?.props?.numerada ?? true;
    const nivel = no?.conteudo?.nivel ?? no?.props?.nivel ?? 1;
    return no?.tipo === 'Section' && !!numerada && nivel === 1;
  }
  (function coletarGrupo(nos) {
    if (!Array.isArray(nos)) return;
    let contador = 0;
    for (const no of nos) {
      if (!no || typeof no !== 'object') continue;
      if (no.tipo === 'Section') {
        contador += 1;
        if (numerada1(no)) {
          const numero = no.conteudo?.numero ?? String(contador);
          numeros.add(numero);
        }
      }
      coletarGrupo(no.filhos ?? no.nos);
    }
  })(alvo?.filhos ?? alvo?.nos ?? (Array.isArray(alvo) ? alvo : []));
  if (numeros.size === 0) return {};

  const imagens = {};
  await Promise.all([...numeros].map(async (numero) => {
    const referencia = referenciaSelo(numero);
    if (!referencia) return;
    try {
      const resposta = await fetch(referencia);
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      const buffer = await resposta.arrayBuffer();
      imagens[referencia] = { dados: buffer, tipo: 'png' };
    } catch (e) {
      console.warn(`[buscarImagensDeSelos] selo ${numero} não pôde ser carregado (${referencia}) — Section sai com número em texto:`, e?.message ?? e);
    }
  }));
  return imagens;
}

/** Dimensões reais de uma imagem (para preservar a proporção no Word). */
function medirImagem(url) {
  return new Promise((resolver, rejeitar) => {
    const img = new Image();
    img.onload = () => resolver({ largura: img.naturalWidth, altura: img.naturalHeight });
    img.onerror = () => rejeitar(new Error('imagem ilegível'));
    img.src = url;
  });
}

async function resolverEntradaSdp(documento) {
  const transiente = documento?._exportacaoSdp;
  if (transiente?.arvore && transiente?.marca) {
    return { alvo: transiente.arvore, marca: transiente.marca };
  }
  if (documento?.dados_snapshot) {
    const { reconstruirExportacaoSdp } = await import('@/lib/documentos-sdp/geracao-consumidor/reconstruirExportacao.js');
    const reconstruido = await reconstruirExportacaoSdp(documento);
    if (reconstruido) return { alvo: reconstruido.documentoRenderizavel, marca: reconstruido.marca };
  }
  return null;
}

/**
 * Busca os bytes do logotipo da marca (a porta DOCX da SDP é pura/síncrona e
 * nunca faz I/O — os bytes chegam prontos via `opcoes.logo`). Melhor
 * esforço: qualquer falha (logo ausente, rede, formato) retorna `undefined`
 * e o Word sai com o cabeçalho em texto, exatamente como antes — a
 * exportação nunca é bloqueada pelo logotipo.
 */
async function buscarLogoParaWord(marca) {
  // SDP-PO-012 (correção 5): variante PNG do logo documental (gerada no
  // upload quando a origem é SVG) tem prioridade na porta DOCX.
  const referencia = marca?.logoDocx?.referencia || marca?.logo?.referencia;
  if (!referencia) return undefined;
  try {
    const resposta = await fetch(referencia);
    if (!resposta.ok) return undefined;
    const blob = await resposta.blob();

    // HARDENING (2026-07-24, reportado pelo usuário: "Não é possível exibir
    // a imagem" no Word Desktop): o logo institucional é um SVG — e bytes
    // SVG dentro de /word/media quebram no Microsoft Word (o LibreOffice
    // tolera, o Word não). Regra definitiva: NUNCA embutir os bytes
    // originais — TODA imagem é RASTERIZADA para PNG real via canvas, em
    // alta resolução (3x), antes de entrar no pacote OOXML. Vale para SVG,
    // PNG, JPEG, WebP, qualquer formato que o navegador saiba desenhar —
    // o Word sempre recebe um PNG legítimo.
    const dims = await new Promise((resolver) => {
      const img = new Image();
      const url = URL.createObjectURL(blob);
      img.onload = () => resolver({ img, url });
      img.onerror = () => { URL.revokeObjectURL(url); resolver(null); };
      img.src = url;
    });
    if (!dims) return undefined;

    // SDP-PO-013 (isonomia, rodada 15 → corrigida na rodada 20): a altura
    // acompanha o logo do cabeçalho canônico do Print Engine (rodada 20:
    // header-area-height × 0.75 = 12mm). CORREÇÃO DE UNIDADE (medida em
    // render real via LibreOffice): `transformation` do docx-js é em
    // PIXELS a 96dpi (EMU = px × 9525) — o "23pt ≈ 8mm" da rodada 15 na
    // verdade produzia 23px ≈ 6,1mm (logo do Word sempre ~25% menor que
    // Preview/PDF). 12mm a 96dpi = 45px — isonomia exata nas 3 portas.
    const alturaMaxPx = 45; // altura de exibição no cabeçalho (= canônico, 12mm, px@96dpi)
    const escalaExibicao = (dims.img.naturalHeight || 60) > alturaMaxPx ? alturaMaxPx / (dims.img.naturalHeight || 60) : 1;
    const larguraExibicao = Math.max(1, Math.round((dims.img.naturalWidth || 160) * escalaExibicao));
    const alturaExibicao = Math.max(1, Math.round((dims.img.naturalHeight || 60) * escalaExibicao));

    // SDP-PO-013 rodada 20 (qualidade, pedido do PO): 3x do tamanho exibido
    // embutia um bitmap de ~100px de altura — visivelmente macio na
    // impressão do Word (300dpi pede ~142px para 12mm). Agora 6x (~570dpi),
    // LIMITADO à resolução real do ativo (ampliar além da fonte só borra).
    const FATOR_RESOLUCAO = Math.max(1, Math.min(6, (dims.img.naturalHeight || 60) / alturaExibicao));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(larguraExibicao * FATOR_RESOLUCAO));
    canvas.height = Math.max(1, Math.round(alturaExibicao * FATOR_RESOLUCAO));
    const ctx2d = canvas.getContext('2d');
    ctx2d.imageSmoothingQuality = 'high';
    ctx2d.drawImage(dims.img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(dims.url);

    const pngBlob = await new Promise((resolver) => canvas.toBlob(resolver, 'image/png'));
    if (!pngBlob) return undefined;
    const dados = await pngBlob.arrayBuffer();
    return { dados, tipo: 'png', largura: larguraExibicao, altura: alturaExibicao };
  } catch {
    return undefined;
  }
}

/**
 * PDF OFICIAL — vetorial, via Print Engine (2026-07-24, evolução aprovada
 * pelo usuário): composição paginada REAL da SDP (`SDP.print` — mesmo HTML
 * de impressão com `@page`, cabeçalho/rodapé repetidos por página e
 * "página N de M" nativo que produziu o PDF de referência da ATA) aberta no
 * diálogo de impressão do navegador — o usuário escolhe "Salvar como PDF" e
 * obtém um PDF VETORIAL (texto selecionável, fontes embutidas, ~KB em vez
 * de MB), fiel ao padrão premium. O caminho raster (html2canvas+jsPDF,
 * acima) permanece como fallback para documentos antigos sem
 * `_exportacaoSdp` e para quem preferir o download direto.
 */
/**
 * "Baixar PDF" DIRETO E PREMIUM (SDP-PO-013 · rodadas 14-15 do PO).
 *
 * CAUSA RAIZ das rodadas 10-14 ("título cortado"): este botão usava o
 * raster legado (`exportarDocumentoPDF` — html2canvas fatiando o bitmap em
 * alturas fixas), que recorta ascendentes do título, corta a borda direita
 * e quebra páginas no meio de linhas — todos os PDFs enviados pelo PO
 * tinham `Producer: jsPDF` (vinham daqui). A primeira correção delegou ao
 * diálogo de impressão; o PO reafirmou a regra original: "Baixar PDF"
 * BAIXA DIRETO, sem diálogo (rodada 15). Esta implementação atende às duas
 * exigências ao mesmo tempo:
 *
 *   · FONTE canônica: a MESMA composição paginada do Print Engine
 *     (`SDP.print` — idêntica a Preview/Imprimir), nunca uma segunda
 *     implementação de layout;
 *   · PAGINAÇÃO FÍSICA calculada em FRONTEIRAS DE ELEMENTO (nunca corta
 *     linha/painel ao meio; blocos de assinatura nunca se separam);
 *   · cabeçalho e rodapé institucionais REPETIDOS em todas as páginas
 *     (recortados da própria composição canônica);
 *   · "página N de M" VETORIAL (texto real do PDF, mesma posição do
 *     @bottom-right do Print Engine);
 *   · download direto (blob → arquivo), nenhum diálogo.
 *
 * O corpo é raster de alta resolução (scale 3 — nitidez de impressão);
 * o PDF VETORIAL puro continua disponível no botão "Imprimir" (Salvar
 * como PDF). Raster legado permanece só para documentos sem snapshot SDP.
 */
export async function baixarDocumentoPdf(documento, filename = 'documento.pdf') {
  const vmPremium = await viewModelPremiumDe(documento);
  if (vmPremium) {
    const { exportarPdfPremium } = await import('@/lib/documentos-premium/index.js');
    const { blob } = await exportarPdfPremium(vmPremium);
    return baixarBlob(blob, filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  }
  const entrada = await resolverEntradaSdp(documento);
  if (!entrada) {
    return exportarDocumentoPDF(documento?.conteudo_gerado, filename);
  }
  const { SDP } = await import('@/lib/sdp');
  const { html } = SDP.print(entrada.alvo, { marca: entrada.marca });
  return gerarPdfPaginadoDireto(html, filename);
}

/** Lê as margens do @page da composição (mm) — fonte única: o próprio CSS
 *  do Print Engine; fallback nos valores dos tokens atuais. */
function lerMargensPagina(html) {
  const m = html.match(/@page\s*\{[^}]*margin:\s*([\d.]+)mm\s+([\d.]+)mm\s+([\d.]+)mm\s+([\d.]+)mm/);
  if (!m) return { topo: 16, direita: 14, base: 16, esquerda: 14 };
  return { topo: +m[1], direita: +m[2], base: +m[3], esquerda: +m[4] };
}

async function gerarPdfPaginadoDireto(htmlImpressao, filename) {
  const margens = lerMargensPagina(htmlImpressao);
  const larguraConteudoMm = 210 - margens.esquerda - margens.direita;
  const alturaConteudoMm = 297 - margens.topo - margens.base;
  const larguraPx = Math.round(larguraConteudoMm * MM_PARA_PX_96DPI); // layout 1:1 com a impressão

  // 1. Renderiza a composição canônica num iframe oculto na LARGURA exata
  //    do conteúdo impresso — o Chromium faz o layout real (fontes, grids,
  //    tabelas), nada é relayoutado por biblioteca externa.
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = `position:fixed;left:-10000px;top:0;width:${larguraPx}px;height:1200px;border:0;visibility:hidden;`;
  document.body.appendChild(iframe);
  try {
    iframe.srcdoc = htmlImpressao;
    await new Promise((r) => { iframe.onload = () => r(); setTimeout(r, 2500); });
    const doc = iframe.contentDocument;
    // fontes/imagens estabilizadas antes da captura
    try { await doc.fonts.ready; } catch { /* ambiente sem Font Loading API */ }
    await Promise.all(Array.from(doc.images).map((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; }))));

    // 2. Identifica as três regiões da composição canônica: cabeçalho
    //    (thead), corpo (tbody) e rodapé (tfoot) da tabela de impressão.
    const tabela = doc.querySelector('table.doc-print-pagina:not(.doc-print-pagina--capa)');
    const celHeader = tabela?.querySelector(':scope > thead td');
    const celCorpo = tabela?.querySelector(':scope > tbody td');
    const celFooter = tabela?.querySelector(':scope > tfoot td');
    if (!tabela || !celCorpo) {
      // estrutura inesperada — degrada para o raster legado (nunca falha seco)
      return exportarDocumentoPDF(htmlImpressao, filename);
    }

    // 3. Captura o documento inteiro UMA vez em alta resolução.
    const ESCALA = 3;
    const canvasTotal = await html2canvas(doc.body, {
      scale: ESCALA, useCORS: true, logging: false, backgroundColor: '#ffffff',
      windowWidth: larguraPx,
      // Correções aplicadas SÓ no clone rasterizado (o documento canônico
      // não muda): (1) o html2canvas clipa os ascendentes de texto em
      // containers com overflow:hidden — o título do cabeçalho saía com o
      // topo cortado (era ESTA a origem visual do "título cortado" das
      // rodadas do PO); overflow visível no clone resolve sem alterar o
      // ellipsis defensivo da composição real. (2) o ::marker nativo das
      // listas é desenhado deslocado pelo html2canvas — troca por marcador
      // textual posicionado pelo próprio fluxo.
      onclone: (docClone) => {
        const st = docClone.createElement('style');
        st.textContent = `
          .doc-header--documento .doc-header__documento { overflow: visible !important; text-overflow: clip !important; }
          .doc-header__nome { overflow: visible !important; }
          .doc-page ul, .doc-list { list-style: none !important; }
          .doc-section__selo { display: inline-flex !important; align-items: center !important; justify-content: center !important; line-height: 1 !important; }
        `;
        docClone.head.appendChild(st);
        // marcador REAL (nó de texto) — pseudo-elementos e ::marker são
        // renderizados de forma não confiável pelo html2canvas
        docClone.querySelectorAll('.doc-page ul > li, .doc-list > li').forEach((li) => {
          li.insertBefore(docClone.createTextNode('•\u2002'), li.firstChild);
        });
      },
    });
    const baseY = doc.body.getBoundingClientRect().top;
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return { topo: (r.top - baseY) * ESCALA, altura: r.height * ESCALA };
    };
    const rHeader = celHeader ? rect(celHeader) : { topo: 0, altura: 0 };
    const rFooter = celFooter ? rect(celFooter) : { topo: canvasTotal.height, altura: 0 };
    const rCorpo = rect(celCorpo);

    const pxPorMm = canvasTotal.width / larguraConteudoMm;
    const headerMm = rHeader.altura / pxPorMm;
    const footerMm = rFooter.altura / pxPorMm;
    const alturaCorpoPaginaMm = alturaConteudoMm - headerMm - footerMm;
    const alturaCorpoPaginaPx = alturaCorpoPaginaMm * pxPorMm;

    // 4. FRONTEIRAS DE QUEBRA — as bordas dos blocos do corpo (seções,
    //    painéis, linhas de tabela, blocos de assinatura). Uma página nunca
    //    termina no meio de um deles.
    const candidatos = new Set([rCorpo.topo, rCorpo.topo + rCorpo.altura]);
    celCorpo.querySelectorAll(
      '.doc-section, .doc-section > *, .doc-fieldgroup, .doc-callout, .doc-signature-block, .doc-table tr, .doc-revision tr, .doc-paragraph, .doc-list > li, .doc-cover'
    ).forEach((el) => {
      const r = el.getBoundingClientRect();
      candidatos.add((r.top - baseY) * ESCALA);
      candidatos.add((r.bottom - baseY) * ESCALA);
    });
    const fronteiras = Array.from(candidatos).sort((a, b) => a - b);

    // 5. Fatia o corpo em páginas nas fronteiras.
    const paginas = [];
    let cursor = rCorpo.topo;
    const fimCorpo = rCorpo.topo + rCorpo.altura;
    while (cursor < fimCorpo - 1) {
      const limite = cursor + alturaCorpoPaginaPx;
      // maior fronteira que caiba na página (estritamente acima do cursor)
      let corte = fronteiras.filter((f) => f > cursor + 8 && f <= limite).pop();
      if (!corte) corte = Math.min(limite, fimCorpo); // bloco maior que a página: corte seco inevitável
      // corta no MEIO do vão até o próximo bloco: a tinta que ultrapassa o
      // rect do elemento (sublinhados "____", descendentes de g/j/ç) fica
      // inteira na página atual e nunca reaparece como fantasma na próxima
      const proxima = fronteiras.find((f) => f > corte + 1);
      if (proxima && proxima <= fimCorpo) corte = Math.min(corte + (proxima - corte) / 2, corte + 14 * ESCALA);
      if (corte > fimCorpo) corte = fimCorpo;
      paginas.push({ de: cursor, ate: corte });
      cursor = corte;
    }
    if (paginas.length === 0) paginas.push({ de: rCorpo.topo, ate: fimCorpo });

    // 6. Monta o PDF: cabeçalho + fatia do corpo + rodapé em CADA página,
    //    e "página N de M" vetorial na posição do @bottom-right.
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    const recortar = (deY, alturaY) => {
      const c = document.createElement('canvas');
      c.width = canvasTotal.width;
      c.height = Math.max(1, Math.round(alturaY));
      c.getContext('2d').drawImage(canvasTotal, 0, Math.round(deY), canvasTotal.width, c.height, 0, 0, canvasTotal.width, c.height);
      // SDP-PO-013 rodada 20 (qualidade, pedido do PO): 0.90 → 0.95 —
      // artefatos JPEG perceptíveis em texto navy sobre branco somem; o
      // raster continua a 3x (~288dpi, mesma classe da impressão física).
      return c.toDataURL('image/jpeg', 0.95);
    };
    // folga de 6px físicos no recorte das faixas — o rect da célula pode
    // excluir tinta de margem interna (a última linha do rodapé, CNPJ, saía
    // cortada no PDF do PO)
    const FOLGA = 14 * ESCALA;
    const alturaHeaderComFolga = rHeader.altura + FOLGA;
    const alturaFooterComFolga = Math.min(rFooter.altura + FOLGA, canvasTotal.height - rFooter.topo);
    const imgHeader = rHeader.altura > 2 ? recortar(rHeader.topo, alturaHeaderComFolga) : null;
    const imgFooter = rFooter.altura > 2 ? recortar(rFooter.topo, alturaFooterComFolga) : null;
    const headerFolgaMm = alturaHeaderComFolga / pxPorMm;
    const footerFolgaMm = alturaFooterComFolga / pxPorMm;

    paginas.forEach((pg, i) => {
      if (i > 0) pdf.addPage();
      let y = margens.topo;
      if (imgHeader) { pdf.addImage(imgHeader, 'JPEG', margens.esquerda, y, larguraConteudoMm, headerFolgaMm); y += headerMm; }
      const alturaFatiaMm = (pg.ate - pg.de) / pxPorMm;
      pdf.addImage(recortar(pg.de, pg.ate - pg.de), 'JPEG', margens.esquerda, y, larguraConteudoMm, alturaFatiaMm);
      if (imgFooter) pdf.addImage(imgFooter, 'JPEG', margens.esquerda, 297 - margens.base - footerMm, larguraConteudoMm, footerFolgaMm);
      // paginação vetorial — mesma âncora do @bottom-right do Print Engine
      pdf.setFontSize(8);
      pdf.setTextColor(120);
      pdf.text(`página ${i + 1} de ${paginas.length}`, 210 - margens.direita, 297 - margens.base / 2, { align: 'right' });
    });
    pdf.save(filename);
  } finally {
    document.body.removeChild(iframe);
  }
}

export async function imprimirDocumentoPdf(documento, filename = 'documento.pdf') {
  const vmPremium = await viewModelPremiumDe(documento);
  if (vmPremium) {
    const { imprimirDocumentoPremium } = await import('@/lib/documentos-premium/index.js');
    return imprimirDocumentoPremium(vmPremium);
  }
  const entrada = await resolverEntradaSdp(documento);
  if (!entrada) {
    return exportarDocumentoPDF(documento?.conteudo_gerado, filename);
  }
  const { SDP } = await import('@/lib/sdp');
  const { html } = SDP.print(entrada.alvo, { marca: entrada.marca });

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  iframe.srcdoc = html;
  document.body.appendChild(iframe);

  await new Promise((resolver) => {
    iframe.onload = () => resolver();
    setTimeout(resolver, 1500); // rede lenta/fonte: nunca trava a UI esperando
  });

  // SDP-PO-013 (rodada 15): o Chrome nomeia o PDF salvo com o TÍTULO DA ABA
  // (ex.: "Documentos Gerados — ... — Salutis Care OS.pdf" — nome do produto
  // vazando em metadado visível, §11). Durante o print, o título da aba
  // vira o título documental e é restaurado ao final.
  const tituloAba = document.title;
  const tituloDocumental = /<title>([^<]*)<\/title>/.exec(html)?.[1]?.trim();
  const remover = () => {
    if (iframe.parentNode) document.body.removeChild(iframe);
    if (tituloDocumental) document.title = tituloAba;
  };
  try {
    if (tituloDocumental) document.title = tituloDocumental;
    iframe.contentWindow.addEventListener('afterprint', () => setTimeout(remover, 200));
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    // Rede de segurança: alguns navegadores não disparam afterprint em iframe.
    setTimeout(remover, 120000);
  } catch (e) {
    remover();
    throw e;
  }
}
