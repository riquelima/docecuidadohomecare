/**
 * documentos-premium/index.js — SDP-PO-014.
 *
 * FACHADA ÚNICA da camada documental premium. Todo consumidor — Proposta,
 * Central de Documentos, Wizard, workflow — entra por aqui. Nenhum deles
 * importa renderer, paginador, folha ou tokens diretamente: se importasse,
 * teríamos de volta o cenário em que cada tela monta o documento à sua
 * maneira e os quatro destinos divergem.
 *
 * Fluxo, sempre o mesmo, para os quatro destinos:
 *
 *     insumos (IO)  →  view-model canônico  →  destino
 *                                              ├─ preview     (HTML)
 *                                              ├─ impressão   (mesmo HTML)
 *                                              ├─ PDF         (mesmo HTML)
 *                                              └─ DOCX        (mesmo view-model)
 *
 * O view-model é construído UMA vez por emissão e reaproveitado pelos
 * destinos daquela emissão. Reconstruí-lo por destino permitiria que dois
 * destinos vissem estados diferentes do domínio — que é a forma mais sutil
 * de quebrar a equivalência da §16.
 */
import { MODALIDADE, CODIGO_TEMPLATE, NOME_TEMPLATE, TITULO_DOCUMENTO, planoDeBlocos } from './blocos.js';
import { construirViewModelPremium, VERSAO_VIEW_MODEL } from './viewModel/construir.js';
import { reunirInsumos } from './viewModel/fontes.js';
import { renderizarPremiumHtml } from './render/html.js';
import { renderizarPremiumDocx } from './render/docx.js';
import { rasterizarPaginas } from './exportacao/pdf.js';
import { gerarPdfVetorial } from './render/pdf/documento.js';
import { imprimirPremium } from './exportacao/imprimir.js';
import { resolverTemplatePremium, invalidarCacheDeTemplates, conferirLegadoDesativado } from './resolucao.js';
import { VERSAO_TOKENS } from './tokens.js';
import { VERSAO_FOLHA } from './folha.js';

/**
 * Constrói o view-model canônico de uma proposta real.
 * @param {{propostaId?:string, proposta?:object, modalidade:string, emBranco?:boolean, agora?:Date}} params
 */
export async function construirDocumentoPremium(params) {
  const modalidade = params.modalidade || MODALIDADE.COMPLETA;
  // A resolução do template acontece ANTES de qualquer trabalho: é a guarda
  // de cutover. Sem template premium publicado, nada é emitido.
  const template = await resolverTemplatePremium(modalidade);
  const insumos = await reunirInsumos({ ...params, modalidade });
  const vm = construirViewModelPremium(insumos);
  vm.template = { codigo: template.codigo, id: template.id, versao: template.versao, registryId: template.registryId };
  return vm;
}

/** Preview — HTML paginado, pronto para `<iframe srcDoc>`. */
export async function previewPremium(vm, opcoes = {}) {
  return renderizarPremiumHtml(vm, { ...opcoes, modo: 'preview' });
}

/** Impressão — mesmo HTML, modo de papel. */
export async function imprimirDocumentoPremium(vm, opcoes = {}) {
  const { html } = await renderizarPremiumHtml(vm, { ...opcoes, modo: 'impressao' });
  const titulo = nomeBase(vm);
  await imprimirPremium(html, { titulo, documentoAlvo: opcoes.documentoAlvo });
  return { titulo };
}

/**
 * PDF — VETORIAL, desenhado do view-model (decisão do PO, 15/08/2026).
 *
 * A porta anterior fotografava o Preview com o html2canvas. O motor de
 * rasterização posiciona texto por uma conta própria de linha de base, e a
 * divergência media ~2mm na máquina do PO contra 0,06mm no ambiente de
 * verificação — o mesmo código produzindo composições diferentes conforme o
 * computador, que é o oposto do que a §16 exige.
 *
 * O caminho rasterizado continua exportado em `exportacao/pdf.js`, mas só
 * para a rasterização de evidência (§18), onde a saída DEVE ser uma imagem.
 */
export async function exportarPdfPremium(vm, opcoes = {}) {
  const resultado = await gerarPdfVetorial(vm, {
    nomeArquivo: opcoes.nomeArquivo || `${nomeBase(vm)}.pdf`,
  });
  return { ...resultado, diagnostico: resultado.diagnostico };
}

/** DOCX — mesmo view-model, renderer próprio. */
export async function exportarDocxPremium(vm, opcoes = {}) {
  const { paraBlob } = await renderizarPremiumDocx(vm);
  const blob = await paraBlob();
  return { blob, nomeArquivo: opcoes.nomeArquivo || `${nomeBase(vm)}.docx` };
}

/** Rasterização integral para evidência de homologação (§18). */
export async function rasterizarDocumentoPremium(vm, opcoes = {}) {
  const { html } = await renderizarPremiumHtml(vm, { ...opcoes, modo: 'pdf' });
  return rasterizarPaginas(html, { dpi: opcoes.dpi ?? 144, documentoAlvo: opcoes.documentoAlvo });
}

/**
 * Documento em branco (§13): mesmo template premium, estado vazio
 * editorialmente adequado. Blocos integralmente dependentes de dados são
 * omitidos; os que fazem sentido em branco saem com linha de preenchimento.
 * Nenhum metadado interno, nenhum branding do produto, nenhuma chave
 * técnica e nenhum dado fictício.
 */
export async function documentoEmBrancoPremium(modalidade = MODALIDADE.COMPLETA) {
  const template = await resolverTemplatePremium(modalidade);
  const insumos = await reunirInsumos({ modalidade, emBranco: true });
  const vm = construirViewModelPremium(insumos);
  vm.template = { codigo: template.codigo, id: template.id, versao: template.versao, registryId: template.registryId };
  return vm;
}

function nomeBase(vm) {
  const partes = ['Proposta Comercial'];
  if (vm.documento.numero) partes.push(vm.documento.numero);
  if (vm.documento.versao) partes.push(vm.documento.versao);
  return partes.join(' ').replace(/[\\/:*?"<>|]/g, '-');
}

/** Manifesto de versões — vai no snapshot e no manifesto de evidências. */
export function versoesDoPipeline() {
  return {
    viewModel: VERSAO_VIEW_MODEL,
    tokens: VERSAO_TOKENS,
    folha: VERSAO_FOLHA,
  };
}

export {
  MODALIDADE,
  CODIGO_TEMPLATE,
  NOME_TEMPLATE,
  TITULO_DOCUMENTO,
  planoDeBlocos,
  construirViewModelPremium,
  reunirInsumos,
  renderizarPremiumHtml,
  renderizarPremiumDocx,
  resolverTemplatePremium,
  invalidarCacheDeTemplates,
  conferirLegadoDesativado,
};
