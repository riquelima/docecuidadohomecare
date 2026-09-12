/**
 * B13 · Fase 3 (migração em lote) — harness compartilhado dos lotes de
 * migração. Distinto do harness do piloto (`piloto-b13/_shared/harness.js`),
 * que permanece intocado/homologado (Fase 2). Reexporta as funções
 * genéricas do piloto (registry de teste, Golden Flow) e acrescenta
 * extração de esqueleto compatível com o formato REAL dos templates legados
 * migrados nesta fase: títulos de cláusula em `<h2>` puro (com ou sem
 * `<strong>` interno), não no padrão `doc-section__band-title` usado
 * especificamente pelo template piloto de contrato (formato mais antigo,
 * específico daquele registro). Vive fora de `lib/sdp/` (SC-ARQ-02 · CT-04)
 * — importa exclusivamente a fachada pública `@/lib/sdp` (via reexport do
 * harness do piloto).
 */
export { novoRegistryDeTeste, executarGoldenFlow, criarBuilder } from '../../piloto-b13/_shared/harness.js';

/** Extrai títulos de Section (e rótulos de Field) da árvore semântica re-autorada — mesma lógica do harness do piloto. */
export function extrairEsqueletoArvore(arvore) {
  const titulos = [];
  const rotulosField = [];
  (function visitar(nos) {
    for (const no of nos ?? []) {
      if (no.tipo === 'Section' && no.props?.titulo) titulos.push(no.props.titulo);
      if (no.tipo === 'Field' && no.props?.rotulo) rotulosField.push(no.props.rotulo);
      if (Array.isArray(no.filhos)) visitar(no.filhos);
    }
  })(arvore.filhos);
  return { titulos, rotulosField };
}

/** Extrai títulos de `<h2>` (com ou sem `<strong>` interno) do HTML legado real desta fase. */
export function extrairTitulosH2(html) {
  return [...html.matchAll(/<h2[^>]*>\s*(?:<strong>)?\s*([^<]+?)\s*(?:<\/strong>)?\s*<\/h2>/g)]
    .map((m) => m[1].trim())
    .filter(Boolean);
}

/** Extrai placeholders `{{NAMESPACE.CAMPO}}` (sintaxe legada, maiúsculas) do HTML — para checagem de cobertura. */
export function extrairPlaceholdersLegado(html) {
  const encontrados = new Set();
  for (const m of html.matchAll(/\{\{\s*([A-Z0-9_]+\.[A-Z0-9_]+)\s*\}\}/g)) encontrados.add(m[1]);
  return [...encontrados].sort();
}
