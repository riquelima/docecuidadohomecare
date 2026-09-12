/**
 * SDP — Salutis Document Platform · PORTA PÚBLICA ÚNICA
 *
 * Este é o ÚNICO caminho de import permitido para código fora de `sdp/`
 * (SC-ARQ-02 — fachada única · CT-04).
 *
 * PROIBIDO (DDS v1.0): importar `sdp/engine/*`, `sdp/dds/*` ou
 * `sdp/platform/*` diretamente de qualquer módulo externo — estático OU
 * dinâmico (lição da DDS-0 §4.1). Nenhum consumidor externo acessa Render
 * Engine, Print Engine, Placeholder Engine, Component Library, Brand Layer
 * ou DocumentBuilder por caminho próprio — tudo passa por aqui (B8).
 *
 * Reexporta integralmente a Document API (`engine/document-api/index.js`) —
 * nomes em português, mesma convenção do resto da SDP. `SDP` (abaixo) é um
 * AGRUPAMENTO opcional, sem lógica própria, para o estilo de uso ilustrado
 * conceitualmente no prompt do bloco (`SDP.generate`/`SDP.preview`/...) —
 * cada propriedade é a MESMA função nomeada, não uma reimplementação.
 */
export { DDS_VERSION } from './version.js';

export {
  SDP_MODULE,
  ERR, SdpError, falhar,
  criarBuilder,
  TIPOS_DE_NO, TIPOS_DADO, TIPOS_CALLOUT, TONS_BADGE, validarNo,
  // EPIC-021 — Document Studio, Estágio 2: ver comentário em
  // `engine/document-api/index.js` — reexport aditivo, gap pré-existente.
  STATUS_APROVACAO, ESTADOS_WATERMARK, NIVEIS_CONFIDENCIALIDADE, QUEBRAS,
  ALINHAMENTOS_PARAGRAFO, ALINHAMENTOS_COLUNA,
  serializarArvore, desserializarArvore, congelarProfundo,
  montarContexto, catalogoPlaceholders,
  resolverMarca, marcaNeutraDeTeste, marcaNeutraComCoresDeTeste,
  validar,
  registrarTemplate, atualizarTemplate, publicarTemplate, arquivarTemplate,
  listarTemplates, obterTemplate, historicoTemplate, templatesQueReferenciam,
  criarTemplateRegistry,
  gerarDocumento, renderizar, imprimir, exportar, explicar, validarPacoteExportado,
  CATEGORIAS_SMART_LAYOUT, PERFIS_LAYOUT, resolverPerfil, montarDocumento,
  // Geometria de assinatura — ver nota em `engine/document-api/index.js`.
  // Fecha o único bypass real da fachada que existia (SC-ARQ-02).
  dimensaoAssinaturaMm, MM_PARA_PX_96DPI,
} from './engine/document-api/index.js';

import * as DocumentAPI from './engine/document-api/index.js';

/**
 * Agrupamento ergonômico — mesmas funções de cima, apenas reunidas num
 * objeto (paridade com o exemplo conceitual `SDP.generate(...)` do prompt
 * do bloco). Não é uma segunda API: cada campo aponta para a função
 * publicada acima; nenhuma lógica duplicada.
 */
export const SDP = Object.freeze({
  generate: DocumentAPI.gerarDocumento,
  preview: DocumentAPI.renderizar,
  validate: DocumentAPI.validar,
  print: DocumentAPI.imprimir,
  export: DocumentAPI.exportar,
  validateExportedPackage: DocumentAPI.validarPacoteExportado,
  explain: DocumentAPI.explicar,
  listTemplates: DocumentAPI.listarTemplates,
  getTemplate: DocumentAPI.obterTemplate,
  registerTemplate: DocumentAPI.registrarTemplate,
  updateTemplate: DocumentAPI.atualizarTemplate,
  publishTemplate: DocumentAPI.publicarTemplate,
  archiveTemplate: DocumentAPI.arquivarTemplate,
  templateHistory: DocumentAPI.historicoTemplate,
  builder: DocumentAPI.criarBuilder,
  resolveBrand: DocumentAPI.resolverMarca,
  neutralTestBrand: DocumentAPI.marcaNeutraDeTeste,
  neutralBrandedTestBrand: DocumentAPI.marcaNeutraComCoresDeTeste,
  createRegistry: DocumentAPI.criarTemplateRegistry,
  // Smart Layout Engine (DDS-2 Sprint 2) — perfis de layout por categoria documental.
  smartLayoutProfile: DocumentAPI.resolverPerfil,
  buildDocumentFromLayout: DocumentAPI.montarDocumento,
});
