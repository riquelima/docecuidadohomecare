/**
 * Document Studio · Autocomplete de Placeholders (B12)
 * Especificação: DDS1_IMPLEMENTATION_PLAN.md §2-B12 ("autocomplete pelo
 * catálogo via API") · 10_PLACEHOLDER_ENGINE.md §2 ("o Studio consome o
 * catálogo via Document API").
 *
 * FRONTEIRA (CT-04 · SC-ARQ-02): consome EXCLUSIVAMENTE `catalogoPlaceholders`
 * da fachada pública (`@/lib/sdp`) — nunca lê o catálogo de negócio nem o
 * Placeholder Engine diretamente. Puro: nenhum acesso a collection.
 */
import { catalogoPlaceholders } from '@/lib/sdp';

/**
 * Monta o catálogo completo consumido pelo autocomplete do Studio — mesmo
 * catálogo que valida templates no Registry (10 §2: "catálogo dinâmico e
 * único"), nunca um segundo catálogo paralelo.
 */
export function montarCatalogoDoStudio(entradasNegocio = []) {
  return catalogoPlaceholders(entradasNegocio);
}

function normalizar(texto) {
  return String(texto ?? '').trim().toLowerCase();
}

/**
 * Sugere placeholders do catálogo oficial para uma consulta parcial digitada
 * no editor (ex.: usuário digita "{{resp" → sugestões de "responsavel.*").
 * Nunca inventa entrada fora do catálogo (10 §2: template só referencia o
 * que existe no catálogo — o autocomplete é a mesma fonte, nunca uma lista
 * paralela). Ordenação: prefixo > substring na chave > substring na
 * descrição; empate por ordem alfabética da chave (determinístico).
 */
export function sugerirPlaceholders(consulta, catalogo, opcoes = {}) {
  if (!catalogo || !Array.isArray(catalogo.entradas)) {
    throw new Error('sugerirPlaceholders exige um catálogo válido (ver montarCatalogoDoStudio)');
  }
  const limite = opcoes.limite ?? 10;
  const q = normalizar(consulta);

  const pontuados = catalogo.entradas
    .map((entrada) => {
      const chave = `${entrada.namespace}.${entrada.campo}`;
      const chaveNorm = normalizar(chave);
      let pontuacao = -1;
      if (q === '') pontuacao = 0;
      else if (chaveNorm.startsWith(q)) pontuacao = 2;
      else if (chaveNorm.includes(q)) pontuacao = 1;
      else if (normalizar(entrada.descricao).includes(q)) pontuacao = 0.5;
      return { entrada, chave, pontuacao };
    })
    .filter(({ pontuacao }) => pontuacao >= 0)
    .sort((a, b) => b.pontuacao - a.pontuacao || a.chave.localeCompare(b.chave));

  return Object.freeze(
    pontuados.slice(0, limite).map(({ entrada, chave }) => Object.freeze({
      chave,
      insercao: `{{${chave}}}`,
      tipo: entrada.tipo,
      cardinalidade: entrada.cardinalidade,
      descricao: entrada.descricao,
    })),
  );
}
