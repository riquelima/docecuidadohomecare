/**
 * document-studio/categoriasOficiais.js — EPIC-021, Passo 6 (Consolidação
 * da Taxonomia do Document Studio).
 *
 * CAUSA RAIZ (auditoria EPIC-021, Passo 5): `NovoTemplateModal.jsx` oferecia
 * a categoria de templates SDP novos a partir de `categorias_documento`
 * (slugs: administrativo/assistencial/comercial/contratual/financeiro/
 * operacional/rh — uma taxonomia de ÁREA/DEPARTAMENTO, usada hoje só pela
 * tela legada "Modelos" e pela Biblioteca de Componentes,
 * `componentes_documentais`, 0 registros). Só que os 56 templates SDP
 * oficiais (e os 55 templates legados que os originaram) sempre usaram —
 * 100% deles, sem exceção — um vocabulário totalmente diferente, de TIPO DE
 * DOCUMENTO: `contrato`, `proposta`, `recibo`, `declaracao`,
 * `plano_assistencial`, `outro` (constante `CATEGORIA` de cada
 * `lib/documentos-sdp/{migracao-b13,piloto-b13}/*​/template.js`, e campo
 * `categoria` de cada entrada de `MANIFESTO_TEMPLATES`,
 * `lib/documentos-sdp/publisher/manifesto.js`). Criar um template pelo
 * Studio gravava uma categoria de área/departamento onde todo o resto do
 * sistema espera um tipo de documento — a inconsistência de domínio
 * identificada na auditoria.
 *
 * DECISÃO (EPIC-021, Passo 6): a taxonomia oficial de `sdp_templates.categoria`
 * é a de TIPO DE DOCUMENTO abaixo — é a única que já está gravada, sem
 * exceção, nos 56 registros reais do Registry, e a única que atravessa toda
 * a Write Path (`DocumentBuilder.meta.categoria` → `Registry` → `Publisher`
 * → `Render`/`Export`) e já é usada em filtro de aplicação real
 * (`useContratoDocumentos.js`: `d.categoria_documento === 'contrato'`).
 * Mudar ESSA taxonomia exigiria alterar Document Engine/Registry/Publisher/
 * Render — exatamente o que esta tarefa está proibida de tocar. `categorias_
 * documento` continua existindo e servindo, sem nenhuma alteração, a
 * Biblioteca de Componentes — um conceito diferente, fora do escopo desta
 * consolidação.
 *
 * Este módulo é o ÚNICO lugar autorizado a mudar se um novo tipo de
 * documento for criado no futuro. Fica fora de `lib/sdp/{engine,dds,
 * platform}` (CT-04/SC-ARQ-02) — não é o Engine, é só a lista que a UI do
 * Document Studio oferece ao criar um template. Não lê nenhuma collection
 * do PocketBase (nem `categorias_documento`, nem `sdp_templates`) — é uma
 * lista fixa, sem chamada de rede, sem estado de loading.
 *
 * Cobertura automatizada: `categoriasOficiais.test.js` confirma, contra
 * `MANIFESTO_TEMPLATES` (a fonte real usada pelo Publisher), que esta lista
 * não tem categoria órfã (toda categoria oficial é usada por pelo menos um
 * template real) nem categoria faltando (todo template real usa uma
 * categoria desta lista) — nenhum import de `manifesto.js` acontece aqui,
 * só no teste, para não criar nenhuma dependência de runtime deste módulo
 * (nem, por extensão, do Document Studio) sobre o Publisher.
 */

export const CATEGORIAS_OFICIAIS_DOCUMENTO = Object.freeze([
  Object.freeze({ valor: 'contrato', rotulo: 'Contrato' }),
  Object.freeze({ valor: 'declaracao', rotulo: 'Declaração' }),
  Object.freeze({ valor: 'outro', rotulo: 'Outro' }),
  Object.freeze({ valor: 'plano_assistencial', rotulo: 'Plano Assistencial' }),
  Object.freeze({ valor: 'proposta', rotulo: 'Proposta' }),
  Object.freeze({ valor: 'recibo', rotulo: 'Recibo' }),
]);

/** true se `valor` é uma das categorias oficiais de documento — nenhuma tradução, nenhuma conversão implícita. */
export function categoriaValida(valor) {
  return CATEGORIAS_OFICIAIS_DOCUMENTO.some((c) => c.valor === valor);
}

/** Rótulo amigável de uma categoria oficial; retorna o próprio valor se, por algum motivo, não estiver no catálogo (nunca deveria acontecer — ver `categoriaValida`). */
export function rotuloDaCategoria(valor) {
  return CATEGORIAS_OFICIAIS_DOCUMENTO.find((c) => c.valor === valor)?.rotulo ?? valor;
}
