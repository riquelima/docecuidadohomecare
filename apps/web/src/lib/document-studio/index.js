/**
 * Document Studio — porta do consumidor (DDS-1 · B12)
 * Especificação: DDS1_IMPLEMENTATION_PLAN.md §2-B12 · `sdp/studio/README.md`
 * (marcador de fronteira do B0).
 *
 * O Document Studio é MERO CONSUMIDOR da fachada pública da SDP (`@/lib/sdp`)
 * — este barril reexporta os 4 módulos deste diretório. Nenhum import de
 * `@/lib/sdp/{engine,dds,platform}/*` em nenhum arquivo deste diretório
 * (CT-04). Zero acesso a collection (SC-ARQ-08). Zero renderer próprio
 * (SC-ARQ-04) — preview delega ao Print Engine via fachada (ADR-008). O
 * TipTap é consumidor por projeção de edição (ADR-004) — nunca fonte da
 * verdade, nunca formato de persistência (CT-07).
 *
 * A UI real (mount do editor TipTap com as extensões `sdpSection`/
 * `sdpParagraph`/`sdpList`/`sdpFieldGroup`/`sdpAtomicBlock`, página do
 * Studio) vive em `src/pages`/`src/components`, como o restante da
 * interface do Salutis Care OS (mesmo padrão já registrado no `studio/README.md` do
 * B0) — este módulo entrega o NÚCleo testável: projeção bidirecional,
 * autocomplete, preview e gestão de templates, tudo consumindo apenas a
 * fachada pública.
 */
export {
  arvoreParaProjecao, projecaoParaArvore, noParaProjecao,
  TIPOS_EDITAVEIS, TIPOS_ATOMICOS,
} from './projecao.js';

export { montarCatalogoDoStudio, sugerirPlaceholders } from './autocomplete.js';

export { previsualizarDocumento } from './preview.js';

export {
  criarRascunhoNoStudio, abrirTemplateParaEdicao, salvarEdicaoDoStudio,
  publicarDoStudio, arquivarDoStudio, listarTemplatesDoStudio,
  historicoDoStudio, templatesQueReferenciamDoStudio,
} from './templates.js';
