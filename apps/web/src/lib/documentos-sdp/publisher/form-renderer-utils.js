/**
 * SDP CUTOVER FINAL · Etapa 3.1 (2026-07-22) — funções PURAS (sem React) do
 * Form Renderer genérico do Document Studio. Separado da renderização para
 * ser testável sem DOM/testing-library (nenhum dos dois está montado neste
 * projeto para componentes React hoje — ver achado da auditoria da Etapa 3).
 *
 * Objetivo (conforme decisão do usuário, SDP CUTOVER FINAL): eliminar a
 * edição manual do "Contexto (JSON)" cru no Document Studio para o caso
 * comum (campos escalares), sem pretender resolver 100% dos casos — arrays
 * de objetos (ex.: `signatarios`, `entradas` de RevisionHistory) continuam
 * como JSON, mas digitado campo-a-campo (um textarea por prop, não o
 * documento inteiro), o que já é uma redução real de erro humano.
 */

/** Agrupa entradas do CATALOGO (`{namespace, campo, tipo, cardinalidade}`) por namespace, ordenado. */
export function agruparCatalogoPorNamespace(catalogo) {
  const grupos = {};
  for (const entrada of catalogo ?? []) {
    (grupos[entrada.namespace] ||= []).push(entrada);
  }
  for (const ns of Object.keys(grupos)) {
    grupos[ns].sort((a, b) => a.campo.localeCompare(b.campo));
  }
  return grupos;
}

/** Nomes de campo que, por convenção do próprio domínio (ver mappers), tendem a ser texto longo — textarea em vez de input de uma linha. Heurística, não contrato. */
const PADRAO_TEXTO_LONGO = /descricao|conteudo|observ|justificativa|motivo|resumo|alteracoes|texto\b/i;

/**
 * Decide o tipo de widget para uma entrada do catálogo.
 * @returns {'data'|'moeda'|'array-json'|'texto-longo'|'texto'}
 */
export function tipoWidget(entradaCatalogo) {
  if (entradaCatalogo.cardinalidade === 'array') return 'array-json';
  if (entradaCatalogo.tipo === 'data') return 'data';
  if (entradaCatalogo.tipo === 'moeda') return 'moeda';
  if (PADRAO_TEXTO_LONGO.test(entradaCatalogo.campo)) return 'texto-longo';
  return 'texto';
}

/** Constrói a chave de campo do formulário (usada como `name`/`id` dos inputs). */
export function chaveCampo(namespace, campo) {
  return `${namespace}.${campo}`;
}

/**
 * Rótulo legível para um identificador de placeholder.
 *
 * O CATALOGO guarda o identificador do template (`dataEmissao`,
 * `inicioPrevisto`) e não tem campo de rótulo. Enquanto o formulário usava
 * um `<label>` comum, o identificador em camelCase ainda era decifrável.
 * Com o `Field` do Design System — cujo rótulo é caixa alta por desenho
 * (Cap. 4) — `dataEmissao` virou `DATAEMISSAO`: as maiúsculas que separavam
 * as palavras desapareceram no `text-transform`.
 *
 * A correção é separar as palavras ANTES de exibir, e é aqui que ela mora:
 * o cabeçalho de `FormularioContextoAutomatico.jsx` já declara que toda
 * lógica pura do form renderer vive neste módulo, e o componente só
 * renderiza.
 *
 * NÃO inventa acentuação. O identificador não a tem (`emissao`), e deduzir
 * acento exigiria um dicionário — o que o rótulo precisa é de separação,
 * não de ortografia.
 *
 * @param {string} campo Identificador do CATALOGO.
 * @returns {string} `dataEmissao` → `Data emissao`
 */
export function rotuloDoCampo(campo) {
  if (!campo) return '';
  return String(campo)
    // `snake_case` e `kebab-case` viram espaço antes de qualquer outra coisa.
    .replace(/[_-]+/g, ' ')
    // Fronteira minúscula/dígito → maiúscula: `dataEmissao` → `data Emissao`.
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    // Fim de sigla seguido de palavra: `numeroRGCliente` → `numero RG Cliente`.
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (inicial) => inicial.toUpperCase());
}

/**
 * Converte o estado bruto do formulário (`{ 'namespace.campo': valorString }`,
 * um valor por input) no objeto de contexto por namespace que
 * `SDP.generate`/`resolverArvore` espera (`{ namespace: { campo: valor } }`).
 *
 * Campos `array-json` são parseados como JSON — se o texto estiver vazio,
 * o campo é omitido (em vez de virar array vazio silenciosamente, o que
 * poderia mascarar um campo obrigatório esquecido); se o JSON for
 * inválido, um erro é acumulado em `erros` (relatado ao chamador, nunca
 * lançado — mesma filosofia fail-closed-mas-explicável do resto da SDP).
 */
export function construirContextoDeValoresForm(valoresPorChave) {
  const contexto = {};
  const erros = [];
  for (const [chave, valorBruto] of Object.entries(valoresPorChave ?? {})) {
    const [namespace, campo] = chave.split('.');
    if (!namespace || !campo) continue;
    if (valorBruto === undefined || valorBruto === '') continue;

    let valor = valorBruto;
    if (typeof valorBruto === 'object' && valorBruto?.__widget === 'array-json') {
      const texto = valorBruto.texto?.trim();
      if (!texto) continue;
      try {
        valor = JSON.parse(texto);
      } catch (e) {
        erros.push({ chave, mensagem: `"${chave}" não é um JSON válido: ${e.message}` });
        continue;
      }
    }

    (contexto[namespace] ||= {})[campo] = valor;
  }
  return { contexto, erros };
}
